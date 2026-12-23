<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Erp\SupplierRequest;
use App\Http\Resources\Erp\SupplierResource;
use App\Models\Supplier;
use App\Services\Sanitizer;
use App\Services\SupplierInvoiceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\Response;

class SupplierController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $q = Supplier::query()->withCount('invoices');
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('contact_name', 'like', $like)->orWhere('email', 'like', $like)
                ->orWhere('phone', 'like', $like)->orWhere('reference', 'like', $like)->orWhere('city', 'like', $like)->orWhere('ice', 'like', $like));
        }
        if ($category = $request->query('category')) {
            $q->where('category', $category);
        }
        if (in_array($request->query('active'), ['0', '1'], true)) {
            $q->where('is_active', $request->query('active') === '1');
        }
        $q->orderByDesc('is_active')->orderBy('name');

        return SupplierResource::collection($q->paginate(min(100, max(5, (int) $request->query('per_page', 25))))->withQueryString());
    }

    public function show(Supplier $supplier): SupplierResource
    {
        $supplier->load(['invoices' => fn ($q) => $q->with('clientProject')->latest('issue_date')->latest('id')]);

        return (new SupplierResource($supplier))->additional(['totals' => SupplierInvoiceService::totals($supplier->invoices()->getQuery())]);
    }

    public function store(SupplierRequest $request): JsonResponse
    {
        $supplier = Supplier::create($this->clean($request->validated()) + ['created_by' => $request->user()->id]);

        return (new SupplierResource($supplier->fresh()))->response()->setStatusCode(201);
    }

    public function update(SupplierRequest $request, Supplier $supplier): SupplierResource
    {
        $supplier->fill($this->clean($request->validated()))->save();

        return new SupplierResource($supplier->fresh());
    }

    public function destroy(Request $request, Supplier $supplier): Response
    {
        if ($supplier->invoices()->exists()) {
            return response()->json(['message' => __('afd.messages.supplier_has_invoices', [], $request->user()->locale ?: 'fr')], 422);
        }
        $supplier->delete();

        return response()->noContent();
    }

    private function clean(array $data): array
    {
        foreach (['name', 'contact_name', 'city', 'ice', 'tax_id', 'bank_name', 'bank_rib'] as $f) {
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
