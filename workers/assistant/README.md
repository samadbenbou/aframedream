# Assistant Worker

Runs the dashboard's assistant on the free models of Cloudflare Workers AI:

| | Model | Use |
|---|---|---|
| `POST /write` | `@cf/google/gemma-4-26b-a4b-it` | answers, proposals, quotation lines |
| `POST /listen` | `@cf/openai/whisper-large-v3-turbo` | speech to text |

`GET /` answers `{"ok": true}`.

**Access.** No shared password. The Laravel server signs every request (`X-Time`, `X-Signature`: Ed25519 over
`time.path.sha256(body)`) and publishes its public key at `/api/v1/assistant/key`; the Worker reads it from `KEY_URL`.
A signature is valid for two minutes.

**Cost.** Workers Free includes 10,000 "neurons" a day for the whole Cloudflare account, reset at 00:00 UTC. A question costs
about 13, a minute of speech about 47. Above that Cloudflare refuses, it does not charge. Another project of the same
account that uses Workers AI draws on the same allowance.

**Settings.** `wrangler.jsonc`. Change `KEY_URL` if the site's address changes. Laravel finds the Worker through
`ASSISTANT_URL` (default in `backend/config/assistant.php`; empty turns the assistant off).

**Deploy.** Merging to `main` does not update the Worker. After changing it, run `npx wrangler deploy` in this folder.
