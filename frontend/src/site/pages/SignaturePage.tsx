import { useState } from 'react';
import { useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CircleCheck, Download, LoaderCircle, PenLine } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { LOCALE_META } from '@/lib/locales';
import { Markdown } from '@/lib/markdown';
import type { PublicContract, Wrapped } from '@/lib/types';
import { SignaturePad } from '@/components/SignaturePad';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSite } from '../context';
import { useRegisterAlternates } from '../hooks';
import { Seo } from '../components/Seo';
import { PageHero } from '../components/PageHero';
import { ContactActions } from '../components/ContactActions';
import { EmptyState, ErrorState } from '../components/States';
import { TextAreaField, TextField } from '../forms/Field';

/** Read a contract and sign it with a finger or the mouse. */
export default function SignaturePage() {
  const { slug: token = '' } = useParams();
  const { t } = useTranslation('site');
  const { locale } = useSite();
  const qc = useQueryClient();
  useRegisterAlternates({ fr: token, ar: token, en: token, es: token });
  const key = ['signature', token];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<Wrapped<PublicContract>>(`signature/${token}`).then((r) => r.data), staleTime: Infinity });
  const [name, setName] = useState('');
  const [drawing, setDrawing] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [refusing, setRefusing] = useState(false);
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  // Someone else may have signed or cancelled meanwhile: show what the contract has become.
  const conflict = (e: unknown) => { if (e instanceof ApiError && e.status === 409) qc.invalidateQueries({ queryKey: key }); };
  const done = (r: Wrapped<PublicContract>) => { qc.setQueryData(key, r.data); window.scrollTo(0, 0); };
  const sign = useMutation({ mutationFn: () => api.post<Wrapped<PublicContract>>(`signature/${token}`, { name: name.trim(), signature: drawing, consent: agreed, hash: q.data!.hash }, locale), onSuccess: done, onError: conflict });
  const decline = useMutation({ mutationFn: () => api.post<Wrapped<PublicContract>>(`signature/${token}/decline`, { reason: reason || null }, locale), onSuccess: done, onError: conflict });
  const c = q.data;
  const missing = q.error instanceof ApiError && q.error.status === 404;
  const when = (v: string) => new Date(v).toLocaleString(LOCALE_META[locale].intl, { dateStyle: 'long', timeStyle: 'short' });
  const failure = sign.error ?? decline.error;
  const pdf = c && c.status !== 'cancelled' && <a href={`/api/v1/signature/${token}/pdf`} className="btn-outline"><Download className="h-4 w-4" aria-hidden="true" />{t('signature.download')}</a>;
  return (
    <>
      <Seo title={t('signature.title')} noindex />
      <PageHero title={c?.title ?? t('signature.title')} subtitle={c ? `${c.reference} · ${c.company}` : null} compact />
      <section className="pb-24 pt-2 sm:pb-32">
        <div className="container-arch max-w-3xl">
          {q.isLoading ? <Skeleton className="h-96" /> : missing ? <EmptyState title={t('signature.notFound')} body={t('signature.notFoundBody')} action={<ContactActions />} /> : !c ? <ErrorState onRetry={() => q.refetch()} /> : (
            <div className="space-y-8">
              {c.status !== 'sent' && (
                <div className="glass-blur rounded-3xl p-6 sm:p-8" role="status">
                  {c.status === 'signed' && <CircleCheck className="mb-4 h-9 w-9 text-glow" strokeWidth={1.3} aria-hidden="true" />}
                  <h2 className="h3">{t(`signature.status.${c.status}`)}</h2>
                  <p className="mt-3 text-base text-mist-dim">{c.status === 'signed' ? t('signature.signedBody', { name: c.signed_name, date: when(c.signed_at!) }) : t(`signature.body.${c.status}`)}</p>
                  <div className="mt-6 flex flex-wrap gap-3">{c.status === 'signed' ? pdf : <ContactActions />}</div>
                </div>
              )}
              {c.body && <article dir={LOCALE_META[c.locale].dir} lang={c.locale} className="rounded-3xl bg-white p-6 text-[#302e2a] shadow-2xl sm:p-10"><Markdown source={c.body} className="prose max-w-none [&>:first-child]:mt-0! text-[#302e2a] prose-headings:text-[#302e2a] prose-strong:text-[#302e2a] prose-a:text-[#302e2a] prose-h2:mt-8 prose-h2:text-xl prose-h3:text-lg" /></article>}
              {c.status === 'sent' && (
                <form className="glass-blur rounded-3xl p-6 sm:p-10" noValidate onSubmit={(e) => { e.preventDefault(); setTried(true); if (name.trim().length > 1 && drawing && agreed) sign.mutate(); }}>
                  <h2 className="h3">{t('signature.sign')}</h2>
                  <p className="mt-2 text-base text-mist-dim">{t('signature.expected', { name: c.signer_name })}{c.expires_on && <> {t('signature.before', { date: new Date(`${c.expires_on}T12:00:00`).toLocaleDateString(LOCALE_META[locale].intl, { dateStyle: 'long' }) })}</>}</p>
                  <div className="mt-8 space-y-7">
                    <TextField id="signer" label={t('forms.fullName')} autoComplete="name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} error={tried && name.trim().length < 2 ? t('forms.errors.required') : undefined} />
                    <div>
                      <p className="field-label">{t('signature.yours')}</p>
                      <SignaturePad label={t('signature.draw')} clearLabel={t('signature.clear')} onChange={setDrawing} />
                      {tried && !drawing && <p className="mt-1 text-[13px] font-medium text-[#ffb4a2]" role="alert">{t('signature.missing')}</p>}
                    </div>
                    <div>
                      <label className="flex items-start gap-3 text-[15px] leading-relaxed"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-glow" /><span>{t('signature.consent')}</span></label>
                      {tried && !agreed && <p className="mt-1.5 text-[13px] font-medium text-[#ffb4a2]" role="alert">{t('forms.errors.required')}</p>}
                    </div>
                  </div>
                  <p className="mt-5 text-[13px] text-mist-dim">{t('signature.recorded')}</p>
                  {!!failure && <p className="mt-5 border-s-2 border-[#ffb4a2] ps-3 text-[15px] text-[#ffb4a2]" role="alert">{t(failure instanceof ApiError && failure.status === 429 ? 'forms.errors.tooMany' : failure instanceof ApiError && failure.status === 409 ? 'signature.changed' : 'forms.errors.generic')}</p>}
                  <div className="mt-8 flex flex-wrap gap-3">
                    <button type="submit" className="btn-primary" disabled={sign.isPending}>{sign.isPending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <PenLine className="h-4 w-4" aria-hidden="true" />}{t('signature.sign')}</button>
                    {pdf}
                  </div>
                  <div className="mt-8 border-t border-white/15 pt-6">
                    {!refusing ? <button type="button" className="text-[15px] text-mist-dim underline underline-offset-4 hover:text-mist" onClick={() => setRefusing(true)}>{t('signature.decline')}</button> : (
                      <div><TextAreaField id="reason" label={t('signature.reason')} optional={t('forms.optional')} value={reason} maxLength={2000} dir="auto" onChange={(e) => setReason(e.target.value)} />
                        <div className="mt-4 flex flex-wrap gap-3"><button type="button" className="btn-outline" disabled={decline.isPending} onClick={() => decline.mutate()}>{t('signature.confirmDecline')}</button><button type="button" className="px-3 text-[15px] text-mist-dim" onClick={() => setRefusing(false)}>{t('signature.back')}</button></div></div>
                    )}
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
