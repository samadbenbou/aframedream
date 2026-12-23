import clsx from 'clsx';
import { Check, Minus } from 'lucide-react';
import { useMeta } from '../core/meta';
import { useT } from '../core/i18n';

/** Everything the dashboard can do, showing what is allowed and what is not. "*" allows everything. */
export function RoleAbilities({ granted, className }: { granted: string[]; className?: string }) {
  const { t } = useT();
  const abilities = useMeta().data?.abilities;
  if (!abilities) return null;
  return (
    <ul className={clsx('space-y-1.5 text-[12.5px]', className)}>
      {Object.entries(abilities).map(([ability, description]) => {
        const allowed = granted.includes('*') || granted.includes(ability);
        const Icon = allowed ? Check : Minus;
        return (
          <li key={ability} className={clsx('flex items-start gap-2', !allowed && 'text-taupe/70 dark:text-ivory/40')}>
            <Icon className={clsx('mt-0.5 h-3.5 w-3.5 shrink-0', allowed && 'text-sage')} aria-hidden />
            <span><span className="sr-only">{t(allowed ? 'users.can' : 'users.cannot')}: </span>{t(`users.abilities.${ability}`, { defaultValue: description })}</span>
          </li>
        );
      })}
    </ul>
  );
}
