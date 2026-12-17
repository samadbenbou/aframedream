<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Resources\Cms\FaqCmsResource;
use App\Models\Faq;
use App\Support\Cms\Translatable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

class FaqController extends CmsCrudController
{
    protected string $model = Faq::class;

    protected string $resource = FaqCmsResource::class;

    protected string $titleField = 'question';

    protected array $with = ['service:id,title'];

    protected function filter(Builder $query, Request $request): void
    {
        $query->when($request->filled('context'), fn ($q) => $q->where('context', $request->query('context')))
            ->when($request->filled('service_id'), fn ($q) => $q->where('service_id', (int) $request->query('service_id')));
    }

    protected function rules(Request $request, ?Model $model): array
    {
        return Translatable::string('question', $model === null, 300)
            + Translatable::string('answer', $model === null, 5000)
            + [
                'context' => [$model ? 'sometimes' : 'required', 'in:'.implode(',', Faq::CONTEXTS)],
                'service_id' => ['nullable', 'required_if:context,service', 'integer', 'exists:services,id'],
                'sort_order' => ['nullable', 'integer', 'min:0'],
            ];
    }
}
