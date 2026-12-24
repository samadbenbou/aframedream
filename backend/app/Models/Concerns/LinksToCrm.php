<?php

namespace App\Models\Concerns;

use App\Models\Client;
use App\Models\ClientProject;
use App\Models\Lead;
use App\Models\User;

/** Optional links from a calendar event or a task to a client, a lead or a client project, and its author. */
trait LinksToCrm
{
    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function lead()
    {
        return $this->belongsTo(Lead::class);
    }

    public function clientProject()
    {
        return $this->belongsTo(ClientProject::class);
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
