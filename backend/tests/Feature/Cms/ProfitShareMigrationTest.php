<?php

namespace Tests\Feature\Cms;

use App\Models\CollectionItem;
use App\Models\Faq;
use App\Models\PageSection;
use Database\Seeders\ContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProfitShareMigrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_existing_site_gets_the_profit_share_and_keeps_its_own_texts(): void
    {
        Storage::fake('public');
        $this->seed(ContentSeeder::class);
        // Back to the site as it was, with the French step rewritten by the owner
        CollectionItem::query()->where('group', 'investment_facts')->orderByDesc('sort_order')->first()
            ->update(['title' => ['en' => '4', 'fr' => '4'], 'body' => ['en' => 'Cabin sizes, from 6 × 6 m to 12 × 12 m.']]);
        Faq::query()->where('context', 'investment')->orderBy('sort_order')->skip(4)->first()->delete();
        $model = PageSection::query()->where('page', 'investment')->where('key', 'model')->first();
        $content = $model->content;
        $content['en']['items'][3]['text'] = 'Your share of the income is set in a signed agreement. It depends on real rentals and is not guaranteed.';
        $content['fr']['items'][3]['text'] = 'Mon texte';
        $model->update(['content' => $content]);
        $questions = Faq::query()->where('context', 'investment')->count();

        $migration = require database_path('migrations/2026_12_26_000300_add_profit_share.php');
        $migration->up();
        $migration->up(); // running it again changes nothing

        $page = $this->getJson('/api/v1/pages/investment?locale=en')->assertOk()
            ->assertJsonCount(4, 'data.collections.investment_facts')
            ->assertJsonPath('data.collections.investment_facts.3.title', '10%');
        $this->assertStringContainsString('10% of the project’s profits', $page->json('data.sections.model.content.items.3.text'));
        $this->getJson('/api/v1/pages/investment?locale=fr')->assertJsonPath('data.sections.model.content.items.3.text', 'Mon texte');
        $this->assertSame($questions + 1, Faq::query()->where('context', 'investment')->count());
        $this->getJson('/api/v1/faqs?context=investment&locale=en')->assertJsonPath('data.4.question', 'What do I receive as an investor?');
    }

    public function test_the_profit_share_is_said_to_be_for_each_investor(): void
    {
        Storage::fake('public');
        $this->seed(ContentSeeder::class);
        $fact = CollectionItem::query()->where('group', 'investment_facts')->orderByDesc('sort_order')->first();
        $expected = $fact->body;
        $fact->update(['body' => ['en' => 'The investor’s share of the project’s profits. It depends on real results and is not guaranteed.', 'fr' => 'Mon texte'] + $expected]);

        $migration = require database_path('migrations/2026_12_26_000500_profit_share_per_investor.php');
        $migration->up();
        $migration->up(); // running it again changes nothing

        $this->assertEquals(['fr' => 'Mon texte'] + $expected, $fact->fresh()->body);
    }
}
