import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { ArrowLeft, CheckCheck, ExternalLink, Lock, Mail, MessageSquare, Phone, RotateCcw, Send, UserPlus, Wifi, WifiOff } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { LOCALE_META } from '@/lib/locales';
import type { AdminConversation, ChatMessage, Paginated } from '@/lib/types';
import { useT } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useAuth } from '../../core/auth';
import { useMeta } from '../../core/meta';
import { dateTime, relativeTime } from '../../core/format';
import { useDebounced, whatsappLink } from '../../core/utils';
import { getAdminEcho } from '../../core/echo';
import { Badge, Button, EmptyState, ErrorState, Modal, Field, Input, SearchInput, Select, Skeleton, Tabs, Textarea, buttonClass, useToast } from '../../components/ui';

type Filter = 'open' | 'unread' | 'mine' | 'closed';
type ListResponse = Paginated<AdminConversation> & { meta: { unread_total?: number } };

/** Realtime status shared by the list + thread: when sockets are down we poll every 10 s. */
function useChatRealtime(activeId: number | null) {
  const qc = useQueryClient();
  const [connected, setConnected] = useState(false);
  const activeRef = useRef(activeId);
  activeRef.current = activeId;
  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    getAdminEcho().then((echo) => {
      if (!echo || cancelled) return;
      const channel = echo.private('admin.chat');
      channel
        .listen('.message.sent', (e: { conversation_id: number; message: ChatMessage }) => {
          qc.setQueryData<AdminConversation>(['admin', 'conversation', e.conversation_id], (old) =>
            old ? { ...old, messages: old.messages?.some((m) => m.id === e.message.id) ? old.messages : [...(old.messages ?? []), e.message] } : old);
          if (activeRef.current === e.conversation_id && e.message.sender_type === 'visitor' && document.visibilityState === 'visible') {
            api.post(`admin/conversations/${e.conversation_id}/read`).catch(() => undefined);
          }
          qc.invalidateQueries({ queryKey: ['admin', 'conversations'] });
        })
        .listen('.conversation.updated', (e: { conversation: AdminConversation }) => {
          qc.setQueryData<AdminConversation>(['admin', 'conversation', e.conversation.id], (old) => (old ? { ...old, ...e.conversation, messages: old.messages } : old));
          qc.invalidateQueries({ queryKey: ['admin', 'conversations'] });
        });
      const conn = (echo.connector as unknown as { pusher?: { connection: { state: string; bind: (ev: string, cb: (s: { current: string }) => void) => void; unbind: (ev: string) => void } } }).pusher?.connection;
      if (conn) {
        setConnected(conn.state === 'connected');
        conn.bind('state_change', (s) => setConnected(s.current === 'connected'));
      }
      cleanup = () => { echo.leave('admin.chat'); conn?.unbind('state_change'); };
    });
    return () => { cancelled = true; cleanup?.(); };
  }, [qc]);
  return connected;
}

