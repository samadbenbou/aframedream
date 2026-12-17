import clsx from 'clsx';
import { Markdown } from '@/lib/markdown';

/**
 * The shared Markdown renderer splits blocks on blank lines; CMS content often puts a list right under a heading
 * or a paragraph ("## Title\n- item"). Separate those so nothing after the first line is lost.
 */
function normalize(src?: string | null) {
  if (!src) return src;
  return src
    .replace(/\r\n/g, '\n')
    .replace(/^(#{2,3}\s.*)\n(?=\S)/gm, '$1\n\n')
    .replace(/^((?!\s*(?:[-•]|\d+[.)])\s).+)\n(?=\s*(?:[-•]|\d+[.)])\s)/gm, '$1\n\n')
    .replace(/^(\s*(?:[-•]|\d+[.)])\s.*)\n(?=(?!\s*(?:[-•]|\d+[.)])\s)\S)/gm, '$1\n\n');
}

/** CMS Markdown rendered with brand typography. */
export function Prose({ source, className, size = 'base' }: { source?: string | null; className?: string; size?: 'base' | 'lg' }) {
  return (
    <Markdown
      source={normalize(source)}
      className={clsx(
        'prose max-w-none text-charcoal-soft prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-charcoal',
        'prose-h2:mt-10 prose-h2:text-2xl prose-h3:text-lg prose-strong:text-charcoal prose-a:text-taupe',
        'prose-li:marker:text-sage prose-blockquote:border-s-sage prose-blockquote:text-charcoal prose-blockquote:font-medium',
        size === 'lg' ? 'prose-lg' : 'prose-base',
        className,
      )}
    />
  );
}
