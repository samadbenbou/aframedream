import { useMutation } from '@tanstack/react-query';
import { Mic, Square } from 'lucide-react';
import { api } from '@/lib/api';
import { useT } from '../core/i18n';
import { canRecord, useRecorder } from '../core/voice';
import { Button, useToast } from './ui';

/** Speak instead of typing: gives back the words that were understood. */
export function VoiceButton({ onText, disabled }: { onText: (text: string) => void; disabled?: boolean }) {
  const { t } = useT();
  const toast = useToast();
  const listen = useMutation({
    mutationFn: (wav: File) => {
      const form = new FormData();
      form.append('audio', wav);
      return api.post<{ data: { text: string } }>('admin/assistant/transcribe', form).then((r) => r.data.text);
    },
    onSuccess: (text) => (text ? onText(text) : toast(t('assistant.nothing_heard'), 'info')),
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const { seconds, start, stop } = useRecorder((wav) => listen.mutate(wav));
  if (!canRecord()) return null;
  if (seconds !== null) {
    return (
      <Button variant="danger" icon={<Square className="h-3.5 w-3.5 fill-current" />} onClick={stop} aria-label={t('assistant.stop')}>
        <span className="tabular-nums" role="timer">0:{String(seconds).padStart(2, '0')}</span>
      </Button>
    );
  }
  return (
    <Button size="icon" className="h-10 w-10 shrink-0" loading={listen.isPending} disabled={disabled} aria-label={t('assistant.speak')} title={t('assistant.speak')}
      icon={<Mic className="h-4 w-4" />} onClick={() => start().catch(() => toast(t('assistant.no_microphone'), 'error'))} />
  );
}
