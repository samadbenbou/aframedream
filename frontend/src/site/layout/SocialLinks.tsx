import clsx from 'clsx';
import { FacebookIcon, InstagramIcon, LinkedInIcon, TikTokIcon, YouTubeIcon } from '@/components/icons/Social';
import { useSite } from '../context';

export function SocialLinks({ className, tone = 'dark' }: { className?: string; tone?: 'dark' | 'light' }) {
  const { site } = useSite();
  const items = [
    { key: 'instagram', url: site.social.instagram, Icon: InstagramIcon, label: 'Instagram' },
    { key: 'youtube', url: site.social.youtube, Icon: YouTubeIcon, label: 'YouTube' },
    { key: 'facebook', url: site.social.facebook, Icon: FacebookIcon, label: 'Facebook' },
    { key: 'tiktok', url: site.social.tiktok, Icon: TikTokIcon, label: 'TikTok' },
    { key: 'linkedin', url: site.social.linkedin, Icon: LinkedInIcon, label: 'LinkedIn' },
  ].filter((i) => !!i.url);
  if (!items.length) return null;
  return (
    <ul className={clsx('flex flex-wrap items-center gap-2', className)}>
      {items.map(({ key, url, Icon, label }) => (
        <li key={key}>
          <a href={url!} target="_blank" rel="noopener noreferrer" aria-label={`${label} — ${site.social.handle}`}
            className={clsx('inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors',
              tone === 'light' ? 'border-white/25 text-mist-dim hover:border-white/25 hover:text-mist' : 'border-white/12 text-mist hover:border-white/50')}>
            <Icon className="h-4 w-4" />
          </a>
        </li>
      ))}
    </ul>
  );
}
