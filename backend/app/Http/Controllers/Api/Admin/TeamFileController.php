<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Team\TeamMemberResource;
use App\Models\TeamDocument;
use App\Models\TeamMember;
use App\Services\ImageStore;
use App\Services\Sanitizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

/** Photo, business card and documents of a member of the team. */
class TeamFileController extends Controller
{
    public function photo(TeamMember $teamMember): Response
    {
        abort_unless($teamMember->photo_path && Storage::disk('local')->exists($teamMember->photo_path), 404);

        return self::image($teamMember->photo_path, 'private, max-age=300');
    }

    public function storePhoto(Request $request, TeamMember $teamMember): TeamMemberResource
    {
        $request->validate(['photo' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:4096']]);
        $old = $teamMember->photo_path;
        $teamMember->forceFill(['photo_path' => ImageStore::photo((string) $request->file('photo')->get(), 'team-photos')])->save();
        if ($old) {
            Storage::disk('local')->delete($old);
        }

        return $this->present($teamMember);
    }

    public function destroyPhoto(TeamMember $teamMember): TeamMemberResource
    {
        if ($teamMember->photo_path) {
            Storage::disk('local')->delete($teamMember->photo_path);
            $teamMember->forceFill(['photo_path' => null])->save();
        }

        return $this->present($teamMember);
    }

    /** Switching the card off and on again gives it a new address: cards printed before stop working. */
    public function card(Request $request, TeamMember $teamMember): TeamMemberResource
    {
        $data = $request->validate(['enabled' => ['required', 'boolean'], 'card_phone' => ['sometimes', 'boolean'], 'card_email' => ['sometimes', 'boolean']]);
        $teamMember->forceFill([
            'card_token' => $data['enabled'] ? ($teamMember->card_token ?? Str::random(24)) : null,
            'card_phone' => $data['card_phone'] ?? $teamMember->card_phone, 'card_email' => $data['card_email'] ?? $teamMember->card_email,
        ])->save();

        return $this->present($teamMember);
    }

    public function documents(TeamMember $teamMember): JsonResponse
    {
        return response()->json(['data' => $teamMember->documents()->latest('id')->get()->map(fn ($d) => self::presentDocument($d))->all()]);
    }

    public function storeDocument(Request $request, TeamMember $teamMember): JsonResponse
    {
        $data = $request->validate([
            'file' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:15360'],
            'type' => ['required', Rule::in(TeamDocument::TYPES)],
            'expires_on' => ['nullable', 'date_format:Y-m-d'],
            'is_shared' => ['sometimes', 'boolean'],
        ]);
        $file = $request->file('file');
        $document = $teamMember->documents()->create([
            'type' => $data['type'], 'name' => Sanitizer::text($file->getClientOriginalName(), 190) ?? 'document', 'path' => $file->store('team-documents/'.$teamMember->id, 'local'),
            'size' => $file->getSize(), 'expires_on' => $data['expires_on'] ?? null, 'is_shared' => $request->boolean('is_shared'), 'uploaded_by' => $request->user()->id,
        ]);

        return response()->json(['data' => self::presentDocument($document)], 201);
    }

    public function updateDocument(Request $request, TeamDocument $teamDocument): JsonResponse
    {
        $teamDocument->update($request->validate(['is_shared' => ['required', 'boolean']]));

        return response()->json(['data' => self::presentDocument($teamDocument)]);
    }

    public function document(TeamDocument $teamDocument): Response
    {
        return self::download($teamDocument);
    }

    public function destroyDocument(TeamDocument $teamDocument): Response
    {
        Storage::disk('local')->delete($teamDocument->path);
        $teamDocument->delete();

        return response()->noContent();
    }

    public static function presentDocument(TeamDocument $d): array
    {
        return ['id' => $d->id, 'type' => $d->type, 'name' => $d->name, 'size' => $d->size, 'expires_on' => $d->expires_on?->toDateString(), 'is_shared' => $d->is_shared, 'created_at' => $d->created_at->toIso8601String()];
    }

    public static function download(TeamDocument $d): Response
    {
        abort_unless(Storage::disk('local')->exists($d->path), 404);

        return Storage::disk('local')->download($d->path, $d->name, ['Cache-Control' => 'private, no-store', 'X-Content-Type-Options' => 'nosniff']);
    }

    public static function image(string $path, string $cache): Response
    {
        return response((string) Storage::disk('local')->get($path), 200, [
            'Content-Type' => str_ends_with($path, '.png') ? 'image/png' : 'image/jpeg', 'Cache-Control' => $cache, 'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    private function present(TeamMember $member): TeamMemberResource
    {
        return new TeamMemberResource($member->fresh(['user', 'projects']));
    }
}
