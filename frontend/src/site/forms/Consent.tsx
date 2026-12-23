import { forwardRef, type InputHTMLAttributes } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { usePath } from '../context';

export const ConsentField = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { id: string; error?: string }>(
  ({ id, error, ...rest }, ref) => {
    const { t } = useTranslation('site');
    const path = usePath();
    return (
      <div>
        <div className="flex items-start gap-3">
          <input ref={ref} id={id} type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-glow" aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...rest} />
          <label htmlFor={id} className="text-[15px] leading-relaxed text-mist/90">
            {t('forms.consentPrefix')}{' '}
            <Link to={path('privacy')} target="_blank" className="text-mist/90 underline decoration-white/40 underline-offset-4 hover:text-mist">
              {t('forms.privacyPolicy')}
            </Link>{' '}
            {t('forms.consentSuffix')}
          </label>
        </div>
        {error && <p id={`${id}-error`} className="mt-1.5 text-[13px] font-medium text-[#ffb4a2]" role="alert">{error}</p>}
      </div>
    );
  },
);
ConsentField.displayName = 'ConsentField';
