<?php

namespace App\Services\Assistant;

use App\Models\Setting;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\Crypt;

/** The pair of keys that proves to the Worker that a request comes from this site. The public half is published, the private one never leaves. */
class AssistantKeys
{
    public const SETTING = 'assistant.keys';

    public function publicKey(): string
    {
        return $this->pair()['public'];
    }

    /** @return array{X-Time: string, X-Signature: string} */
    public function headers(string $path, string $body): array
    {
        $time = (string) time();
        $signature = sodium_crypto_sign_detached("$time.$path.".hash('sha256', $body), base64_decode($this->pair()['private']));

        return ['X-Time' => $time, 'X-Signature' => base64_encode($signature)];
    }

    /** @return array{public: string, private: string} */
    private function pair(): array
    {
        if ($pair = $this->stored()) {
            return $pair;
        }
        $new = sodium_crypto_sign_keypair();
        $value = [
            'public' => base64_encode(sodium_crypto_sign_publickey($new)),
            'private' => Crypt::encryptString(base64_encode(sodium_crypto_sign_secretkey($new))),
        ];
        try {
            Setting::create(['key' => self::SETTING, 'group' => 'system', 'value' => $value, 'is_translatable' => false, 'is_public' => false]);
        } catch (UniqueConstraintViolationException) {
            // Another request made them at the same moment: both use the pair that was saved.
        }

        return $this->stored() ?? throw new \RuntimeException('The keys of the assistant could not be saved.');
    }

    private function stored(): ?array
    {
        $setting = Setting::query()->where('key', self::SETTING)->first();
        if (! $setting) {
            return null;
        }
        try {
            return ['public' => $setting->value['public'], 'private' => Crypt::decryptString($setting->value['private'])];
        } catch (DecryptException) {
            $setting->delete(); // APP_KEY was changed: make a new pair, the Worker asks for it again by itself

            return null;
        }
    }
}
