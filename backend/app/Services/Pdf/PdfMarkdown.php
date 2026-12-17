<?php

namespace App\Services\Pdf;

/** Minimal, safe Markdown → HTML for CMS text in PDFs (input is escaped first; same subset as the website renderer). */
final class PdfMarkdown
{
    public static function toHtml(?string $source): string
    {
        if (! $source) {
            return '';
        }
        $blocks = preg_split("/\n{2,}/", str_replace("\r\n", "\n", trim($source)));
        $html = '';
        foreach ($blocks as $block) {
            $lines = array_values(array_filter(explode("\n", $block), fn ($l) => trim($l) !== ''));
            if (! $lines) {
                continue;
            }
            if (preg_match('/^###\s/', $lines[0])) {
                $html .= '<h4>'.self::inline(preg_replace('/^###\s/', '', $lines[0])).'</h4>';
            } elseif (preg_match('/^##\s/', $lines[0])) {
                $html .= '<h3>'.self::inline(preg_replace('/^##\s/', '', $lines[0])).'</h3>';
            } elseif (count(array_filter($lines, fn ($l) => preg_match('/^\s*[-•]\s/', $l))) === count($lines)) {
                $html .= '<ul>'.implode('', array_map(fn ($l) => '<li>'.self::inline(preg_replace('/^\s*[-•]\s/', '', $l)).'</li>', $lines)).'</ul>';
            } elseif (count(array_filter($lines, fn ($l) => preg_match('/^\s*\d+[.)]\s/', $l))) === count($lines)) {
                $html .= '<ol>'.implode('', array_map(fn ($l) => '<li>'.self::inline(preg_replace('/^\s*\d+[.)]\s/', '', $l)).'</li>', $lines)).'</ol>';
            } else {
                $html .= '<p>'.implode('<br>', array_map(fn ($l) => self::inline(preg_replace('/^>\s?/', '', $l)), $lines)).'</p>';
            }
        }

        return $html;
    }

    private static function inline(string $text): string
    {
        $text = e($text);
        $text = preg_replace('/\*\*([^*]+)\*\*/', '<b>$1</b>', $text);
        $text = preg_replace('/\*([^*]+)\*/', '<i>$1</i>', $text);

        return preg_replace('/\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+|tel:[^)\s]+)\)/', '<a href="$2">$1</a>', $text);
    }
}
