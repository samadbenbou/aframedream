import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy } from 'lucide-react';

export function CopyLinkButton({ path }: { path: string }) {
  const { t } = useTranslation('site');
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(window.location.origin + path); setCopied(true); } catch { setCopied(false); }
  };
  return (
    <button type="button" onClick={copy} className="btn-outline">
      {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
      <span aria-live="polite">{t(copied ? 'support.copied' : 'support.copyLink')}</span>
    </button>
  );
}
