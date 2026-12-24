<?php

use Illuminate\Support\Facades\Schedule;

/*
 * Scheduled tasks — run `php artisan schedule:work` (dev) or a cron entry
 * `* * * * * cd /path/to/backend && php artisan schedule:run >> /dev/null 2>&1` (production).
 */
Schedule::command('invoices:mark-overdue')->dailyAt('01:10')->withoutOverlapping();
Schedule::command('tasks:notify-due')->dailyAt('06:30')->withoutOverlapping();
Schedule::command('guides:prune-links')->weeklyOn(1, '02:20')->withoutOverlapping();
