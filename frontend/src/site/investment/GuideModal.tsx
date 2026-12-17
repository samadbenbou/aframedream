import { useTranslation } from 'react-i18next';
import { FileText } from 'lucide-react';
import { Modal } from '../components/Modal';
import { GuideForm } from '../forms/GuideForm';

export function GuideModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation('site');
  return (
    <Modal open={open} onClose={onClose} size="lg" labelledBy="guide-modal-title">
      <div className="grid md:grid-cols-5">
        <aside className="hidden flex-col justify-between bg-charcoal p-8 text-ivory md:col-span-2 md:flex">
          <div>
            <FileText className="h-8 w-8 text-sage" strokeWidth={1.2} aria-hidden="true" />
            <p className="mt-8 text-[11px] uppercase tracking-[0.22em] text-sage">{t('guide.eyebrow')}</p>
            <p className="mt-4 text-2xl font-semibold leading-snug">{t('guide.asideTitle')}</p>
          </div>
          <ul className="mt-10 space-y-3 text-[13px] text-ivory/75">
            {(['concept', 'location', 'market', 'process'] as const).map((k) => (
              <li key={k} className="flex gap-3"><span className="mt-2 h-px w-4 shrink-0 bg-sage" aria-hidden="true" />{t(`guide.contents.${k}`)}</li>
            ))}
          </ul>
        </aside>
        <div className="p-6 pt-14 sm:p-10 md:col-span-3">
          <h2 id="guide-modal-title" className="text-2xl font-semibold text-charcoal">{t('guide.modalTitle')}</h2>
          <p className="mb-8 mt-3 text-[14px] leading-relaxed text-charcoal-soft">{t('guide.intro')}</p>
          <GuideForm compact />
        </div>
      </div>
    </Modal>
  );
}
