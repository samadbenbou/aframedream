import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import clsx from 'clsx';
import { ArrowUpRight, CalendarPlus, FileSpreadsheet, ListPlus, RotateCcw, SendHorizontal, Sparkles, type LucideIcon } from 'lucide-react';
import { api } from '@/lib/api';
import type { AssistantAction, AssistantEvent, AssistantTask } from '@/lib/types';
import { useAuth } from '../core/auth';
import { date, dateTime } from '../core/format';
import { useT } from '../core/i18n';
import { useAdminLocale } from '../core/locale';
import { useMeta } from '../core/meta';
import { Button, Drawer, Spinner, Textarea } from './ui';
import { VoiceButton } from './VoiceButton';

const EventDrawer = lazy(() => import('../pages/planning/EventDrawer').then((m) => ({ default: m.EventDrawer })));
const TaskDrawer = lazy(() => import('../pages/planning/TaskDrawer').then((m) => ({ default: m.TaskDrawer })));

interface Line { role: 'user' | 'assistant'; content: string; action?: AssistantAction | null }
const REMEMBERED = 11;

/** Button of the header, with the conversation. It lasts until the page is reloaded; nothing of it is stored. */
export function Assistant() {
  const { t } = useT();
  const { can } = useAuth();
  const meta = useMeta().data;
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [event, setEvent] = useState<AssistantEvent | null>(null);
  const [task, setTask] = useState<AssistantTask | null>(null);
  const end = useRef<HTMLDivElement>(null);

  const ask = useMutation({
    mutationFn: (history: Line[]) => {
      let recent = history.slice(-REMEMBERED);
      if (recent[0]?.role === 'assistant') recent = recent.slice(1);
      return api.post<{ data: { reply: string; action: AssistantAction | null } }>('admin/assistant', { messages: recent.map(({ role, content }) => ({ role, content })) }).then((r) => r.data);
    },
    onSuccess: ({ reply, action }) => setLines((l) => [...l, { role: 'assistant', content: reply || t(action ? 'assistant.ready' : 'assistant.not_understood'), action }]),
  });
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [lines, open, ask.isPending, ask.isError]);

  if (!meta?.assistant) return null;

  const send = (question: string) => {
    const content = question.trim().slice(0, 4000);
    if (!content || ask.isPending) return;
    const history: Line[] = [...lines, { role: 'user', content }];
    setLines(history);
    setText('');
    ask.mutate(history);
  };
  const restart = () => {
    ask.reset();
    setLines([]);
  };
  const act = (action: AssistantAction) => {
    setOpen(false);
    if (action.type === 'event') setEvent(action);
    else if (action.type === 'task') setTask(action);
    else if (action.type === 'quote') navigate('/admin/quotations/new', { state: { draft: { subject: action.subject, items: action.items } } });
    else navigate(action.url);
  };
  const examples = [
    ...(can('planning.use') ? ['event', 'today'] : []), ...(can('quotes.manage') ? ['quote'] : []), ...(can('invoices.view') ? ['invoices'] : []),
  ];

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} title={t('assistant.title')} aria-label={t('assistant.title')}
        className="rounded-md p-2 text-charcoal-soft hover:bg-ivory dark:text-ivory/75 dark:hover:bg-night-3"><Sparkles className="h-5 w-5" /></button>
      <Drawer open={open} onClose={() => setOpen(false)} width="max-w-lg" title={t('assistant.title')}
        footer={
          <form className="flex w-full items-end gap-2" onSubmit={(e: FormEvent) => { e.preventDefault(); send(text); }}>
            <Textarea data-autofocus rows={2} dir="auto" value={text} maxLength={4000} className="min-w-0 flex-1 resize-none" placeholder={t('assistant.placeholder')} aria-label={t('assistant.placeholder')}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text); } }} />
            <VoiceButton disabled={ask.isPending} onText={(said) => setText((v) => (v ? `${v.trimEnd()} ${said}` : said))} />
            <Button type="submit" size="icon" variant="primary" className="h-10 w-10 shrink-0" disabled={!text.trim() || ask.isPending} aria-label={t('assistant.send')} icon={<SendHorizontal className="flip-rtl h-4 w-4" />} />
          </form>
        }>
        {!lines.length ? (
          <div className="space-y-4">
            <p className="text-[13.5px] leading-relaxed text-charcoal-soft dark:text-ivory/75">{t('assistant.intro')}</p>
            <ul className="space-y-2">
              {examples.map((key) => (
                <li key={key}><button type="button" onClick={() => send(t(`assistant.examples.${key}`))} dir="auto"
                  className="w-full rounded-lg border border-line bg-white px-4 py-3 text-start text-[13px] hover:border-taupe/60 dark:border-night-3 dark:bg-night-2">{t(`assistant.examples.${key}`)}</button></li>
              ))}
            </ul>
            <p className="text-[12px] leading-relaxed text-taupe dark:text-ivory/50">{t('assistant.privacy')}</p>
          </div>
        ) : (
          <div className="space-y-3" aria-live="polite">
            {lines.map((line, i) => (
              <div key={i} className={clsx('flex flex-col gap-2', line.role === 'user' ? 'items-end' : 'items-start')}>
                <p dir="auto" className={clsx('max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed',
                  line.role === 'user' ? 'bg-taupe text-ivory dark:bg-sage dark:text-charcoal' : 'border border-line bg-white dark:border-night-3 dark:bg-night-2')}>{line.content}</p>
                {line.action && <Proposal action={line.action} onOpen={() => act(line.action!)} />}
              </div>
            ))}
            {ask.isPending && <div className="flex items-center gap-2 text-[12.5px] text-taupe dark:text-ivory/55"><Spinner className="h-4 w-4" />{t('assistant.thinking')}</div>}
            {ask.isError && (
              <div role="alert" className="rounded-lg border border-[#9b3d33]/30 bg-[#9b3d33]/5 px-4 py-3 text-[13px]">
                <p>{(ask.error as Error).message}</p>
                <Button size="sm" className="mt-2" onClick={() => ask.mutate(lines)}>{t('common.retry')}</Button>
              </div>
            )}
            {!ask.isPending && <Button size="sm" variant="ghost" icon={<RotateCcw className="h-3.5 w-3.5" />} onClick={restart}>{t('assistant.restart')}</Button>}
            <div ref={end} />
          </div>
        )}
      </Drawer>
      <Suspense fallback={null}>
        {event && <EventDrawer event="new" draft={event} onClose={() => setEvent(null)} />}
        {task && <TaskDrawer task="new" draft={task} onClose={() => setTask(null)} />}
      </Suspense>
    </>
  );
}

