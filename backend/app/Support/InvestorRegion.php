<?php

namespace App\Support;

/** Where an investor lives decides which questions their investment guide answers, whatever the language. */
final class InvestorRegion
{
    public const ALL = ['gulf', 'europe', 'america', 'morocco'];

    private const COUNTRIES = [
        'gulf' => ['AE', 'SA', 'QA', 'KW', 'BH', 'OM'],
        'europe' => [
            'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT',
            'RO', 'SK', 'SI', 'ES', 'SE', 'GB', 'CH', 'NO', 'IS', 'LI', 'MC', 'AD', 'SM',
        ],
        'america' => ['US', 'CA'],
        'morocco' => ['MA'],
    ];

    /** Null for the other countries: they get the general guide. */
    public static function ofCountry(?string $country): ?string
    {
        foreach (self::COUNTRIES as $region => $countries) {
            if (in_array(strtoupper((string) $country), $countries, true)) {
                return $region;
            }
        }

        return null;
    }

    /** The context of the region's questions in the CMS. */
    public static function faqContext(string $region): string
    {
        return 'investment_'.$region;
    }
}
