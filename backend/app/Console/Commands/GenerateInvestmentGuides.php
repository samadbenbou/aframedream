<?php

namespace App\Console\Commands;

use App\Models\InvestmentGuide;
use App\Services\Pdf\InvestmentGuideBuilder;
use App\Support\Locales;
use Illuminate\Console\Command;
use Throwable;

class GenerateInvestmentGuides extends Command
{
    protected $signature = 'guides:generate
        {--locale=* : Locales to generate (fr, ar, en, es). Default: all}
        {--if-missing : Only generate for locales without an active guide}
        {--guide-version= : Version label (default: YYYY.MM)}';

    protected $description = 'Generate the A4 Investment Guide PDF brochures from CMS content and register them as the active guides';

    public function handle(InvestmentGuideBuilder $builder): int
    {
        $locales = $this->option('locale') ?: Locales::ALL;
        $failed = false;
        foreach ($locales as $l) {
            if (! Locales::isValid($l)) {
                $this->error("Unknown locale: $l");
                $failed = true;

                continue;
            }
            if ($this->option('if-missing') && InvestmentGuide::query()->where('locale', $l)->where('is_active', true)->exists()) {
                $this->line("[$l] active guide already present — skipped");

                continue;
            }
            try {
                $start = microtime(true);
                $guide = $builder->generate($l, $this->option('guide-version') ?: null);
                $this->info(sprintf('[%s] %s v%s — %s KB (%.1fs)', $l, $guide->title, $guide->version, number_format($guide->size / 1024), microtime(true) - $start));
            } catch (Throwable $e) {
                report($e);
                $this->error("[$l] failed: ".$e->getMessage());
                $failed = true;
            }
        }

        return $failed ? self::FAILURE : self::SUCCESS;
    }
}
