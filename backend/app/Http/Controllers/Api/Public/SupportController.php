<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Models\TicketMessage;
use App\Services\Sanitizer;
use App\Services\TicketService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Support requests of clients, who have no account: whoever knows the token can read and answer that one ticket. */
class SupportController extends Controller
{
    public function __construct(private TicketService $tickets) {}

    public function store(Request $request): JsonResponse
    {
        if (filled($request->input('website'))) {
            // Honeypot filled: pretend success, store nothing.
            return response()->json(['data' => ['reference' => 'SAV-'.now()->format('Y').'-'.random_int(10000, 99999), 'token' => null]], 201);
        }
        $data = $request->validate([
            'full_name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'email:rfc', 'max:190'],
            'phone' => ['nullable', 'string', 'min:6', 'max:40', 'regex:/^[0-9+()\-.\s]+$/'],
            'category' => ['required', Rule::in(Ticket::CATEGORIES)],
            'subject' => ['required', 'string', 'min:3', 'max:190'],
            'message' => ['required', 'string', 'min:10', 'max:5000'],
            'consent' => ['accepted'],
            'privacy_version' => ['required', 'string', 'max:20'],
        ]);
        foreach (['full_name', 'subject', 'message'] as $f) {
            $this->notEmpty($f, $data[$f]);
        }
        $ticket = $this->tickets->fromWebsite($data, $request->attributes->get('locale', 'fr'));

        return response()->json(['data' => ['reference' => $ticket->reference, 'token' => $ticket->token]], 201);
    }

    public function show(string $token): JsonResponse
    {
        return $this->present(Ticket::query()->where('token', $token)->firstOrFail());
    }

    public function reply(Request $request, string $token): JsonResponse
    {
        $ticket = Ticket::query()->where('token', $token)->firstOrFail();
        $body = $request->validate(['body' => ['required', 'string', 'max:5000']])['body'];
        $this->tickets->clientReply($ticket, $this->notEmpty('body', $body));

        return $this->present($ticket)->setStatusCode(201);
    }

    /** Text that holds nothing but tags is empty once cleaned. */
    private function notEmpty(string $field, string $value): string
    {
        return Sanitizer::text($value, 5000, true)
            ?? throw ValidationException::withMessages([$field => __('validation.required', ['attribute' => $field])]);
    }

    private function present(Ticket $ticket): JsonResponse
    {
        return response()->json(['data' => [
            'reference' => $ticket->reference, 'subject' => $ticket->subject, 'category' => $ticket->category, 'status' => $ticket->status,
            'created_at' => $ticket->created_at->toIso8601String(),
            'messages' => $ticket->messages()->where('is_internal', false)->get()->map(fn (TicketMessage $m) => [
                'id' => $m->id, 'mine' => $m->from_client, 'body' => $m->body, 'created_at' => $m->created_at->toIso8601String(),
            ])->all(),
        ]])->withHeaders(['Cache-Control' => 'no-store, private', 'X-Robots-Tag' => 'noindex']);
    }
}
