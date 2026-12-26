<?php

namespace App\Support\Cms;

use App\Models\Setting;

/** The company's contact details, as printed in the investment guide and in e-mails. */
final class ContactDetails
{
    private const NETWORKS = ['instagram' => 'Instagram', 'tiktok' => 'TikTok', 'youtube' => 'YouTube', 'facebook' => 'Facebook', 'linkedin' => 'LinkedIn'];

    /** @return array{email: string, phone: string, whatsapp: string, address: string, handle: string, website: string, website_url: string, social: array<string, string>} */
    public static function for(string $locale): array
    {
        $url = (string) config('site.frontend_url', config('app.url'));

        return [
            'email' => Setting::get('contact.email', 'contact@aframedream.ma'),
            'phone' => Setting::get('contact.phone_display', '+212 627-204690'),
            'whatsapp' => Setting::get('contact.whatsapp', '212627204690'),
            'address' => Setting::get('contact.address', 'Gueliz, Marrakech 40000, Morocco', $locale),
            'handle' => Setting::get('social.handle', '@aframedreamma'),
            'website' => preg_replace('#^https?://#', '', $url),
            'website_url' => $url,
            'social' => self::socialLinks(),
        ];
    }

    /** @return array<string, string> Address of each network that is filled in, by name. */
    public static function socialLinks(): array
    {
        $links = [];
        foreach (self::NETWORKS as $key => $name) {
            if ($url = Setting::get('social.'.$key)) {
                $links[$name] = $url;
            }
        }

        return $links;
    }
}
