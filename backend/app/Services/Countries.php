<?php

namespace App\Services;

use Locale;

/** ISO 3166-1 alpha-2 country list with names localized through PHP intl. */
final class Countries
{
    public const CODES = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW';

    public static function codes(): array
    {
        return explode(' ', self::CODES);
    }

    public static function name(?string $code, string $locale = 'fr'): ?string
    {
        if (! $code) {
            return null;
        }
        $name = Locale::getDisplayRegion('-'.$code, $locale);

        return $name && $name !== $code ? $name : $code;
    }

    public static function list(string $locale = 'fr'): array
    {
        $list = array_map(fn ($c) => ['code' => $c, 'name' => self::name($c, $locale)], self::codes());
        $collator = new \Collator($locale);
        usort($list, fn ($a, $b) => $collator->compare($a['name'], $b['name']));

        return $list;
    }
}
