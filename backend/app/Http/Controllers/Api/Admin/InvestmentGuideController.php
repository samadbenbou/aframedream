<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\InvestmentGuide;
use App\Services\GuideStatsService;
use App\Services\Pdf\InvestmentGuideBuilder;
use App\Support\Locales;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Investment-guide PDFs (one active version per language) stored on the private disk. */
class InvestmentGuideController extends Controller
{
    public function index(): JsonResponse
    {
        $guides = InvestmentGuide::query()->with('uploader')->withCount('downloads as links_issued')
            ->orderByRaw("FIELD(locale, 'fr', 'ar', 'en', 'es')")->orderByDesc('is_active')->latest('id')->get();

        return response()->json(['data' => $guides->map(fn (InvestmentGuide $g) => $this->present($g))]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'file' => ['required', 'file', 'mimes:pdf', 'mimetypes:application/pdf', 'max:'.config('site.guide.max_upload_kb')],
            'locale' => ['required', Rule::in(Locales::ALL)],
            'title' => ['required', 'string', 'max:190'],
            'version' => ['nullable', 'string', 'max:30'],
            'is_active' => ['nullable', 'boolean'],
        ]);
        $active = $request->boolean('is_active', true);

        $guide = DB::transaction(function () use ($request, $data, $active) {
            if ($active) {
                InvestmentGuide::query()->where('locale', $data['locale'])->update(['is_active' => false]);
            }

            return InvestmentGuide::create([
                'locale' => $data['locale'],
                'title' => strip_tags($data['title']),
                'version' => $data['version'] ?? now()->format('Y.m'),
                'is_active' => $active,
                'uploaded_by' => $request->user()->id,
            ] + $this->storeFile($request->file('file'), $data['locale']));
        });

        return response()->json(['data' => $this->present($guide->load('uploader'))], 201);
    }

    public function update(Request $request, InvestmentGuide $investmentGuide): JsonResponse
    {
        $data = $request->validate([
            'locale' => ['sometimes', Rule::in(Locales::ALL)],
            'title' => ['sometimes', 'string', 'max:190'],
            'version' => ['sometimes', 'nullable', 'string', 'max:30'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        DB::transaction(function () use ($investmentGuide, $data) {
            $investmentGuide->fill($data);
            if ($investmentGuide->is_active && ($investmentGuide->isDirty('is_active') || $investmentGuide->isDirty('locale'))) {
                InvestmentGuide::query()->where('locale', $investmentGuide->locale)->whereKeyNot($investmentGuide->id)->update(['is_active' => false]);
            }
            $investmentGuide->save();
        });

        return response()->json(['data' => $this->present($investmentGuide->fresh('uploader'))]);
    }

    /** Replace the PDF of an existing guide (keeps its statistics). */
    public function replace(Request $request, InvestmentGuide $investmentGuide): JsonResponse
    {
        $data = $request->validate([
            'file' => ['required', 'file', 'mimes:pdf', 'mimetypes:application/pdf', 'max:'.config('site.guide.max_upload_kb')],
            'version' => ['nullable', 'string', 'max:30'],
        ]);
        $old = $investmentGuide->file_path;
        $investmentGuide->fill($this->storeFile($request->file('file'), $investmentGuide->locale) + [
            'version' => $data['version'] ?? $investmentGuide->version,
            'uploaded_by' => $request->user()->id,
        ])->save();
        if ($old && $old !== $investmentGuide->file_path) {
            Storage::disk('local')->delete($old);
        }

        return response()->json(['data' => $this->present($investmentGuide->fresh('uploader'))]);
    }

    public function destroy(InvestmentGuide $investmentGuide): Response
    {
        Storage::disk('local')->delete($investmentGuide->file_path);
        $investmentGuide->delete();

        return response()->noContent();
    }

    /** Admin preview of the stored PDF. */
    public function file(InvestmentGuide $investmentGuide): StreamedResponse
    {
        abort_unless(Storage::disk('local')->exists($investmentGuide->file_path), 404);

        return Storage::disk('local')->response($investmentGuide->file_path, $investmentGuide->original_name, [
            'Content-Type' => 'application/pdf', 'Cache-Control' => 'private, no-store',
        ]);
    }

    /**
     * Rebuild the branded A4 brochure from the current CMS content (investment page, market data, FAQs)
     * and make it the active guide for each requested locale. Uploaded guides of other locales are untouched.
     */
    public function generate(Request $request, InvestmentGuideBuilder $builder): JsonResponse
    {
        $data = $request->validate([
            'locales' => ['nullable', 'array'],
            'locales.*' => [Rule::in(Locales::ALL)],
            'version' => ['nullable', 'string', 'max:30', 'regex:/^[0-9A-Za-z.\-]+$/'],
        ]);
        @set_time_limit(120);
        $guides = collect($data['locales'] ?? Locales::ALL)->unique()->values()
            ->map(fn (string $l) => $this->present($builder->generate($l, $data['version'] ?? null)->load('uploader')->loadCount('downloads as links_issued')));

        return response()->json(['data' => $guides]);
    }

    public function stats(Request $request, GuideStatsService $stats): JsonResponse
    {
        $request->validate([
            'date_from' => ['nullable', 'date'], 'date_to' => ['nullable', 'date'],
            'locale' => ['nullable'], 'country' => ['nullable'], 'budget_range' => ['nullable'],
        ]);

        return response()->json(['data' => $stats->build($request, $request->user()->locale ?: 'fr')]);
    }

    private function storeFile(UploadedFile $file, string $locale): array
    {
        $path = $file->storeAs('guides/'.$locale, Str::uuid().'.pdf', 'local');

        return ['file_path' => $path, 'original_name' => mb_substr($file->getClientOriginalName(), 0, 190), 'size' => $file->getSize()];
    }

    private function present(InvestmentGuide $g): array
    {
        return [
            'id' => $g->id,
            'locale' => $g->locale,
            'title' => $g->title,
            'version' => $g->version,
            'original_name' => $g->original_name,
            'size' => (int) $g->size,
            'is_active' => (bool) $g->is_active,
            'download_count' => (int) $g->download_count,
            'links_issued' => (int) ($g->links_issued ?? $g->downloads()->count()),
            'uploaded_by' => $g->uploader ? ['id' => $g->uploader->id, 'name' => $g->uploader->name] : null,
            'created_at' => $g->created_at?->toIso8601String(),
            'updated_at' => $g->updated_at?->toIso8601String(),
        ];
    }
}
