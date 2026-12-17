<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Crm\ClientProjectRequest;
use App\Http\Resources\Crm\ClientProjectResource;
use App\Http\Resources\Erp\InvoiceSummaryResource;
use App\Http\Resources\Erp\QuotationSummaryResource;
use App\Models\ClientProject;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\Response;

class ClientProjectController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $q = ClientProject::query()->with(['client', 'service', 'manager']);
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('reference', 'like', $like)->orWhere('location', 'like', $like)
                ->orWhereHas('client', fn ($c) => $c->where('name', 'like', $like)->orWhere('company_name', 'like', $like)));
        }
        if ($status = $request->query('status')) {
            $status === 'active' ? $q->whereIn('status', ClientProject::ACTIVE_STATUSES) : $q->whereIn('status', (array) $status);
        }
        foreach (['client_id', 'service_id', 'manager_id'] as $f) {
            if ($v = $request->query($f)) {
                $q->where($f, $v);
            }
        }
        $q->orderByRaw("FIELD(status, 'in_progress', 'planning', 'on_hold', 'completed', 'cancelled')")->latest();

        return ClientProjectResource::collection($q->paginate(min(100, max(5, (int) $request->query('per_page', 25))))->withQueryString());
    }

    public function show(ClientProject $clientProject): JsonResponse
    {
        $clientProject->load(['client', 'service', 'manager', 'quotations', 'invoices']);

        return response()->json(['data' => (new ClientProjectResource($clientProject))->resolve() + [
            'quotations' => QuotationSummaryResource::collection($clientProject->quotations)->resolve(),
            'invoices' => InvoiceSummaryResource::collection($clientProject->invoices)->resolve(),
        ]]);
    }

    public function store(ClientProjectRequest $request): JsonResponse
    {
        $project = ClientProject::create($request->validated());

        return (new ClientProjectResource($project->load(['client', 'service', 'manager'])))->response()->setStatusCode(201);
    }

    public function update(ClientProjectRequest $request, ClientProject $clientProject): ClientProjectResource
    {
        $data = $request->validated();
        if (($data['status'] ?? null) === 'completed' && ! array_key_exists('progress', $data)) {
            $data['progress'] = 100;
        }
        $clientProject->fill($data)->save();

        return new ClientProjectResource($clientProject->fresh(['client', 'service', 'manager']));
    }

    public function destroy(ClientProject $clientProject): Response
    {
        $clientProject->delete();

        return response()->noContent();
    }
}
