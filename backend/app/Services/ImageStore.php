<?php

namespace App\Services;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/** Small pictures (photos, signatures) on the private disk. They are drawn again, so nothing hidden in the file is kept. */
final class ImageStore
{
    /** Square JPEG, 512 pixels wide at most. */
    public static function photo(string $bytes, string $folder): string
    {
        $src = self::read($bytes, 'photo', 6000);
        $side = min(imagesx($src), imagesy($src));
        $size = min(512, $side);
        $out = imagecreatetruecolor($size, $size);
        imagefill($out, 0, 0, imagecolorallocate($out, 255, 255, 255));
        imagecopyresampled($out, $src, 0, 0, intdiv(imagesx($src) - $side, 2), intdiv(imagesy($src) - $side, 2), $size, $size, $side, $side);
        ob_start();
        imagejpeg($out, null, 85);

        return self::put($folder, 'jpg', (string) ob_get_clean());
    }

    /** PNG drawn on the signing pad, sent as a data address. An empty drawing is refused. */
    public static function signature(string $dataUri, string $folder): string
    {
        $bytes = preg_match('#^data:image/png;base64,([A-Za-z0-9+/=]+)$#', $dataUri, $m) ? base64_decode($m[1], true) : false;
        $src = self::read($bytes ?: '', 'signature', 2000);
        [$w, $h] = [imagesx($src), imagesy($src)];
        $out = imagecreatetruecolor($w, $h);
        imagefill($out, 0, 0, imagecolorallocate($out, 255, 255, 255));
        imagecopy($out, $src, 0, 0, 0, 0, $w, $h);
        $ink = 0;
        for ($y = 0; $y < $h && $ink < 20; $y += 2) {
            for ($x = 0; $x < $w && $ink < 20; $x += 2) {
                $ink += (imagecolorat($out, $x, $y) & 0xFF) < 160 ? 1 : 0;
            }
        }
        if ($ink < 20) {
            self::refuse('signature');
        }
        ob_start();
        imagepng($out);

        return self::put($folder, 'png', (string) ob_get_clean());
    }

    private static function read(string $bytes, string $field, int $max): \GdImage
    {
        // The size is read from the header first: a small file can hold a picture that fills the memory.
        $info = $bytes === '' ? false : @getimagesizefromstring($bytes);
        if (! $info || $info[0] < 20 || $info[1] < 20 || $info[0] > $max || $info[1] > $max || ! ($image = @imagecreatefromstring($bytes))) {
            self::refuse($field);
        }

        return $image;
    }

    private static function put(string $folder, string $ext, string $bytes): string
    {
        $path = $folder.'/'.Str::random(40).'.'.$ext;
        Storage::disk('local')->put($path, $bytes);

        return $path;
    }

    private static function refuse(string $field): never
    {
        throw ValidationException::withMessages([$field => __('validation.image', ['attribute' => $field])]);
    }
}
