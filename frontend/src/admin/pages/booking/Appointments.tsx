import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CalendarCheck, CalendarDays, ExternalLink, Settings2, Video } from 'lucide-react';
import { api } from '@/lib/api';
import { LOCALE_META, localePath, type Locale } from '@/lib/locales';
import type { Appointment, Paginated } from '@/lib/types';
import { WhatsAppIcon } from '@/components/icons/Social';
import { appointmentCancelledText, appointmentText } from '../../core/clientTexts';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useDebounced, useUrlFilters, whatsappLink } from '../../core/utils';
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader, Pagination, SearchInput, SkeletonRows, Tabs, buttonClass } from '../../components/ui';
import { BookingSettings } from './BookingSettings';

const TIME_ZONE = 'Africa/Casablanca';
const TABS = ['upcoming', 'past', 'cancelled'] as const;
export const when = (v: string, locale: Locale) => new Date(v).toLocaleString(locale === 'ar' ? 'ar-MA-u-nu-latn' : LOCALE_META[locale].intl, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: TIME_ZONE });

/** Meetings booked by visitors on the website. They are moved or deleted from the calendar, like any other event. */
export default function Appointments() {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { can } = useAuth();
  const { values: f, set, page } = useUrlFilters(['search', 'when'] as const);
  const tab = TABS.find((x) => x === f.when) ?? 'upcoming';
  const [search, setSearch] = useState(f.search);
  const debounced = useDebounced(search, 350);
  useEffect(() => {
    if (debounced !== f.search) set({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  const [settings, setSettings] = useState(false);
  const q = useQuery({ queryKey: ['admin', 'appointments', f, page], queryFn: () => api.get<Paginated<Appointment>>('admin/appointments', { search: f.search, when: tab, page }), placeholderData: keepPreviousData });
  const site = localePath(locale, 'booking');
  return (
    <div>
      <PageHeader title={t('nav.appointments')} subtitle={t('booking.subtitle')} actions={<>
        <a href={site} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary')}><ExternalLink className="h-4 w-4" />{t('booking.see_page')}</a>
        {can('planning.manage') && <Button variant="primary" icon={<Settings2 className="h-4 w-4" />} onClick={() => setSettings(true)}>{t('booking.settings')}</Button>}
      </>} />
      <Card padded={false}>
        <div className="space-y-3 border-b border-line p-3 dark:border-night-3">
          <Tabs tabs={TABS.map((x) => ({ value: x, label: t(`booking.tabs.${x}`) }))} value={tab} onChange={(x) => set({ when: x === 'upcoming' ? '' : x })} />
          <SearchInput value={search} onChange={setSearch} placeholder={t('booking.search')} />
        </div>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows /> : !q.data?.data.length ? <EmptyState icon={<CalendarCheck className="h-5 w-5" />} title={t('booking.empty')} description={t('booking.empty_text')} /> : (
          <>
            {tab === 'upcoming' && q.data.data.some((a) => a.own_room) && <p className="border-b border-line bg-sand/20 px-4 py-3 text-[13px] dark:border-night-3 dark:bg-night-3/40">{t('booking.join_help')}</p>}
            <ul className="divide-y divide-line dark:divide-night-3">
              {q.data.data.map((a) => {
                const wa = whatsappLink(a.phone);
                const text = a.status === 'booked' ? appointmentText[a.locale](when(a.starts_at, a.locale), a.url, a.video_link) : appointmentCancelledText[a.locale](window.location.origin + localePath(a.locale, 'booking'));
                return (
                  <li key={a.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 p-4">
                    <div className="min-w-0 flex-1 basis-64">
                      <p className="text-[14.5px] font-semibold first-letter:uppercase">{when(a.starts_at, locale)}</p>
                      <p className="mt-0.5 text-[13.5px]"><bdi className="font-medium">{a.full_name}</bdi> · <span dir="ltr">{a.phone}</span></p>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-taupe dark:text-ivory/60"><Badge tone="sand">{label('booking_place', a.place)}</Badge><Badge tone="sand">{t(`booking.topics.${a.topic}`)}</Badge>{a.host && <span>{t('booking.with', { name: a.host.name })}</span>}{a.status === 'cancelled' && <Badge tone="danger">{t(`booking.cancelled_by.${a.cancelled_by ?? 'client'}`)}</Badge>}</p>
                      {a.message && <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-[13px]" dir="auto">{a.message}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {a.video_link && tab === 'upcoming' && <a href={a.video_link} target="_blank" rel="noopener noreferrer" className={buttonClass('primary', 'sm')}><Video className="h-3.5 w-3.5" />{t('booking.join')}</a>}
                      {wa && <a href={`${wa}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary', 'sm')}><WhatsAppIcon className="h-3.5 w-3.5" />{t(a.status === 'booked' ? 'booking.send' : 'booking.propose')}</a>}
                      {a.calendar_event_id && can('planning.use') && <Link to={`/admin/calendar?open=${a.calendar_event_id}`} className={buttonClass('secondary', 'sm')}><CalendarDays className="h-3.5 w-3.5" />{t('booking.change')}</Link>}
                      {a.lead_id && <Link to={`/admin/leads/${a.lead_id}`} className={buttonClass('ghost', 'sm')}>{t('booking.lead')}</Link>}
                    </div>
                  </li>
                );
              })}
            </ul>
            <Pagination meta={q.data.meta} onPage={(p) => set({ page: p }, false)} />
          </>
        )}
      </Card>
      {settings && <BookingSettings onClose={() => setSettings(false)} />}
    </div>
  );
}
