<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Services\Assistant\AssistantGateway;
use App\Services\Assistant\AssistantService;
use App\Services\Assistant\AssistantUnavailable;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AssistantController extends Controller
{
    public function __construct(private AssistantService $assistant) {}

    public function ask(Request $request): JsonResponse
    {
        $data = $request->validate([
            'messages' => ['required', 'array', 'min:1', 'max:12'],
            'messages.*.role' => ['required', Rule::in(['user', 'assistant'])],
            'messages.*.content' => ['required', 'string', 'max:4000'],
        ]);
        $messages = array_map(fn ($m) => ['role' => $m['role'], 'content' => $m['content']], array_values($data['messages']));

        return $this->answer(fn () => $this->assistant->answer($request->user(), $messages));
    }

    public function lines(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasAbility('quotes.manage') || $request->user()->hasAbility('invoices.manage'), 403);
        $data = $request->validate(['description' => ['required', 'string', 'max:4000'], 'locale' => ['required', Rule::in(config('site.locales'))]]);

        return $this->answer(fn () => ['items' => $this->assistant->lines($data['description'], $data['locale'])]);
    }

    /** A recording of at most one minute, as WAV. It is not kept. */
    public function transcribe(Request $request): JsonResponse
    {
        $request->validate(['audio' => ['required', 'file', 'max:3000']]);
        $audio = $request->file('audio')->getContent();
        if (! str_starts_with($audio, 'RIFF') || substr($audio, 8, 4) !== 'WAVE') {
            throw ValidationException::withMessages(['audio' => __('validation.mimetypes', ['attribute' => 'audio', 'values' => 'WAV'])]);
        }

        return $this->answer(fn () => ['text' => $this->assistant->transcribe($audio)]);
    }

    private function answer(Closure $work): JsonResponse
    {
        abort_unless(AssistantGateway::enabled(), 404);
        try {
            return response()->json(['data' => $work()]);
        } catch (AssistantUnavailable $e) {
            return response()->json(['message' => __('afd.assistant.'.$e->getMessage())], 503);
        }
    }
}
