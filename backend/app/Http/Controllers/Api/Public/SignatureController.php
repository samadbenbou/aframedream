<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Api\Admin\ContractController;
use App\Http\Controllers\Controller;
use App\Models\Contract;
use App\Services\ContractService;
use App\Services\Sanitizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

/** The page where a contract is read and signed. Whoever has its address can sign, so it is sent to that person only. */
class SignatureController extends Controller
{
    public function __construct(private ContractService $contracts) {}

    public function show(string $token): JsonResponse
    {
        $c = $this->find($token);
        if ($c->status === 'sent' && ! $c->viewed_at) {
            Contract::query()->whereKey($c->id)->whereNull('viewed_at')->update(['viewed_at' => now()]);
        }

        return $this->present($c);
    }

    public function sign(Request $request, string $token): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'], 'signature' => ['required', 'string', 'max:700000'], 'consent' => ['accepted'],
            'hash' => ['required', 'string', 'size:64'],
        ]);
        $c = $this->find($token);
        abort_unless(hash_equals((string) $c->content_hash, $data['hash']), 409);
        $name = Sanitizer::text($data['name'], 120) ?? throw ValidationException::withMessages(['name' => __('validation.required', ['attribute' => 'name'])]);

        return $this->present($this->contracts->sign($c, $name, $data['signature'], $request->ip(), $request->userAgent()));
    }

    public function decline(Request $request, string $token): JsonResponse
    {
        $data = $request->validate(['reason' => ['nullable', 'string', 'max:2000']]);

        return $this->present($this->contracts->decline($this->find($token), Sanitizer::text($data['reason'] ?? null, 2000, true)));
    }

    public function pdf(string $token): Response
    {
        $c = $this->find($token);
        abort_if($c->status === 'cancelled', 404);

        return ContractController::pdfResponse($this->contracts, $c);
    }

    private function find(string $token): Contract
    {
        return Contract::query()->where('token', $token)->where('status', '!=', 'draft')->firstOrFail();
    }

    private function present(Contract $c): JsonResponse
    {
        $status = $c->isExpired() ? 'expired' : $c->status;

        return response()->json(['data' => [
            'reference' => $c->reference, 'title' => $c->title, 'locale' => $c->locale, 'status' => $status, 'signer_name' => $c->signer_name,
            'body' => $status === 'cancelled' ? null : $c->body, 'hash' => $c->content_hash, 'expires_on' => $c->expires_on?->toDateString(),
            'company' => ContractService::companyName($c->locale), 'signed_at' => $c->signed_at?->toIso8601String(), 'signed_name' => $c->signed_name, 'company_signed_at' => $c->company_signed_at?->toIso8601String(),
        ]])->withHeaders(['Cache-Control' => 'no-store, private', 'X-Robots-Tag' => 'noindex']);
    }
}
