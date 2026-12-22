import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowDown } from 'lucide-react';
import clsx from 'clsx';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Section } from '@/lib/types';
import { CmsLink } from '../components/CmsLink';
import { useSite } from '../context';
import { imageUrl, text } from '../utils';
import { createProgressStore } from './progress';
import { STAGES, smoothstep, stageIndexAt } from './stages';
import { HeroPoster } from './HeroPoster';
import type { Quality } from './dimensions';

const HeroScene = lazy(() => import('./Scene'));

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
 * Signature hero: scroll-scrubbed 3D construction of an A-frame house.
 * - Tall section with a sticky viewport; GSAP ScrollTrigger (scrub) maps scroll → progress 0..1.
 * - Static poster renders instantly; the three.js scene is code-split and loaded when the browser is idle.
 * - Mobile: lighter scene + shorter scroll. Reduced motion: no scrub, completed house shown statically.
 */
export function HeroExperience({ section }: { section?: Section }) {
  const { t } = useTranslation('site');
  const { locale, openGuide } = useSite();
  const reduce = !!useReducedMotion();
  const small = useMedia('(max-width: 767px)');
  const coarse = useMedia('(pointer: coarse)');
  const portrait = useMedia('(max-aspect-ratio: 6/5)');
  const quality: Quality = small || coarse ? 'low' : 'high';
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  const store = useMemo(() => createProgressStore(reduce ? 1 : 0), [reduce]);
  const sectionRef = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLSpanElement>(null);
  const railMobileRef = useRef<HTMLSpanElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState(reduce ? STAGES.length - 1 : 0);
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [webgl] = useState(() => supportsWebGL());

  // Lazy-load the 3D scene when idle (never blocks first paint / LCP).
  useEffect(() => {
    if (!webgl || reduce) return; // reduced motion: the static poster of the finished house is enough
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

  // DOM overlays follow progress without React re-renders (except the caption index).
  useEffect(() => {
    const apply = (p: number) => {
      const intro = 1 - smoothstep(0.012, 0.07, p);
      const outro = smoothstep(0.93, 0.985, p);
      const head = reduce ? 1 : Math.max(intro, outro);
      if (headRef.current) {
        headRef.current.style.opacity = String(head);
        headRef.current.style.transform = `translateY(${(1 - head) * -14}px)`;
        headRef.current.style.pointerEvents = head < 0.2 ? 'none' : 'auto';
      }
      const cap = reduce ? 0 : smoothstep(0.05, 0.09, p) * (1 - smoothstep(0.9, 0.94, p));
      if (capRef.current) capRef.current.style.opacity = String(cap);
      if (railRef.current) railRef.current.style.transform = `scaleY(${p})`;
      if (railMobileRef.current) railMobileRef.current.style.transform = `scaleX(${p})`;
      if (cueRef.current) cueRef.current.style.opacity = String(reduce ? 0 : 1 - smoothstep(0, 0.03, p));
      setStage((s) => {
        const next = stageIndexAt(p);
        return s === next ? s : next;
      });
    };
    apply(store.get());
    return store.subscribe(apply);
  }, [store, reduce]);

  const c = section?.content;
  const guide = { guide: openGuide };
  const title = text(c, 'title', t('hero.title'));
  const subtitle = text(c, 'subtitle', t('hero.subtitle'));
  const eyebrow = text(c, 'eyebrow', t('hero.eyebrow'));
  // A CMS image replaces the SVG poster when the 3D scene is not used (reduced motion / no WebGL).
  const posterImage = imageUrl(section?.data?.image);
  // CMS may provide one caption per construction stage (content.items, in stage order).
  const cmsStages = Array.isArray(c?.items) && c.items.length === STAGES.length ? (c.items as Array<{ title?: string; text?: string }>) : null;
  const current = STAGES[stage];
  const height = reduce ? '100svh' : quality === 'low' ? '320svh' : '470svh';

  return (
    <section ref={sectionRef} className="relative" style={{ height }} aria-labelledby="hero-title">
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#ECE7DE]">
        <p className="sr-only">{t('hero.srDescription')}</p>

        {/* Poster (instant) → 3D canvas (lazy) cross-fade */}
        <div className={clsx('absolute inset-0 transition-opacity duration-[1400ms] ease-out', ready ? 'opacity-0' : 'opacity-100')}>
          {posterImage && (!webgl || reduce)
            ? <img src={posterImage} alt="" className="h-full w-full object-cover" fetchPriority="high" />
            : <HeroPoster layout={portrait ? 'portrait' : dir} />}
        </div>
        {load && (
          <div className={clsx('absolute inset-0 transition-opacity duration-[1400ms] ease-out', ready ? 'opacity-100' : 'opacity-0')}>
            <Suspense fallback={null}>
              <HeroScene store={store} quality={quality} dir={dir} onReady={() => setReady(true)} />
            </Suspense>
          </div>
        )}

        {/* Legibility veil on the copy side (very subtle) */}
        <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-[#ECE7DE]/85 via-[#ECE7DE]/30 to-transparent md:bg-linear-to-r md:from-[#ECE7DE]/90 md:via-[#ECE7DE]/45 md:to-transparent rtl:md:bg-linear-to-l" aria-hidden="true" />

        {/* Headline + CTAs */}
        <div className="container-arch relative flex h-full flex-col justify-start pt-28 md:justify-center md:pt-0">
          <div ref={headRef} className="max-w-xl will-change-transform lg:max-w-2xl">
            <p className="eyebrow mb-6 flex items-center gap-3"><span className="h-px w-8 bg-taupe" aria-hidden="true" />{eyebrow}</p>
            <h1 id="hero-title" className="text-[2.6rem] font-semibold leading-[1.02] tracking-tight text-charcoal sm:text-6xl lg:text-[5.2rem]">{title}</h1>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-charcoal-soft sm:text-lg">{subtitle}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <CmsLink to={section?.data?.cta_primary_link} fallback="services" actions={guide} className="btn-dark">{text(c, 'cta_primary', t('hero.ctaServices'))}<ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" /></CmsLink>
              <CmsLink to={section?.data?.cta_secondary_link} fallback="investment" actions={guide} className="btn-outline bg-ivory/60 backdrop-blur-sm">{text(c, 'cta_secondary', t('hero.ctaInvestment'))}</CmsLink>
              <CmsLink to={section?.data?.cta_tertiary_link} fallback="contact" actions={guide} className="btn max-sm:hidden! justify-start px-0 text-charcoal underline decoration-sage underline-offset-[6px] hover:text-taupe sm:px-3">{text(c, 'cta_tertiary', t('hero.ctaContact'))}</CmsLink>
            </div>
          </div>
        </div>

        {/* Construction stage caption */}
        <div ref={capRef} className="pointer-events-none absolute bottom-8 start-0 w-full opacity-0 md:bottom-12" style={{ opacity: 0 }}>
          <div className="container-arch">
            <div className="max-w-[72%] sm:max-w-sm">
              <AnimatePresence mode="wait">
                <motion.div key={current.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
                  <p className="text-[11px] font-medium tracking-[0.24em] text-taupe">
                    <span className="text-charcoal">{String(stage + 1).padStart(2, '0')}</span> / {String(STAGES.length).padStart(2, '0')} — {t('hero.stageLabel')}
                  </p>
                  <p className="mt-2 text-xl font-semibold text-charcoal sm:text-2xl">{cmsStages?.[stage]?.title || t(`hero.stages.${current.key}.title`)}</p>
                  <p className="mt-2 hidden text-[13px] leading-relaxed text-charcoal-soft sm:block">{cmsStages?.[stage]?.text || t(`hero.stages.${current.key}.text`)}</p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Progress rail */}
        {!reduce && (
          <>
            <div className="pointer-events-none absolute end-8 top-1/2 hidden h-[42vh] -translate-y-1/2 md:block lg:end-12" aria-hidden="true">
              <span className="absolute inset-y-0 start-0 w-px bg-charcoal/15" />
              <span ref={railRef} className="absolute inset-y-0 start-0 w-px origin-top bg-charcoal" style={{ transform: 'scaleY(0)' }} />
              {STAGES.map((s, i) => (
                <span key={s.key} className={clsx('absolute -start-[3px] h-[7px] w-[7px] rounded-full border transition-colors duration-300', i <= stage ? 'border-charcoal bg-charcoal' : 'border-charcoal/30 bg-[#ECE7DE]')}
                  style={{ top: `calc(${(i / (STAGES.length - 1)) * 100}% - 3px)` }} />
              ))}
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-charcoal/10 md:hidden" aria-hidden="true">
              <span ref={railMobileRef} className="block h-full origin-left bg-charcoal rtl:origin-right" style={{ transform: 'scaleX(0)' }} />
            </div>
            <div ref={cueRef} className="pointer-events-none absolute bottom-7 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 text-[10px] font-medium uppercase tracking-[0.3em] text-taupe md:flex">
              {text(c, 'scroll_hint', t('hero.scroll'))}
              <ArrowDown className="h-4 w-4 animate-bounce" strokeWidth={1.4} aria-hidden="true" />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
