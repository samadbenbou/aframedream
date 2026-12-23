<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

/** Safe to run on every start: an existing site is left alone, so nothing deleted in /admin comes back. */
class InstallStarterContent extends Command
{
    protected $signature = 'app:install';

    protected $description = 'Create the starter content and the first administrator when the database is empty';

    public function handle(): int
    {
        if (User::query()->exists()) {
            $this->info('Already installed, nothing to do.');

            return self::SUCCESS;
        }

        return $this->call('db:seed', ['--force' => true]);
    }
}
