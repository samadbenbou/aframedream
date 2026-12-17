<?php

namespace App\Console\Commands;

use App\Models\GuideDownload;
use Illuminate\Console\Command;

class PruneGuideLinks extends Command
{
    protected $signature = 'guides:prune-links {--days=180 : Delete unused expired links older than this many days}';

    protected $description = 'Remove old expired investment-guide links that were never used (statistics of used links are kept)';

    public function handle(): int
    {
        $count = GuideDownload::query()->where('download_count', 0)->where('expires_at', '<', now()->subDays((int) $this->option('days')))->delete();
        $this->info("$count link(s) pruned.");

        return self::SUCCESS;
    }
}
