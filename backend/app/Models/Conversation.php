<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Conversation extends Model
{
    protected $fillable = [
        'public_token', 'visitor_name', 'visitor_email', 'visitor_phone', 'locale', 'status', 'lead_id', 'assigned_to',
        'unread_for_staff', 'unread_for_visitor', 'page_url', 'ip_hash', 'last_message_at',
    ];

    protected $hidden = ['public_token', 'ip_hash'];

    protected $casts = ['last_message_at' => 'datetime', 'unread_for_staff' => 'integer', 'unread_for_visitor' => 'integer'];

    public function messages()
    {
        return $this->hasMany(Message::class)->orderBy('id');
    }

    public function latestMessage()
    {
        return $this->hasOne(Message::class)->latestOfMany();
    }

    public function lead()
    {
        return $this->belongsTo(Lead::class);
    }

    public function assignee()
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }
}
