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
    .replace(/^(#{1,4}\s.*)\n(?=\S)/gm, '$1\n\n')
    .replace(/^((?!\s*(?:[-•]|\d+[.)])\s).+)\n(?=\s*(?:[-•]|\d+[.)])\s)/gm, '$1\n\n')
    .replace(/^(\s*(?:[-•]|\d+[.)])\s.*)\n(?=(?!\s*(?:[-•]|\d+[.)])\s)\S)/gm, '$1\n\n');
}

/** CMS Markdown rendered with brand typography. */
export function Prose({ source, className, size = 'base' }: { source?: string | null; className?: string; size?: 'base' | 'lg' }) {
  return (
    <Markdown
      source={normalize(source)}
      className={clsx(
        'prose max-w-none text-mist-dim prose-headings:font-semibold prose-headings:text-mist',
        'prose-h2:mt-12 prose-h2:text-2xl sm:prose-h2:text-3xl prose-h3:text-xl sm:prose-h3:text-2xl prose-h4:text-lg sm:prose-h4:text-xl prose-strong:text-mist prose-a:text-mist-dim',
        'prose-li:marker:text-glow prose-blockquote:border-s-glow prose-blockquote:text-mist prose-blockquote:font-medium',
        size === 'lg' ? 'prose-lg' : 'prose-base',
        className,
      )}
    />
  );
}
