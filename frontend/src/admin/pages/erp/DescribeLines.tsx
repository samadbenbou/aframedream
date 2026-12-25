import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import type { Locale } from '@/lib/locales';
import type { AssistantItem } from '@/lib/types';
import { useT } from '../../core/i18n';
import { Button, Field, Textarea, useToast } from '../../components/ui';
import { VoiceButton } from '../../components/VoiceButton';

/** Say or write the work in any language; the assistant turns it into lines in the language of the document. */
export function DescribeLines({ locale, onLines }: { locale: Locale; onLines: (items: AssistantItem[]) => void }) {
  const { t } = useT();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const write = useMutation({
    mutationFn: () => api.post<{ data: { items: AssistantItem[] } }>('admin/assistant/lines', { description: text, locale }).then((r) => r.data.items),
    onSuccess: (items) => {
      if (!items.length) return toast(t('assistant.no_lines'), 'info');
      onLines(items);
      setText('');
      setOpen(false);
      toast(t('assistant.lines_added', { count: items.length }));
    },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  if (!open) return <Button size="sm" variant="ghost" icon={<Sparkles className="h-3.5 w-3.5" />} onClick={() => setOpen(true)}>{t('assistant.describe')}</Button>;
  return (
    <div className="w-full space-y-3 rounded-lg border border-line bg-ivory/60 p-4 dark:border-night-3 dark:bg-night/40">
      <Field label={t('assistant.describe_label')} hint={t('assistant.describe_hint')}>
        <Textarea autoFocus rows={3} dir="auto" maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('assistant.describe_placeholder')} />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" loading={write.isPending} disabled={!text.trim()} onClick={() => write.mutate()}>{t('assistant.write_lines')}</Button>
        <VoiceButton disabled={write.isPending} onText={(said) => setText((v) => (v ? `${v.trimEnd()} ${said}` : said))} />
        <Button variant="ghost" onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
      </div>
    </div>
  );
}
