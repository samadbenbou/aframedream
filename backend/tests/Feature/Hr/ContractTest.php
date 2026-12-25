<?php

namespace Tests\Feature\Hr;

use App\Models\Contract;
use App\Models\TeamMember;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class ContractTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    private const ADMIN = '/api/v1/admin/contracts';

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
    }

    private function drawing(bool $empty = false): string
    {
        $im = imagecreatetruecolor(300, 120);
        imagefill($im, 0, 0, imagecolorallocate($im, 255, 255, 255));
        if (! $empty) {
            imagefilledrectangle($im, 20, 50, 260, 60, imagecolorallocate($im, 0, 0, 0));
        }
        ob_start();
        imagepng($im);

        return 'data:image/png;base64,'.base64_encode((string) ob_get_clean());
    }

    public function test_a_contract_is_written_sent_and_signed(): void
    {
        $seller = $this->signIn('sales', ['locale' => 'en']);
        $client = $this->client(['city' => 'Essaouira']);
        $id = $this->postJson(self::ADMIN, ['kind' => 'client', 'title' => 'Cabin 8x8', 'locale' => 'en', 'signer_name' => 'Amine Client', 'client_id' => $client->id,
            'body' => "## Parties\n{{name}}, project {{project}}\n- first\n- second"])->assertCreated()->assertJsonPath('data.public_path', null)->json('data.id');
        $c = Contract::find($id);
        $this->assertStringContainsString('Amine Client, project {{project}}', $c->body);
        $sign = '/api/v1/signature/'.$c->token;
        $this->getJson($sign)->assertNotFound(); // still a draft

        $this->postJson(self::ADMIN."/$id/send")->assertOk()->assertJsonPath('data.status', 'sent');
        $this->assertStringContainsString('Amine Client, project …………', $c->fresh()->body);
        $this->putJson(self::ADMIN."/$id", ['title' => 'Changed'])->assertConflict();
        $page = $this->getJson($sign)->assertOk()->assertJsonMissingPath('data.signer_email')->json('data');
        $this->assertNotNull($c->fresh()->viewed_at);

        $good = ['name' => 'Amine Client', 'signature' => $this->drawing(), 'consent' => true, 'hash' => $page['hash']];
        $this->postJson($sign, ['consent' => false] + $good)->assertUnprocessable();
        $this->postJson($sign, ['signature' => $this->drawing(true)] + $good)->assertUnprocessable()->assertJsonValidationErrors('signature');
        $this->postJson($sign, ['signature' => 'data:image/png;base64,AAAA'] + $good)->assertUnprocessable();
        $this->postJson($sign, ['hash' => str_repeat('0', 64)] + $good)->assertConflict();
        $this->postJson($sign, $good)->assertOk()->assertJsonPath('data.status', 'signed');
        $this->postJson($sign, $good)->assertConflict();
        $this->postJson("$sign/decline")->assertConflict();
        $this->assertCount(1, Storage::disk('local')->allFiles('signatures'));
        $this->assertSame('Amine Client signed a contract', $seller->notifications()->first()->data['title']);

        $this->postJson(self::ADMIN."/$id/sign", ['signature' => $this->drawing()])->assertOk()->assertJsonPath('data.company_signed_name', $seller->name);
        $this->deleteJson(self::ADMIN."/$id")->assertConflict();
        $this->postJson(self::ADMIN."/$id/cancel")->assertConflict();
        $this->assertStringStartsWith('%PDF', $this->get("$sign/pdf")->assertOk()->getContent());
        $this->postJson(self::ADMIN."/$id/duplicate")->assertCreated()->assertJsonPath('data.status', 'draft')->assertJsonPath('data.signed_at', null);
    }

    public function test_a_text_changed_after_sending_cannot_be_signed(): void
    {
        $this->signIn('manager');
        $id = $this->postJson(self::ADMIN, ['kind' => 'other', 'title' => 'T', 'signer_name' => 'A B', 'body' => 'Text'])->json('data.id');
        $this->postJson(self::ADMIN."/$id/send")->assertOk();
        $c = Contract::find($id);
        $c->forceFill(['body' => 'Other text'])->save();
        $this->postJson('/api/v1/signature/'.$c->token, ['name' => 'A B', 'signature' => $this->drawing(), 'consent' => true, 'hash' => $c->content_hash])->assertConflict();
        $c->forceFill(['body' => 'Text', 'expires_on' => now()->subDays(2)])->save();
        $this->getJson('/api/v1/signature/'.$c->token)->assertJsonPath('data.status', 'expired');
        $this->postJson('/api/v1/signature/'.$c->token, ['name' => 'A B', 'signature' => $this->drawing(), 'consent' => true, 'hash' => $c->content_hash])->assertConflict();
        $this->assertCount(0, Storage::disk('local')->allFiles('signatures'));
    }

    public function test_an_amount_typed_in_an_arabic_contract_keeps_its_order(): void
    {
        $this->signIn('sales');
        $id = $this->postJson(self::ADMIN, ['kind' => 'client', 'title' => 'عقد', 'locale' => 'ar', 'signer_name' => 'أمين', 'body' => 'المبلغ 1 250 000 درهم'])->assertCreated()->json('data.id');
        $this->assertSame("المبلغ 1\u{00A0}250\u{00A0}000 درهم", Contract::find($id)->body);
    }

    public function test_employment_contracts_are_for_those_who_see_staff_records(): void
    {
        $this->signIn('hr');
        $m = TeamMember::create(['full_name' => 'Youssef', 'pay_amount' => 6000, 'national_id' => 'EE123']);
        $body = ['kind' => 'employment', 'title' => 'CDI', 'signer_name' => 'Youssef', 'team_member_id' => $m->id, 'body' => '{{national_id}} {{pay}}'];
        $id = $this->postJson(self::ADMIN, $body)->assertCreated()->json('data.id');
        $this->assertStringContainsString('EE123', Contract::find($id)->body);
        $this->postJson(self::ADMIN, ['kind' => 'client'] + $body)->assertForbidden();
        $this->postJson(self::ADMIN, ['client_id' => $this->client()->id] + $body)->assertForbidden();

        $this->signIn('sales');
        $this->getJson(self::ADMIN)->assertOk()->assertJsonCount(0, 'data');
        $this->getJson(self::ADMIN."/$id")->assertNotFound();
        $this->get(self::ADMIN."/$id/pdf")->assertNotFound();
        $this->postJson(self::ADMIN, ['kind' => 'client'] + $body)->assertForbidden();
        $this->signIn('accountant');
        $this->postJson(self::ADMIN."/$id/send")->assertForbidden();
        $this->postJson('/api/v1/admin/contract-templates', ['name' => 'X', 'kind' => 'client', 'locale' => 'fr', 'body' => 'x'])->assertForbidden();
    }
}
