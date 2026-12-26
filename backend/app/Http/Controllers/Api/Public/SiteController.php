<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Resources\Public\ServiceSummaryResource;
use App\Models\CollectionItem;
use App\Models\Service;
use App\Models\Setting;
use App\Services\BookingService;
use App\Services\PlanningNotifier;
use App\Support\Cms\CmsCache;
use App\Support\Cms\ImageUrl;
use App\Support\Cms\PublicResponse;
use App\Support\Locales;
use App\Support\MailStatus;
use Illuminate\Http\Request;

class SiteController extends PublicController
{
    public function show(Request $request, PlanningNotifier $planning)
    {
        $planning->remindEveryone(); // the hosting plan has no frequent scheduled task: visits keep reminders going
        $locale = $this->locale($request);
        $preview = $this->preview($request);

        $build = fn () => $this->payload($request, $locale, $preview);
        $payload = $preview ? $build() : CmsCache::remember("site:$locale", $build);
        $payload['forms']['guide_by_email'] = MailStatus::canSend(); // a server setting: it changes without a CMS edit

        return PublicResponse::json(['data' => $payload], $preview);
    }

    private function payload(Request $request, string $locale, bool $preview): array
    {
        $s = fn (string $key, mixed $default = null) => Setting::get($key, $default);
        $tr = fn (string $key, mixed $default = null) => Setting::get($key, $default, $locale);

        $services = Service::query()
            ->when(! $preview, fn ($q) => $q->publishedIn($locale))
            ->orderBy('sort_order')->orderBy('id')->get();

        $whatsapp = preg_replace('/\D+/', '', (string) $s('contact.whatsapp', '212627204690'));
        $address = $tr('contact.address', 'Gueliz, Marrakech 40000, Morocco');

        return [
            'locale' => $locale,
            'locales' => Locales::ALL,
            'dir' => Locales::isRtl($locale) ? 'rtl' : 'ltr',
            'company' => [
                'name' => $s('company.name', config('site.name')),
                'tagline' => $tr('company.tagline'),
                'description' => $tr('company.description'),
            ],
            'contact' => [
                'email' => $s('contact.email', 'contact@aframedream.ma'),
                'phone' => $s('contact.phone', '+212627204690'),
                'phone_display' => $s('contact.phone_display', '+212 627-204690'),
                'whatsapp' => $whatsapp,
                'whatsapp_url' => 'https://wa.me/'.$whatsapp,
                'address' => $address,
                'map_url' => $s('contact.map_url') ?: 'https://www.google.com/maps/search/?api=1&query='.rawurlencode('Gueliz, Marrakech 40000, Morocco'),
                'opening_hours' => $tr('contact.opening_hours'),
                'booking_url' => $s('contact.booking_url') ?: null,
                'booking_open' => BookingService::isOpen(),
            ],
            'social' => [
                'handle' => $s('social.handle', '@aframedreamma'),
                'instagram' => $s('social.instagram') ?: null,
                'youtube' => $s('social.youtube') ?: null,
                'facebook' => $s('social.facebook') ?: null,
                'tiktok' => $s('social.tiktok') ?: null,
                'linkedin' => $s('social.linkedin') ?: null,
            ],
            'navigation' => [
                'services' => ServiceSummaryResource::collection($services)->resolve($request),
            ],
            'forms' => [
                'budget_options' => $this->options('budget_options', $locale),
                'contact_budget_options' => $this->options('contact_budget_options', $locale),
                'investment_interests' => $this->options('investment_interests', $locale),
                'privacy_version' => (string) $s('privacy.version', '2026-12-26'),
            ],
            'seo' => [
                'default_title' => $tr('seo.default_title', 'A-FRAME DREAM'),
                'default_description' => $tr('seo.default_description', ''),
                'og_image' => ImageUrl::make($s('seo.og_image')),
            ],
            'notice' => filled($tr('notice.title')) ? [
                'title' => $tr('notice.title'),
                'text' => $tr('notice.text'),
                'button' => $tr('notice.button'),
                'target' => $s('notice.target') ?: 'guide',
            ] : null,
            'realtime' => $this->realtime(),
            'routes' => config('site.routes'),
        ];
    }

    /** Form options from a collection: [{value, label}] */
    private function options(string $group, string $locale): array
    {
        return CollectionItem::query()->where('group', $group)->where('is_active', true)
            ->orderBy('sort_order')->orderBy('id')->get()
            ->map(fn (CollectionItem $item) => [
                'value' => (string) ($item->data['value'] ?? $item->id),
                'label' => (string) $item->tr('title', $locale, true),
            ])
            ->filter(fn ($o) => $o['label'] !== '')
            ->values()->all();
    }

    /** Public Reverb connection parameters (the app key is public by design; the secret never leaves the server). */
    private function realtime(): array
    {
        $enabled = config('broadcasting.default') === 'reverb' && filled(config('broadcasting.connections.reverb.key'));
        $options = config('broadcasting.connections.reverb.options', []);

        return [
            'enabled' => $enabled,
            'key' => $enabled ? config('broadcasting.connections.reverb.key') : null,
            'host' => $enabled ? ($options['host'] ?? null) : null,
            'port' => $enabled && isset($options['port']) ? (int) $options['port'] : null,
            'scheme' => $enabled ? ($options['scheme'] ?? 'https') : null,
        ];
    }
}
