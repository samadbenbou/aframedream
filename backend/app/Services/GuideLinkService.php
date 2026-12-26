<?php

namespace App\Services;

use App\Mail\GuideLinkMail;
use App\Models\EmailPreference;
use App\Models\GuideDownload;
use App\Models\InvestmentGuide;
use App\Models\Lead;
use App\Support\MailStatus;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Throwable;

/**
 * Issues personal, temporary download links for the investment guide.
 * Only the SHA-256 hash of the token is stored; the PDF stays on the private disk.
 */
class GuideLinkService
{
    /**
     * @return array{download: ?GuideDownload, url: ?string, guide: ?InvestmentGuide, emailed: bool}
     */
    public function issue(Lead $lead, string $locale, bool $sendEmail = false): array
    {
        $guide = InvestmentGuide::resolveFor($locale);
        if (! $guide) {
            return ['download' => null, 'url' => null, 'guide' => null, 'emailed' => false];
        }

        $token = Str::random(48);
        $download = GuideDownload::create([
            'lead_id' => $lead->id,
            'investment_guide_id' => $guide->id,
            'token_hash' => self::hash($token),
            'locale' => $guide->locale,
            'expires_at' => now()->addMinutes((int) config('site.guide.link_ttl_minutes', 1440)),
        ]);
        $url = route('guide.download', ['token' => $token]);

        $emailed = false;
        if ($sendEmail && MailStatus::canSend() && ! EmailPreference::refuses($lead->email)) {
            try {
                Mail::to($lead->email, $lead->full_name)->send((new GuideLinkMail($lead, $download, $url))->locale($locale));
                $download->forceFill(['emailed' => true])->save();
                $emailed = true;
            } catch (Throwable $e) {
                report($e);
            }
        }

        return ['download' => $download, 'url' => $url, 'guide' => $guide, 'emailed' => $emailed];
    }

    public static function hash(string $token): string
    {
        return hash('sha256', $token);
    }

    public function find(string $token): ?GuideDownload
    {
        return GuideDownload::query()->where('token_hash', self::hash($token))->first();
    }

    public function isUsable(GuideDownload $download): bool
    {
        return $download->expires_at->isFuture()
            && $download->download_count < (int) config('site.guide.max_downloads_per_link', 5);
    }
}
