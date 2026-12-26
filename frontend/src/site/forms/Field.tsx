import { forwardRef, useMemo, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import { PhoneInput } from '@/components/PhoneInput';
import { cityOptions } from '@/lib/cities';
import { useSite } from '../context';

interface Base { label: string; error?: string; optional?: string; hint?: ReactNode; className?: string }

function Wrap({ id, label, error, optional, hint, className, children }: Base & { id: string; children: ReactNode }) {
  return (
    <div className={clsx('flex flex-col', className)}>
      <label htmlFor={id} className="field-label flex items-center justify-between gap-2">
        <span>{label}</span>
        {optional && <span className="text-[13px] font-normal normal-case tracking-normal text-mist-dim">{optional}</span>}
      </label>
      <div className="mt-auto">{children}</div>
      {hint && !error && <p className="mt-1.5 text-[13px] text-mist-dim">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-[13px] font-medium text-[#ffb4a2]" role="alert">{error}</p>}
    </div>
  );
}

export const TextField = forwardRef<HTMLInputElement, Base & InputHTMLAttributes<HTMLInputElement> & { id: string }>(
  ({ label, error, optional, hint, className, id, ...rest }, ref) => (
    <Wrap id={id} label={label} error={error} optional={optional} hint={hint} className={className}>
      <input ref={ref} id={id} className="field" aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...rest} />
    </Wrap>
  ),
);
TextField.displayName = 'TextField';

/** Phone number with the list of country codes. Use it in a react-hook-form `Controller`. */
export const PhoneField = forwardRef<HTMLInputElement, Base & { id: string; name?: string; value: string; country?: string; onChange: (value: string) => void; onBlur?: () => void }>(
  ({ label, error, optional, hint, className, id, ...rest }, ref) => {
    const { t } = useTranslation('site');
    const { locale } = useSite();
    return (
      <Wrap id={id} label={label} error={error} optional={optional} hint={hint} className={className}>
        <PhoneInput ref={ref} id={id} locale={locale} codeLabel={t('forms.phoneCode')} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...rest}
          className={clsx('field p-0 focus-within:border-glow focus-within:bg-white/18 focus-within:ring-2 focus-within:ring-glow/40', error && 'border-[#ffb4a2]')} />
      </Wrap>
    );
  },
);
PhoneField.displayName = 'PhoneField';

export const SelectField = forwardRef<HTMLSelectElement, Base & SelectHTMLAttributes<HTMLSelectElement> & { id: string; children: ReactNode }>(
  ({ label, error, optional, hint, className, id, children, ...rest }, ref) => (
    <Wrap id={id} label={label} error={error} optional={optional} hint={hint} className={className}>
      <select ref={ref} id={id} className="field cursor-pointer appearance-none truncate bg-[length:12px] bg-no-repeat pe-10 [background-position:right_16px_center] rtl:[background-position:left_16px_center]" aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%23f0f5f2' stroke-width='1.6'/%3E%3C/svg%3E\")" }}
        {...rest}>
        {children}
      </select>
    </Wrap>
  ),
);
SelectField.displayName = 'SelectField';

const OTHER_PLACE = '*';

/** City chosen in a list, or typed when it is not there: farms are often outside the towns. */
export function CityField({ id, label, optional, error, maxLength = 150, value, onChange }: Pick<Base, 'label' | 'optional' | 'error'> & { id: string; maxLength?: number; value: string; onChange: (value: string) => void }) {
  const { t } = useTranslation('site');
  const { locale } = useSite();
  const cities = useMemo(() => cityOptions(locale), [locale]);
  const [other, setOther] = useState(() => value !== '' && !cities.some((c) => c.value === value));
  return (
    <div className="flex flex-col gap-3">
      <SelectField id={id} label={label} optional={optional} error={other ? undefined : error} value={other ? OTHER_PLACE : value}
        onChange={(e) => { const typed = e.target.value === OTHER_PLACE; setOther(typed); onChange(typed ? '' : e.target.value); }}>
        <option value="">{t('forms.selectCity')}</option>
        {cities.map((c) => <option key={c.value} value={c.value}>{c.name}</option>)}
        <option value={OTHER_PLACE}>{t('forms.otherPlace')}</option>
      </SelectField>
      {other && (
        <div>
          <input className="field" aria-label={t('forms.otherPlace')} placeholder={t('forms.otherPlaceHint')} maxLength={maxLength} value={value} aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} />
          {error && <p className="mt-1.5 text-[13px] font-medium text-[#ffb4a2]" role="alert">{error}</p>}
        </div>
      )}
    </div>
  );
}

export const TextAreaField = forwardRef<HTMLTextAreaElement, Base & TextareaHTMLAttributes<HTMLTextAreaElement> & { id: string }>(
  ({ label, error, optional, hint, className, id, ...rest }, ref) => (
    <Wrap id={id} label={label} error={error} optional={optional} hint={hint} className={className}>
      <textarea ref={ref} id={id} rows={4} className="field resize-y" aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...rest} />
    </Wrap>
  ),
);
TextAreaField.displayName = 'TextAreaField';

/** Off-screen honeypot — bots fill it, humans never see it. */
export const Honeypot = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>((props, ref) => (
  <div aria-hidden="true" className="absolute -start-[9999px] h-px w-px overflow-hidden">
    <label>Website<input ref={ref} type="text" tabIndex={-1} autoComplete="off" {...props} /></label>
  </div>
));
Honeypot.displayName = 'Honeypot';
