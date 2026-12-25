<?php

return [
    // The Worker in workers/assistant, on the company's Cloudflare account (free models). Empty: the assistant is hidden.
    'url' => env('ASSISTANT_URL', 'https://aframedream-ai.shy-sound-d094.workers.dev'),
    // The free allowance is shared by everyone, so nobody may use it up alone.
    'per_minute' => 10,
    'per_day' => 100,
    'per_day_everyone' => 600,
];
