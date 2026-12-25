<?php

namespace App\Support;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\JsonResponse;

/** One page of a list, in the shape every admin list uses. */
final class Paged
{
    public static function json(LengthAwarePaginator $page, callable $present, array $extra = []): JsonResponse
    {
        return response()->json([
            'data' => array_map(fn ($x) => $present($x), $page->items()),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'per_page' => $page->perPage(), 'total' => $page->total(), 'from' => $page->firstItem(), 'to' => $page->lastItem()],
        ] + $extra);
    }
}
