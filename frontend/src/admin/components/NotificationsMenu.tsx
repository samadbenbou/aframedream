import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { Bell, BellRing, CheckCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/locales';
import type { AppNotification } from '@/lib/types';
import { useAuth } from '../core/auth';
import { useT } from '../core/i18n';
import { refreshDevice, useDeviceNotifications } from '../core/device';
import { useAdminLocale } from '../core/locale';
import { getAdminEcho } from '../core/echo';
import { Dropdown } from './Dropdown';
import { useToast } from './ui';

interface NotifResponse { data: AppNotification[]; meta?: { unread: number } }

export function NotificationsMenu() {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const { user } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const q = useQuery({
    queryKey: ['admin', 'notifications'],
    queryFn: () => api.get<NotifResponse>('admin/notifications'),
    refetchInterval: 60_000,
    enabled: !!user,
  });
  const unread = q.data?.meta?.unread ?? q.data?.data.filter((n) => !n.read_at).length ?? 0;

  useEffect(() => {
    if (!user) return;
    let channel: string | null = null;
    let stop = false;
    getAdminEcho().then((echo) => {
      if (!echo || stop) return;
      channel = `App.Models.User.${user.id}`;
      echo.private(channel).notification(() => {
        qc.invalidateQueries({ queryKey: ['admin', 'notifications'] });
        qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      });
    });
    return () => {
      stop = true;
      if (channel) getAdminEcho().then((echo) => echo?.leave(channel!));
    };
  }, [user, qc]);

  // Show what arrived since the last look, with or without a realtime connection.
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!q.data) return;
    const known = seen.current;
    if (known) q.data.data.filter((n) => !n.read_at && !known.has(n.id)).slice(0, 3).forEach((n) => toast(n.data.title, 'info'));
    seen.current = new Set(q.data.data.map((n) => n.id));
  }, [q.data, toast]);

  const device = useDeviceNotifications();
  const turnOn = useMutation({ mutationFn: device.turnOn, onError: (e) => toast(t('device.failed', { reason: (e as Error).message }), 'error') });
  useEffect(() => { void refreshDevice(); }, []);
  // A notification was tapped while the dashboard was open somewhere.
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const go = (e: MessageEvent) => { if (e.data?.type === 'open' && String(e.data.url).startsWith('/admin')) navigate(e.data.url); };
    navigator.serviceWorker.addEventListener('message', go);
    return () => navigator.serviceWorker.removeEventListener('message', go);
  }, [navigate]);

  const readOne = useMutation({
    mutationFn: (id: string) => api.post(`admin/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'notifications'] }),
  });
  const readAll = useMutation({
    mutationFn: () => api.post('admin/notifications/read-all'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'notifications'] }),
  });

  return (
    <Dropdown label={t('notifications.title')} width="w-[min(92vw,360px)]" trigger={({ toggle, open }) => (
      <button type="button" onClick={toggle} aria-haspopup="menu" aria-expanded={open} aria-label={t('notifications.title_count', { count: unread })}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-charcoal-soft hover:bg-ivory dark:text-ivory/75 dark:hover:bg-night-3">
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && <span className="absolute end-1 top-1 min-w-4 rounded-full bg-[#9b3d33] px-1 text-[10px] font-semibold leading-4 text-white">{unread > 9 ? '9+' : unread}</span>}
      </button>
    )}>
      {(close) => (
        <div>
          <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5 dark:border-night-3">
            <p className="text-[13px] font-semibold">{t('notifications.title')}</p>
            {unread > 0 && (
              <button type="button" className="inline-flex items-center gap-1 text-[12px] text-taupe hover:text-charcoal dark:text-ivory/60" onClick={() => readAll.mutate()}>
                <CheckCheck className="h-3.5 w-3.5" />{t('notifications.mark_all')}
              </button>
            )}
          </div>
          <ul className="max-h-[60vh] overflow-y-auto">
            {(q.data?.data ?? []).length === 0 && <li className="px-4 py-8 text-center text-[13px] text-taupe dark:text-ivory/50">{t('notifications.empty')}</li>}
            {(q.data?.data ?? []).map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => { if (!n.read_at) readOne.mutate(n.id); close(); if (n.data.url) navigate(n.data.url); }}
                  className={clsx('flex w-full gap-3 border-b border-line/60 px-3.5 py-3 text-start hover:bg-ivory dark:border-night-3/60 dark:hover:bg-night-3', !n.read_at && 'bg-sand-light/40 dark:bg-night-3/40')}>
                  <span className={clsx('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read_at ? 'bg-transparent' : 'bg-taupe dark:bg-sage')} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-charcoal dark:text-ivory">{n.data.title}</span>
                    {n.data.body && <span className="line-clamp-2 block text-[12px] text-taupe dark:text-ivory/55">{n.data.body}</span>}
                    <span className="mt-0.5 block text-[11px] text-taupe-light">{formatDate(n.created_at, locale, { dateStyle: 'medium', timeStyle: 'short' })}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {device.state === 'off' && (
            <button type="button" disabled={turnOn.isPending} onClick={() => turnOn.mutate()} className="flex min-h-11 w-full items-center gap-2 border-t border-line px-3.5 py-2.5 text-start text-[13px] font-medium hover:bg-ivory dark:border-night-3 dark:hover:bg-night-3">
              <BellRing className="h-4 w-4 shrink-0" />{t('device.turn_on')}
            </button>
          )}
        </div>
      )}
    </Dropdown>
  );
}
