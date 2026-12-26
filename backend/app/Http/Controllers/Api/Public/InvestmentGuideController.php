<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Http\Requests\Leads\GuideRequest;
use App\Models\InvestmentGuide;
use App\Services\GuideLinkService;
use App\Services\LeadIntakeService;
use App\Services\Pdf\InvestmentGuideBuilder;
use App\Support\InvestorRegion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class InvestmentGuideController extends Controller
{
    public function availability(): JsonResponse
    {
        $locales = InvestmentGuide::query()->where('is_active', true)->distinct()->pluck('locale')->values();

        return response()->json(['data' => ['available' => $locales->isNotEmpty(), 'locales' => $locales]]);
    }

    /** Lead capture → temporary personal download link. */
    public function request(GuideRequest $request, LeadIntakeService $intake, GuideLinkService $links): JsonResponse
    {
        $locale = $request->input('locale') ?: $request->attributes->get('locale', 'fr');

        if ($request->isSpam()) {
            return response()->json(['data' => [
                'reference' => 'LD-'.now()->format('Y').'-'.random_int(10000, 99999), 'download_url' => null, 'expires_at' => null,
                'max_downloads' => 0, 'guide' => null, 'emailed' => false, 'message' => __('afd.messages.guide_unavailable', [], $locale),
            ]], 201);
        }

        $window = (int) config('site.guide.duplicate_window_hours', 24) * 60;
        [$lead] = $intake->capture($request->validated() + ['source' => 'investment_guide', 'locale' => $locale], $request, $window);
        $result = $links->issue($lead, $locale, $request->boolean('send_email', true));

        $message = $result['url']
            ? __('afd.messages.guide_ready', [], $locale).($result['emailed'] ? ' '.__('afd.messages.guide_emailed', [], $locale) : '')
            : __('afd.messages.guide_unavailable', [], $locale);

        return response()->json(['data' => [
            'reference' => $lead->reference,
            'download_url' => $result['url'],
            'expires_at' => $result['download']?->expires_at?->toIso8601String(),
            'max_downloads' => (int) config('site.guide.max_downloads_per_link', 5),
            'guide' => $result['guide'] ? [
                'title' => $result['guide']->title,
                'locale' => $result['guide']->locale,
                'size' => (int) $result['guide']->size,
                'version' => $result['guide']->version,
            ] : null,
            'emailed' => $result['emailed'],
            'message' => $message,
        ]], 201);
    }

    /** Streams the private PDF for a valid, unexpired token. */
    public function download(Request $request, string $token, GuideLinkService $links, InvestmentGuideBuilder $builder): Response
    {
        $locale = $request->attributes->get('locale', 'fr');
        $download = $links->find($token);
        if (! $download) {
            return $this->fail($request, 404, __('afd.messages.guide_not_found', [], $locale), $locale);
        }
        $locale = $download->locale ?: $locale;
        if (! $links->isUsable($download)) {
            return $this->fail($request, 410, __('afd.messages.guide_expired', [], $locale), $locale);
        }

        // Serve the guide the link was issued for; if it was deactivated or replaced, serve the current active version.
        $disk = Storage::disk('local');
        $guide = $download->guide;
        if (! $guide || ! $guide->is_active || ! $disk->exists($guide->file_path)) {
            $guide = InvestmentGuide::resolveFor($download->locale);
        }
        if (! $guide || ! $disk->exists($guide->file_path)) {
            return $this->fail($request, 410, __('afd.messages.guide_expired', [], $locale), $locale);
        }

        // The country given in the form decides which questions the guide answers
        $region = InvestorRegion::ofCountry($download->lead?->country);
        $path = $builder->pathFor($guide, $region);

        DB::transaction(function () use ($download, $guide) {
            $download->forceFill([
                'download_count' => $download->download_count + 1,
                'first_downloaded_at' => $download->first_downloaded_at ?? now(),
                'last_downloaded_at' => now(),
            ])->save();
            $guide->increment('download_count');
        });

        $name = 'A-FRAME-DREAM_Investment-Guide_'.strtoupper($guide->locale).($path === $guide->file_path ? '' : '_'.ucfirst($region)).'_v'.preg_replace('/[^0-9A-Za-z.\-]/', '', (string) $guide->version).'.pdf';

        return $disk->download($path, $name, [
            'Content-Type' => 'application/pdf',
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Robots-Tag' => 'noindex, nofollow',
        ]);
    }

    private function fail(Request $request, int $status, string $message, string $locale): Response
    {
        if ($request->expectsJson()) {
            return response()->json(['message' => $message], $status);
        }
        // Browser navigation: send the visitor back to the localized guide page to request a new link.
        $segment = config('site.routes.guide.'.$locale, 'investment-guide');

        return redirect()->away(rtrim((string) config('site.frontend_url'), '/').'/'.$locale.'/'.$segment.'?link='.($status === 410 ? 'expired' : 'invalid'));
    }
}
