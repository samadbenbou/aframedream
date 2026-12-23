<?php

namespace App\Providers;

use App\Support\DatabaseFilesystemAdapter;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\ServiceProvider;
use League\Flysystem\Filesystem;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Model::preventLazyLoading(! $this->app->isProduction());

        Storage::extend('database', function ($app, array $config) {
            $adapter = new DatabaseFilesystemAdapter($app['db']->connection(), $config['name'], $config['url'] ?? null);

            return new FilesystemAdapter(new Filesystem($adapter, $config), $adapter, $config);
        });

        // Public forms: per IP and per e-mail address
        RateLimiter::for('public-forms', function (Request $request) {
            return [
                Limit::perMinute(6)->by('ip:'.$request->ip()),
                Limit::perHour(30)->by('ip-h:'.$request->ip()),
                Limit::perHour(10)->by('email:'.strtolower((string) $request->input('email'))),
            ];
        });

        RateLimiter::for('chat', fn (Request $request) => Limit::perMinute(40)->by('chat:'.$request->ip()));

        RateLimiter::for('login', function (Request $request) {
            return [
                Limit::perMinute(5)->by('login:'.strtolower((string) $request->input('email')).'|'.$request->ip()),
                Limit::perMinute(20)->by('login-ip:'.$request->ip()),
            ];
        });
    }
}
