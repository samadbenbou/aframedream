<?php

namespace App\Support\Cms;

/**
 * Whitelist of editable settings: key => [group, translatable, public, validation rule for a scalar value].
 * Translatable settings store {"fr": "...", "ar": "...", "en": "...", "es": "..."}.
 * Default values are seeded by database/seeders/SettingsSeeder.php (content/settings.php).
 */
final class SettingKeys
{
    public static function definitions(): array
    {
        $str = 'nullable|string|max:255';
        $text = 'nullable|string|max:5000';
        $url = 'nullable|url:http,https|max:500';

        return [
            // Contact
            'contact.email' => ['contact', false, true, 'nullable|email|max:255'],
            'contact.phone' => ['contact', false, true, 'nullable|string|max:40'],
            'contact.phone_display' => ['contact', false, true, 'nullable|string|max:40'],
            'contact.whatsapp' => ['contact', false, true, 'nullable|regex:/^[0-9]{6,20}$/'],
            'contact.address' => ['contact', true, true, $str],
            'contact.map_url' => ['contact', false, true, $url],
            'contact.opening_hours' => ['contact', true, true, $str],
            'contact.booking_url' => ['contact', false, true, $url], // online scheduling page (e.g. Calendly)
            // Social
            'social.handle' => ['social', false, true, 'nullable|string|max:60'],
            'social.instagram' => ['social', false, true, $url],
            'social.youtube' => ['social', false, true, $url],
            'social.facebook' => ['social', false, true, $url],
            'social.tiktok' => ['social', false, true, $url],
            'social.linkedin' => ['social', false, true, $url],
            // Announcement above the website header; no title in any language = not shown
            'notice.title' => ['notice', true, true, 'nullable|string|max:60'],
            'notice.text' => ['notice', true, true, 'nullable|string|max:140'],
            'notice.button' => ['notice', true, true, 'nullable|string|max:20'],
            'notice.target' => ['notice', false, true, 'nullable|in:guide,meeting,investment,quote,services,projects,blog,contact'],
            // Company & legal (used on quotations / invoices)
            'company.name' => ['company', false, true, $str],
            'company.tagline' => ['company', true, true, $str],
            'company.description' => ['company', true, true, $text],
            'company.legal_name' => ['company', false, false, $str],
            'company.legal_form' => ['company', false, false, $str],
            'company.capital' => ['company', false, false, $str],
            'company.ice' => ['company', false, false, 'nullable|string|max:30'],
            'company.rc' => ['company', false, false, 'nullable|string|max:40'],
            'company.if' => ['company', false, false, 'nullable|string|max:40'],
            'company.patente' => ['company', false, false, 'nullable|string|max:40'],
            'company.cnss' => ['company', false, false, 'nullable|string|max:40'],
            'company.address' => ['company', false, false, $str],
            'company.bank_name' => ['company', false, false, $str],
            'company.bank_rib' => ['company', false, false, 'nullable|string|max:60'],
            'company.bank_swift' => ['company', false, false, 'nullable|string|max:20'],
            // Documents (ERP)
            'documents.currency' => ['documents', false, false, 'nullable|in:MAD,EUR,USD'],
            'documents.tax_rate' => ['documents', false, false, 'nullable|numeric|min:0|max:100'],
            'documents.quote_validity_days' => ['documents', false, false, 'nullable|integer|min:1|max:365'],
            'documents.payment_terms_days' => ['documents', false, false, 'nullable|integer|min:0|max:365'],
            'documents.quote_terms' => ['documents', true, false, $text],
            'documents.invoice_terms' => ['documents', true, false, $text],
            'documents.footer_note' => ['documents', true, false, $text],
            'referrals.reward' => ['documents', false, false, 'nullable|numeric|min:0|max:9999999'], // owed to a client whose recommendation is won
            // Privacy & SEO
            'privacy.version' => ['general', false, true, 'nullable|string|max:20'],
            'seo.default_title' => ['seo', true, true, $str],
            'seo.default_description' => ['seo', true, true, 'nullable|string|max:400'],
            'seo.og_image' => ['seo', false, true, 'nullable|string|max:500'],
        ];
    }

    public static function has(string $key): bool
    {
        return array_key_exists($key, self::definitions());
    }
}
