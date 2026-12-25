import { useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ImageUp } from 'lucide-react';
import { api } from '@/lib/api';
import type { AuthUser } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT } from '../../core/i18n';
import { squarePhoto } from '../../core/upload';
import { Avatar } from '../../components/Avatar';
import { Button, useToast } from '../../components/ui';

/** The one photo of a person: menu, messages, users, staff record and business card. */
export function MyPhoto() {
  const { t } = useT();
  const { user, setUser } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const change = useMutation({
    mutationFn: async (file: File | null) => {
      if (!file) return api.del<{ data: AuthUser }>('auth/me/photo');
      const body = new FormData();
      body.append('photo', await squarePhoto(file));
      return api.post<{ data: AuthUser }>('auth/me/photo', body);
    },
    onSuccess: (r) => {
      setUser(r.data);
      qc.invalidateQueries({ queryKey: ['admin'] });
      toast(t('profile.saved'));
    },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  if (!user) return null;
  return (
    <div className="mb-6 flex items-center gap-4">
      <Avatar name={user.name} url={user.avatar_url} className="h-20 w-20 text-[20px]" />
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" icon={<ImageUp className="h-3.5 w-3.5" />} loading={change.isPending} onClick={() => input.current?.click()}>{t(user.avatar_url ? 'hr.change_photo' : 'hr.add_photo')}</Button>
          {user.avatar_url && <Button size="sm" variant="ghost" disabled={change.isPending} onClick={() => change.mutate(null)}>{t('common.remove')}</Button>}
        </div>
        <p className="text-[12px] text-taupe dark:text-ivory/55">{t('profile.photo_help')}</p>
        <input ref={input} type="file" hidden accept="image/jpeg,image/png,image/webp" aria-label={t('hr.add_photo')} onChange={(e) => { const f = e.target.files?.[0]; if (f) change.mutate(f); e.target.value = ''; }} />
      </div>
    </div>
  );
}
