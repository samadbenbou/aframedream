import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import clsx from 'clsx';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Section } from '@/lib/types';
import { useSite } from '../context';
import { createProgressStore } from './progress';
import { STAGES, stageIndexAt } from './stages';
import type { Quality } from './dimensions';

const BuildScene = lazy(() => import('./Scene'));

gsap.registerPlugin(ScrollTrigger);

function supportsWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

function useMedia(query: string): boolean {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

/**
 * Scroll-scrubbed 3D construction of an A-frame house.
 * - Tall section with a sticky viewport; GSAP ScrollTrigger (scrub) maps scroll to progress 0..1.
 * - The three.js scene is code-split and loaded when the browser is idle.
 * - Mobile: lighter scene and shorter scroll. Reduced motion or no WebGL: the section is left out.
 */
export function BuildSequence({ section }: { section?: Section }) {
  const { t } = useTranslation('site');
  const { locale } = useSite();
  const reduce = !!useReducedMotion();
  const small = useMedia('(max-width: 767px)');
  const coarse = useMedia('(pointer: coarse)');
  const quality: Quality = small || coarse ? 'low' : 'high';
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  const store = useMemo(() => createProgressStore(reduce ? 1 : 0), [reduce]);
  const sectionRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const [stage, setStage] = useState(reduce ? STAGES.length - 1 : 0);
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [webgl] = useState(() => supportsWebGL());

  // Lazy-load the 3D scene when idle (never blocks first paint).
  useEffect(() => {
    if (!webgl || reduce) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setLoad(true), { timeout: 1800 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(() => setLoad(true), 700);
    return () => window.clearTimeout(id);
  }, [webgl, reduce]);

  // Scroll → progress (scrubbed)
  useLayoutEffect(() => {
    if (reduce || !sectionRef.current) {
      store.set(1);
      return;
    }
    const proxy = { p: store.get() };
    const tween = gsap.to(proxy, {
      p: 1,
      ease: 'none',
      scrollTrigger: { trigger: sectionRef.current, start: 'top top', end: 'bottom bottom', scrub: quality === 'high' ? 0.9 : 0.5, invalidateOnRefresh: true },
      onUpdate: () => store.set(proxy.p),
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [reduce, store, quality]);

  // The progress bar follows the scroll without React re-renders; only the caption index is state.
  useEffect(() => {
    const apply = (p: number) => {
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      setStage(stageIndexAt(p));
    };
    apply(store.get());
    return store.subscribe(apply);
  }, [store]);

  const c = section?.content;
  // The CMS may provide one caption per construction stage (content.items, in stage order).
  const cmsStages = Array.isArray(c?.items) && c.items.length === STAGES.length ? (c.items as Array<{ title?: string; text?: string }>) : null;
  const current = STAGES[stage];

  if (!webgl || reduce) return null;

  return (
    <section ref={sectionRef} className="relative" style={{ height: quality === 'low' ? '300svh' : '400svh' }} aria-label={t('hero.stageLabel')}>
      <div className="sticky top-0 h-svh w-full overflow-hidden bg-[#14231f]">
        <p className="sr-only">{t('hero.srDescription')}</p>
        {load && (
          <div className={clsx('absolute inset-0 transition-opacity duration-[1400ms] ease-out', ready ? 'opacity-100' : 'opacity-0')}>
            <Suspense fallback={null}>
              <BuildScene store={store} quality={quality} dir={dir} onReady={() => setReady(true)} />
            </Suspense>
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-5 sm:bottom-10">
          <div className="container-arch">
            <div className="glass-blur w-full max-w-md rounded-3xl p-6 sm:p-8">
              <AnimatePresence mode="wait">
                <motion.div key={current.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
                  <h2 className="text-2xl font-medium text-mist sm:text-3xl">{cmsStages?.[stage]?.title || t(`hero.stages.${current.key}.title`)}</h2>
                  <p className="mt-2 min-h-[3.25em] text-base leading-relaxed text-mist/90">{cmsStages?.[stage]?.text || t(`hero.stages.${current.key}.text`)}</p>
                </motion.div>
              </AnimatePresence>
              <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/20" aria-hidden="true">
                <span ref={barRef} className="block h-full origin-left rounded-full bg-glow rtl:origin-right" style={{ transform: 'scaleX(0)' }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
