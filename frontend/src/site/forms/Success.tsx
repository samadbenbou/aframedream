import { CircleCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export function SuccessPanel({ title, body, reference, referenceLabel, children }: {
  title: string; body?: string | null; reference?: string | null; referenceLabel?: string; children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="border border-line bg-ivory p-8 sm:p-10"
    >
      <CircleCheck className="h-9 w-9 text-sage" strokeWidth={1.3} aria-hidden="true" />
      <h3 className="mt-6 text-2xl font-semibold text-charcoal">{title}</h3>
      {body && <p className="mt-3 text-[15px] leading-relaxed text-charcoal-soft">{body}</p>}
      {reference && (
        <p className="mt-6 text-[13px] text-taupe">
          {referenceLabel} <span dir="ltr" className="font-semibold tracking-wider text-charcoal">{reference}</span>
        </p>
      )}
      {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
    </motion.div>
  );
}
