<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class DocumentSequence extends Model
{
    protected $fillable = ['type', 'year', 'last_number'];

    /** Atomically reserve the next number for (type, year). Safe under concurrency (row lock). */
    public static function next(string $type, int $year): int
    {
        return DB::transaction(function () use ($type, $year) {
            $seq = static::query()->where('type', $type)->where('year', $year)->lockForUpdate()->first();
            if (! $seq) {
                static::query()->insertOrIgnore([
                    'type' => $type, 'year' => $year, 'last_number' => 0, 'created_at' => now(), 'updated_at' => now(),
                ]);
                $seq = static::query()->where('type', $type)->where('year', $year)->lockForUpdate()->first();
            }
            $seq->last_number++;
            $seq->save();

            return $seq->last_number;
        });
    }
}
