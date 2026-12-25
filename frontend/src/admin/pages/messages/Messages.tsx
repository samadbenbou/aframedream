import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { ArrowLeft, LogOut, Mail, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { api } from '@/lib/api';
import type { StaffMessage, StaffThread, Wrapped } from '@/lib/types';
import { useT } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useAuth } from '../../core/auth';
import { useMeta } from '../../core/meta';
import { relativeTime } from '../../core/format';
import { BADGES_KEY } from '../../core/badges';
import { useBreadcrumbLabel } from '../../core/breadcrumbs';
import { Button, Checkbox, EmptyState, ErrorState, Field, Input, Modal, SearchInput, Skeleton, useConfirm, useToast } from '../../components/ui';
import { Avatar } from '../../components/Avatar';
import { Bubble, Composer, DayLine, sameDay } from '../../components/Conversation';

const LIST = ['admin', 'staff-threads', 'list'];
const threadKey = (id: number) => ['admin', 'staff-threads', 'thread', id];

/** Private messages between staff: two people, or a group. Refreshed by polling, as the live site has no open connection to the server. */
export default function Messages() {
  const { id } = useParams();
  const activeId = id ? Number(id) : null;
  const { t } = useT();
  const { locale } = useAdminLocale();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const list = useQuery({ queryKey: LIST, queryFn: () => api.get<{ data: StaffThread[] }>('admin/staff-threads').then((r) => r.data), refetchInterval: 20_000, staleTime: 0 });
  const needle = search.trim().toLowerCase();
  const rows = (list.data ?? []).filter((c) => !needle || c.title.toLowerCase().includes(needle) || c.members.some((m) => m.name.toLowerCase().includes(needle)));

  return (
    <div className="-mx-4 -my-6 flex h-[calc(100dvh-4rem)] overflow-hidden border-line bg-white sm:-mx-6 lg:mx-0 lg:my-0 lg:h-[calc(100dvh-9.5rem)] lg:rounded-lg lg:border dark:border-night-3 dark:bg-night-2">
      <aside className={clsx('flex w-full flex-col border-line lg:w-[320px] lg:shrink-0 lg:border-e dark:border-night-3', activeId && 'hidden lg:flex')}>
        <div className="space-y-3 border-b border-line p-3 dark:border-night-3">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-[16px] font-semibold">{t('nav.messages')}</h1>
            <Button size="sm" variant="primary" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setCreating(true)}>{t('messages.new')}</Button>
          </div>
          <SearchInput value={search} onChange={setSearch} placeholder={t('messages.search')} />
        </div>
        <div className="flex-1 overflow-y-auto">
          {list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} /> : list.isLoading ? (
            <div className="space-y-2 p-3">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-16" />)}</div>
          ) : !rows.length ? <EmptyState icon={<Mail className="h-5 w-5" />} title={t('messages.empty')} description={t('messages.empty_text')} /> : (
            <ul>
              {rows.map((c) => (
                <li key={c.id}>
                  <Link to={`/admin/messages/${c.id}`} aria-current={c.id === activeId}
                    className={clsx('flex gap-3 border-b border-line/70 px-3 py-3 transition-colors dark:border-night-3/70', c.id === activeId ? 'bg-ivory dark:bg-night-3' : 'hover:bg-ivory/60 dark:hover:bg-night-3/50')}>
                    <ThreadAvatar thread={c} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={clsx('truncate text-[13.5px]', c.unread ? 'font-semibold' : 'font-medium')} dir="auto">{c.title}</span>
                        <span className="shrink-0 text-[11px] text-taupe dark:text-ivory/50">{c.last_message_at && relativeTime(c.last_message_at, locale)}</span>
                      </span>
                      <span className={clsx('mt-0.5 block truncate text-[12.5px]', c.unread ? 'text-charcoal dark:text-ivory' : 'text-taupe dark:text-ivory/50')}>
                        {!c.latest_message ? t('messages.nothing_yet') : <>
                          {c.latest_message.mine ? `${t('chat.you')}: ` : c.is_group && c.latest_message.author ? `${c.latest_message.author}: ` : ''}
                          {c.latest_message.deleted ? t('messages.deleted') : c.latest_message.body}
                        </>}
                      </span>
                    </span>
                    {c.unread > 0 && <span className="mt-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-taupe px-1.5 text-[10.5px] font-semibold text-ivory dark:bg-sage dark:text-charcoal">{c.unread}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
      <section className={clsx('min-w-0 flex-1 flex-col', activeId ? 'flex' : 'hidden lg:flex')}>
        {activeId ? <Thread key={activeId} id={activeId} /> : (
          <div className="flex flex-1 items-center justify-center"><EmptyState icon={<Mail className="h-5 w-5" />} title={t('chat.select')} /></div>
        )}
      </section>
      {creating && <PeopleModal onClose={() => setCreating(false)} onSaved={(thread) => { setCreating(false); navigate(`/admin/messages/${thread.id}`); }} />}
    </div>
  );
}

function ThreadAvatar({ thread }: { thread: StaffThread }) {
  return <Avatar name={thread.title} url={thread.photo_url}>{thread.is_group ? <Users className="h-4 w-4" /> : undefined}</Avatar>;
}

function Thread({ id }: { id: number }) {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [limit, setLimit] = useState(50);
  const [editing, setEditing] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const q = useQuery({
    queryKey: [...threadKey(id), limit], refetchInterval: 6_000, staleTime: 0, placeholderData: keepPreviousData,
    queryFn: () => api.get<Wrapped<StaffThread>>(`admin/staff-threads/${id}`, { limit }).then((r) => r.data),
  });
  const c = q.data;
  useBreadcrumbLabel(c?.title);
  const messages = c?.messages ?? [];
  const last = messages[messages.length - 1]?.id;
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: threadKey(id) }), qc.invalidateQueries({ queryKey: LIST }), qc.invalidateQueries({ queryKey: BADGES_KEY })]);
  const failed = (e: unknown) => toast((e as Error).message, 'error');

  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight }); }, [last]);
  // Polling stops while the tab is hidden, so what arrives here is on the screen.
  useEffect(() => {
    if (c?.unread && last) api.post(`admin/staff-threads/${id}/read`, { message_id: last }).then(refresh).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last, !!c?.unread]);

  const send = async (body: string) => {
    try { await api.post<Wrapped<StaffMessage>>(`admin/staff-threads/${id}/messages`, { body }); } catch (e) { failed(e); throw e; }
    await refresh();
  };
  const remove = useMutation({ mutationFn: (message: number) => api.del(`admin/staff-messages/${message}`), onSuccess: refresh, onError: failed });
  const leave = useMutation({
    mutationFn: () => api.post(`admin/staff-threads/${id}/leave`), onError: failed,
    onSuccess: () => { navigate('/admin/messages'); qc.removeQueries({ queryKey: threadKey(id) }); qc.invalidateQueries({ queryKey: LIST }); },
  });

  if (q.isError && !c) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!c) return <div className="space-y-3 p-5"><Skeleton className="h-12" /><Skeleton className="h-64" /></div>;
  return (
    <>
      <header className="flex items-center gap-3 border-b border-line px-4 py-3 dark:border-night-3">
        <Link to="/admin/messages" className="rounded p-1 text-taupe hover:bg-ivory lg:hidden dark:hover:bg-night-3" aria-label={t('common.back')}><ArrowLeft className="flip-rtl h-4 w-4" /></Link>
        <ThreadAvatar thread={c} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14.5px] font-semibold" dir="auto">{c.title}</p>
          {c.is_group && <p className="truncate text-[12px] text-taupe dark:text-ivory/55">{c.members.map((m) => m.name).join(', ')}</p>}
        </div>
        {c.can_edit && <Button size="icon" variant="ghost" onClick={() => setEditing(true)} aria-label={t('messages.edit_group')} title={t('messages.edit_group')}><Pencil className="h-4 w-4" /></Button>}
        {c.is_group && (
          <Button size="icon" variant="ghost" aria-label={t('messages.leave')} title={t('messages.leave')} loading={leave.isPending}
            onClick={async () => { if (await confirm({ title: t('messages.leave_title'), message: t('messages.leave_text'), danger: true, confirmLabel: t('messages.leave') })) leave.mutate(); }}><LogOut className="flip-rtl h-4 w-4" /></Button>
        )}
      </header>
      <div ref={scroller} className="flex-1 space-y-2.5 overflow-y-auto bg-ivory/50 px-4 py-5 dark:bg-night/40" aria-live="polite">
        {c.has_older && limit < 1000 && <div className="text-center"><Button size="sm" variant="ghost" loading={q.isPlaceholderData} onClick={() => setLimit((n) => Math.min(1000, n + 100))}>{t('messages.older')}</Button></div>}
        {!messages.length && <p className="py-10 text-center text-[13px] text-taupe dark:text-ivory/50">{t('messages.private_hint')}</p>}
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const day = !prev || !sameDay(prev.created_at, m.created_at);
          return (
            <div key={m.id}>
              {day && <DayLine at={m.created_at} locale={locale} />}
              <Bubble mine={m.mine} at={m.created_at} locale={locale} author={c.is_group && !m.mine && (day || prev.author !== m.author) ? m.author ?? '—' : null}
                action={!m.deleted && (
                  <button type="button" aria-label={t('messages.delete')} title={t('messages.delete')} disabled={remove.isPending}
                    className="shrink-0 rounded p-1.5 text-taupe opacity-60 hover:text-[#9b3d33] focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                    onClick={async () => { if (await confirm({ title: t('messages.delete_title'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(m.id); }}><Trash2 className="h-3.5 w-3.5" /></button>
                )}>
                {m.deleted ? <em className="opacity-70">{t('messages.deleted')}</em> : m.body}
              </Bubble>
            </div>
          );
        })}
      </div>
      <Composer onSend={send} placeholder={t('messages.placeholder')} label={t('messages.placeholder')} />
      {editing && <PeopleModal thread={c} onClose={() => setEditing(false)} onSaved={() => setEditing(false)} />}
    </>
  );
}

