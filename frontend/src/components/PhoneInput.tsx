import { forwardRef, useMemo, useState, type InputHTMLAttributes } from 'react';
import clsx from 'clsx';
import { ChevronDown } from 'lucide-react';
import { countryOptions } from '@/lib/countries';
import type { Locale } from '@/lib/locales';
import { cleanPhone, dialCode, guessCountry, joinPhone, phoneCountry, splitInternational } from '@/lib/phone';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'dir'> {
  value: string;
  onChange: (value: string) => void;
  locale: Locale;
  /** Name of the country list, for screen readers. */
  codeLabel: string;
  /** Country chosen elsewhere in the form: its code is proposed until a number is typed. */
  country?: string | null;
}

/** `country` is null until the person picks a code or types a number. */
interface State { country: string | null; national: string; value: string }

/** A number saved without its country code is shown, and saved again, exactly as it is until someone picks a country. */
const read = (value: string): State => ({ ...(value ? splitInternational(value) ?? { country: '', national: value } : { country: null, national: '' }), value });

const flag = (code: string) => code.replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));

/**
 * Phone number with a list of countries for its code. Gives the whole number, such as "+971 50 123 4567".
 * The frame takes the look of the other inputs through `className`. Phone numbers read left to right in every language.
 */
export const PhoneInput = forwardRef<HTMLInputElement, Props>(function PhoneInput({ value, onChange, locale, codeLabel, country: follow, className, disabled, ...rest }, ref) {
  const [saved, setState] = useState(() => read(value));
  let state = saved;
  if (value !== saved.value) { // the form was filled or emptied from outside
    state = read(value);
    setState(state);
  }
  const [guess] = useState(guessCountry);
  const country = state.country ?? (phoneCountry(follow) || guess);
  const groups = useMemo(() => {
    const { priority, all } = countryOptions(locale);
    return [priority, all.filter((c) => phoneCountry(c.code) === c.code)];
  }, [locale]);

  const update = (next: { country: string; national: string }) => {
    const joined = joinPhone(next);
    setState({ ...next, value: joined });
    if (joined !== value) onChange(joined);
  };

  return (
    <div dir="ltr" className={clsx('flex items-stretch', className)}>
      <div className="relative flex shrink-0 items-center gap-1.5 rounded-s-[inherit] border-e border-current/20 ps-3 pe-2 has-[select:focus-visible]:bg-current/10">
        <span aria-hidden="true" className="flex items-center gap-1.5 whitespace-nowrap tabular-nums">
          {country ? <><span>{flag(country)}</span>{dialCode(country)}</> : '+ …'}
          <ChevronDown className="h-3.5 w-3.5 opacity-70" />
        </span>
        <select value={country} disabled={disabled} aria-label={codeLabel} onChange={(e) => update({ country: e.target.value, national: state.national })}
          className="absolute inset-0 h-full w-full cursor-pointer appearance-none text-base opacity-0 disabled:cursor-default">
          {!country && <option value="">—</option>}
          {groups.map((list, i) => (
            <optgroup key={i} label={i ? 'A–Z' : '—'}>
              {list.map((c) => <option key={c.code} value={c.code}>{`${c.name} \u2066${dialCode(c.code)}\u2069`}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      <input ref={ref} type="tel" autoComplete="tel" disabled={disabled} value={state.national} {...rest}
        onChange={(e) => {
          const national = cleanPhone(e.target.value);
          // A pasted or autofilled number brings its own country code.
          update(splitInternational(national) ?? { country, national });
        }}
        className="w-full min-w-0 flex-1 rounded-e-[inherit] border-0 bg-transparent px-3 text-inherit outline-none placeholder:text-current/50 focus:ring-0" />
    </div>
  );
});
