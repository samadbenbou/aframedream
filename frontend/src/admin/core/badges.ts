import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useToast } from '../components/ui';
import { useAuth } from './auth';
import { useT } from './i18n';

export const BADGES_KEY = ['admin', 'badges'];

/** Unread messages between staff and open support tickets, shown in the menu. */
export function useBadges() {
  const { user } = useAuth();
  return useQuery({
    queryKey: BADGES_KEY, enabled: !!user, refetchInterval: 30_000,
    queryFn: () => api.get<{ data: { messages: number; tickets: number } }>('admin/badges').then((r) => r.data),
  });
}

/** Says that a colleague wrote, on every screen but the messages themselves. */
export function useMessageAlert() {
  const { t } = useT();
  const toast = useToast();
  const { pathname } = useLocation();
  const unread = useBadges().data?.messages;
  const last = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (unread !== undefined && last.current !== undefined && unread > last.current && !pathname.startsWith('/admin/messages')) toast(t('messages.new_toast'));
    if (unread !== undefined) last.current = unread;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unread]);
}
