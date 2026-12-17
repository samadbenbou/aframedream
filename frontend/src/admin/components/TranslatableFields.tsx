/**
 * Translation editing primitives. Forms keep a single "editing language" (LangSwitcher) and every translatable
 * field shows the value for that language. Arabic inputs are rendered RTL.
 */
import { useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { ArrowDown, ArrowUp, Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { LOCALES, LOCALE_META, type Locale } from '@/lib/locales';
import { Markdown } from '@/lib/markdown';
import type { Translations } from '@/lib/types';
import { Button, Checkbox, Field, Input, Select, Textarea } from './ui';
import { useT } from '../core/i18n';
import { isFilled } from '../core/utils';

export function LangSwitcher({ value, onChange, completion, className }: {
  value: Locale; onChange: (l: Locale) => void; completion?: Partial<Record<Locale, boolean>>; className?: string;
}) {
  const { t } = useT();
  return (
    <div className={clsx('inline-flex rounded-md border border-line bg-white p-0.5 dark:border-night-3 dark:bg-night-2', className)} role="tablist" aria-label={t('cms.editing_language')}>
      {LOCALES.map((l) => (
        <button
          key={l} type="button" role="tab" aria-selected={value === l} onClick={() => onChange(l)}
          title={`${LOCALE_META[l].label} — ${completion ? (completion[l] ? t('cms.translated') : t('cms.missing_translation')) : ''}`}
          className={clsx(
            'inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-[12px] font-semibold tracking-wide transition-colors',
            value === l ? 'bg-taupe text-ivory dark:bg-sage dark:text-charcoal' : 'text-taupe hover:bg-ivory dark:text-ivory/60 dark:hover:bg-night-3',
          )}
        >
          {LOCALE_META[l].short}
          {completion && (
            <span className={clsx('h-1.5 w-1.5 rounded-full', completion[l] ? 'bg-[#6b8f55]' : value === l ? 'bg-ivory/50' : 'bg-sand dark:bg-night-3')} aria-hidden />
          )}
        </button>
      ))}
    </div>
  );
}

export function TranslationDots({ status }: { status?: Partial<Record<Locale, boolean>> | null }) {
  return (
    <span className="inline-flex gap-1" aria-label={LOCALES.filter((l) => status?.[l]).join(', ')}>
      {LOCALES.map((l) => (
        <span key={l} title={LOCALE_META[l].label}
          className={clsx('rounded px-1 text-[10px] font-semibold leading-4', status?.[l] ? 'bg-sage/30 text-[#56543a] dark:bg-sage/25 dark:text-sage-light' : 'bg-ivory text-taupe-light line-through dark:bg-night-3 dark:text-ivory/30')}>
          {LOCALE_META[l].short}
        </span>
      ))}
    </span>
  );
}

const dirFor = (l: Locale) => LOCALE_META[l].dir;

export function TrText({ label, value, onChange, lang, required, multiline, rows, hint, placeholder, error, dir }: {
  label: ReactNode; value: Translations<string> | null | undefined; onChange: (v: Translations<string>) => void; lang: Locale;
  required?: boolean; multiline?: boolean; rows?: number; hint?: ReactNode; placeholder?: string; error?: string;
  /** Override the language's direction, e.g. "auto" for slugs and URLs. */
  dir?: 'ltr' | 'rtl' | 'auto';
}) {
  const v = value ?? {};
  const set = (s: string) => onChange({ ...v, [lang]: s });
  return (
    <Field label={<>{label} <span className="ms-1 text-[10.5px] font-semibold text-taupe-light">{LOCALE_META[lang].short}</span></>} required={required} hint={hint} error={error}>
      {multiline ? (
        <Textarea dir={dir ?? dirFor(lang)} lang={lang} rows={rows ?? 3} value={v[lang] ?? ''} onChange={(e) => set(e.target.value)} placeholder={placeholder} invalid={!!error} />
      ) : (
        <Input dir={dir ?? dirFor(lang)} lang={lang} value={v[lang] ?? ''} onChange={(e) => set(e.target.value)} placeholder={placeholder} invalid={!!error} />
      )}
    </Field>
  );
}

/** Markdown textarea with live preview (same renderer as the public site). */
export function MarkdownEditor({ value, onChange, lang, rows = 12, label }: { value: string; onChange: (v: string) => void; lang: Locale; rows?: number; label?: ReactNode }) {
  const { t } = useT();
  const [mode, setMode] = useState<'edit' | 'split' | 'preview'>('split');
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {label && <span className="text-[12px] font-medium text-charcoal-soft dark:text-ivory/70">{label} <span className="ms-1 text-[10.5px] font-semibold text-taupe-light">{LOCALE_META[lang].short}</span></span>}
        <div className="inline-flex rounded border border-line text-[11.5px] dark:border-night-3">
          {(['edit', 'split', 'preview'] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={clsx('inline-flex items-center gap-1 px-2 py-1', mode === m ? 'bg-sand-light text-charcoal dark:bg-night-3 dark:text-ivory' : 'text-taupe dark:text-ivory/55', m === 'split' && 'hidden md:inline-flex')}>
              {m === 'edit' ? <Pencil className="h-3 w-3" /> : m === 'preview' ? <Eye className="h-3 w-3" /> : null}
              {t(`cms.md_${m}`)}
            </button>
          ))}
        </div>
      </div>
      <div className={clsx('grid gap-3', mode === 'split' && 'md:grid-cols-2')}>
        {mode !== 'preview' && (
          <Textarea dir={dirFor(lang)} lang={lang} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} className="font-mono text-[12.5px]" />
        )}
        {mode !== 'edit' && (
          <div dir={dirFor(lang)} lang={lang} className="prose prose-sm max-w-none overflow-auto rounded-md border border-dashed border-line bg-ivory/50 p-3 text-charcoal dark:prose-invert dark:border-night-3 dark:bg-night/40" style={{ maxHeight: rows * 26 + 24 }}>
            {value ? <Markdown source={value} /> : <p className="text-taupe-light">{t('cms.md_empty')}</p>}
          </div>
        )}
      </div>
      <p className="text-[11.5px] text-taupe dark:text-ivory/45">{t('cms.md_help')}</p>
    </div>
  );
}

