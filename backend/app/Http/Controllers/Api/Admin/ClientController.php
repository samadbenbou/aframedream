<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Crm\ClientRequest;
use App\Http\Resources\Crm\ClientResource;
use App\Models\Client;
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
