<?php

use Illuminate\Support\Facades\Broadcast;

/*
 * Private channels (authorised through /broadcasting/auth with the Sanctum session).
 * The visitor chat uses the public channel "chat.{token}" whose 48-character token is a secret known only to the visitor.
 */
Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (string) $user->id === (string) $id;
});

Broadcast::channel('admin.chat', function ($user) {
    return $user->hasAbility('chat.use');
});
