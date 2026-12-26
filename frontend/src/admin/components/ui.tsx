/* Admin UI primitives — brand-consistent, light/dark aware. */
import {
  cloneElement, createContext, forwardRef, isValidElement, useCallback, useContext, useEffect, useId, useMemo, useRef, useState,
  type ButtonHTMLAttributes, type ComponentProps, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Eye, EyeOff, Info, Loader2, X, XCircle } from 'lucide-react';
import { PhoneInput as BasePhoneInput } from '@/components/PhoneInput';
import { cityOptions } from '@/lib/cities';
import { useT } from '../core/i18n';
import { useAdminLocale } from '../core/locale';

/* ---------- Buttons ---------- */
type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle';
type BtnSize = 'sm' | 'md' | 'icon';
const btnBase =
  'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-taupe whitespace-nowrap';
const btnVariants: Record<BtnVariant, string> = {
  primary: 'bg-taupe text-ivory hover:bg-charcoal dark:bg-sage dark:text-charcoal dark:hover:bg-sand',
  secondary:
    'border border-line bg-white text-charcoal hover:border-taupe/60 hover:bg-ivory dark:border-night-3 dark:bg-night-2 dark:text-ivory dark:hover:bg-night-3',
  ghost: 'text-charcoal-soft hover:bg-sand-light/70 hover:text-charcoal dark:text-ivory/75 dark:hover:bg-night-3 dark:hover:text-ivory',
  danger: 'bg-[#9b3d33] text-white hover:bg-[#7f3129]',
  subtle: 'bg-sand-light text-charcoal hover:bg-sand dark:bg-night-3 dark:text-ivory dark:hover:bg-night-3/70',
};
const btnSizes: Record<BtnSize, string> = { sm: 'h-8 px-3 text-[12.5px]', md: 'h-10 px-4 text-[13.5px]', icon: 'h-9 w-9 p-0' };

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant; size?: BtnSize; loading?: boolean; icon?: ReactNode;
}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', loading, icon, className, children, disabled, type = 'button', ...rest }, ref,
) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading} className={clsx(btnBase, btnVariants[variant], btnSizes[size], className)} {...rest}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export function buttonClass(variant: BtnVariant = 'secondary', size: BtnSize = 'md', extra?: string) {
  return clsx(btnBase, btnVariants[variant], btnSizes[size], extra);
}

/* ---------- Form controls ---------- */
const inputBase =
  'h-10 rounded-md border border-line bg-white px-3 text-[13.5px] text-charcoal placeholder:text-taupe-light focus:border-taupe focus:outline-none focus:ring-2 focus:ring-taupe/15 disabled:opacity-60 dark:border-night-3 dark:bg-night dark:text-ivory dark:placeholder:text-ivory/35 dark:focus:border-sage dark:focus:ring-sage/20';
export const inputClass = `${inputBase} w-full`;
/** Full width unless the caller sets its own width (there is no class merging here). */
const sized = (className?: string) => clsx(inputBase, !/(^|\s)w-/.test(className ?? '') && 'w-full', className);

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(function Input(
  { className, invalid, ...rest }, ref,
) {
  return <input ref={ref} className={clsx(sized(className), invalid && 'border-[#9b3d33] focus:border-[#9b3d33]')} aria-invalid={invalid || undefined} {...rest} />;
});

