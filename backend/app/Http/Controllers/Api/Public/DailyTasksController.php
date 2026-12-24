<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Artisan;

/**
 * The tasks of routes/console.php, for hosting services that call an address instead of running a scheduler.
 * Public: running them again changes nothing, and the answer says nothing about the data.
 */
class DailyTasksController extends Controller
{
    public function __invoke(): JsonResponse
    {
        Artisan::call('invoices:mark-overdue');
        Artisan::call('guides:prune-links');
        Artisan::call('tasks:notify-due');

        return response()->json(['data' => ['ok' => true]]);
    }
}
