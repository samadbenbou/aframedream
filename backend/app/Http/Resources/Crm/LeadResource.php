<?php

namespace App\Http\Resources\Crm;

use App\Http\Resources\Chat\ConversationResource;
use App\Http\Resources\Erp\QuotationSummaryResource;
use App\Models\Lead;
use App\Services\OptionLabels;
use App\Services\ReferralService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Lead */
class LeadResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $ui = $request->user()?->locale ?? 'fr';
        $groups = $this->type === 'investor' ? ['budget_options', 'contact_budget_options'] : ['contact_budget_options', 'budget_options'];

        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'type' => $this->type,
            'source' => $this->source,
            'status' => $this->status,
            'full_name' => $this->full_name,
            'email' => $this->email,
            'phone' => $this->phone,
            'country' => $this->country,
            'city' => $this->city,
            'locale' => $this->locale,
            'service' => $this->whenLoaded('service', fn () => $this->service ? ['id' => $this->service->id, 'title' => $this->service->tr('title', $ui, true)] : null),
            'project_location' => $this->project_location,
            'budget_range' => $this->budget_range,
            'budget_label' => OptionLabels::label($this->budget_range, $ui, $groups),
            'investment_interest' => $this->investment_interest,
            'investment_interest_label' => OptionLabels::label($this->investment_interest, $ui, ['investment_interests']),
            'message' => $this->message,
            'preferred_meeting_at' => $this->preferred_meeting_at?->toIso8601String(),
            'assigned_to' => $this->whenLoaded('assignee', fn () => $this->assignee ? ['id' => $this->assignee->id, 'name' => $this->assignee->name] : null),
            'client_id' => $this->client_id,
            'consent_at' => $this->consent_at?->toIso8601String(),
            'privacy_version' => $this->privacy_version,
            'page_url' => $this->page_url,
            'utm' => $this->utm,
            'meta' => $this->meta,
            'code' => $this->when($this->relationLoaded('activities'), fn () => ReferralService::describe($this->meta['code'] ?? null)),
            'last_contacted_at' => $this->last_contacted_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'activities' => LeadActivityResource::collection($this->whenLoaded('activities')),
            'guide_downloads' => GuideDownloadResource::collection($this->whenLoaded('guideDownloads')),
            'quotations' => QuotationSummaryResource::collection($this->whenLoaded('quotations')),
            'conversations' => ConversationResource::collection($this->whenLoaded('conversations')),
        ];
    }
}
