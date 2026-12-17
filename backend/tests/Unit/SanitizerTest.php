<?php

namespace Tests\Unit;

use App\Services\Pdf\DocumentPdfService;
use App\Services\Pdf\PdfMarkdown;
use App\Services\Sanitizer;
use PHPUnit\Framework\TestCase;

class SanitizerTest extends TestCase
{
    public function test_text_strips_tags_and_control_characters(): void
    {
        $this->assertSame('Hello world', Sanitizer::text("  <b>Hello</b>\x07 world  "));
        $this->assertSame("Line 1\nLine 2", Sanitizer::text("Line 1\r\n<script>x</script>Line 2", 255, true));
        $this->assertSame('abc', Sanitizer::text('abcdef', 3));
        $this->assertNull(Sanitizer::text('   '));
    }

    public function test_contact_fields(): void
    {
        $this->assertSame('a.b@example.com', Sanitizer::email('  A.B@Example.COM '));
        $this->assertSame('MA', Sanitizer::country(' ma '));
        $this->assertNull(Sanitizer::country('MAR'));
        $this->assertSame('https://aframedream.ma/fr?x=1', Sanitizer::url('https://aframedream.ma/fr?x=1'));
        $this->assertNull(Sanitizer::url('javascript:alert(1)'));
        $this->assertNull(Sanitizer::url('data:text/html,hi'));
        $this->assertSame(['utm_source' => 'ig', 'utm_campaign' => 'rn8'], Sanitizer::utm(['utm_source' => 'ig', 'utm_campaign' => 'rn8', 'foo' => 'bar']));
    }

    public function test_money_formatting_per_locale(): void
    {
        $fr = DocumentPdfService::money(16950, 'MAD', 'fr');
        $this->assertStringContainsString('16', $fr);
        $this->assertStringContainsString('950,00', $fr);
        $this->assertStringContainsString('MAD', $fr);
        $this->assertStringContainsString('16,950.00', DocumentPdfService::money(16950, 'EUR', 'en'));
        $this->assertStringContainsString('درهم', DocumentPdfService::money(100, 'MAD', 'ar'));
    }

    public function test_pdf_markdown_escapes_html(): void
    {
        $html = PdfMarkdown::toHtml("**Bold** <img src=x onerror=alert(1)>\n\n- item");
        $this->assertStringContainsString('<b>Bold</b>', $html);
        $this->assertStringNotContainsString('<img', $html);
        $this->assertStringContainsString('<li>item</li>', $html);
    }
}
