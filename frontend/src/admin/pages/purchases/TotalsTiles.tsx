import clsx from 'clsx';
import type { PurchaseTotals } from '@/lib/types';
import { useT } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { money } from '../../core/format';
import { Card } from '../../components/ui';

/** Amounts owed to suppliers. One line per currency: amounts in different currencies are never added together. */
export function TotalsTiles({ totals }: { totals: PurchaseTotals[] }) {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const rows = totals.length ? totals : [{ currency: 'MAD', invoiced: '0', paid: '0', balance: '0', overdue: '0' }];
  return (
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {(['invoiced', 'paid', 'balance', 'overdue'] as const).map((k) => (
        <Card key={k} className="p-4">
          <p className="text-[12px] text-taupe dark:text-ivory/55">{t(`purchases.totals.${k}`)}</p>
          {rows.map((r) => (
            <p key={r.currency} className={clsx('mt-1 text-[15px] font-semibold tabular-nums sm:text-[18px]', k === 'overdue' && Number(r.overdue) > 0 && 'text-[#9b3d33] dark:text-[#e59a8f]')}>{money(r[k], r.currency, locale)}</p>
          ))}
        </Card>
      ))}
    </div>
  );
}
