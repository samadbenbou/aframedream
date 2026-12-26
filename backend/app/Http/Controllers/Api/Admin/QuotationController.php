<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Erp\DocumentRequest;
use App\Http\Resources\Erp\InvoiceResource;
use App\Http\Resources\Erp\QuotationResource;
use App\Mail\DocumentMail;
use App\Models\EmailPreference;
use App\Models\Quotation;
use App\Services\DocumentService;
use App\Services\Pdf\DocumentPdfService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;

class QuotationController extends Controller
{
    public function __construct(private DocumentService $documents, private DocumentPdfService $pdf) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $q = Quotation::query()->with(['client', 'clientProject', 'creator']);
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('number', 'like', $like)->orWhere('subject', 'like', $like)
                ->orWhereHas('client', fn ($c) => $c->where('name', 'like', $like)->orWhere('company_name', 'like', $like)));
        }
        if ($status = $request->query('status')) {
            $q->whereIn('status', (array) $status);
        }
        foreach (['client_id', 'client_project_id', 'lead_id'] as $f) {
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

        return QuotationResource::collection($q->paginate(min(100, max(5, (int) $request->query('per_page', 25))))->withQueryString());
    }

    public function show(Quotation $quotation): QuotationResource
    {
        return new QuotationResource($quotation->load(['items', 'client', 'clientProject', 'creator', 'invoices']));
    }

    public function store(DocumentRequest $request): JsonResponse
    {
        $quotation = $this->documents->saveQuotation(null, $request->validated(), $request->user());

        return (new QuotationResource($quotation))->response()->setStatusCode(201);
    }

    public function update(DocumentRequest $request, Quotation $quotation): QuotationResource|JsonResponse
    {
        if (! in_array($quotation->status, DocumentService::EDITABLE_QUOTATION, true)) {
            return $this->locked($request, $quotation);
        }

        return new QuotationResource($this->documents->saveQuotation($quotation, $request->validated(), $request->user()));
    }

    public function destroy(Request $request, Quotation $quotation): \Symfony\Component\HttpFoundation\Response
    {
        if ($quotation->status === 'converted') {
            return $this->locked($request, $quotation);
        }
        $quotation->delete();

        return response()->noContent();
    }

    public function status(Request $request, Quotation $quotation): QuotationResource|JsonResponse
    {
        $data = $request->validate(['status' => ['required', Rule::in(['draft', 'sent', 'accepted', 'rejected', 'expired'])]]);
        if ($quotation->status === 'converted') {
            return $this->locked($request, $quotation);
        }
        $quotation->status = $data['status'];
        if ($data['status'] === 'sent' && ! $quotation->sent_at) {
            $quotation->sent_at = now();
        }
        $quotation->accepted_at = $data['status'] === 'accepted' ? ($quotation->accepted_at ?? now()) : null;
        $quotation->save();

        return new QuotationResource($quotation->load(['items', 'client', 'clientProject', 'creator', 'invoices']));
    }

    public function duplicate(Request $request, Quotation $quotation): JsonResponse
    {
        $copy = $this->documents->duplicateQuotation($quotation, $request->user());

        return (new QuotationResource($copy))->response()->setStatusCode(201);
    }

    public function convert(Request $request, Quotation $quotation): JsonResponse
    {
        if ($quotation->status === 'converted' || $quotation->invoices()->exists()) {
            return response()->json(['message' => __('afd.messages.quotation_already_converted', [], $request->user()->locale)], 422);
        }
        if (in_array($quotation->status, ['rejected', 'expired'], true)) {
            return $this->locked($request, $quotation);
        }
        $invoice = $this->documents->convertToInvoice($quotation, $request->user());

        return (new InvoiceResource($invoice))->response()->setStatusCode(201);
    }

    public function send(Request $request, Quotation $quotation): JsonResponse
    {
        $data = $request->validate(['email' => ['nullable', 'email'], 'message' => ['nullable', 'string', 'max:3000']]);
        $quotation->loadMissing(['client', 'items']);
        $to = $data['email'] ?? $quotation->client?->email;
        if (! $to) {
            return response()->json(['message' => __('afd.messages.no_email', [], $request->user()->locale)], 422);
        }
        if (EmailPreference::refuses($to)) {
            return response()->json(['message' => __('afd.messages.email_refused', [], $request->user()->locale)], 422);
        }
        Mail::to($to)->send(new DocumentMail($quotation, $data['message'] ?? null));
        $quotation->forceFill([
            'status' => $quotation->status === 'draft' ? 'sent' : $quotation->status,
            'sent_at' => now(),
        ])->save();

        return response()->json(['data' => ['message' => __('afd.messages.document_sent', [], $request->user()->locale), 'status' => $quotation->status]]);
    }

    public function pdf(Request $request, Quotation $quotation): Response
    {
        $disposition = $request->boolean('download') ? 'attachment' : 'inline';

        return response($this->pdf->render($quotation), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => $disposition.'; filename="'.$this->pdf->filename($quotation).'"',
            'Cache-Control' => 'private, no-store',
        ]);
    }

    public function print(Quotation $quotation): Response
    {
        return response($this->pdf->printHtml($quotation), 200, ['Content-Type' => 'text/html; charset=UTF-8', 'Cache-Control' => 'private, no-store']);
    }

    private function locked(Request $request, Quotation $quotation): JsonResponse
    {
        $l = $request->user()->locale ?: 'fr';

        return response()->json(['message' => __('afd.messages.quotation_locked', ['status' => __('afd.quotation_statuses.'.$quotation->status, [], $l)], $l)], 422);
    }
}
