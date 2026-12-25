<?php

namespace App\Providers;

use App\Models\User;
use App\Services\Push\PushOutbox;
use App\Support\DatabaseFilesystemAdapter;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Console\Events\CommandFinished;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\Request;
use Illuminate\Notifications\Events\NotificationSent;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\ServiceProvider;
use League\Flysystem\Filesystem;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->scoped(PushOutbox::class);
    }

    public function boot(): void
    {
        Model::preventLazyLoading(! $this->app->isProduction());

        Storage::extend('database', function ($app, array $config) {
            $adapter = new DatabaseFilesystemAdapter($app['db']->connection(), $config['name'], $config['url'] ?? null);

            return new FilesystemAdapter(new Filesystem($adapter, $config), $adapter, $config);
        });

        // Whatever appears in the bell of the dashboard also goes to the person's phone.
        Event::listen(function (NotificationSent $e) {
            if ($e->channel === 'database' && $e->notifiable instanceof User) {
                $data = $e->notification->toArray($e->notifiable);
                app(PushOutbox::class)->add($e->notifiable->id, ['title' => $data['title'], 'body' => $data['body'] ?? null, 'url' => $data['url'] ?? null, 'tag' => $e->notification->id]);
            }
        });
        Event::listen(fn (CommandFinished $e) => app(PushOutbox::class)->flush());

        // Public forms: per IP and per e-mail address
        RateLimiter::for('public-forms', function (Request $request) {
            return [
                Limit::perMinute(6)->by('ip:'.$request->ip()),
                Limit::perHour(30)->by('ip-h:'.$request->ip()),
                Limit::perHour(10)->by('email:'.strtolower((string) $request->input('email'))),
            ];
        });

        RateLimiter::for('chat', fn (Request $request) => Limit::perMinute(40)->by('chat:'.$request->ip()));

        RateLimiter::for('assistant', fn (Request $request) => array_map(
            fn (Limit $limit) => $limit->response(fn ($request, array $headers) => response()->json(['message' => __('afd.assistant.limit')], 429, $headers)),
            [
                Limit::perMinute(config('assistant.per_minute'))->by('ai:'.$request->user()?->id),
                Limit::perDay(config('assistant.per_day'))->by('ai-day:'.$request->user()?->id),
                Limit::perDay(config('assistant.per_day_everyone'))->by('ai-day'),
            ],
        ));

        RateLimiter::for('login', function (Request $request) {
            return [
                Limit::perMinute(5)->by('login:'.strtolower((string) $request->input('email')).'|'.$request->ip()),
                Limit::perMinute(20)->by('login-ip:'.$request->ip()),
            ];
        });
    }
}
