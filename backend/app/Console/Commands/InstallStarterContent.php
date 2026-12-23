<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Database\Migrations\Migrator;
use Illuminate\Support\Facades\DB;
use PDOException;
use RuntimeException;

/** Safe to run on every start: an existing site is left alone, so nothing deleted in /admin comes back. */
class InstallStarterContent extends Command
{
    /** Exit code when another copy of the site is preparing the database. */
    public const BUSY = 75;

    private const LOCK = 'aframedream-install';

    protected $signature = 'app:install {--migrate : Update the database first, and create the guides after a new installation}
        {--no-wait : Stop at once when another copy of the site is already doing it}';

    protected $description = 'Create the starter content and the first administrator when the database is empty';

    public function handle(Migrator $migrator): int
    {
        if (! $this->option('migrate')) {
            return $this->install();
        }
        $this->createMissingDatabase();
        if ($this->upToDate($migrator)) {
            return self::SUCCESS;
        }

        // Several copies of the site can start together: one does the work and the others wait for it.
        if (! DB::scalar('select get_lock(?, ?)', [self::LOCK, $this->option('no-wait') ? 0 : 240])) {
            if ($this->option('no-wait')) {
                return self::BUSY;
            }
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

    private function createMissingDatabase(): void
    {
        $connection = DB::getDefaultConnection();
        try {
            DB::connection()->getPdo();
        } catch (PDOException $e) {
            if ((int) $e->getCode() !== 1049) { // unknown database
                throw $e;
            }
            $name = (string) config("database.connections.$connection.database");
            config(["database.connections.$connection.database" => null]);
            DB::purge();
            DB::statement('create database if not exists `'.str_replace('`', '``', $name).'` character set utf8mb4');
            config(["database.connections.$connection.database" => $name]);
            DB::purge();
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

        // All or nothing: a start that is cut short begins again next time.
        return DB::transaction(fn () => $this->call('db:seed', ['--force' => true]));
    }
}
