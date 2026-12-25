<?php

namespace App\Services\Push;

use App\Models\PushSubscription;
use App\Models\Setting;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\Crypt;
use Minishlink\WebPush\VAPID;

/** The pair of keys that proves to phones that a notification comes from this site. Made on first use, no account needed. */
class PushKeys
{
    public const SETTING = 'push.keys';

    /** @return array{publicKey: string, privateKey: string} */
    public function pair(): array
    {
        $stored = $this->stored();
        if ($stored === null) {
            $new = VAPID::createVapidKeys();
            $value = ['public' => $new['publicKey'], 'private' => Crypt::encryptString($new['privateKey'])];
            try {
                Setting::create(['key' => self::SETTING, 'group' => 'system', 'value' => $value, 'is_translatable' => false, 'is_public' => false]);
            } catch (UniqueConstraintViolationException) {
                // Another request made them at the same moment: both use the pair that was saved.
            }
            $stored = Setting::query()->where('key', self::SETTING)->firstOrFail()->value;
        }

        return ['publicKey' => $stored['public'], 'privateKey' => Crypt::decryptString($stored['private'])];
    }

    private function stored(): ?array
    {
        $stored = Setting::query()->where('key', self::SETTING)->first();
        if (! $stored) {
            return null;
        }
        try {
            Crypt::decryptString($stored->value['private']);

            return $stored->value;
        } catch (DecryptException) {
            // APP_KEY was changed: the old pair is lost, and with it the devices that trusted it.
            PushSubscription::query()->delete();
            $stored->delete();

            return null;
        }
    }
}
