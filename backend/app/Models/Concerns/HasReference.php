<?php

namespace App\Models\Concerns;

use App\Models\DocumentSequence;

/**
 * Assigns a human-readable reference on create: PREFIX-YEAR-00001 (sequence per prefix and year).
 * The model declares `protected static string $referencePrefix`.
 */
trait HasReference
{
    public static function bootHasReference(): void
    {
        static::creating(function ($model) {
            if (empty($model->reference)) {
                $prefix = static::$referencePrefix;
                $year = (int) now()->format('Y');
                $n = DocumentSequence::next($prefix, $year);
                $model->reference = sprintf('%s-%d-%05d', $prefix, $year, $n);
            }
        });
    }
}
