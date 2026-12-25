import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { BookingConfig, Wrapped } from '@/lib/types';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date } from '../../core/format';
import { todayIso } from '../../core/utils';
import { Button, Checkbox, Drawer, ErrorState, Field, Input, Select, Skeleton, Toggle, useToast } from '../../components/ui';

const DAYS = ['1', '2', '3', '4', '5', '6', '7'];
const PLACES = ['phone', 'video', 'office', 'site'];
const PLACE_HELP = ['video'];

/** Opening hours of the booking page, and who receives the visitors. */
export function BookingSettings({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const meta = useMeta().data;
  const toast = useToast();
  const qc = useQueryClient();
  const [v, setV] = useState<BookingConfig | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [closing, setClosing] = useState('');
  const q = useQuery({ queryKey: ['admin', 'booking-settings'], staleTime: 0, gcTime: 0, queryFn: () => api.get<Wrapped<BookingConfig>>('admin/booking-settings').then((r) => r.data) });
  useEffect(() => { if (q.data && !v) setV(q.data); }, [q.data, v]);
  const save = useMutation({
    mutationFn: (body: BookingConfig) => api.put<Wrapped<BookingConfig>>('admin/booking-settings', body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'booking-settings'] }); toast(t('common.saved')); onClose(); },
    onError: (e) => { if (e instanceof ApiError && e.status === 422) setErrors(e.errors); toast(e instanceof ApiError && e.status === 422 ? t('validation.fix_errors') : (e as Error).message, 'error'); },
  });
  const up = (patch: Partial<BookingConfig>) => setV((x) => (x ? { ...x, ...patch } : x));
  const setHours = (day: string, ranges: Array<[string, string]>) => up({ hours: { ...v!.hours, [day]: ranges } });
  const flip = <T,>(list: T[], item: T, on: boolean) => (on ? [...list, item] : list.filter((x) => x !== item));
  const dayName = (d: string) => new Date(2024, 0, Number(d)).toLocaleDateString(locale === 'ar' ? 'ar-MA' : locale, { weekday: 'long' }); // 1 January 2024 was a Monday
  const err = (k: string) => errors[k]?.[0];
  const hoursError = Object.entries(errors).find(([k]) => k.startsWith('hours'))?.[1][0];
  return (
    <Drawer open onClose={onClose} title={t('booking.settings')} footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" disabled={!v} loading={save.isPending} onClick={() => save.mutate(v!)}>{t('common.save')}</Button></>}>
      {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : !v ? <Skeleton className="h-96" /> : (
        <div className="space-y-7">
          <div><Toggle checked={v.enabled} onChange={(enabled) => up({ enabled })} label={t('booking.enabled')} /><p className="mt-1.5 text-[12.5px] text-taupe dark:text-ivory/60">{t('booking.enabled_help')}</p></div>
          <section>
            <h3 className="text-[13.5px] font-semibold">{t('booking.hosts')}</h3>
            <p className="mb-3 mt-1 text-[12.5px] text-taupe dark:text-ivory/60">{t('booking.hosts_help')}</p>
            <div className="grid gap-2 sm:grid-cols-2">{meta?.users.map((u) => <Checkbox key={u.id} label={u.name} checked={v.host_ids.includes(u.id)} onChange={(on) => up({ host_ids: flip(v.host_ids, u.id, on) })} />)}</div>
            {err('host_ids') && <p className="mt-2 text-[12px] text-[#9b3d33]" role="alert">{t('booking.hosts_required')}</p>}
          </section>
          <section>
            <h3 className="mb-3 text-[13.5px] font-semibold">{t('booking.places')}</h3>
            <div className="grid gap-2 sm:grid-cols-2">{PLACES.map((p) => <Checkbox key={p} label={label('booking_place', p)} checked={v.places.includes(p)} onChange={(on) => up({ places: flip(v.places, p, on) })} />)}</div>
            {err('places') && <p className="mt-2 text-[12px] text-[#9b3d33]" role="alert">{t('booking.places_required')}</p>}
            {PLACE_HELP.some((p) => v.places.includes(p)) && <Field className="mt-4" label={t('booking.video_link')} hint={t('booking.video_help')} error={err('video_link')}><Input type="url" dir="ltr" placeholder="https://" value={v.video_link ?? ''} onChange={(e) => up({ video_link: e.target.value || null })} /></Field>}
          </section>
          <section className="grid gap-4 sm:grid-cols-3">
            <Field label={t('booking.duration')}><Select value={v.duration} onChange={(e) => up({ duration: Number(e.target.value) })}>{[15, 20, 30, 45, 60, 90, 120].map((n) => <option key={n} value={n}>{t('booking.minutes', { n })}</option>)}</Select></Field>
            <Field label={t('booking.notice')} error={err('notice_hours')}><Input type="number" min={0} max={336} value={v.notice_hours} onChange={(e) => up({ notice_hours: Number(e.target.value) })} /></Field>
            <Field label={t('booking.horizon')} error={err('horizon_days')}><Input type="number" min={1} max={90} value={v.horizon_days} onChange={(e) => up({ horizon_days: Number(e.target.value) })} /></Field>
          </section>
          <section>
            <h3 className="mb-1 text-[13.5px] font-semibold">{t('booking.hours')}</h3>
            {hoursError && <p className="mb-2 text-[12px] text-[#9b3d33]" role="alert">{t('booking.hours_error')}</p>}
            <ul className="divide-y divide-line dark:divide-night-3">
              {DAYS.map((d) => (
                <li key={d} className="flex flex-wrap items-start gap-x-4 gap-y-2 py-3">
                  <span className="w-24 pt-2 text-[13.5px] first-letter:uppercase">{dayName(d)}</span>
                  <div className="min-w-0 flex-1 basis-56 space-y-2">
                    {!v.hours[d]?.length && <p className="pt-2 text-[13px] text-taupe">{t('booking.closed_day')}</p>}
                    {v.hours[d]?.map(([a, b], i) => (
                      <div key={i} className="flex items-center gap-2">
                        <Input type="time" className="!w-28" value={a} aria-label={`${dayName(d)} · ${t('booking.from')}`} onChange={(e) => setHours(d, v.hours[d].map((r, j) => (j === i ? [e.target.value, r[1]] : r)))} />
                        <span aria-hidden="true">–</span>
                        <Input type="time" className="!w-28" value={b} aria-label={`${dayName(d)} · ${t('booking.to')}`} onChange={(e) => setHours(d, v.hours[d].map((r, j) => (j === i ? [r[0], e.target.value] : r)))} />
                        <Button size="icon" variant="ghost" aria-label={t('common.delete')} onClick={() => setHours(d, v.hours[d].filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button>
                      </div>
                    ))}
                  </div>
                  {(v.hours[d]?.length ?? 0) < 4 && <Button size="sm" variant="ghost" icon={<Plus className="h-3.5 w-3.5" />} aria-label={`${dayName(d)} · ${t('booking.add_hours')}`} onClick={() => setHours(d, [...(v.hours[d] ?? []), v.hours[d]?.length ? ['14:00', '18:00'] : ['09:00', '12:00']])}>{t('booking.add_hours')}</Button>}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h3 className="mb-1 text-[13.5px] font-semibold">{t('booking.closed')}</h3>
            <p className="mb-3 text-[12.5px] text-taupe dark:text-ivory/60">{t('booking.closed_help')}</p>
            <div className="flex items-center gap-2"><Input type="date" className="!w-44" min={todayIso()} value={closing} aria-label={t('booking.closed')} onChange={(e) => setClosing(e.target.value)} /><Button disabled={!closing || v.closed.includes(closing)} onClick={() => { up({ closed: [...v.closed, closing].sort() }); setClosing(''); }}>{t('common.add')}</Button></div>
            {v.closed.length > 0 && <ul className="mt-3 flex flex-wrap gap-2">{v.closed.map((d) => <li key={d} className="inline-flex items-center gap-1 rounded-full border border-line ps-3 text-[13px] dark:border-night-3">{date(d, locale)}<button type="button" className="flex h-8 w-8 items-center justify-center" aria-label={`${t('common.delete')} ${date(d, locale)}`} onClick={() => up({ closed: v.closed.filter((x) => x !== d) })}><X className="h-3.5 w-3.5" /></button></li>)}</ul>}
          </section>
        </div>
      )}
    </Drawer>
  );
}
