<?php

namespace App\Http\Resources\Planning;

use App\Models\CalendarEvent;
use App\Models\Task;
use App\Models\User;

/** Names of the linked CRM records, only for readers who may open the CRM. */
final class CrmLinks
{
    public const RELATIONS = ['client', 'lead', 'clientProject'];

    public static function for(CalendarEvent|Task $record, User $reader): array
    {
        if (! $reader->hasAbility('crm.view')) {
            return [];
        }

        return [
            'client' => $record->client ? ['id' => $record->client->id, 'display_name' => $record->client->display_name] : null,
            'lead' => $record->lead ? ['id' => $record->lead->id, 'name' => $record->lead->full_name] : null,
            'client_project' => $record->clientProject ? ['id' => $record->clientProject->id, 'name' => $record->clientProject->name] : null,
        ];
    }
}
