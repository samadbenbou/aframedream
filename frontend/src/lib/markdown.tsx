/**
 * Tiny, safe Markdown renderer for CMS content (no raw HTML is ever injected).
 * Supports: ## / ### / #### headings (a single # becomes ##: the page title is the only h1), paragraphs, - / 1. lists, **bold**, *italic*, [links](https://…), > quotes, line breaks.
 */
import { Fragment, type ReactNode } from 'react';

function inline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(((?:https?:\/\/|mailto:|tel:|\/)[^)\s]+)\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${keyPrefix}-${i++}`;
    if (m[2]) out.push(<strong key={k}>{inline(m[2], k)}</strong>);
    else if (m[3]) out.push(<em key={k}>{inline(m[3], k)}</em>);
    else if (m[4] && m[5]) {
      const external = /^https?:/.test(m[5]);
      out.push(
        <a key={k} href={m[5]} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="underline decoration-sage underline-offset-4 hover:text-taupe">
          {m[4]}
        </a>,
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ source, className }: { source?: string | null; className?: string }) {
  if (!source) return null;
  // Headings always form their own block, even when the next line follows without a blank line.
  const blocks = source
    .replace(/\r\n/g, '\n')
    .replace(/^(#{1,4}\s.*)$/gm, '\n$1\n')
    .split(/\n{2,}/);
  return (
    <div className={className}>
      {blocks.map((block, bi) => {
        const lines = block.split('\n').filter((l) => l.trim() !== '');
        if (!lines.length) return null;
        const first = lines[0];
        if (/^####\s/.test(first)) return <h4 key={bi}>{inline(first.replace(/^####\s/, ''), `h${bi}`)}</h4>;
        if (/^###\s/.test(first)) return <h3 key={bi}>{inline(first.replace(/^###\s/, ''), `h${bi}`)}</h3>;
        if (/^##?\s/.test(first)) return <h2 key={bi}>{inline(first.replace(/^##?\s/, ''), `h${bi}`)}</h2>;
        if (lines.every((l) => /^\s*[-•]\s/.test(l)))
          return <ul key={bi}>{lines.map((l, li) => <li key={li}>{inline(l.replace(/^\s*[-•]\s/, ''), `u${bi}${li}`)}</li>)}</ul>;
        if (lines.every((l) => /^\s*\d+[.)]\s/.test(l)))
          return <ol key={bi}>{lines.map((l, li) => <li key={li}>{inline(l.replace(/^\s*\d+[.)]\s/, ''), `o${bi}${li}`)}</li>)}</ol>;
        if (lines.every((l) => /^>\s?/.test(l)))
          return <blockquote key={bi}>{inline(lines.map((l) => l.replace(/^>\s?/, '')).join(' '), `q${bi}`)}</blockquote>;
        return (
          <p key={bi}>
            {lines.map((l, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                {inline(l, `p${bi}${li}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