export function TrMarkdown({ label, value, onChange, lang, rows }: { label: ReactNode; value: Translations<string> | null | undefined; onChange: (v: Translations<string>) => void; lang: Locale; rows?: number }) {
  const v = value ?? {};
  return <MarkdownEditor label={label} lang={lang} rows={rows} value={v[lang] ?? ''} onChange={(s) => onChange({ ...v, [lang]: s })} />;
}

function moveItem<T>(arr: T[], from: number, to: number): T[] {
  if (to < 0 || to >= arr.length) return arr;
  const copy = arr.slice();
  const [x] = copy.splice(from, 1);
  copy.splice(to, 0, x);
  return copy;
}

/** Ordered list of strings (e.g. service benefits) for one language. */
export function StringListEditor({ value, onChange, lang, addLabel }: { value: string[]; onChange: (v: string[]) => void; lang: Locale; addLabel?: string }) {
  const { t } = useT();
  return (
    <div className="space-y-2">
      {value.map((item, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input dir={dirFor(lang)} lang={lang} value={item} onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} />
          <RowActions onUp={() => onChange(moveItem(value, i, i - 1))} onDown={() => onChange(moveItem(value, i, i + 1))} onRemove={() => onChange(value.filter((_, j) => j !== i))} />
        </div>
      ))}
      <Button size="sm" variant="ghost" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => onChange([...value, ''])}>{addLabel ?? t('common.add_item')}</Button>
    </div>
  );
}

