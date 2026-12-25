import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, Download, Send, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import type { PushDevice, Wrapped } from '@/lib/types';
import { DEVICES_KEY, hashOf, isApple, isInstalled, useDeviceNotifications, useInstall } from '../../core/device';
import { useT } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { date } from '../../core/format';
import { Button, Card, CardHeader, useToast } from '../../components/ui';

/** Notifications on this phone or computer, the person's other devices, and installing the dashboard. */
export function ThisDevice() {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const toast = useToast();
  const qc = useQueryClient();
  const install = useInstall();
  const { state, endpoint, turnOn, turnOff } = useDeviceNotifications();
  const [mine, setMine] = useState<string | null>(null);
  useEffect(() => { if (endpoint) void hashOf(endpoint).then(setMine); else setMine(null); }, [endpoint]);
  const devices = useQuery({ queryKey: DEVICES_KEY, queryFn: () => api.get<Wrapped<{ devices: PushDevice[] }>>('admin/push').then((r) => r.data.devices) }).data ?? [];
  const onError = (e: unknown) => toast(t('device.failed', { reason: (e as Error).message }), 'error');
  const flip = useMutation({ mutationFn: () => (state === 'on' ? turnOff() : turnOn()), onError });
  const test = useMutation({ mutationFn: () => api.post<Wrapped<{ sent: number }>>('admin/push/test'), onError, onSuccess: async (r) => { if (r.data.sent) toast(t('device.test_sent')); else { await turnOff(); toast(t('device.lost'), 'error'); } } });
  const remove = useMutation({ mutationFn: (d: PushDevice) => (d.hash === mine ? turnOff() : api.del(`admin/push/${d.id}`)), onError, onSuccess: () => qc.invalidateQueries({ queryKey: DEVICES_KEY }) });
  const installed = isInstalled();
  return (
    <Card>
      <CardHeader title={t('device.title')} subtitle={t('device.subtitle')} />
      {['unsupported', 'install-first', 'blocked'].includes(state) ? <p className="text-[13.5px]">{t(`device.${state}`)}</p> : (
        <div className="flex flex-wrap gap-2">
          <Button variant={state === 'on' ? 'secondary' : 'primary'} icon={<BellRing className="h-4 w-4" />} disabled={state === 'unknown'} loading={flip.isPending} onClick={() => flip.mutate()}>{t(state === 'on' ? 'device.turn_off' : 'device.turn_on')}</Button>
          {state === 'on' && <Button icon={<Send className="h-4 w-4" />} loading={test.isPending} onClick={() => test.mutate()}>{t('device.test')}</Button>}
        </div>
      )}
      {devices.length > 0 && (
        <ul className="mt-4 divide-y divide-line border-t border-line text-[13px] dark:divide-night-3 dark:border-night-3">
          {devices.map((d) => (
            <li key={d.id} className="flex min-h-11 items-center justify-between gap-3 py-1.5">
              <span className="min-w-0"><bdi className="font-medium">{d.device}</bdi>{d.hash === mine && <span className="text-taupe dark:text-ivory/60"> · {t('device.this_one')}</span>}<span className="block text-[12px] text-taupe dark:text-ivory/55">{t('device.since', { date: date(d.created_at, locale) })}</span></span>
              <Button size="icon" variant="ghost" aria-label={`${t('common.delete')} ${d.device}`} loading={remove.isPending && remove.variables?.id === d.id} onClick={() => remove.mutate(d)}><Trash2 className="h-4 w-4" /></Button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5 border-t border-line pt-4 dark:border-night-3">
        <p className="text-[13.5px] font-semibold">{t('device.app')}</p>
        <p className="mt-1 text-[13px] text-taupe dark:text-ivory/60">{t(installed ? 'device.installed' : isApple() ? 'device.install_apple' : install ? 'device.install_help' : 'device.install_menu')}</p>
        {!installed && install && <Button className="mt-3" icon={<Download className="h-4 w-4" />} onClick={() => void install()}>{t('device.install')}</Button>}
      </div>
    </Card>
  );
}
