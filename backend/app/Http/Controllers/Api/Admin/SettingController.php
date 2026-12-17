<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Support\Cms\CmsCache;
use App\Support\Cms\SettingKeys;
use App\Support\Locales;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SettingController extends Controller
{
    /** GET /admin/settings → {key: {value, group, is_translatable, is_public}} for every whitelisted key. */
    public function index()
    {
        $stored = Setting::query()->get()->keyBy('key');
        $out = [];
        foreach (SettingKeys::definitions() as $key => [$group, $translatable, $public]) {
            $out[$key] = [
                'value' => $stored[$key]->value ?? ($translatable ? (object) [] : null),
                'group' => $group,
                'is_translatable' => $translatable,
                'is_public' => $public,
            ];
        }

        return response()->json(['data' => $out]);
    }

    /** PUT /admin/settings {settings: {key: value}} — unknown keys are rejected. */
    public function update(Request $request)
    {
        $request->validate(['settings' => ['required', 'array']]);
        $definitions = SettingKeys::definitions();
        $input = (array) $request->input('settings');

        $unknown = array_diff(array_keys($input), array_keys($definitions));
        if ($unknown) {
            throw ValidationException::withMessages(['settings' => 'Unknown setting(s): '.implode(', ', $unknown)]);
        }

        $rules = [];
        $values = [];
        foreach ($input as $key => $value) {
            [, $translatable, , $rule] = $definitions[$key];
            $field = str_replace('.', '__', $key);
            if ($translatable) {
                $rules[$field] = ['nullable', 'array'];
                foreach (Locales::ALL as $l) {
                    $rules["$field.$l"] = explode('|', $rule);
                }
            } else {
                $rules[$field] = explode('|', $rule);
            }
            $values[$field] = $value;
        }
        validator($values, $rules)->validate();

        DB::transaction(function () use ($input, $definitions) {
            foreach ($input as $key => $value) {
                [$group, $translatable, $public] = $definitions[$key];
                if ($translatable) {
                    $value = array_intersect_key((array) $value, array_flip(Locales::ALL));
                    $value = array_map(fn ($v) => is_string($v) ? (trim($v) === '' ? null : trim($v)) : $v, $value);
                } elseif (is_string($value)) {
                    $value = trim($value) === '' ? null : trim($value);
                }
                Setting::put($key, $value, $group, $translatable, $public);
            }
        });
        CmsCache::bump();

        return $this->index();
    }
}