export default function Chat() {
  const { id } = useParams();
  const activeId = id ? Number(id) : null;
  const { t } = useT();
  const { locale } = useAdminLocale();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>('open');
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search, 300);
  const connected = useChatRealtime(activeId);
  const poll = connected ? 60_000 : 10_000;

  const params = { status: filter === 'closed' ? 'closed' : filter === 'open' ? 'open' : undefined, unread: filter === 'unread' ? 1 : undefined, assigned_to: filter === 'mine' ? 'me' : undefined, search: debounced, per_page: 50 };
  const list = useQuery({ queryKey: ['admin', 'conversations', 'list', params], queryFn: () => api.get<ListResponse>('admin/conversations', params), refetchInterval: poll });
  const rows = list.data?.data ?? [];
  const unreadTotal = list.data?.meta?.unread_total ?? 0;

  useEffect(() => {
    const base = t('chat.title');
    document.title = unreadTotal ? `(${unreadTotal}) ${base} · A-FRAME DREAM` : `${base} · A-FRAME DREAM`;
    return () => { document.title = 'A-FRAME DREAM — Admin'; };
  }, [unreadTotal, t]);

  // Desktop: open the most recent conversation automatically.
  useEffect(() => {
    if (!activeId && rows.length && window.matchMedia('(min-width: 1024px)').matches) navigate(`/admin/chat/${rows[0].id}`, { replace: true });
  }, [activeId, rows, navigate]);

  return (
    <div className="-mx-4 -my-6 flex h-[calc(100dvh-4rem)] overflow-hidden border-line bg-white sm:-mx-6 lg:mx-0 lg:my-0 lg:h-[calc(100dvh-9.5rem)] lg:rounded-lg lg:border dark:border-night-3 dark:bg-night-2">
      <aside className={clsx('flex w-full flex-col border-line lg:w-[340px] lg:shrink-0 lg:border-e dark:border-night-3', activeId && 'hidden lg:flex')}>
        <div className="space-y-3 border-b border-line p-3 dark:border-night-3">
          <div className="flex items-center justify-between">
            <h1 className="text-[16px] font-semibold">{t('chat.title')}</h1>
            <span className={clsx('inline-flex items-center gap-1 text-[11px]', connected ? 'text-[#4f7a4f]' : 'text-taupe')} title={connected ? t('chat.live') : t('chat.polling')}>
              {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}{connected ? t('chat.live') : t('chat.polling')}
            </span>
          </div>
          <SearchInput value={search} onChange={setSearch} placeholder={t('chat.search')} />
          <Tabs scroll value={filter} onChange={setFilter} className="border-none"
            tabs={[{ value: 'open', label: t('chat.filters.open') }, { value: 'unread', label: t('chat.filters.unread'), badge: unreadTotal || undefined }, { value: 'mine', label: t('chat.filters.mine') }, { value: 'closed', label: t('chat.filters.closed') }]} />
        </div>
        <div className="flex-1 overflow-y-auto">
          {list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} /> : list.isLoading ? (
            <div className="space-y-2 p-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-16" />)}</div>
          ) : !rows.length ? <EmptyState icon={<MessageSquare className="h-5 w-5" />} title={t('chat.empty')} description={t('chat.empty_text')} /> : (
            <ul>
              {rows.map((c) => (
                <li key={c.id}>
                  <Link to={`/admin/chat/${c.id}`} aria-current={c.id === activeId}
                    className={clsx('flex gap-3 border-b border-line/70 px-3 py-3 transition-colors dark:border-night-3/70', c.id === activeId ? 'bg-ivory dark:bg-night-3' : 'hover:bg-ivory/60 dark:hover:bg-night-3/50')}>
                    <Avatar name={c.visitor_name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className={clsx('truncate text-[13.5px]', c.unread_for_staff ? 'font-semibold' : 'font-medium')}>{c.visitor_name || t('chat.visitor', { id: c.id })}</p>
                        <span className="shrink-0 text-[11px] text-taupe">{relativeTime(c.last_message_at, locale)}</span>
                      </div>
                      <p className={clsx('mt-0.5 truncate text-[12.5px]', c.unread_for_staff ? 'text-charcoal dark:text-ivory' : 'text-taupe dark:text-ivory/50')}>
                        {c.latest_message?.sender_type === 'staff' && <span className="text-taupe-light">{t('chat.you')}: </span>}{c.latest_message?.body ?? '—'}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span className="rounded bg-sand-light px-1 text-[10px] font-semibold text-taupe-dark dark:bg-night dark:text-ivory/60">{LOCALE_META[c.locale]?.short ?? c.locale}</span>
                        {c.status === 'closed' && <span className="text-[10.5px] text-taupe">{t('chat.closed')}</span>}
                        {c.assigned_to && <span className="truncate text-[10.5px] text-taupe">→ {c.assigned_to.id === user?.id ? t('chat.you') : c.assigned_to.name}</span>}
                        {c.lead_id && <Badge tone="sage" className="!px-1 !py-0 text-[10px]">{t('chat.lead')}</Badge>}
                      </div>
                    </div>
                    {c.unread_for_staff > 0 && <span className="mt-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-taupe px-1.5 text-[10.5px] font-semibold text-ivory dark:bg-sage dark:text-charcoal">{c.unread_for_staff}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
      <section className={clsx('min-w-0 flex-1 flex-col', activeId ? 'flex' : 'hidden lg:flex')}>
        {activeId ? <Thread key={activeId} id={activeId} poll={poll} /> : (
          <div className="flex flex-1 items-center justify-center"><EmptyState icon={<MessageSquare className="h-5 w-5" />} title={t('chat.select')} /></div>
        )}
      </section>
    </div>
  );
}

function Avatar({ name }: { name: string | null }) {
  const initials = (name ?? '?').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand text-[12px] font-semibold text-charcoal dark:bg-night-3 dark:text-ivory/80" aria-hidden>{initials}</span>;
}

function Thread({ id, poll }: { id: number; poll: number }) {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const { user } = useAuth();
  const meta = useMeta().data;
  const qc = useQueryClient();
  const toast = useToast();
  const [body, setBody] = useState('');
  const [leadOpen, setLeadOpen] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const key = ['admin', 'conversation', id];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<{ data: AdminConversation }>(`admin/conversations/${id}`).then((r) => r.data), refetchInterval: poll });
  const c = q.data;
  const messages = useMemo(() => c?.messages ?? [], [c?.messages]);

  const markRead = useMutation({
    mutationFn: () => api.post(`admin/conversations/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'conversations'] }),
  });
  useEffect(() => {
    if (c && c.unread_for_staff > 0 && !markRead.isPending) markRead.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c?.unread_for_staff]);
  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight }); }, [messages.length]);

  const send = useMutation({
    mutationFn: (text: string) => api.post<{ data: ChatMessage }>(`admin/conversations/${id}/messages`, { body: text }),
    onMutate: () => setBody(''),
    onSuccess: (res) => {
      qc.setQueryData<AdminConversation>(key, (old) => (old ? { ...old, status: 'open', messages: old.messages?.some((m) => m.id === res.data.id) ? old.messages : [...(old.messages ?? []), res.data] } : old));
      qc.invalidateQueries({ queryKey: ['admin', 'conversations'] });
    },
    onError: (e, text) => { setBody(text); toast((e as Error).message, 'error'); },
  });
  const update = useMutation({
    mutationFn: (patch: { status?: 'open' | 'closed'; assigned_to?: number | null }) => api.put<{ data: AdminConversation }>(`admin/conversations/${id}`, patch),
    onSuccess: (res) => { qc.setQueryData<AdminConversation>(key, (old) => (old ? { ...old, ...res.data, messages: res.data.messages ?? old.messages } : res.data)); qc.invalidateQueries({ queryKey: ['admin', 'conversations'] }); },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const submit = () => { const text = body.trim(); if (text && !send.isPending) send.mutate(text); };

  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!c) return <div className="space-y-3 p-5"><Skeleton className="h-12" /><Skeleton className="h-64" /></div>;
  const wa = whatsappLink(c.visitor_phone);

  return (
    <>
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 dark:border-night-3">
        <Link to="/admin/chat" className="rounded p-1 text-taupe hover:bg-ivory lg:hidden dark:hover:bg-night-3" aria-label={t('common.back')}><ArrowLeft className="flip-rtl h-4 w-4" /></Link>
        <Avatar name={c.visitor_name} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14.5px] font-semibold">{c.visitor_name || t('chat.visitor', { id: c.id })}</p>
          <p className="flex flex-wrap items-center gap-x-3 text-[12px] text-taupe dark:text-ivory/55">
            {c.visitor_email && <a href={`mailto:${c.visitor_email}`} className="inline-flex items-center gap-1 hover:underline" dir="ltr"><Mail className="h-3 w-3" />{c.visitor_email}</a>}
            {c.visitor_phone && <a href={`tel:${c.visitor_phone}`} className="inline-flex items-center gap-1 hover:underline" dir="ltr"><Phone className="h-3 w-3" />{c.visitor_phone}</a>}
            {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="hover:underline">WhatsApp</a>}
            <span>{LOCALE_META[c.locale]?.label}</span>
            {c.page_url && <a href={c.page_url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-[220px] items-center gap-1 truncate hover:underline" title={c.page_url}><ExternalLink className="h-3 w-3 shrink-0" /><span className="truncate" dir="ltr">{c.page_url.replace(/^https?:\/\/[^/]+/, '')}</span></a>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select className="h-9 w-auto text-[12.5px]" value={c.assigned_to?.id ?? ''} onChange={(e) => update.mutate({ assigned_to: e.target.value ? Number(e.target.value) : null })} aria-label={t('chat.assign')}>
            <option value="">{t('chat.unassigned')}</option>
            {meta?.users.map((u) => <option key={u.id} value={u.id}>{u.id === user?.id ? `${u.name} (${t('chat.you')})` : u.name}</option>)}
          </Select>
          {c.lead_id
            ? <Link to={`/admin/leads/${c.lead_id}`} className={buttonClass('secondary', 'sm')}>{t('chat.open_lead')}</Link>
            : <Button size="sm" variant="secondary" icon={<UserPlus className="h-3.5 w-3.5" />} onClick={() => setLeadOpen(true)}>{t('chat.create_lead')}</Button>}
          {c.status === 'open'
            ? <Button size="sm" variant="ghost" icon={<Lock className="h-3.5 w-3.5" />} loading={update.isPending} onClick={() => update.mutate({ status: 'closed' })}>{t('chat.close')}</Button>
            : <Button size="sm" variant="ghost" icon={<RotateCcw className="h-3.5 w-3.5" />} loading={update.isPending} onClick={() => update.mutate({ status: 'open' })}>{t('chat.reopen')}</Button>}
        </div>
      </header>
      <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto bg-ivory/50 px-4 py-5 dark:bg-night/40" aria-live="polite">
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const showDay = !prev || prev.created_at.slice(0, 10) !== m.created_at.slice(0, 10);
          return (
            <div key={m.id}>
              {showDay && <p className="my-3 text-center text-[11px] text-taupe">{dateTime(m.created_at, locale).split(/,| à | at /)[0]}</p>}
              {m.sender_type === 'system' ? (
                <p className="mx-auto max-w-md text-center text-[11.5px] italic text-taupe">{m.body}</p>
              ) : (
                <div className={clsx('flex', m.sender_type === 'staff' ? 'justify-end' : 'justify-start')}>
                  <div className={clsx('max-w-[78%] rounded-2xl px-3.5 py-2 text-[13.5px] leading-relaxed shadow-sm',
                    m.sender_type === 'staff' ? 'rounded-ee-sm bg-taupe text-ivory dark:bg-sage dark:text-charcoal' : 'rounded-es-sm bg-white text-charcoal dark:bg-night-3 dark:text-ivory')}>
                    <p className="whitespace-pre-wrap break-words" dir="auto">{m.body}</p>
                    <p className={clsx('mt-1 flex items-center gap-1 text-[10.5px]', m.sender_type === 'staff' ? 'justify-end text-ivory/70 dark:text-charcoal/60' : 'text-taupe')}>
                      {m.sender_type === 'staff' && m.author && <span>{m.author} ·</span>}
                      {new Date(m.created_at).toLocaleTimeString(LOCALE_META[locale].intl, { hour: '2-digit', minute: '2-digit' })}
                      {m.sender_type === 'staff' && (m as ChatMessage & { read_at?: string | null }).read_at && <CheckCheck className="h-3 w-3" aria-label={t('chat.seen')} />}
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <form className="border-t border-line p-3 dark:border-night-3" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        {c.status === 'closed' && <p className="mb-2 text-[12px] text-taupe">{t('chat.closed_hint')}</p>}
        <div className="flex items-end gap-2">
          <Textarea rows={2} value={body} onChange={(e) => setBody(e.target.value)} placeholder={t('chat.reply_placeholder')} dir="auto" maxLength={2000} aria-label={t('chat.reply')}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }} className="min-h-[44px] resize-none" />
          <Button type="submit" variant="primary" size="icon" className="h-11 w-11" loading={send.isPending} disabled={!body.trim()} aria-label={t('chat.send')}><Send className="flip-rtl h-4 w-4" /></Button>
        </div>
        <p className="mt-1 text-[11px] text-taupe-light">{t('chat.enter_hint')}</p>
      </form>
      {leadOpen && <CreateLeadModal conversation={c} onClose={() => setLeadOpen(false)} />}
    </>
  );
}

function CreateLeadModal({ conversation, onClose }: { conversation: AdminConversation; onClose: () => void }) {
  const { t } = useT();
  const meta = useMeta().data;
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const [v, setV] = useState({ full_name: conversation.visitor_name ?? '', email: conversation.visitor_email ?? '', phone: conversation.visitor_phone ?? '', type: 'client', service_id: '' });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const create = useMutation({
    mutationFn: () => api.post<{ data: { lead_id: number; reference: string } }>(`admin/conversations/${conversation.id}/lead`, { ...v, service_id: v.service_id ? Number(v.service_id) : null }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admin', 'conversation', conversation.id] });
      qc.invalidateQueries({ queryKey: ['admin', 'leads'] });
      toast(t('chat.lead_created', { reference: res.data.reference }));
      onClose();
      navigate(`/admin/leads/${res.data.lead_id}`);
    },
    onError: (e) => { if (e instanceof ApiError) setErrors(e.errors); toast((e as Error).message, 'error'); },
  });
  return (
    <Modal open onClose={onClose} title={t('chat.create_lead')}
      footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={create.isPending} onClick={() => create.mutate()}>{t('chat.create_lead')}</Button></>}>
      <div className="space-y-4">
        <p className="text-[12.5px] text-taupe dark:text-ivory/55">{t('chat.create_lead_help')}</p>
        <Field label={t('leads.fields.full_name')} error={errors.full_name?.[0]}><Input value={v.full_name} onChange={(e) => setV({ ...v, full_name: e.target.value })} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('leads.fields.email')} required={!conversation.visitor_email} error={errors.email?.[0]}><Input type="email" dir="ltr" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></Field>
          <Field label={t('leads.fields.phone')} error={errors.phone?.[0]}><Input dir="ltr" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></Field>
          <Field label={t('leads.fields.type')}><Select value={v.type} onChange={(e) => setV({ ...v, type: e.target.value })}>{(meta?.lead.types ?? ['client', 'investor']).map((x) => <option key={x} value={x}>{t(`enums.lead_type.${x}`)}</option>)}</Select></Field>
          <Field label={t('leads.fields.service')}><Select value={v.service_id} onChange={(e) => setV({ ...v, service_id: e.target.value })}><option value="">—</option>{meta?.services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</Select></Field>
        </div>
      </div>
    </Modal>
  );
}