/** Ordered list of objects with string fields (features {title,text}, facts {label,value}, points…). */
export function ObjectListEditor<K extends string>({ value, onChange, fields, lang, addLabel, numeric }: {
  value: Array<Record<K, string | number>>; onChange: (v: Array<Record<K, string | number>>) => void;
  fields: Array<{ key: K; label: string; multiline?: boolean; width?: string }>; lang?: Locale; addLabel?: string; numeric?: K[];
}) {
  const { t } = useT();
  const blank = Object.fromEntries(fields.map((f) => [f.key, ''])) as Record<K, string>;
  return (
    <div className="space-y-2.5">
      {value.map((row, i) => (
        <div key={i} className="flex items-start gap-2 rounded-md border border-line/80 bg-ivory/40 p-2.5 dark:border-night-3 dark:bg-night/30">
          <div className="grid flex-1 gap-2 sm:grid-flow-col sm:auto-cols-fr">
            {fields.map((f) => {
              const val = row[f.key] ?? '';
              const isNum = numeric?.includes(f.key);
              const set = (s: string) => onChange(value.map((r, j) => (j === i ? { ...r, [f.key]: isNum ? (s === '' ? '' : Number(s)) : s } : r)));
              return f.multiline ? (
                <Textarea key={f.key} rows={2} dir={lang ? dirFor(lang) : undefined} placeholder={f.label} aria-label={f.label} value={String(val)} onChange={(e) => set(e.target.value)} />
              ) : (
                <Input key={f.key} type={isNum ? 'number' : 'text'} step="any" dir={lang && !isNum ? dirFor(lang) : undefined} placeholder={f.label} aria-label={f.label} value={String(val)} onChange={(e) => set(e.target.value)} />
              );
            })}
          </div>
          <RowActions onUp={() => onChange(moveItem(value, i, i - 1))} onDown={() => onChange(moveItem(value, i, i + 1))} onRemove={() => onChange(value.filter((_, j) => j !== i))} />
        </div>
      ))}
      <Button size="sm" variant="ghost" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => onChange([...value, { ...blank }])}>{addLabel ?? t('common.add_item')}</Button>
    </div>
  );
}

export function RowActions({ onUp, onDown, onRemove }: { onUp?: () => void; onDown?: () => void; onRemove?: () => void }) {
  const { t } = useT();
  return (
    <div className="flex shrink-0 items-center">
      {onUp && <Button size="icon" variant="ghost" className="h-8 w-8" onClick={onUp} aria-label={t('common.move_up')}><ArrowUp className="h-3.5 w-3.5" /></Button>}
      {onDown && <Button size="icon" variant="ghost" className="h-8 w-8" onClick={onDown} aria-label={t('common.move_down')}><ArrowDown className="h-3.5 w-3.5" /></Button>}
      {onRemove && <Button size="icon" variant="ghost" className="h-8 w-8 hover:text-[#9b3d33]" onClick={onRemove} aria-label={t('common.remove')}><Trash2 className="h-3.5 w-3.5" /></Button>}
    </div>
  );
}

/** Status + per-language publishing. */
export function PublishControls({ status, onStatus, locales, onLocales, completion, statuses = ['draft', 'published', 'archived'] }: {
  status?: string; onStatus?: (s: string) => void; locales: Locale[]; onLocales: (l: Locale[]) => void;
  completion?: Partial<Record<Locale, boolean>>; statuses?: string[];
}) {
  const { t } = useT();
  return (
    <div className="space-y-4">
      {onStatus && (
        <Field label={t('cms.status')}>
          <Select value={status ?? 'draft'} onChange={(e) => onStatus(e.target.value)}>
            {statuses.map((s) => <option key={s} value={s}>{t(`enums.content_status.${s}`)}</option>)}
          </Select>
        </Field>
      )}
      <div>
        <p className="mb-2 text-[12px] font-medium text-charcoal-soft dark:text-ivory/70">{t('cms.published_in')}</p>
        <div className="grid grid-cols-2 gap-2">
          {LOCALES.map((l) => (
            <Checkbox
              key={l}
              label={<span className="inline-flex items-center gap-1.5">{LOCALE_META[l].label}{completion && !completion[l] && <span className="text-[10.5px] text-[#9b6a1c]">({t('cms.incomplete')})</span>}</span>}
              checked={locales.includes(l)}
              onChange={(c) => onLocales(c ? Array.from(new Set([...locales, l])) : locales.filter((x) => x !== l))}
            />
          ))}
        </div>
        <p className="mt-2 text-[11.5px] text-taupe dark:text-ivory/45">{t('cms.published_in_help')}</p>
      </div>
    </div>
  );
}

/** Per-locale completion for a set of translatable values. */
export function completionOf(values: Array<Translations<unknown> | null | undefined>): Record<Locale, boolean> {
  return Object.fromEntries(LOCALES.map((l) => [l, values.every((v) => isFilled(v?.[l]))])) as Record<Locale, boolean>;
}
