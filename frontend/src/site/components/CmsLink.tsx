import type { MouseEventHandler, ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PAGE_SEGMENTS, type PageKey } from '@/lib/locales';
import { usePath, useSite } from '../context';
import { telLink, whatsappLink } from '../utils';

/**
 * Button whose destination is chosen in the CMS (section data `cta_*_link`): a page key, "whatsapp", "phone",
 * "email", or a custom URL. `actions` lets a section open a dialog for some targets instead of navigating.
 */
export function CmsLink({ to, fallback, className, children, actions, whatsappMessage }: {
  to: unknown; fallback: string; className?: string; children: ReactNode;
  actions?: Record<string, MouseEventHandler<HTMLButtonElement>>; whatsappMessage?: string;
}) {
  const { t } = useTranslation('site');
  const { site, openMeeting } = useSite();
  const path = usePath();
  const target = typeof to === 'string' && to.trim() ? to.trim() : fallback;

  const action = actions && Object.hasOwn(actions, target) ? actions[target] : undefined;
  if (action) return <button type="button" onClick={action} className={className}>{children}</button>;
  if (target === 'meeting') return <button type="button" onClick={openMeeting} className={className}>{children}</button>;
  if (target === 'whatsapp') {
    return <a href={whatsappLink(site.contact.whatsapp, whatsappMessage ?? t('whatsapp.defaultMessage'))} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>;
  }
  if (target === 'phone') return <a href={telLink(site.contact.phone)} className={className}>{children}</a>;
  if (target === 'email') return <a href={`mailto:${site.contact.email}`} className={className}>{children}</a>;
  if (/^https?:\/\//i.test(target)) return <a href={target} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>;
  if (/^\/(?!\/)/.test(target)) return <Link to={target} className={className}>{children}</Link>;
  const page: string = Object.hasOwn(PAGE_SEGMENTS, target) ? target : fallback;
  return <Link to={path((Object.hasOwn(PAGE_SEGMENTS, page) ? page : 'contact') as PageKey)} className={className}>{children}</Link>;
}
