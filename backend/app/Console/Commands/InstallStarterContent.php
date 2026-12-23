<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Database\Migrations\Migrator;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/** Safe to run on every start: an existing site is left alone, so nothing deleted in /admin comes back. */
class InstallStarterContent extends Command
{
    private const LOCK = 'aframedream-install';

    protected $signature = 'app:install {--migrate : Update the database first, and create the guides after a new installation}';

    protected $description = 'Create the starter content and the first administrator when the database is empty';

    public function handle(Migrator $migrator): int
    {
        if (! $this->option('migrate')) {
            return $this->install();
        }
        if ($this->upToDate($migrator)) {
            return self::SUCCESS;
        }

        // Several copies of the site can start together: one does the work and the others wait for it.
        if (! DB::scalar('select get_lock(?, 240)', [self::LOCK])) {
            throw new RuntimeException('Another copy of the site is still preparing the database.');
        }
        try {
            if ($this->upToDate($migrator)) {
                return self::SUCCESS;
            }
            $this->call('migrate', ['--force' => true]);
            $new = ! User::query()->exists();

            return $this->install() ?: ($new ? $this->call('guides:generate', ['--if-missing' => true]) : self::SUCCESS);
        } finally {
            DB::select('select release_lock(?)', [self::LOCK]);
        }
    }

    private function upToDate(Migrator $migrator): bool
    {
        return $migrator->repositoryExists()
            && ! array_diff(array_keys($migrator->getMigrationFiles(database_path('migrations'))), $migrator->getRepository()->getRan())
            && User::query()->exists();
    }

    private function install(): int
    {
        if (User::query()->exists()) {
            $this->info('Already installed, nothing to do.');

            return self::SUCCESS;
        }

        return $this->call('db:seed', ['--force' => true]);
    }
}
