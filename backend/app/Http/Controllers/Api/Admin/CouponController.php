<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Erp\DocumentRequest;
use App\Models\Client;
use App\Models\Coupon;
use App\Models\Invoice;
use App\Models\Quotation;
use App\Services\CouponService;
use App\Services\Sanitizer;
use App\Support\Paged;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class CouponController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = Coupon::query()->with('client')->withUses()->latest('id');
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('code', 'like', $like)->orWhere('label', 'like', $like));
        }

        return Paged::json($q->paginate(25), self::present(...));
    }

    public function store(Request $request): JsonResponse
    {
        $coupon = Coupon::create($this->data($request) + ['created_by' => $request->user()->id]);

        return response()->json(['data' => self::present($coupon->load('client'))], 201);
    }

    public function update(Request $request, Coupon $coupon): JsonResponse
    {
        $coupon->update($this->data($request, $coupon));

        return response()->json(['data' => self::present($coupon->load('client')->loadCount(['quotations', 'invoices']))]);
    }

    public function destroy(Request $request, Coupon $coupon): Response
    {
        $used = Quotation::query()->where('coupon_id', $coupon->id)->exists() || Invoice::query()->where('coupon_id', $coupon->id)->exists();
        abort_if($used, 409, __('afd.coupons.in_use', [], $request->user()->locale ?: 'fr'));
        $coupon->delete();

        return response()->noContent();
    }

    /** Asked by the quotation editor, to show the discount before saving. */
    public function check(Request $request, CouponService $coupons): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:40'], 'client_id' => ['nullable', 'integer'],
            'currency' => ['required', Rule::in(DocumentRequest::CURRENCIES)], 'date' => ['required', 'date_format:Y-m-d'],
        ]);
        $c = $coupons->find($data['code'], (int) ($data['client_id'] ?? 0), $data['currency'], $data['date'], $request->user()->locale ?: 'fr');

        return response()->json(['data' => ['code' => $c->code, 'type' => $c->type, 'value' => $c->value]]);
    }

    private function data(Request $request, ?Coupon $coupon = null): array
    {
        $request->merge(['code' => Coupon::normalize($request->input('code'))]);
        $data = $request->validate([
            'code' => ['required', 'string', 'min:3', 'max:40', 'regex:/^[A-Z0-9_-]+$/', Rule::unique('coupons', 'code')->ignore($coupon), Rule::unique(Client::class, 'referral_code')],
            'label' => ['nullable', 'string', 'max:190'],
            'type' => ['required', Rule::in(Coupon::TYPES)],
            'value' => ['required', 'numeric', 'gt:0', $request->input('type') === 'percent' ? 'max:100' : 'max:9999999999'],
            'currency' => ['nullable', 'required_if:type,amount', Rule::in(DocumentRequest::CURRENCIES)],
            'starts_on' => ['nullable', 'date_format:Y-m-d'],
            'ends_on' => ['nullable', 'date_format:Y-m-d', ...($request->filled('starts_on') ? ['after_or_equal:starts_on'] : [])],
            'max_uses' => ['nullable', 'integer', 'min:1', 'max:1000000'],
            'is_active' => ['sometimes', 'boolean'],
            'client_id' => ['nullable', 'integer', Rule::exists('clients', 'id')->whereNull('deleted_at')],
        ]);
        $data['label'] = Sanitizer::text($data['label'] ?? null, 190);
        $data['currency'] = $data['type'] === 'amount' ? $data['currency'] : null;

        return $data;
    }

    private static function present(Coupon $c): array
    {
        $today = now(config('site.timezone'))->toDateString();
        $uses = (int) $c->quotations_count + (int) $c->invoices_count;

        return [
            'id' => $c->id, 'code' => $c->code, 'label' => $c->label, 'type' => $c->type, 'value' => $c->value, 'currency' => $c->currency,
            'starts_on' => $c->starts_on?->toDateString(), 'ends_on' => $c->ends_on?->toDateString(), 'max_uses' => $c->max_uses, 'uses' => $uses, 'is_active' => $c->is_active,
            'status' => match (true) {
                ! $c->is_active => 'off',
                $c->ends_on && $c->ends_on->toDateString() < $today => 'ended',
                $c->max_uses !== null && $uses >= $c->max_uses => 'used_up',
                $c->starts_on && $c->starts_on->toDateString() > $today => 'planned',
                default => 'active',
            },
            'client' => $c->client ? ['id' => $c->client->id, 'display_name' => $c->client->display_name] : null,
        ];
    }
}
