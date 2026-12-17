<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Cms\MediaResource;
use App\Models\Media;
use App\Support\Cms\Translatable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class MediaController extends Controller
{
    private const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];

    private const VIDEO_MIMES = ['video/mp4', 'video/webm'];

    public function index(Request $request)
    {
        $query = Media::query()->latest('id')
            ->when($request->filled('folder'), fn ($q) => $q->where('folder', $request->query('folder')))
            ->when($request->filled('type'), fn ($q) => $q->where('mime', 'like', $request->query('type') === 'video' ? 'video/%' : 'image/%'))
            ->when($request->filled('search'), fn ($q) => $q->where('original_name', 'like', '%'.$request->query('search').'%'));

        return MediaResource::collection($query->paginate(min(max((int) $request->query('per_page', 48), 1), 100))->withQueryString());
    }

    /** Upload an image (≤ 15 MB) or a video (≤ 100 MB). SVG is rejected (can embed scripts). */
    public function store(Request $request)
    {
        $request->validate([
            'file' => ['required', 'file', 'mimetypes:'.implode(',', array_merge(self::IMAGE_MIMES, self::VIDEO_MIMES)), 'max:102400'],
            'folder' => ['nullable', 'string', 'max:60', 'regex:/^[a-z0-9_-]+$/'],
        ] + Translatable::string('alt', false, 255));

        $file = $request->file('file');
        $mime = $file->getMimeType();
        $isImage = in_array($mime, self::IMAGE_MIMES, true);
        if ($isImage && $file->getSize() > 15 * 1024 * 1024) {
            return response()->json(['message' => 'Images must be 15 MB or smaller.', 'errors' => ['file' => ['Images must be 15 MB or smaller.']]], 422);
        }

        $width = $height = null;
        if ($isImage) {
            $info = @getimagesize($file->getRealPath());
            if (! $info) {
                return response()->json(['message' => 'The file is not a valid image.', 'errors' => ['file' => ['The file is not a valid image.']]], 422);
            }
            [$width, $height] = $info;
        }

        $ext = strtolower($file->guessExtension() ?: $file->getClientOriginalExtension() ?: 'bin');
        $dir = 'media/'.now()->format('Y/m');
        $name = Str::uuid()->toString().'.'.$ext;
        $path = $file->storeAs($dir, $name, 'public');

        $media = Media::create([
            'disk' => 'public',
            'path' => $path,
            'original_name' => mb_substr($file->getClientOriginalName(), 0, 250),
            'mime' => $mime,
            'size' => $file->getSize(),
            'width' => $width,
            'height' => $height,
            'alt' => Translatable::clean($request->input('alt', [])),
            'folder' => $request->input('folder', 'general'),
            'uploaded_by' => $request->user()?->id,
        ]);

        return (new MediaResource($media))->response()->setStatusCode(201);
    }

    public function update(Request $request, Media $media)
    {
        $data = $request->validate(['folder' => ['nullable', 'string', 'max:60', 'regex:/^[a-z0-9_-]+$/']] + Translatable::string('alt', false, 255));
        if (array_key_exists('alt', $data)) {
            $data['alt'] = Translatable::clean($data['alt']);
        }
        $media->update(array_filter($data, fn ($v) => $v !== null));

        return new MediaResource($media->fresh());
    }

    public function destroy(Media $media)
    {
        Storage::disk($media->disk)->delete($media->path);
        $media->delete();

        return response()->noContent();
    }
}
