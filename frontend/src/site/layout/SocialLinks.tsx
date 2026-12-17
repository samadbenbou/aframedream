import clsx from 'clsx';
import { FacebookIcon, InstagramIcon, TikTokIcon, YouTubeIcon } from '@/components/icons/Social';
import { useSite } from '../context';

export function SocialLinks({ className, tone = 'dark' }: { className?: string; tone?: 'dark' | 'light' }) {
  const { site } = useSite();
  const items = [
    { key: 'instagram', url: site.social.instagram, Icon: InstagramIcon, label: 'Instagram' },
    { key: 'youtube', url: site.social.youtube, Icon: YouTubeIcon, label: 'YouTube' },
    { key: 'facebook', url: site.social.facebook, Icon: FacebookIcon, label: 'Facebook' },
    { key: 'tiktok', url: site.social.tiktok, Icon: TikTokIcon, label: 'TikTok' },
  ].filter((i) => !!i.url);
  if (!items.length) return null;
  return (
    <ul className={clsx('flex items-center gap-2', className)}>
      {items.map(({ key, url, Icon, label }) => (
        <li key={key}>
          <a href={url!} target="_blank" rel="noopener noreferrer" aria-label={`${label} — ${site.social.handle}`}
            className={clsx('inline-flex h-10 w-10 items-center justify-center border transition-colors',
              tone === 'light' ? 'border-ivory/20 text-ivory/80 hover:border-ivory hover:text-ivory' : 'border-line text-charcoal hover:border-charcoal')}>
            <Icon className="h-4 w-4" />
          </a>
        </li>
      ))}
    </ul>
  );
}
