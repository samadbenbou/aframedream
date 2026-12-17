<?php

namespace App\Services;

use App\Models\Lead;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

/** Lead list filters shared by the CRM table, CSV export and guide statistics. */
final class LeadQuery
{
    public const SORTS = ['created_at', 'updated_at', 'full_name', 'status', 'source', 'country', 'reference'];

    public static function filtered(Request $request): Builder
    {
        $q = Lead::query();
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('full_name', 'like', $like)->orWhere('email', 'like', $like)
                ->orWhere('phone', 'like', $like)->orWhere('reference', 'like', $like)->orWhere('city', 'like', $like)
                ->orWhere('project_location', 'like', $like));
        }
        foreach (['status', 'type', 'source', 'locale', 'budget_range'] as $f) {
            if ($v = $request->query($f)) {
                $q->whereIn($f, (array) $v);
            }
        }
        if ($country = $request->query('country')) {
            $q->whereIn('country', array_map('strtoupper', (array) $country));
        }
        if ($service = $request->query('service_id')) {
            $q->where('service_id', $service);
        }
        if ($assigned = $request->query('assigned_to')) {
            $assigned === 'none' ? $q->whereNull('assigned_to') : $q->where('assigned_to', $assigned);
        }
        if ($from = $request->query('date_from')) {
            $q->where('created_at', '>=', Carbon::parse($from)->startOfDay());
        }
        if ($to = $request->query('date_to')) {
            $q->where('created_at', '<=', Carbon::parse($to)->endOfDay());
        }

        $sort = (string) $request->query('sort', '-created_at');
        $dir = str_starts_with($sort, '-') ? 'desc' : 'asc';
        $col = ltrim($sort, '-');
        $q->orderBy(in_array($col, self::SORTS, true) ? $col : 'created_at', $dir)->orderBy('id', $dir);

        return $q;
    }
}
