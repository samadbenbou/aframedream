<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Erp\PaymentRequest;
use App\Http\Requests\Erp\SupplierInvoiceRequest;
use App\Http\Resources\Erp\SupplierInvoiceResource;
use App\Models\SupplierInvoice;
use App\Models\SupplierPayment;
use App\Services\Sanitizer;
use App\Services\SupplierInvoiceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class SupplierInvoiceController extends Controller
{
    private const RELATIONS = ['supplier', 'clientProject', 'creator', 'payments.recorder'];

    public function __construct(private SupplierInvoiceService $invoices) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $q = SupplierInvoice::query()->with(['supplier', 'clientProject']);
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('reference', 'like', $like)->orWhere('supplier_number', 'like', $like)->orWhere('subject', 'like', $like)
                ->orWhereHas('supplier', fn ($s) => $s->where('name', 'like', $like)));
        }
        if ($status = $request->query('status')) {
            match ($status) {
                'open' => $q->open(),
                'overdue' => $q->overdue(),
                default => $q->where('status', $status),
            };
        }
        foreach (['supplier_id', 'client_project_id'] as $f) {
            if ($v = $request->query($f)) {
                $q->where($f, $v);
            }
        }
        if ($from = $request->query('date_from')) {
            $q->where('issue_date', '>=', Carbon::parse($from)->toDateString());
        }
        if ($to = $request->query('date_to')) {
            $q->where('issue_date', '<=', Carbon::parse($to)->toDateString());
        }
        $totals = SupplierInvoiceService::totals($q->clone()->withOnly([]));
        $q->orderByDesc('issue_date')->orderByDesc('id');

        return SupplierInvoiceResource::collection($q->paginate(min(100, max(5, (int) $request->query('per_page', 25))))->withQueryString())
            ->additional(['totals' => $totals]);
    }

    public function show(SupplierInvoice $supplierInvoice): SupplierInvoiceResource
    {
        return new SupplierInvoiceResource($supplierInvoice->load(self::RELATIONS));
    }

    public function store(SupplierInvoiceRequest $request): JsonResponse
    {
        $invoice = $this->invoices->save(null, $request->validated(), $request->user());

        return (new SupplierInvoiceResource($invoice->load(self::RELATIONS)))->response()->setStatusCode(201);
    }

    public function update(SupplierInvoiceRequest $request, SupplierInvoice $supplierInvoice): SupplierInvoiceResource|JsonResponse
    {
        if ($supplierInvoice->status === 'cancelled') {
            return $this->error($request, 'supplier_invoice_cancelled');
        }

        return new SupplierInvoiceResource($this->invoices->save($supplierInvoice, $request->validated(), $request->user())->load(self::RELATIONS));
    }

    /** Kept in the records with the status "cancelled" (entered by mistake, disputed, replaced by another invoice). */
    public function cancel(Request $request, SupplierInvoice $supplierInvoice): SupplierInvoiceResource|JsonResponse
    {
        $cancelled = DB::transaction(function () use ($supplierInvoice) {
            $invoice = SupplierInvoice::query()->lockForUpdate()->findOrFail($supplierInvoice->id);
            if ($invoice->payments()->exists()) {
                return null;
            }
            $invoice->forceFill(['status' => 'cancelled'])->save();

            return $invoice;
        });

        return $cancelled ? new SupplierInvoiceResource($cancelled->load(self::RELATIONS)) : $this->error($request, 'invoice_has_payments');
    }

    public function pay(PaymentRequest $request, SupplierInvoice $supplierInvoice): JsonResponse
    {
        if ($supplierInvoice->status === 'cancelled') {
            return $this->error($request, 'supplier_invoice_cancelled');
        }
        $invoice = $this->invoices->recordPayment($supplierInvoice, $request->validated(), $request->user());

        return (new SupplierInvoiceResource($invoice->load(self::RELATIONS)))->response()->setStatusCode(201);
    }

    public function destroyPayment(SupplierPayment $supplierPayment): SupplierInvoiceResource
    {
        $invoice = DB::transaction(function () use ($supplierPayment) {
            $invoice = SupplierInvoice::query()->lockForUpdate()->findOrFail($supplierPayment->supplier_invoice_id);
            $supplierPayment->delete();
            $invoice->refreshPaymentStatus()->save();

            return $invoice;
        });

        return new SupplierInvoiceResource($invoice->load(self::RELATIONS));
    }

    /** Scan or PDF of the original invoice, on the private disk. */
    public function attach(Request $request, SupplierInvoice $supplierInvoice): SupplierInvoiceResource
    {
        $request->validate(['file' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:15360']]);
        $file = $request->file('file');
        $old = $supplierInvoice->attachment_path;
        $supplierInvoice->forceFill([
            'attachment_path' => $file->store('supplier-invoices/'.now()->format('Y'), 'local'),
            'attachment_name' => Sanitizer::text($file->getClientOriginalName(), 190) ?? 'document',
        ])->save();
        if ($old) {
            Storage::disk('local')->delete($old);
        }

        return new SupplierInvoiceResource($supplierInvoice->load(self::RELATIONS));
    }

    public function attachment(SupplierInvoice $supplierInvoice): Response
    {
        abort_unless($supplierInvoice->attachment_path && Storage::disk('local')->exists($supplierInvoice->attachment_path), 404);

        return Storage::disk('local')->download($supplierInvoice->attachment_path, $supplierInvoice->attachment_name, [
            'Cache-Control' => 'private, no-store', 'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    private function error(Request $request, string $key): JsonResponse
    {
        return response()->json(['message' => __('afd.messages.'.$key, [], $request->user()->locale ?: 'fr')], 422);
    }
}
