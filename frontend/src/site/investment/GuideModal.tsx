import { useTranslation } from 'react-i18next';
import { Check, FileText } from 'lucide-react';
import { Modal } from '../components/Modal';
import { GuideForm } from '../forms/GuideForm';

export function GuideModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation('site');
  return (
    <Modal open={open} onClose={onClose} size="lg" labelledBy="guide-modal-title">
      <div className="grid md:grid-cols-5">
        <aside className="hidden flex-col bg-ink/45 p-8 md:col-span-2 md:flex">
          <div>
            <FileText className="h-8 w-8 text-glow" strokeWidth={1.2} aria-hidden="true" />
            <p className="mt-8 text-[13px] text-glow">{t('guide.eyebrow')}</p>
            <p className="mt-4 text-2xl font-medium leading-snug">{t('guide.asideTitle')}</p>
          </div>
          <ul className="mt-10 space-y-3 text-[15px] text-mist/90">
            {(['concept', 'location', 'market', 'process'] as const).map((k) => (
              <li key={k} className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-glow" aria-hidden="true" />{t(`guide.contents.${k}`)}</li>
            ))}
          </ul>
        </aside>
        <div className="p-6 pt-14 sm:p-10 md:col-span-3">
          <h2 id="guide-modal-title" className="text-2xl font-medium text-mist">{t('guide.modalTitle')}</h2>
          <p className="mb-8 mt-3 text-base leading-relaxed text-mist/90">{t('guide.intro')}</p>
          <GuideForm compact />
        </div>
      </div>
    </Modal>
  );
}
