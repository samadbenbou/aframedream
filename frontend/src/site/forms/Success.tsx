import { CircleCheck } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export function SuccessPanel({ title, body, reference, referenceLabel, children }: {
  title: string; body?: string | null; reference?: string | null; referenceLabel?: string; children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  // It takes the place of a longer form, which can leave a phone showing the footer.
  useEffect(() => {
    const top = box.current?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > window.innerHeight) box.current?.scrollIntoView({ block: 'center' });
  }, []);
  return (
    <motion.div
      ref={box}
      role="status"
      aria-live="polite"
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="glass-blur rounded-3xl p-8 sm:p-10"
    >
      <CircleCheck className="h-9 w-9 text-glow" strokeWidth={1.3} aria-hidden="true" />
      <h3 className="mt-6">{title}</h3>
      {body && <p className="mt-3 text-[17px] leading-relaxed text-mist-dim">{body}</p>}
      {reference && (
        <p className="mt-6 text-[15px] text-mist-dim">
          {referenceLabel} <span dir="ltr" className="font-medium tracking-wider text-mist">{reference}</span>
        </p>
      )}
      {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
    </motion.div>
  );
}
