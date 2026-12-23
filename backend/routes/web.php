<?php

use App\Http\Controllers\Web\SitemapController;
use App\Http\Controllers\Web\SpaController;
use App\Http\Controllers\Web\StoredFileController;
use Illuminate\Support\Facades\Route;

/*
| Web routes: sitemap, robots and the SPA catch-all (server-rendered SEO <head> for every public URL).
| API (/api), Sanctum (/sanctum), broadcasting auth, storage and health check are excluded.
*/

Route::get('/sitemap.xml', [SitemapController::class, 'sitemap'])->name('sitemap');
Route::get('/robots.txt', [SitemapController::class, 'robots'])->name('robots');

if (config('filesystems.disks.public.driver') === 'database') {
    Route::get('/storage/{path}', StoredFileController::class)->where('path', '.+')->withoutMiddleware('web');
}

Route::get('/{any?}', SpaController::class)
    ->where('any', '^(?!api/|api$|sanctum/|broadcasting/|storage/|up$|build/|assets/|brand/|fonts/|images/).*$')
    ->name('spa');
