<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/** Whether a person outside the team accepts our e-mails. Sign-in e-mails to the team do not depend on it. */
class EmailPreference extends Model
{
    protected $fillable = ['email', 'token', 'unsubscribed_at'];

    protected $casts = ['unsubscribed_at' => 'datetime'];

    public static function refuses(string $email): bool
    {
        return self::query()->where('email', self::normalize($email))->whereNotNull('unsubscribed_at')->exists();
    }

    public static function linkFor(string $email, string $locale): string
    {
        $row = self::query()->firstOrCreate(['email' => self::normalize($email)], ['token' => Str::random(48)]);

        return route('email.preferences', ['token' => $row->token, 'locale' => $locale]);
    }

    private static function normalize(string $email): string
    {
        return mb_strtolower(trim($email));
    }
}
