<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Cms\CmsResource;
use App\Support\Cms\CmsCache;
use App\Support\Cms\Translatable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

/**
 * Generic CRUD for translatable CMS entities (services, projects, blog posts, FAQs, gallery items, categories).
 * Subclasses define the model, validation rules and which fields are translatable / slugged.
 */
abstract class CmsCrudController extends Controller
{
    /** @var class-string<Model> */
    protected string $model;

    protected string $resource = CmsResource::class;

    /** Translatable field that must be present to publish a language (and is searched). */
    protected string $titleField = 'title';

    protected bool $hasSlug = false;

    protected bool $hasPublication = true;

    protected array $with = [];

    protected string $defaultSort = 'sort_order';

    abstract protected function rules(Request $request, ?Model $model): array;

    /** Extra filters for index. */
    protected function filter(Builder $query, Request $request): void {}

    public function index(Request $request)
    {
        $query = ($this->model)::query()->with($this->with);
        if ($q = trim((string) $request->query('search'))) {
            $needle = '%'.mb_strtolower($q).'%';
            $query->whereRaw('LOWER(CAST(`'.$this->titleField.'` AS CHAR CHARACTER SET utf8mb4)) LIKE ?', [$needle]);
        }
        if ($this->hasPublication && $request->filled('status')) {
            $query->where('status', $request->query('status'));
        }
        if ($this->hasPublication && $request->filled('locale')) {
            $query->whereJsonContains('published_locales', (string) $request->query('locale'));
        }
        $this->filter($query, $request);

        $sort = (string) $request->query('sort', $this->defaultSort);
        if (! in_array(ltrim($sort, '-'), ['sort_order', 'id', 'created_at', 'updated_at', 'published_at', 'year'], true)) {
            $sort = $this->defaultSort;
        }
        $query->orderBy(ltrim($sort, '-'), str_starts_with($sort, '-') ? 'desc' : 'asc')->orderBy('id', 'desc');

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);

        return ($this->resource)::collection($query->paginate($perPage)->withQueryString());
    }

    public function show(Request $request, string $id)
    {
        $model = ($this->model)::query()->with($this->with)->findOrFail($id);

        return new ($this->resource)($model);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request, null);
        $model = DB::transaction(function () use ($data) {
            $model = new ($this->model)();
            $model->fill($this->prepare($data, null));
            $model->save();

            return $model;
        });
        CmsCache::bump();

        return (new ($this->resource)($model->fresh($this->with)))->response()->setStatusCode(201);
    }

    public function update(Request $request, string $id)
    {
        $model = ($this->model)::query()->findOrFail($id);
        $data = $this->validated($request, $model);
        $model->fill($this->prepare($data, $model));
        $model->save();
        CmsCache::bump();

        return new ($this->resource)($model->fresh($this->with));
    }

    public function destroy(string $id)
    {
        $model = ($this->model)::query()->findOrFail($id);
        $model->delete();
        CmsCache::bump();

        return response()->noContent();
    }

    protected function validated(Request $request, ?Model $model): array
    {
        $rules = $this->rules($request, $model);
        if ($this->hasSlug) {
            $rules += Translatable::slug();
        }
        if ($this->hasPublication) {
            $rules += Translatable::publication(in_array('status', (new ($this->model)())->getFillable(), true));
        }
        $validator = Validator::make($request->all(), $rules);
        $validator->after(function ($v) use ($request, $model) {
            if ($v->errors()->isNotEmpty()) {
                return;
            }
            $data = $request->all();
            // Partial updates: fall back to stored values for the presence checks
            if ($model && ! array_key_exists($this->titleField, $data)) {
                $data[$this->titleField] = $model->getAttribute($this->titleField);
            }
            if ($model && ! array_key_exists('published_locales', $data)) {
                $data['published_locales'] = $model->getAttribute('published_locales') ?? [];
            }
            if ($this->hasPublication || $model === null || array_key_exists($this->titleField, $request->all())) {
                Translatable::requireForPublished($v, $data, $this->titleField);
            }
        });

        return $validator->validate();
    }

    /** Normalize translatable fields, generate slugs. */
    protected function prepare(array $data, ?Model $model): array
    {
        $instance = $model ?? new ($this->model)();
        $translatable = method_exists($instance, 'getTranslatableAttributes') ? $instance->getTranslatableAttributes() : [];
        foreach ($translatable as $field) {
            if ($field !== 'slug' && array_key_exists($field, $data)) {
                $data[$field] = Translatable::clean($data[$field]);
            }
        }
        if ($this->hasSlug) {
            $titles = $data[$this->titleField] ?? ($model?->getAttribute($this->titleField) ?? []);
            $slugs = array_key_exists('slug', $data) ? (array) $data['slug'] : ($model?->slug ?? []);
            // Keep existing slugs stable unless explicitly changed
            $data['slug'] = Translatable::slugs($this->model, array_filter($slugs), (array) $titles, $model?->getKey());
        }
        if (array_key_exists('published_locales', $data)) {
            $data['published_locales'] = array_values(array_unique((array) $data['published_locales']));
        }

        return $data;
    }
}
