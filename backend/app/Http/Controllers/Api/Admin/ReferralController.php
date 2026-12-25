<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Erp\DocumentRequest;
use App\Models\Client;
use App\Models\Payment;
use App\Models\Referral;
use App\Services\ReferralService;
use App\Services\Sanitizer;
use App\Support\Paged;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ReferralController extends Controller
{
    public function __construct(private ReferralService $referrals) {}

    public function index(Request $request): JsonResponse
    {
        $q = Referral::query()->when($request->query('client_id'), fn ($w, $id) => $w->where('client_id', $id));
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->whereHas('client', fn ($c) => $c->where('name', 'like', $like)->orWhere('company_name', 'like', $like)->orWhere('referral_code', 'like', $like))
                ->orWhereHas('lead', fn ($l) => $l->where('full_name', 'like', $like)));
        }
        $owed = (clone $q)->where('status', 'earned')->groupBy('currency')->select('currency', DB::raw('SUM(reward) as total'))->get()->map(fn ($r) => ['currency' => $r->currency, 'total' => number_format((float) $r->total, 2, '.', '')]);
        if (in_array($status = $request->query('status'), Referral::STATUSES, true)) {
            $q->where('status', $status);
        }

        return Paged::json($q->with(['client', 'lead'])->latest('id')->paginate(25), self::present(...), ['owed' => $owed]);
    }

    /** Change the reward, or set the referral aside and take it back. */
    public function update(Request $request, Referral $referral): JsonResponse
    {
        abort_if($referral->status === 'paid', 409, __('afd.referrals.not_owed', [], $request->user()->locale ?: 'fr'));
        $data = $request->validate([
            'reward' => ['nullable', 'numeric', 'min:0', 'max:9999999999'], 'currency' => ['required', Rule::in(DocumentRequest::CURRENCIES)],
            'cancelled' => ['required', 'boolean'], 'notes' => ['nullable', 'string', 'max:1000'],
        ]);
        $referral->update([
            'reward' => $data['reward'] ?? null, 'currency' => $data['currency'], 'notes' => Sanitizer::text($data['notes'] ?? null, 1000, true),
            'status' => $data['cancelled'] ? 'cancelled' : ($referral->lead?->status === 'won' ? 'earned' : 'pending'),
        ]);

        return response()->json(['data' => self::present($referral->load(['client', 'lead']))]);
    }

    public function pay(Request $request, Referral $referral): JsonResponse
    {
        $data = $request->validate([
            'reward' => ['required', 'numeric', 'gt:0', 'max:9999999999'], 'currency' => ['required', Rule::in(DocumentRequest::CURRENCIES)],
            'paid_on' => ['required', 'date_format:Y-m-d', 'after:2000-01-01', 'before_or_equal:'.now(config('site.timezone'))->toDateString()],
            'method' => ['required', Rule::in(Payment::METHODS)], 'add_expense' => ['sometimes', 'boolean'],
        ]);

        return response()->json(['data' => self::present($this->referrals->pay($referral, $data, $request->user())->load(['client', 'lead']))]);
    }

    public function code(Client $client): JsonResponse
    {
        return response()->json(['data' => ['referral_code' => $this->referrals->code($client)]]);
    }

    private static function present(Referral $r): array
    {
        return [
            'id' => $r->id, 'status' => $r->status, 'reward' => $r->reward, 'currency' => $r->currency, 'paid_on' => $r->paid_on?->toDateString(), 'paid_method' => $r->paid_method, 'expense_id' => $r->expense_id, 'notes' => $r->notes,
            'client' => $r->client ? ['id' => $r->client->id, 'display_name' => $r->client->display_name] : null,
            'lead' => $r->lead ? ['id' => $r->lead->id, 'full_name' => $r->lead->full_name, 'status' => $r->lead->status] : null, 'created_at' => $r->created_at?->toIso8601String(),
        ];
    }
}
