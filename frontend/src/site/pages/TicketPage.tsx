import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { LoaderCircle, Send } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { LOCALE_META } from '@/lib/locales';
import type { PublicTicket, Wrapped } from '@/lib/types';
import { usePath, useSite } from '../context';
import { useRegisterAlternates } from '../hooks';
import { Seo } from '../components/Seo';
import { PageHero } from '../components/PageHero';
import { EmptyState, ErrorState } from '../components/States';
import { CopyLinkButton } from '../components/CopyLinkButton';
import { TextAreaField } from '../forms/Field';
import { Skeleton } from '@/components/ui/Skeleton';

/** One support ticket, for the client who holds its address. */
export default function TicketPage() {
  const { slug: token = '' } = useParams();
  const { t } = useTranslation('site');
  const { locale } = useSite();
  const path = usePath();
  const qc = useQueryClient();
  const [body, setBody] = useState('');
  useRegisterAlternates({ fr: token, ar: token, en: token, es: token });
  const key = ['support-ticket', token];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<Wrapped<PublicTicket>>(`support/tickets/${token}`).then((r) => r.data), refetchInterval: 30_000, staleTime: 0 });
  const send = useMutation({
    mutationFn: () => api.post<Wrapped<PublicTicket>>(`support/tickets/${token}/messages`, { body: body.trim() }, locale),
    onSuccess: (r) => { qc.setQueryData(key, r.data); setBody(''); },
  });
  const x = q.data;
  const missing = q.error instanceof ApiError && q.error.status === 404;
  const when = (v: string) => new Date(v).toLocaleString(LOCALE_META[locale].intl, { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <>
      <Seo title={x ? `${x.reference} · ${t('support.title')}` : t('support.title')} noindex />
      <PageHero title={x?.subject ?? t('support.title')} subtitle={x ? `${x.reference} · ${t(`support.status.${x.status}`)}` : null} crumbs={[{ label: t('support.title'), to: path('support') }, { label: x?.reference ?? '…' }]} compact />
      <section className="pb-24 pt-4 sm:pb-32">
        <div className="container-arch max-w-3xl">
          {q.isLoading ? <Skeleton className="h-72" /> : missing ? (
            <EmptyState title={t('support.notFound')} body={t('support.notFoundBody')} action={<Link to={path('support')} className="btn-primary">{t('support.newTicket')}</Link>} />
          ) : !x ? <ErrorState onRetry={() => q.refetch()} /> : (
            <>
              <div className="mb-8 flex flex-wrap items-center gap-4">
                <CopyLinkButton path={path('support', token)} />
                <p className="min-w-0 flex-1 basis-60 text-[15px] text-mist-dim">{t('support.keepLink')}</p>
              </div>
              <ol className="space-y-4" aria-live="polite">
                {x.messages.map((m) => (
                  <li key={m.id} className={clsx('flex', m.mine ? 'justify-end' : 'justify-start')}>
                    <div className={clsx('min-w-0 max-w-[88%] rounded-3xl px-5 py-4', m.mine ? 'rounded-ee-md bg-mist/90 text-ink' : 'glass-blur rounded-es-md text-mist')}>
                      <p className="text-[13px] opacity-75">{m.mine ? t('support.you') : 'A-FRAME DREAM'} · {when(m.created_at)}</p>
                      <p className="mt-1.5 whitespace-pre-wrap break-words text-base" dir="auto">{m.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
              {!x.messages.length && <p className="text-base text-mist-dim">{t('support.noMessage')}</p>}
              <form className="mt-10" onSubmit={(e) => { e.preventDefault(); if (body.trim() && !send.isPending) send.mutate(); }}>
                <TextAreaField id="ticket-reply" label={t('support.reply')} value={body} maxLength={5000} dir="auto" onChange={(e) => setBody(e.target.value)}
                  hint={x.status === 'resolved' ? t('support.reopenHint') : undefined}
                  error={send.isError ? t(send.error instanceof ApiError && send.error.status === 429 ? 'forms.errors.tooMany' : 'forms.errors.generic') : undefined} />
                <button type="submit" disabled={!body.trim() || send.isPending} className="btn-primary mt-6">
                  {send.isPending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="flip-rtl h-4 w-4" aria-hidden="true" />}{t('support.send')}
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </>
  );
}
