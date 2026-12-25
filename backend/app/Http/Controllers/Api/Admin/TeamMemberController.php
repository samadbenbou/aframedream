<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Team\TeamMemberRequest;
use App\Http\Resources\Team\TeamMemberResource;
use App\Models\TeamMember;
use App\Services\Sanitizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class TeamMemberController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $q = TeamMember::query()->with(['user', 'projects']);
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('full_name', 'like', $like)->orWhere('job_title', 'like', $like)->orWhere('email', 'like', $like)
                ->orWhere('phone', 'like', $like)->orWhere('reference', 'like', $like)->orWhere('national_id', 'like', $like));
        }
        foreach (['department', 'status', 'contract_type'] as $f) {
            if ($v = $request->query($f)) {
                $q->where($f, $v);
            }
        }
        if ($project = $request->query('client_project_id')) {
            $q->whereHas('projects', fn ($p) => $p->whereKey($project));
        }
        $q->orderByRaw("FIELD(status, 'active', 'on_leave', 'left')")->orderBy('full_name');

        return TeamMemberResource::collection($q->paginate(min(100, max(5, (int) $request->query('per_page', 25))))->withQueryString());
    }

    public function store(TeamMemberRequest $request): JsonResponse
    {
        return $this->present($this->save(new TeamMember, $request->validated()))->response()->setStatusCode(201);
    }

    public function update(TeamMemberRequest $request, TeamMember $teamMember): TeamMemberResource
    {
        return $this->present($this->save($teamMember, $request->validated()));
    }

    public function destroy(TeamMember $teamMember): Response
    {
        // Release the unique login link so the account can be linked to another record.
        $teamMember->forceFill(['user_id' => null, 'card_token' => null])->save();
        $teamMember->delete();

        return response()->noContent();
    }

    private function present(TeamMember $member): TeamMemberResource
    {
        return new TeamMemberResource($member->fresh(['user', 'projects']));
    }

    private function save(TeamMember $member, array $data): TeamMember
    {
        return DB::transaction(function () use ($member, $data) {
            $projects = $data['project_ids'] ?? null;
            unset($data['project_ids']);
            $member->fill($this->clean($data))->save();
            if ($projects !== null) {
                $member->projects()->sync($projects);
            }

            return $member;
        });
    }

    private function clean(array $data): array
    {
        foreach (['full_name', 'job_title', 'city', 'national_id', 'cnss_number', 'emergency_contact'] as $f) {
            if (array_key_exists($f, $data)) {
                $data[$f] = Sanitizer::text($data[$f], 190);
            }
        }
        foreach (['address', 'notes'] as $f) {
            if (array_key_exists($f, $data)) {
                $data[$f] = Sanitizer::text($data[$f], 5000, true);
            }
        }
        if (array_key_exists('email', $data)) {
            $data['email'] = Sanitizer::email($data['email']);
        }
        if (array_key_exists('phone', $data)) {
            $data['phone'] = Sanitizer::phone($data['phone']);
        }

        return $data;
    }
}
