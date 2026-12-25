<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Crm\ClientRequest;
use App\Http\Resources\Crm\ClientResource;
use App\Models\Client;
use App\Services\Pdf\ClientSheetService;
use App\Services\Sanitizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\Response;

class ClientController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $q = Client::query()->withCount(['projects', 'quotations', 'invoices']);
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('company_name', 'like', $like)->orWhere('email', 'like', $like)
                ->orWhere('phone', 'like', $like)->orWhere('reference', 'like', $like)->orWhere('city', 'like', $like)->orWhere('ice', 'like', $like));
        }
        if ($type = $request->query('type')) {
            $q->where('type', $type);
        }
        if ($country = $request->query('country')) {
            $q->where('country', strtoupper($country));
        }
        $sort = (string) $request->query('sort', '-created_at');
        $col = ltrim($sort, '-');
        $q->orderBy(in_array($col, ['created_at', 'name', 'company_name', 'reference', 'city'], true) ? $col : 'created_at', str_starts_with($sort, '-') ? 'desc' : 'asc');

        return ClientResource::collection($q->paginate(min(100, max(5, (int) $request->query('per_page', 25))))->withQueryString());
    }

    public function show(Client $client): ClientResource
    {
        $client->load([
            'projects' => fn ($q) => $q->with(['service', 'manager'])->latest(),
            'quotations' => fn ($q) => $q->latest('issue_date'),
            'invoices' => fn ($q) => $q->latest('issue_date'),
            'leads' => fn ($q) => $q->latest(),
        ]);
        $open = $client->invoices->whereNotIn('status', ['draft', 'cancelled']);

        return (new ClientResource($client))->withStats([
            'quoted' => number_format((float) $client->quotations->whereNotIn('status', ['rejected', 'expired'])->sum('total'), 2, '.', ''),
            'invoiced' => number_format((float) $open->sum('total'), 2, '.', ''),
            'paid' => number_format((float) $open->sum('amount_paid'), 2, '.', ''),
            'balance' => number_format((float) $open->sum(fn ($i) => (float) $i->total - (float) $i->amount_paid), 2, '.', ''),
        ]);
    }

    /** Clients who already have this e-mail, phone or ICE, so that a scanned card does not create them twice. */
    public function matches(Request $request): AnonymousResourceCollection
    {
        $data = $request->validate(['email' => ['nullable', 'string', 'max:190'], 'phone' => ['nullable', 'string', 'max:60'], 'ice' => ['nullable', 'string', 'max:30']]);
        $digits = substr((string) preg_replace('/\D+/', '', $data['phone'] ?? ''), -9); // the same number with or without its country code
        $email = Sanitizer::email($data['email'] ?? null);
        $found = Client::query()->where(function ($w) use ($digits, $email, $data) {
            $w->whereRaw('1 = 0')
                ->when($email, fn ($q) => $q->orWhere('email', $email))
                ->when($data['ice'] ?? null, fn ($q, $ice) => $q->orWhere('ice', $ice))
                ->when(strlen($digits) === 9, fn ($q) => $q->orWhereRaw("REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '.', ''), '(', ''), ')', '') LIKE ?", ['%'.$digits]));
        })->limit(5)->get();

        return ClientResource::collection($found);
    }

    public function pdf(Request $request, Client $client, ClientSheetService $sheets): Response
    {
        return response($sheets->render($client, $request->user()), 200, [
            'Content-Type' => 'application/pdf', 'Content-Disposition' => 'attachment; filename="'.$client->reference.'.pdf"', 'Cache-Control' => 'private, no-store',
        ]);
    }

    public function store(ClientRequest $request): JsonResponse
    {
        $client = Client::create($this->clean($request->validated()) + ['created_by' => $request->user()->id]);

        return (new ClientResource($client))->response()->setStatusCode(201);
    }

    public function update(ClientRequest $request, Client $client): ClientResource
    {
        $client->fill($this->clean($request->validated()))->save();

        return new ClientResource($client->fresh());
    }

    public function destroy(Client $client): Response
    {
        if ($client->quotations()->exists() || $client->invoices()->exists()) {
            return response()->json(['message' => __('afd.messages.client_has_documents', [], request()->user()->locale)], 422);
        }
        $client->delete();

        return response()->noContent();
    }

    private function clean(array $data): array
    {
        foreach (['name', 'company_name', 'city', 'ice', 'tax_id'] as $f) {
            if (array_key_exists($f, $data)) {
                $data[$f] = Sanitizer::text($data[$f], 190);
            }
        }
        foreach (['address', 'notes'] as $f) {
            if (array_key_exists($f, $data)) {
                $data[$f] = Sanitizer::text($data[$f], 5000, true);
            }
        }
        if (array_key_exists('email', $data)) {
            $data['email'] = Sanitizer::email($data['email']);
        }
        if (array_key_exists('phone', $data)) {
            $data['phone'] = Sanitizer::phone($data['phone']);
        }
        if (array_key_exists('country', $data)) {
            $data['country'] = Sanitizer::country($data['country']);
        }

        return $data;
    }
}
