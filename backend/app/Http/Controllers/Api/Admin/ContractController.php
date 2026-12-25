<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Contract;
use App\Models\ContractTemplate;
use App\Services\ContractService;
use App\Services\Sanitizer;
use App\Support\Locales;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

/** Each kind of contract has its own ability (Contract::kindsFor), so rights are checked here and not on the route. */
class ContractController extends Controller
{
    private const WITH = ['client', 'clientProject', 'teamMember', 'supplier', 'creator'];

    public function __construct(private ContractService $contracts) {}

    public function index(Request $request): JsonResponse
    {
        abort_unless(Contract::kindsFor($request->user()), 403);
        $q = Contract::query()->visibleTo($request->user())->with(self::WITH);
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('title', 'like', $like)->orWhere('reference', 'like', $like)->orWhere('signer_name', 'like', $like));
        }
        foreach (['status', 'kind', 'client_id', 'team_member_id'] as $f) {
            if ($v = $request->query($f)) {
                $q->where($f, $v);
            }
        }
        $page = $q->latest('id')->paginate(min(100, max(5, (int) $request->query('per_page', 25))));

        return response()->json([
            'data' => $page->getCollection()->map(fn ($c) => $this->present($c))->all(),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'per_page' => $page->perPage(), 'total' => $page->total(), 'from' => $page->firstItem(), 'to' => $page->lastItem()],
        ]);
    }

    public function show(Request $request, Contract $contract): JsonResponse
    {
        return $this->one($this->allowed($request, $contract, false));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request, true);
        $contract = new Contract($data + ['created_by' => $request->user()->id, 'body' => '']);
        $contract->body = $this->contracts->fill($contract->body, $contract);
        $contract->save();

        return $this->one($contract)->setStatusCode(201);
    }

    public function update(Request $request, Contract $contract): JsonResponse
    {
        $this->draft($request, $contract);
        $contract->fill($this->validated($request, false));
        $contract->unsetRelations();
        $contract->body = $this->contracts->fill($contract->body, $contract);
        $contract->save();

        return $this->one($contract);
    }

    public function destroy(Request $request, Contract $contract): Response
    {
        $this->allowed($request, $contract, true);
        abort_if($contract->status === 'signed', 409, $this->text($request, 'signed_kept'));
        $contract->delete();

        return response()->noContent();
    }

    public function send(Request $request, Contract $contract): JsonResponse
    {
        $this->draft($request, $contract);
        abort_if(trim((string) $contract->body) === '', 422, $this->text($request, 'empty'));

        return $this->one($this->contracts->send($contract));
    }

    public function cancel(Request $request, Contract $contract): JsonResponse
    {
        $this->allowed($request, $contract, true);
        // In one statement: the other person may be signing at this moment.
        $done = Contract::query()->whereKey($contract->id)->where('status', 'sent')->update(['status' => 'cancelled']);
        abort_unless($done === 1, 409, $this->text($request, 'locked'));

        return $this->one($contract->fresh());
    }

    /** A new draft with the same text, to correct a contract that was already sent. */
    public function duplicate(Request $request, Contract $contract): JsonResponse
    {
        $this->allowed($request, $contract, true);
        $copy = new Contract($contract->only(['kind', 'title', 'locale', 'body', 'client_id', 'client_project_id', 'team_member_id', 'supplier_id', 'signer_name', 'signer_email', 'signer_phone']) + ['created_by' => $request->user()->id]);
        $copy->save();

        return $this->one($copy)->setStatusCode(201);
    }

    public function companySign(Request $request, Contract $contract): JsonResponse
    {
        $this->allowed($request, $contract, true);
        $data = $request->validate(['signature' => ['required', 'string', 'max:700000']]);

        return $this->one($this->contracts->companySign($contract, $request->user(), $data['signature']));
    }

    public function pdf(Request $request, Contract $contract): Response
    {
        return self::pdfResponse($this->contracts, $this->allowed($request, $contract, false));
    }

    public static function pdfResponse(ContractService $service, Contract $c): Response
    {
        return response($service->pdf($c), 200, [
            'Content-Type' => 'application/pdf', 'Content-Disposition' => 'attachment; filename="'.$c->reference.'.pdf"', 'Cache-Control' => 'private, no-store',
        ]);
    }

    public function templates(Request $request): JsonResponse
    {
        return response()->json(['data' => ContractTemplate::query()->whereIn('kind', Contract::kindsFor($request->user()))->orderBy('name')->get(['id', 'name', 'kind', 'locale', 'body']), 'fields' => ContractService::FIELDS]);
    }

    public function storeTemplate(Request $request): JsonResponse
    {
        return response()->json(['data' => ContractTemplate::create($this->templateData($request))->only(['id', 'name', 'kind', 'locale', 'body'])], 201);
    }

    public function updateTemplate(Request $request, ContractTemplate $contractTemplate): JsonResponse
    {
        $this->allowedKind($request, $contractTemplate->kind);
        $contractTemplate->update($this->templateData($request));

        return response()->json(['data' => $contractTemplate->only(['id', 'name', 'kind', 'locale', 'body'])]);
    }

    public function destroyTemplate(Request $request, ContractTemplate $contractTemplate): Response
    {
        $this->allowedKind($request, $contractTemplate->kind);
        $contractTemplate->delete();

        return response()->noContent();
    }

    private function templateData(Request $request): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:190'], 'kind' => ['required', Rule::in(Contract::KINDS)], 'locale' => ['required', Rule::in(Locales::ALL)], 'body' => ['required', 'string', 'max:100000'],
        ]);
        $this->allowedKind($request, $data['kind']);

        return ['name' => Sanitizer::text($data['name'], 190) ?? '—', 'body' => Sanitizer::text($data['body'], 100000, true) ?? ''] + $data;
    }

    private function validated(Request $request, bool $create): array
    {
        $need = $create ? 'required' : 'sometimes';
        $data = $request->validate([
            'kind' => [$need, Rule::in(Contract::KINDS)],
            'title' => [$need, 'string', 'max:190'],
            'locale' => ['sometimes', Rule::in(Locales::ALL)],
            'body' => ['sometimes', 'nullable', 'string', 'max:100000'],
            'signer_name' => [$need, 'string', 'max:120'],
            'signer_email' => ['sometimes', 'nullable', 'email', 'max:190'],
            'signer_phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'expires_on' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'client_id' => ['sometimes', 'nullable', 'integer', Rule::exists('clients', 'id')->whereNull('deleted_at')],
            'client_project_id' => ['sometimes', 'nullable', 'integer', Rule::exists('client_projects', 'id')->whereNull('deleted_at')],
            'team_member_id' => ['sometimes', 'nullable', 'integer', Rule::exists('team_members', 'id')->whereNull('deleted_at')],
            'supplier_id' => ['sometimes', 'nullable', 'integer', Rule::exists('suppliers', 'id')->whereNull('deleted_at')],
        ]);
        if (isset($data['kind'])) {
            $this->allowedKind($request, $data['kind']);
        }
        // The text is filled with details of these records (pay, identity number, budget): only for those who may read them.
        foreach (['team_member_id' => 'team.view', 'client_id' => 'crm.view', 'client_project_id' => 'crm.view', 'supplier_id' => 'purchases.view'] as $f => $ability) {
            abort_if(! empty($data[$f]) && ! $request->user()->hasAbility($ability), 403);
        }
        foreach (['title' => 190, 'signer_name' => 120] as $f => $max) {
            if (array_key_exists($f, $data)) {
                $data[$f] = Sanitizer::text($data[$f], $max) ?? '—';
            }
        }
        if (array_key_exists('body', $data)) {
            $data['body'] = Sanitizer::text($data['body'], 100000, true) ?? '';
        }
        if (array_key_exists('signer_email', $data)) {
            $data['signer_email'] = Sanitizer::email($data['signer_email']);
        }
        if (array_key_exists('signer_phone', $data)) {
            $data['signer_phone'] = Sanitizer::phone($data['signer_phone']);
        }

        return $data;
    }

    private function allowed(Request $request, Contract $contract, bool $manage): Contract
    {
        abort_unless(in_array($contract->kind, Contract::kindsFor($request->user()), true), 404);
        if ($manage) {
            $this->allowedKind($request, $contract->kind);
        }

        return $contract;
    }

    private function allowedKind(Request $request, string $kind): void
    {
        abort_unless(in_array($kind, Contract::kindsFor($request->user(), true), true), 403);
    }

    private function draft(Request $request, Contract $contract): void
    {
        $this->allowed($request, $contract, true);
        abort_unless($contract->status === 'draft', 409, $this->text($request, 'locked'));
    }

    private function text(Request $request, string $key): string
    {
        return __('afd.contracts.'.$key, [], $request->user()->locale ?: 'fr');
    }

    private function one(Contract $c): JsonResponse
    {
        $c = $c->fresh(self::WITH);

        return response()->json(['data' => $this->present($c) + [
            'body' => $c->body, 'signer_email' => $c->signer_email, 'signer_phone' => $c->signer_phone, 'signer_ip' => $c->signer_ip, 'signed_name' => $c->signed_name,
            'content_hash' => $c->content_hash, 'viewed_at' => $c->viewed_at?->toIso8601String(), 'declined_at' => $c->declined_at?->toIso8601String(), 'decline_reason' => $c->decline_reason,
            'company_signed_name' => $c->company_signed_name, 'created_by' => $c->creator?->name, 'public_path' => $c->status === 'draft' ? null : $c->publicPath(),
        ]]);
    }

    private function present(Contract $c): array
    {
        $ref = fn ($x, string $name) => $x ? ['id' => $x->id, 'name' => $x->{$name}] : null;

        return [
            'id' => $c->id, 'reference' => $c->reference, 'kind' => $c->kind, 'title' => $c->title, 'locale' => $c->locale, 'status' => $c->status, 'is_expired' => $c->isExpired(),
            'signer_name' => $c->signer_name, 'client' => $ref($c->client, 'display_name'), 'client_project' => $ref($c->clientProject, 'name'), 'team_member' => $ref($c->teamMember, 'full_name'), 'supplier' => $ref($c->supplier, 'name'),
            'expires_on' => $c->expires_on?->toDateString(), 'sent_at' => $c->sent_at?->toIso8601String(), 'signed_at' => $c->signed_at?->toIso8601String(),
            'company_signed_at' => $c->company_signed_at?->toIso8601String(), 'created_at' => $c->created_at?->toIso8601String(),
        ];
    }
}
