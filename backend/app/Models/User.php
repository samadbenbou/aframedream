<?php

namespace App\Models;

use App\Services\ProfilePhoto;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    public const ROLES = ['admin', 'manager', 'sales', 'marketing', 'accountant', 'hr', 'editor'];

    protected $fillable = [
        'name', 'email', 'password', 'role', 'phone', 'job_title', 'locale', 'theme',
        'avatar_path', 'is_active', 'notify_new_leads', 'last_login_at',
    ];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
            'notify_new_leads' => 'boolean',
        ];
    }

    /** Ability check against config/permissions.php (role → abilities). */
    public function hasAbility(string $ability): bool
    {
        if (! $this->is_active) {
            return false;
        }
        $abilities = config('permissions.roles.'.$this->role, []);

        return in_array('*', $abilities, true) || in_array($ability, $abilities, true);
    }

    public function abilities(): array
    {
        $abilities = config('permissions.roles.'.$this->role, []);

        return in_array('*', $abilities, true) ? array_keys(config('permissions.abilities')) : $abilities;
    }

    public function getAvatarUrlAttribute(): ?string
    {
        $path = ProfilePhoto::path($this);

        return $path ? "/api/v1/admin/users/{$this->id}/photo?v=".substr(md5($path), 0, 8) : null;
    }

    public function teamMember()
    {
        return $this->hasOne(TeamMember::class);
    }

    public function pushSubscriptions()
    {
        return $this->hasMany(PushSubscription::class);
    }

    public function assignedLeads()
    {
        return $this->hasMany(Lead::class, 'assigned_to');
    }
}
