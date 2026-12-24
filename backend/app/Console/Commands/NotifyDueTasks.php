<?php

namespace App\Console\Commands;

use App\Services\PlanningNotifier;
use Illuminate\Console\Command;

class NotifyDueTasks extends Command
{
    protected $signature = 'tasks:notify-due';

    protected $description = 'Tell staff which of their tasks have to be finished today';

    public function handle(PlanningNotifier $notifier): int
    {
        $this->info($notifier->dueToday().' task(s) announced.');

        return self::SUCCESS;
    }
}
