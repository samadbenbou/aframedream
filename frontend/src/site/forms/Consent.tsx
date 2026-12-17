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
          <input ref={ref} id={id} type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#716B63]" aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...rest} />
          <label htmlFor={id} className="text-[13px] leading-relaxed text-charcoal-soft">
            {t('forms.consentPrefix')}{' '}
            <Link to={path('privacy')} target="_blank" className="text-taupe underline decoration-sage underline-offset-4 hover:text-charcoal">
              {t('forms.privacyPolicy')}
            </Link>{' '}
            {t('forms.consentSuffix')}
          </label>
        </div>
        {error && <p id={`${id}-error`} className="mt-1.5 text-[12px] font-medium text-[#8a3b2e]" role="alert">{error}</p>}
      </div>
    );
  },
);
ConsentField.displayName = 'ConsentField';