/** Password field with a button that shows or hides what is typed. Passwords read left to right in every language. */
export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'dir'> & { invalid?: boolean }>(function PasswordInput(
  { className, ...rest }, ref,
) {
  const { t } = useT();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div dir="ltr" className="relative">
      <Input ref={ref} type={visible ? 'text' : 'password'} className={clsx('pr-11', className)} autoCapitalize="none" autoCorrect="off" spellCheck={false} {...rest} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={t(visible ? 'auth.hide_password' : 'auth.show_password')}
        title={t(visible ? 'auth.hide_password' : 'auth.show_password')}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded text-taupe hover:text-charcoal focus-visible:outline-2 focus-visible:-outline-offset-2 dark:text-ivory/55 dark:hover:text-ivory"
      >
        <Icon className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(function Textarea(
  { className, invalid, rows = 4, ...rest }, ref,
) {
  return (
    <textarea ref={ref} rows={rows} className={clsx(inputClass, 'h-auto py-2.5 leading-relaxed', invalid && 'border-[#9b3d33]', className)} aria-invalid={invalid || undefined} {...rest} />
  );
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(function Select(
  { className, invalid, children, ...rest }, ref,
) {
  return (
    <select ref={ref} className={clsx(sized(className), 'pe-8', invalid && 'border-[#9b3d33]')} aria-invalid={invalid || undefined} {...rest}>
      {children}
    </select>
  );
});

/** Phone number with the list of country codes. `country`: the one chosen in the same form, whose code is proposed. */
export function PhoneInput({ className, ...rest }: Omit<ComponentProps<typeof BasePhoneInput>, 'locale' | 'codeLabel'>) {
  const { t } = useT();
  const { locale } = useAdminLocale();
  return (
    <BasePhoneInput autoComplete="off" maxLength={34} locale={locale} codeLabel={t('common.phone_code')} {...rest}
      className={clsx(sized(className), 'px-0! focus-within:border-taupe focus-within:ring-2 focus-within:ring-taupe/15 dark:focus-within:border-sage dark:focus-within:ring-sage/20')} />
  );
}

/** City as free text, with the cities of Morocco suggested unless the form says it is another country. */
export const CityInput = forwardRef<HTMLInputElement, ComponentProps<typeof Input> & { country?: string | null }>(function CityInput({ country, ...rest }, ref) {
  const { locale } = useAdminLocale();
  const list = useId();
  const cities = useMemo(() => cityOptions(locale), [locale]);
  return (
    <>
      <Input ref={ref} list={!country || country === 'MA' ? list : undefined} autoComplete="off" {...rest} />
      <datalist id={list}>{cities.map((c) => <option key={c.value} value={c.value}>{c.name}</option>)}</datalist>
    </>
  );
});

const LABELABLE = new Set<unknown>(['input', 'select', 'textarea']);

export function Field({ label, error, hint, children, className, required, htmlFor }: {
  label?: ReactNode; error?: string | null; hint?: ReactNode; children: ReactNode; className?: string; required?: boolean; htmlFor?: string;
}) {
  const autoId = useId();
  // Tie the label to a single form control child when the caller didn't pass htmlFor.
  let control = children;
  let forId = htmlFor;
  if (!forId && label && isValidElement<{ id?: string }>(children) && (LABELABLE.has(children.type) || children.type === Input || children.type === PhoneInput || children.type === CityInput || children.type === Select || children.type === Textarea)) {
    forId = children.props.id ?? autoId;
    if (!children.props.id) control = cloneElement(children, { id: forId });
  }
  return (
    <div className={clsx('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={forId} className="text-[12px] font-medium text-charcoal-soft dark:text-ivory/70">
          {label}
          {required && <span className="ms-0.5 text-[#9b3d33]">*</span>}
        </label>
      )}
      {control}
      {error ? <p className="text-[12px] text-[#9b3d33] dark:text-[#e59a8f]">{error}</p> : hint ? <p className="text-[12px] text-taupe dark:text-ivory/50">{hint}</p> : null}
    </div>
  );
}

export function Checkbox({ label, checked, onChange, disabled, className }: {
  label: ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; className?: string;
}) {
  return (
    <label className={clsx('inline-flex cursor-pointer select-none items-center gap-2 text-[13px] text-charcoal dark:text-ivory/90', disabled && 'cursor-not-allowed opacity-60', className)}>
      <input type="checkbox" className="h-4 w-4 rounded border-line accent-taupe dark:accent-sage" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode; disabled?: boolean }) {
  const id = useId();
  return (
    <span className="inline-flex items-center gap-2.5">
      <button
        id={id} type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
        className={clsx('relative h-5 w-9 shrink-0 rounded-full transition-colors', checked ? 'bg-taupe dark:bg-sage' : 'bg-sand dark:bg-night-3', disabled && 'opacity-50')}
      >
        <span className={clsx('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all', checked ? 'start-[18px]' : 'start-0.5')} />
      </button>
      {label && <label htmlFor={id} className="cursor-pointer text-[13px] text-charcoal dark:text-ivory/85">{label}</label>}
    </span>
  );
}

/* ---------- Surfaces ---------- */
export function Card({ children, className, padded = true }: { children: ReactNode; className?: string; padded?: boolean }) {
  return <div className={clsx('min-w-0 rounded-lg border border-line bg-white dark:border-night-3 dark:bg-night-2', padded && 'p-5', className)}>{children}</div>;
}

export function CardHeader({ title, subtitle, actions, className }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={clsx('mb-4 flex flex-wrap items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        <h2 className="text-[14.5px] font-semibold text-charcoal dark:text-ivory">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[12.5px] text-taupe dark:text-ivory/55">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, back }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; back?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back}
        <h1 className="truncate text-[22px] font-semibold tracking-tight text-charcoal dark:text-ivory">{title}</h1>
        {subtitle && <p className="mt-1 text-[13px] text-taupe dark:text-ivory/55">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export type Tone = 'neutral' | 'taupe' | 'sage' | 'sand' | 'success' | 'warning' | 'danger' | 'info' | 'dark';
const tones: Record<Tone, string> = {
  neutral: 'bg-ivory text-charcoal-soft border-line dark:bg-night-3 dark:text-ivory/75 dark:border-night-3',
  taupe: 'bg-taupe/10 text-taupe-dark border-taupe/25 dark:bg-taupe/25 dark:text-sand dark:border-taupe/40',
  sage: 'bg-sage/20 text-[#5f5d43] border-sage/45 dark:bg-sage/20 dark:text-sage-light dark:border-sage/35',
  sand: 'bg-sand/45 text-charcoal border-sand dark:bg-sand/15 dark:text-sand dark:border-sand/25',
  success: 'bg-[#e6eedf] text-[#3f5b31] border-[#c9d9bc] dark:bg-[#3f5b31]/30 dark:text-[#c3d8b3] dark:border-[#3f5b31]/50',
  warning: 'bg-[#f6ead2] text-[#7a5418] border-[#ead3a4] dark:bg-[#7a5418]/30 dark:text-[#ecc98a] dark:border-[#7a5418]/50',
  danger: 'bg-[#f5e1de] text-[#8a352c] border-[#e8c1bb] dark:bg-[#8a352c]/30 dark:text-[#eba79d] dark:border-[#8a352c]/50',
  info: 'bg-[#e3e9ee] text-[#3a5163] border-[#c7d3dc] dark:bg-[#3a5163]/35 dark:text-[#b6c9d8] dark:border-[#3a5163]/55',
  dark: 'bg-charcoal text-ivory border-charcoal dark:bg-ivory dark:text-charcoal dark:border-ivory',
};
export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return <span className={clsx('inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11.5px] font-medium leading-5', tones[tone], className)}>{children}</span>;
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={clsx('h-5 w-5 animate-spin text-taupe dark:text-sage', className)} aria-hidden />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('animate-pulse rounded-md bg-sand-light dark:bg-night-3', className)} aria-hidden />;
}

export function SkeletonRows({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-3 p-4" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4">
          {Array.from({ length: cols }).map((__, j) => <Skeleton key={j} className={clsx('h-4', j === 0 ? 'w-1/4' : 'flex-1')} />)}
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, description, action, className }: { icon?: ReactNode; title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={clsx('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      {icon && <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-sand-light text-taupe dark:bg-night-3 dark:text-sage">{icon}</div>}
      <p className="text-[14px] font-semibold text-charcoal dark:text-ivory">{title}</p>
      {description && <p className="mt-1 max-w-md text-[13px] text-taupe dark:text-ivory/55">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useT();
  const status = (error as { status?: number })?.status;
  return (
    <EmptyState
      icon={<AlertTriangle className="h-5 w-5" />}
      title={status === 403 ? t('errors.forbidden_title') : status === 404 ? t('errors.not_found_title') : t('errors.generic_title')}
      description={status === 403 ? t('errors.forbidden_text') : (error as Error)?.message || t('errors.generic_text')}
      action={onRetry && status !== 403 && status !== 404 ? <Button onClick={onRetry}>{t('common.retry')}</Button> : undefined}
    />
  );
}

/* ---------- Table ---------- */
export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={clsx('relative overflow-x-auto', className)}>
      <table className="w-full min-w-[640px] border-collapse text-[13px]">{children}</table>
    </div>
  );
}
export function Th({ children, className, onClick, sorted }: { children?: ReactNode; className?: string; onClick?: () => void; sorted?: 'asc' | 'desc' | null }) {
  return (
    <th
      scope="col"
      className={clsx(
        'border-b border-line bg-ivory/60 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-taupe dark:border-night-3 dark:bg-night/40 dark:text-ivory/55',
        !className?.includes('text-end') && 'text-start',
        onClick && 'cursor-pointer select-none hover:text-charcoal dark:hover:text-ivory',
        className,
      )}
      onClick={onClick}
      aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}
    >
      {children}
      {sorted && <span className="ms-1" aria-hidden>{sorted === 'asc' ? '↑' : '↓'}</span>}
    </th>
  );
}
export function Td({ children, className, colSpan }: { children?: ReactNode; className?: string; colSpan?: number }) {
  return <td colSpan={colSpan} className={clsx('border-b border-line/70 px-4 py-3 align-middle text-charcoal dark:border-night-3/70 dark:text-ivory/90', className)}>{children}</td>;
}
export function Tr({ children, onClick, className }: { children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <tr
      onClick={onClick}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter') onClick(); } : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={clsx('transition-colors', onClick && 'cursor-pointer hover:bg-ivory/80 focus:bg-ivory dark:hover:bg-night-3/40 dark:focus:bg-night-3/40', className)}
    >
      {children}
    </tr>
  );
}

export function Pagination({ meta, onPage, perPage, onPerPage }: {
  meta?: { current_page: number; last_page: number; total: number; from: number | null; to: number | null; per_page: number };
  onPage: (p: number) => void; perPage?: number; onPerPage?: (n: number) => void;
}) {
  const { t } = useT();
  if (!meta) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-[12.5px] text-taupe dark:border-night-3 dark:text-ivory/55">
      <span>{t('common.showing', { from: meta.from ?? 0, to: meta.to ?? 0, total: meta.total })}</span>
      <div className="flex items-center gap-2">
        {onPerPage && (
          <Select className="h-8 w-auto text-[12.5px]" value={perPage ?? meta.per_page} onChange={(e) => onPerPage(Number(e.target.value))} aria-label={t('common.per_page')}>
            {[15, 25, 50, 100].map((n) => <option key={n} value={n}>{t('common.n_per_page', { n })}</option>)}
          </Select>
        )}
        <Button size="icon" variant="ghost" disabled={meta.current_page <= 1} onClick={() => onPage(meta.current_page - 1)} aria-label={t('common.previous')}>
          <ChevronLeft className="flip-rtl h-4 w-4" />
        </Button>
        <span className="tabular-nums">{meta.current_page} / {Math.max(1, meta.last_page)}</span>
        <Button size="icon" variant="ghost" disabled={meta.current_page >= meta.last_page} onClick={() => onPage(meta.current_page + 1)} aria-label={t('common.next')}>
          <ChevronRight className="flip-rtl h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

/* ---------- Tabs ---------- */
export function Tabs<T extends string>({ tabs, value, onChange, className, scroll }: {
  tabs: Array<{ value: T; label: ReactNode; badge?: ReactNode }>; value: T; onChange: (v: T) => void; className?: string;
  /** Keep the tabs on one line and let them scroll sideways (narrow columns). */
  scroll?: boolean;
}) {
  return (
    <div role="tablist" className={clsx('flex gap-1 border-b border-line dark:border-night-3', scroll ? 'flex-nowrap overflow-x-auto overflow-y-hidden pb-px [scrollbar-width:none]' : 'flex-wrap', className)}>
      {tabs.map((tab) => (
        <button
          key={tab.value} type="button" role="tab" aria-selected={tab.value === value} onClick={() => onChange(tab.value)}
          className={clsx(
            '-mb-px inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 py-2 text-[13px] font-medium transition-colors',
            scroll ? 'px-2.5' : 'px-3',
            tab.value === value ? 'border-taupe text-charcoal dark:border-sage dark:text-ivory' : 'border-transparent text-taupe hover:text-charcoal dark:text-ivory/55 dark:hover:text-ivory',
          )}
        >
          {tab.label}
          {typeof tab.badge === 'number' || typeof tab.badge === 'string'
            ? <span className="min-w-[18px] rounded-full bg-sand-light px-1.5 text-center text-[10.5px] font-semibold leading-[18px] text-charcoal dark:bg-night-3 dark:text-ivory">{tab.badge}</span>
            : tab.badge}
        </button>
      ))}
    </div>
  );
}

/* ---------- Overlays ---------- */
function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', fn);
    return () => document.removeEventListener('keydown', fn);
  }, [open, onClose]);
}

function useFocusTrapInit(open: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const id = requestAnimationFrame(() => {
      const el = ref.current?.querySelector<HTMLElement>('[data-autofocus], input:not([type=hidden]), textarea, select, button:not([data-close])');
      (el ?? ref.current)?.focus();
    });
    const body = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      cancelAnimationFrame(id);
      document.body.style.overflow = body;
      prev?.focus?.();
    };
  }, [open]);
  return ref;
}

export function Modal({ open, onClose, title, children, footer, size = 'md' }: {
  open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  useEscape(open, onClose);
  const ref = useFocusTrapInit(open);
  const { t } = useT();
  if (!open) return null;
  const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-charcoal/45 backdrop-blur-[1px]" onClick={onClose} />
      <div ref={ref} tabIndex={-1} className={clsx('relative flex max-h-[92vh] w-full flex-col rounded-t-xl bg-white shadow-2xl outline-none sm:rounded-xl dark:bg-night-2', widths[size])}>
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 dark:border-night-3">
          <h2 className="text-[15px] font-semibold text-charcoal dark:text-ivory">{title}</h2>
          <Button data-close size="icon" variant="ghost" onClick={onClose} aria-label={t('common.close')}><X className="h-4 w-4" /></Button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3.5 dark:border-night-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function Drawer({ open, onClose, title, children, footer, width = 'max-w-2xl' }: {
  open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; width?: string;
}) {
  useEscape(open, onClose);
  const ref = useFocusTrapInit(open);
  const { t } = useT();
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[70] flex justify-end" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-charcoal/40" onClick={onClose} />
      <div ref={ref} tabIndex={-1} className={clsx('relative flex h-full w-full flex-col bg-ivory shadow-2xl outline-none dark:bg-night', width)}>
        <div className="flex items-center justify-between gap-4 border-b border-line bg-white px-5 py-4 dark:border-night-3 dark:bg-night-2">
          <h2 className="truncate text-[15px] font-semibold text-charcoal dark:text-ivory">{title}</h2>
          <Button data-close size="icon" variant="ghost" onClick={onClose} aria-label={t('common.close')}><X className="h-4 w-4" /></Button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-white px-5 py-3.5 dark:border-night-3 dark:bg-night-2">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/* ---------- Toasts ---------- */
type ToastTone = 'success' | 'error' | 'info';
interface ToastItem { id: number; tone: ToastTone; message: ReactNode }
const ToastCtx = createContext<(message: ReactNode, tone?: ToastTone) => void>(() => undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((message: ReactNode, tone: ToastTone = 'success') => {
    const id = Date.now() + Math.random();
    setItems((xs) => [...xs, { id, tone, message }]);
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), tone === 'error' ? 6500 : 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      {createPortal(
        <div className="pointer-events-none fixed bottom-4 end-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite" role="status">
          {items.map((it) => (
            <div key={it.id} className="pointer-events-auto flex items-start gap-3 rounded-lg border border-line bg-white px-4 py-3 text-[13px] text-charcoal shadow-lg dark:border-night-3 dark:bg-night-2 dark:text-ivory">
              {it.tone === 'success' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4d6b3c]" /> : it.tone === 'error' ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9b3d33]" /> : <Info className="mt-0.5 h-4 w-4 shrink-0 text-taupe" />}
              <div className="flex-1">{it.message}</div>
              <button type="button" className="text-taupe hover:text-charcoal dark:hover:text-ivory" onClick={() => setItems((xs) => xs.filter((x) => x.id !== it.id))} aria-label="×"><X className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>,
        document.body,
      )}
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

/* ---------- Confirm ---------- */
interface ConfirmOpts { title: ReactNode; message?: ReactNode; confirmLabel?: ReactNode; danger?: boolean }
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { t } = useT();
  const [state, setState] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setState({ ...o, resolve })), []);
  const close = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };
  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      <Modal
        open={!!state} onClose={() => close(false)} title={state?.title} size="sm"
        footer={
          <>
            <Button onClick={() => close(false)}>{t('common.cancel')}</Button>
            <Button data-autofocus variant={state?.danger ? 'danger' : 'primary'} onClick={() => close(true)}>{state?.confirmLabel ?? t('common.confirm')}</Button>
          </>
        }
      >
        {state?.message && <p className="text-[13.5px] leading-relaxed text-charcoal-soft dark:text-ivory/75">{state.message}</p>}
      </Modal>
    </ConfirmCtx.Provider>
  );
}
export const useConfirm = () => useContext(ConfirmCtx);

/* ---------- Misc ---------- */
export function Dl({ items, className }: { items: Array<[ReactNode, ReactNode]>; className?: string }) {
  return (
    <dl className={clsx('grid grid-cols-[minmax(110px,35%)_1fr] gap-x-4 gap-y-2.5 text-[13px]', className)}>
      {items.map(([k, v], i) => (
        <div key={i} className="contents">
          <dt className="text-taupe dark:text-ivory/55">{k}</dt>
          <dd className="min-w-0 break-words text-charcoal dark:text-ivory/90">{typeof v === 'string' || typeof v === 'number' ? <bdi>{v}</bdi> : (v ?? '—')}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={clsx('h-1.5 w-full overflow-hidden rounded-full bg-sand-light dark:bg-night-3', className)} role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-taupe dark:bg-sage" style={{ width: `${v}%` }} />
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={clsx('relative', className)}>
      <svg className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe-light" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
      </svg>
      <Input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="ps-9" aria-label={placeholder} />
    </div>
  );
}
