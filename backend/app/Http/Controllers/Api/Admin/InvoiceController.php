<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Erp\DocumentRequest;
use App\Http\Resources\Erp\InvoiceResource;
use App\Mail\DocumentMail;
use App\Models\EmailPreference;
use App\Models\Invoice;
use App\Services\DocumentService;
use App\Services\Pdf\DocumentPdfService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;

class InvoiceController extends Controller
{
    private const RELATIONS = ['items', 'client', 'clientProject', 'creator', 'payments.recorder', 'quotation'];

    public function __construct(private DocumentService $documents, private DocumentPdfService $pdf) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $q = Invoice::query()->with(['client', 'clientProject', 'quotation', 'creator']);
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('number', 'like', $like)->orWhere('subject', 'like', $like)
                ->orWhereHas('client', fn ($c) => $c->where('name', 'like', $like)->orWhere('company_name', 'like', $like)));
        }
        if ($status = $request->query('status')) {
            $status === 'open' ? $q->whereIn('status', ['issued', 'partially_paid', 'overdue']) : $q->whereIn('status', (array) $status);
        }
        foreach (['client_id', 'client_project_id', 'quotation_id'] as $f) {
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
        $q->orderByDesc('issue_date')->orderByDesc('id');

        return InvoiceResource::collection($q->paginate(min(100, max(5, (int) $request->query('per_page', 25))))->withQueryString());
    }

    public function show(Invoice $invoice): InvoiceResource
    {
        return new InvoiceResource($invoice->load(self::RELATIONS));
    }

    public function store(DocumentRequest $request): JsonResponse
    {
        $invoice = $this->documents->saveInvoice(null, $request->validated(), $request->user());

        return (new InvoiceResource($invoice))->response()->setStatusCode(201);
    }

    public function update(DocumentRequest $request, Invoice $invoice): InvoiceResource|JsonResponse
    {
        if ($invoice->status !== 'draft') {
            return $this->error($request, 'invoice_locked');
        }

        return new InvoiceResource($this->documents->saveInvoice($invoice, $request->validated(), $request->user()));
    }

    public function destroy(Request $request, Invoice $invoice): \Symfony\Component\HttpFoundation\Response
    {
        if ($invoice->status !== 'draft') {
            return $this->error($request, 'invoice_locked'); // issued invoices are legal records: cancel instead
        }
        $invoice->delete();

        return response()->noContent();
    }

    /** Assign the definitive sequential number and lock the invoice. */
    public function issue(Request $request, Invoice $invoice): InvoiceResource|JsonResponse
    {
        if ($invoice->status !== 'draft' || ! $invoice->items()->exists()) {
            return $this->error($request, 'invoice_not_issuable');
        }

        return new InvoiceResource($this->documents->issueInvoice($invoice)->load(self::RELATIONS));
    }

    public function cancel(Request $request, Invoice $invoice): InvoiceResource|JsonResponse
    {
        if ($invoice->payments()->exists()) {
            return $this->error($request, 'invoice_has_payments');
        }
        if ($invoice->status === 'draft') {
            $invoice->delete();

            return response()->json(['data' => ['ok' => true, 'deleted' => true]]);
        }
        $invoice->forceFill(['status' => 'cancelled'])->save();

        return new InvoiceResource($invoice->load(self::RELATIONS));
    }

    public function send(Request $request, Invoice $invoice): JsonResponse
    {
        $data = $request->validate(['email' => ['nullable', 'email'], 'message' => ['nullable', 'string', 'max:3000']]);
        if ($invoice->status === 'draft') {
            return $this->error($request, 'invoice_not_issuable');
        }
        $invoice->loadMissing(['client', 'items', 'payments']);
        $to = $data['email'] ?? $invoice->client?->email;
        if (! $to) {
            return $this->error($request, 'no_email');
        }
        if (EmailPreference::refuses($to)) {
            return $this->error($request, 'email_refused');
        }
        Mail::to($to)->send(new DocumentMail($invoice, $data['message'] ?? null));

        return response()->json(['data' => ['message' => __('afd.messages.document_sent', [], $request->user()->locale)]]);
    }

    public function pdf(Request $request, Invoice $invoice): Response
    {
        $invoice->loadMissing(['payments', 'quotation']);
        $disposition = $request->boolean('download') ? 'attachment' : 'inline';

        return response($this->pdf->render($invoice), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => $disposition.'; filename="'.$this->pdf->filename($invoice).'"',
            'Cache-Control' => 'private, no-store',
        ]);
    }

    public function print(Invoice $invoice): Response
    {
        $invoice->loadMissing(['payments', 'quotation']);

        return response($this->pdf->printHtml($invoice), 200, ['Content-Type' => 'text/html; charset=UTF-8', 'Cache-Control' => 'private, no-store']);
    }

    private function error(Request $request, string $key): JsonResponse
    {
        return response()->json(['message' => __('afd.messages.'.$key, [], $request->user()->locale ?: 'fr')], 422);
    }
}