const ICONS: Record<AssistantAction['type'], LucideIcon> = { event: CalendarPlus, task: ListPlus, quote: FileSpreadsheet, open: ArrowUpRight };

/** What the assistant prepared. Nothing exists until the person saves the form that this opens. */
function Proposal({ action, onOpen }: { action: AssistantAction; onOpen: () => void }) {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const Icon = ICONS[action.type];
  const title = action.type === 'open' ? null : action.type === 'quote' ? action.subject ?? t('quotations.new') : action.title;
  const detail = action.type === 'event' ? [dateTime(action.starts_at, locale), action.location].filter(Boolean).join(' · ')
    : action.type === 'task' ? action.due_date && date(action.due_date, locale)
      : action.type === 'quote' ? t('assistant.lines_count', { count: action.items.length }) : null;
  return (
    <div className="w-full max-w-[88%] rounded-xl border border-line bg-white p-3.5 dark:border-night-3 dark:bg-night-2">
      {title && <p dir="auto" className="text-[13.5px] font-semibold">{title}</p>}
      {detail && <p className="mt-0.5 text-[12.5px] text-taupe dark:text-ivory/55"><bdi>{detail}</bdi></p>}
      <Button size="sm" variant="primary" className={clsx(title && 'mt-3')} icon={<Icon className="h-3.5 w-3.5" />} onClick={onOpen}>{t(`assistant.open_${action.type}`)}</Button>
    </div>
  );
}
