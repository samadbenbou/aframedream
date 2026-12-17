import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { LoaderCircle, Minus, Send, X } from 'lucide-react';
import clsx from 'clsx';
import { api, ApiError } from '@/lib/api';
import { getEcho } from '@/lib/echo';
import { formatDate } from '@/lib/locales';
import type { ChatConversation, ChatMessage, Wrapped } from '@/lib/types';
import { Symbol } from '@/components/brand/Logo';
import { useSite } from '../context';

const TOKEN_KEY = 'afd.chat.token';
const SEEN_KEY = 'afd.chat.seen';

interface Thread { conversation: ChatConversation; messages: ChatMessage[] }

function readToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
function writeToken(token: string | null) {
  try { if (token) localStorage.setItem(TOKEN_KEY, token); else localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
}

/**
 * Visitor live chat. Conversations are identified by a secret token kept in localStorage.
 * Realtime through Laravel Reverb (public channel chat.{token}); falls back to 5 s polling.
 */
export function ChatWidget({ open, onClose, onUnread }: { open: boolean; onClose: () => void; onUnread: (n: number) => void }) {
  const { t } = useTranslation('site');
  const { locale, site } = useSite();
  const reduce = useReducedMotion();
  const [token, setToken] = useState<string | null>(() => readToken());
  const [thread, setThread] = useState<Thread | null>(null);
  const [draft, setDraft] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(open);
  openRef.current = open;

  const merge = useCallback((incoming: ChatMessage[]) => {
    setThread((th) => {
      if (!th) return th;
      const ids = new Set(th.messages.map((m) => m.id));
      const add = incoming.filter((m) => !ids.has(m.id));
      return add.length ? { ...th, messages: [...th.messages, ...add].sort((a, b) => a.id - b.id) } : th;
    });
  }, []);

  const load = useCallback(async (tk: string) => {
    try {
      const res = await api.get<Wrapped<Thread>>(`chat/conversations/${tk}`, undefined, locale);
      setThread((th) => (th ? { conversation: res.data.conversation, messages: res.data.messages } : res.data));
    } catch (e) {
      if (e instanceof ApiError && (e.status === 404 || e.status === 410)) {
        writeToken(null);
        setToken(null);
        setThread(null);
      }
    }
  }, [locale]);

  // Initial load when a token exists
  useEffect(() => { if (token && !thread) void load(token); }, [token, thread, load]);

  // Realtime subscription (or polling fallback)
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    let poll: number | undefined;
    let leave: (() => void) | undefined;
    (async () => {
      const echo = site.realtime.enabled ? await getEcho(site.realtime).catch(() => null) : null;
      if (cancelled) return;
      if (echo) {
        const channel = echo.channel(`chat.${token}`);
        channel.listen('.message.sent', (e: { message: ChatMessage }) => merge([e.message]));
        setLive(true);
        leave = () => echo.leaveChannel(`chat.${token}`);
      } else {
        setLive(false);
        poll = window.setInterval(() => { if (openRef.current || document.visibilityState === 'visible') void load(token); }, 5000);
      }
    })();
    return () => { cancelled = true; if (poll) window.clearInterval(poll); leave?.(); };
  }, [token, site.realtime, merge, load]);

  // Unread counter (staff messages not yet seen)
  useEffect(() => {
    if (!thread) { onUnread(0); return; }
    const staff = thread.messages.filter((m) => m.sender_type !== 'visitor');
    const lastStaffId = staff.length ? staff[staff.length - 1].id : 0;
    let seen = 0;
    try { seen = Number(localStorage.getItem(SEEN_KEY) || 0); } catch { /* ignore */ }
    if (open) {
      if (lastStaffId > seen) {
        try { localStorage.setItem(SEEN_KEY, String(lastStaffId)); } catch { /* ignore */ }
        if (token) void api.post(`chat/conversations/${token}/read`).catch(() => undefined);
      }
      onUnread(0);
    } else {
      onUnread(staff.filter((m) => m.id > seen).length);
    }
  }, [thread, open, token, onUnread]);

  useEffect(() => {
    if (open) requestAnimationFrame(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: reduce ? 'auto' : 'smooth' }));
  }, [open, thread?.messages.length, reduce]);

  const start = async () => {
    if (draft.trim().length < 2) return;
    setSending(true);
    setError(null);
    try {
      const res = await api.post<Wrapped<{ token: string } & Thread>>('chat/conversations', {
        name: name.trim() || undefined, email: email.trim() || undefined, locale, message: draft.trim(), page_url: window.location.href.slice(0, 480), website: '',
      }, locale);
      writeToken(res.data.token);
      setToken(res.data.token);
      setThread({ conversation: res.data.conversation, messages: res.data.messages });
      setDraft('');
    } catch (e) {
      setError(e instanceof ApiError && e.status === 422 ? Object.values(e.errors)[0]?.[0] ?? e.message : t('chat.error'));
    } finally {
      setSending(false);
    }
  };

  const send = async () => {
    if (!token || !draft.trim()) return;
    const body = draft.trim();
    setSending(true);
    setError(null);
    try {
      const res = await api.post<Wrapped<ChatMessage>>(`chat/conversations/${token}/messages`, { body }, locale);
      merge([res.data]);
      setDraft('');
    } catch (e) {
      setError(e instanceof ApiError && e.status === 422 ? Object.values(e.errors)[0]?.[0] ?? e.message : t('chat.error'));
    } finally {
      setSending(false);
    }
  };

  const restart = () => { writeToken(null); setToken(null); setThread(null); setDraft(''); };
  const closed = thread?.conversation.status === 'closed';

  return (
    <AnimatePresence>
      {open && (
        <motion.section
          role="dialog"
          aria-label={t('chat.title')}
          className="fixed inset-x-3 bottom-3 z-[60] flex max-h-[min(640px,calc(100svh-24px))] flex-col border border-line bg-ivory shadow-[0_30px_80px_-30px_rgba(48,46,42,0.55)] sm:inset-x-auto sm:end-5 sm:bottom-5 sm:w-[380px]"
          initial={{ opacity: 0, y: reduce ? 0 : 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : 12 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <header className="flex items-center gap-3 bg-charcoal px-5 py-4 text-ivory">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ivory"><Symbol className="h-5 w-auto" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold">{t('chat.title')}</p>
              <p className="flex items-center gap-1.5 text-[11px] text-ivory/65">
                <span className={clsx('h-1.5 w-1.5 rounded-full', live ? 'bg-sage' : 'bg-ivory/40')} aria-hidden="true" />
                {t('chat.subtitle')}
              </p>
            </div>
            <button type="button" onClick={onClose} className="inline-flex h-9 w-9 items-center justify-center hover:bg-ivory/10" aria-label={t('chat.minimize')}>
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-5 py-5" aria-live="polite">
            <div className="max-w-[85%] bg-sand-light px-4 py-3 text-[13px] leading-relaxed text-charcoal">{t('chat.welcome')}</div>
            {thread?.messages.map((m) => (
              <div key={m.id} className={clsx('flex flex-col', m.sender_type === 'visitor' ? 'items-end' : 'items-start')}>
                <div className={clsx('max-w-[85%] whitespace-pre-wrap px-4 py-3 text-[13px] leading-relaxed',
                  m.sender_type === 'visitor' ? 'bg-taupe text-ivory' : m.sender_type === 'system' ? 'border border-line text-taupe' : 'bg-sand-light text-charcoal')}>
                  {m.body}
                </div>
                <span className="mt-1 text-[10px] text-taupe">
                  {m.sender_type === 'visitor' ? t('chat.you') : m.author || t('chat.team')} · {formatDate(m.created_at, locale, { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
            {closed && <p className="text-center text-[12px] text-taupe">{t('chat.closed')}</p>}
          </div>

          <div className="border-t border-line p-4">
            {!token && (
              <div className="mb-3 grid grid-cols-2 gap-3">
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('chat.namePlaceholder')} aria-label={t('chat.namePlaceholder')} className="field !py-2 text-[13px]" autoComplete="name" maxLength={120} />
                <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('chat.emailPlaceholder')} aria-label={t('chat.emailPlaceholder')} className="field !py-2 text-[13px]" type="email" dir="ltr" autoComplete="email" maxLength={190} />
              </div>
            )}
            {closed ? (
              <button type="button" onClick={restart} className="btn-outline w-full">{t('chat.newConversation')}</button>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); void (token ? send() : start()); }} className="flex items-end gap-2">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void (token ? send() : start()); } }}
                  rows={2}
                  maxLength={2000}
                  placeholder={t('chat.messagePlaceholder')}
                  aria-label={t('chat.messagePlaceholder')}
                  className="field flex-1 resize-none !py-2 text-[13px]"
                />
                <button type="submit" disabled={sending || draft.trim().length < 1} className="btn-primary !h-11 !w-11 !p-0" aria-label={t('chat.send')}>
                  {sending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="flip-rtl h-4 w-4" aria-hidden="true" />}
                </button>
              </form>
            )}
            {error && <p className="mt-2 text-[12px] text-[#8a3b2e]" role="alert">{error}</p>}
            <p className="mt-3 text-[10.5px] leading-snug text-taupe">{t('chat.privacy')}</p>
          </div>
          <button type="button" onClick={onClose} className="sr-only focus:not-sr-only" aria-label={t('common.close')}><X className="h-4 w-4" /></button>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