/** Choose one colleague for a private conversation, or several for a group. */
function PeopleModal({ thread, onClose, onSaved }: { thread?: StaffThread; onClose: () => void; onSaved: (thread: StaffThread) => void }) {
  const { t } = useT();
  const { user } = useAuth();
  const meta = useMeta().data;
  const qc = useQueryClient();
  const toast = useToast();
  const [chosen, setChosen] = useState<number[]>(thread?.members.map((m) => m.id).filter((x) => x !== user?.id) ?? []);
  const [name, setName] = useState(thread?.name ?? '');
  const [search, setSearch] = useState('');
  // Members whose account was switched off are no longer in the list of users.
  const people = [...(meta?.users ?? []), ...(thread?.members ?? []).filter((m) => !meta?.users.some((u) => u.id === m.id)).map((m) => ({ ...m, avatar_url: null }))]
    .filter((u) => u.id !== user?.id && u.name.toLowerCase().includes(search.trim().toLowerCase()));
  const group = !!thread || chosen.length > 1;
  const save = useMutation({
    mutationFn: () => {
      const body = { user_ids: chosen, name: group ? name.trim() || null : null };
      return thread ? api.put<Wrapped<StaffThread>>(`admin/staff-threads/${thread.id}`, body) : api.post<Wrapped<StaffThread>>('admin/staff-threads', body);
    },
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ['admin', 'staff-threads'] }); onSaved(r.data); },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  return (
    <Modal open onClose={onClose} title={t(thread ? 'messages.edit_group' : 'messages.new')}
      footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" disabled={!chosen.length} loading={save.isPending} onClick={() => save.mutate()}>{t(thread ? 'common.save' : 'messages.open')}</Button></>}>
      <div className="space-y-4">
        {!thread && <p className="text-[12.5px] text-taupe dark:text-ivory/55">{t('messages.new_help')}</p>}
        {group && <Field label={t('messages.group_name')}><Input value={name} maxLength={120} dir="auto" onChange={(e) => setName(e.target.value)} placeholder={t('messages.group_placeholder')} /></Field>}
        <SearchInput value={search} onChange={setSearch} placeholder={t('messages.search_people')} />
        {!people.length ? <p className="py-4 text-center text-[13px] text-taupe dark:text-ivory/55">{t('messages.no_people')}</p> : (
          <ul className="max-h-64 space-y-2.5 overflow-y-auto">
            {people.map((u) => <li key={u.id} className="flex items-center gap-2.5"><Avatar name={u.name} url={u.avatar_url} className="h-7 w-7 text-[10.5px]" /><Checkbox label={u.name} checked={chosen.includes(u.id)} onChange={(on) => setChosen((l) => (on ? [...l, u.id] : l.filter((x) => x !== u.id)))} /></li>)}
          </ul>
        )}
      </div>
    </Modal>
  );
}
