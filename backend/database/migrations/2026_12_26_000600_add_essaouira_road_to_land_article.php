<?php

use App\Models\BlogPost;
use App\Support\Cms\CmsCache;
use Illuminate\Database\Migrations\Migration;

/**
 * Adds the part on Ounagha, Tafetachte and Chichaoua to the land article, on a site that already has it.
 * A language whose text no longer has the heading that follows is left as it is.
 */
return new class extends Migration
{
    private const SLUG = 'buying-land-in-morocco-as-a-foreigner';

    /** The heading of the new part => the heading it goes before. */
    private const HEADINGS = [
        'fr' => ['## Sur la route d’Essaouira', '## Les vérifications avant de signer'],
        'ar' => ['## على طريق الصويرة', '## ما يجب التحقق منه قبل التوقيع'],
        'en' => ['## On the Essaouira road', '## Checks before you sign'],
        'es' => ['## En la carretera de Esauira', '## Comprobaciones antes de firmar'],
    ];

    public function up(): void
    {
        $this->change(fn (string $body, string $part, string $new, string $next) => str_contains($body, $new) ? $body : str_replace($next, $part.$next, $body));
    }

    public function down(): void
    {
        $this->change(fn (string $body, string $part) => str_replace($part, '', $body));
    }

    private function change(Closure $edit): void
    {
        $post = BlogPost::query()->whereSlug(self::SLUG, 'en')->first();
        if (! $post) {
            return;
        }
        $source = (require database_path('seeders/content/posts/'.self::SLUG.'.php'))['body'];
        $body = $post->body;
        foreach (self::HEADINGS as $locale => [$new, $next]) {
            $start = strpos($source[$locale], $new);
            $part = substr($source[$locale], $start, strpos($source[$locale], $next) - $start);
            if (isset($body[$locale])) {
                $body[$locale] = $edit($body[$locale], $part, $new, $next);
            }
        }
        $post->update(['body' => $body]);
        CmsCache::bump();
    }
};
