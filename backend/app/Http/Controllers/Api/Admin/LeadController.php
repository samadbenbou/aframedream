<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Crm\LeadRequest;
use App\Http\Resources\Crm\ClientResource;
use App\Http\Resources\Crm\LeadActivityResource;
use App\Http\Resources\Crm\LeadResource;
use App\Models\Client;
use App\Models\Lead;
use App\Models\User;
use App\Services\LeadExporter;
use App\Services\LeadQuery;
use App\Services\Sanitizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LeadController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $perPage = min(100, max(5, (int) $request->query('per_page', 25)));

        return LeadResource::collection(LeadQuery::filtered($request)->with(['service', 'assignee'])->paginate($perPage)->withQueryString());
    }

    public function export(Request $request, LeadExporter $exporter): StreamedResponse
    {
        return $exporter->stream(LeadQuery::filtered($request), $request->user()->locale ?: 'fr');
    }

    public function show(Lead $lead): LeadResource
    {
        return new LeadResource($lead->load([
            'service', 'assignee', 'activities.user', 'guideDownloads.guide', 'quotations.client',
            'conversations' => fn ($q) => $q->with(['latestMessage.user', 'assignee']),
        ]));
    }

    public function store(LeadRequest $request): JsonResponse
    {
        $data = $this->clean($request->validated());
        $lead = DB::transaction(function () use ($data, $request) {
            $lead = Lead::create($data + [
                'source' => 'manual', 'type' => 'client', 'status' => 'new', 'locale' => 'fr',
            ]);
            $lead->activities()->create(['type' => 'system', 'user_id' => $request->user()->id, 'body' => 'Lead created manually.', 'occurred_at' => now()]);

            return $lead;
        });

        return (new LeadResource($lead->load(['service', 'assignee'])))->response()->setStatusCode(201);
    }

    public function update(LeadRequest $request, Lead $lead): LeadResource
    {
        $data = $this->clean($request->validated());
        $user = $request->user();

        DB::transaction(function () use ($lead, $data, $user) {
            $oldStatus = $lead->status;
            $oldAssignee = $lead->assigned_to;
            $lead->fill($data);
            if ($lead->isDirty('status') && in_array($lead->status, ['contacted', 'qualified', 'proposal', 'negotiation'], true) && ! $lead->last_contacted_at) {
                $lead->last_contacted_at = now();
            }
            $lead->save();

            if ($lead->wasChanged('status')) {
                $lead->activities()->create([
                    'type' => 'status_change', 'user_id' => $user->id, 'occurred_at' => now(),
                    'body' => $oldStatus.' → '.$lead->status, 'data' => ['from' => $oldStatus, 'to' => $lead->status],
                ]);
            }
            if ($lead->wasChanged('assigned_to')) {
                $names = User::query()->whereIn('id', array_filter([$oldAssignee, $lead->assigned_to]))->pluck('name', 'id');
                $lead->activities()->create([
                    'type' => 'assignment', 'user_id' => $user->id, 'occurred_at' => now(),
                    'body' => ($names[$oldAssignee] ?? '—').' → '.($names[$lead->assigned_to] ?? '—'),
                    'data' => ['from' => $oldAssignee, 'to' => $lead->assigned_to],
                ]);
            }
        });

        return new LeadResource($lead->fresh(['service', 'assignee', 'activities.user']));
    }

    public function destroy(Lead $lead): Response
    {
        $lead->delete();

        return response()->noContent();
    }

    public function addActivity(Request $request, Lead $lead): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', Rule::in(['note', 'call', 'email', 'meeting', 'whatsapp'])],
            'body' => ['required', 'string', 'max:5000'],
            'occurred_at' => ['nullable', 'date'],
        ]);
        $activity = $lead->activities()->create([
            'type' => $data['type'],
            'body' => Sanitizer::text($data['body'], 5000, true),
            'user_id' => $request->user()->id,
            'occurred_at' => $data['occurred_at'] ?? now(),
        ]);
        if ($data['type'] !== 'note') {
            $lead->forceFill(['last_contacted_at' => now()])->save();
        }

        return (new LeadActivityResource($activity->load('user')))->response()->setStatusCode(201);
    }

    /** Convert a lead into a client (re-using an existing client with the same e-mail). */
    public function convert(Request $request, Lead $lead): JsonResponse
    {
        $data = $request->validate([
            'type' => ['nullable', Rule::in(['individual', 'company'])],
            'company_name' => ['nullable', 'string', 'max:190'],
            'address' => ['nullable', 'string', 'max:1000'],
            'ice' => ['nullable', 'string', 'max:30'],
            'tax_id' => ['nullable', 'string', 'max:40'],
        ]);

        [$client, $created] = DB::transaction(function () use ($lead, $data, $request) {
            $client = $lead->client_id ? Client::find($lead->client_id) : null;
            $client ??= Client::query()->where('email', $lead->email)->first();
            $created = false;
            if (! $client) {
                $client = Client::create([
                    'type' => $data['type'] ?? (! empty($data['company_name']) ? 'company' : 'individual'),
                    'name' => $lead->full_name,
                    'company_name' => $data['company_name'] ?? null,
                    'email' => $lead->email,
                    'phone' => $lead->phone,
                    'country' => $lead->country,
                    'city' => $lead->city,
                    'address' => $data['address'] ?? null,
                    'ice' => $data['ice'] ?? null,
                    'tax_id' => $data['tax_id'] ?? null,
                    'locale' => $lead->locale,
                    'source_lead_id' => $lead->id,
                    'created_by' => $request->user()->id,
                ]);
                $created = true;
            }
            $lead->forceFill(['client_id' => $client->id])->save();
            $lead->activities()->create([
                'type' => 'system', 'user_id' => $request->user()->id, 'occurred_at' => now(),
                'body' => ($created ? 'Converted to new client ' : 'Linked to existing client ').$client->reference.'.',
                'data' => ['client_id' => $client->id],
            ]);

            return [$client, $created];
        });

        return (new ClientResource($client))->response()->setStatusCode($created ? 201 : 200);
    }

    private function clean(array $data): array
    {
        foreach (['full_name', 'city', 'project_location', 'budget_range', 'investment_interest'] as $f) {
            if (array_key_exists($f, $data)) {
                $data[$f] = Sanitizer::text($data[$f], 255);
            }
        }
        if (array_key_exists('message', $data)) {
            $data['message'] = Sanitizer::text($data['message'], 5000, true);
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
