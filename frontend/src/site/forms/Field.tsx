import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import clsx from 'clsx';

interface Base { label: string; error?: string; optional?: string; hint?: ReactNode; className?: string }

function Wrap({ id, label, error, optional, hint, className, children }: Base & { id: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label flex items-center justify-between gap-2">
        <span>{label}</span>
        {optional && <span className="text-[10px] font-normal normal-case tracking-normal text-taupe-light">{optional}</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-[12px] text-taupe">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-[12px] font-medium text-[#8a3b2e]" role="alert">{error}</p>}
    </div>
  );
}

export const TextField = forwardRef<HTMLInputElement, Base & InputHTMLAttributes<HTMLInputElement> & { id: string }>(
  ({ label, error, optional, hint, className, id, ...rest }, ref) => (
    <Wrap id={id} label={label} error={error} optional={optional} hint={hint} className={className}>
      <input ref={ref} id={id} className={clsx('field', error && 'border-[#8a3b2e]')} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...rest} />
    </Wrap>
  ),
);
TextField.displayName = 'TextField';

export const SelectField = forwardRef<HTMLSelectElement, Base & SelectHTMLAttributes<HTMLSelectElement> & { id: string; children: ReactNode }>(
  ({ label, error, optional, hint, className, id, children, ...rest }, ref) => (
    <Wrap id={id} label={label} error={error} optional={optional} hint={hint} className={className}>
      <select ref={ref} id={id} className={clsx('field cursor-pointer appearance-none bg-[length:12px] bg-no-repeat', error && 'border-[#8a3b2e]')} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%23716B63' stroke-width='1.4'/%3E%3C/svg%3E\")", backgroundPosition: 'right 2px center' }}
        {...rest}>
        {children}
      </select>
    </Wrap>
  ),
);
SelectField.displayName = 'SelectField';

export const TextAreaField = forwardRef<HTMLTextAreaElement, Base & TextareaHTMLAttributes<HTMLTextAreaElement> & { id: string }>(
  ({ label, error, optional, hint, className, id, ...rest }, ref) => (
    <Wrap id={id} label={label} error={error} optional={optional} hint={hint} className={className}>
      <textarea ref={ref} id={id} rows={4} className={clsx('field resize-y', error && 'border-[#8a3b2e]')} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...rest} />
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
