import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import { useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Footprints, Hand, LoaderCircle, Maximize2, Minimize2, Minus, Plus, RotateCcw } from 'lucide-react';
import { Panorama, project, type Look } from './panorama';
import { firstLook, neighbours, panoramaUrl, type ViewKey } from './tour';

const FOV = { min: 0.6, max: 1.65, start: 1.2 };
const MAX_PITCH = 1.35;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** The vertical angle is limited so that a phone held upright still shows a wide enough picture. */
const fovFor = (aspect: number) => (aspect < 1 ? 1.5 : FOV.start);

function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
}

export function PanoramaViewer({ size, view, onView, children }: { size: number; view: ViewKey; onView: (v: ViewKey) => void; children?: ReactNode }) {
  const { t } = useTranslation('site');
  const reduce = !!useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pano = useRef<Panorama | null>(null);
  const look = useRef<Look>({ ...firstLook(size, view), fov: FOV.start });
  const spin = useRef({ yaw: 0, pitch: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const spots = useRef(new Map<ViewKey, HTMLButtonElement>());
  const raf = useRef(0);
  const shown = useRef('');
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [touched, setTouched] = useState(false);
  const [hover, setHover] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [noGl, setNoGl] = useState(false);
  const [full, setFull] = useState(false);

  const links = neighbours(size, view);
  // A slow sway shows that the picture can be turned. It rests while the pointer is over it, so hotspots stay put.
  const auto = visible && !touched && !hover && !reduce && status === 'ready';
  // Read by the animation frame, which outlives a single render.
  const live = useRef({ links, auto });
  live.current = { links, auto };

  const frame = useRef((_: number) => {});
  const last = useRef(0);
  const swayTime = useRef(0);
  const invalidate = () => {
    if (!raf.current) raf.current = requestAnimationFrame((n) => frame.current(n));
  };
  frame.current = (now) => {
    raf.current = 0;
    const p = pano.current;
    const c = canvas.current;
    if (!p || !c) return;
    const dt = Math.min(50, now - last.current);
    last.current = now;
    const l = look.current;
    const s = spin.current;
    if (live.current.auto) {
      swayTime.current += dt;
      l.yaw += dt * 0.000045 * Math.cos(swayTime.current * 0.00026);
    }
    if (pointers.current.size === 0) {
      l.yaw += s.yaw * dt;
      l.pitch = clamp(l.pitch + s.pitch * dt, -MAX_PITCH, MAX_PITCH);
      const k = Math.exp(-dt / 220);
      s.yaw = Math.abs(s.yaw) < 1e-5 ? 0 : s.yaw * k;
      s.pitch = Math.abs(s.pitch) < 1e-5 ? 0 : s.pitch * k;
    }
    const fading = p.draw(l, now);
    const aspect = c.width / c.height;
    for (const link of live.current.links) {
      const el = spots.current.get(link.key);
      if (!el) continue;
      const at = project(link, l, aspect);
      const on = !!at && at[0] > 0.02 && at[0] < 0.98 && at[1] > 0.05 && at[1] < 0.95;
      el.style.visibility = on ? 'visible' : 'hidden';
      if (at) el.style.transform = `translate(-50%, -50%) translate(${at[0] * c.clientWidth}px, ${at[1] * c.clientHeight}px)`;
    }
    if (fading || live.current.auto || s.yaw || s.pitch) invalidate();
  };

  // Nothing is downloaded before the visitor gets close to the section.
  useEffect(() => {
    const el = box.current!;
    const a = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true); }, { rootMargin: '400px' });
    const b = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 });
    a.observe(el);
    b.observe(el);
    return () => { a.disconnect(); b.disconnect(); };
  }, []);

  useEffect(() => {
    if (!near) return;
    const c = canvas.current!;
    const start = () => {
      shown.current = '';
      pano.current = Panorama.create(c);
      setNoGl(!pano.current);
      setAttempt((n) => n + 1);
    };
    const lost = (e: Event) => { e.preventDefault(); pano.current = null; };
    let sized = false;
    const resize = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.max(1, Math.round(c.clientWidth * dpr));
      c.height = Math.max(1, Math.round(c.clientHeight * dpr));
      if (!sized) look.current.fov = fovFor(c.width / c.height);
      sized = true;
      // Setting the size clears the canvas, so draw in the same frame.
      cancelAnimationFrame(raf.current);
      frame.current(performance.now());
    });
    start();
    resize.observe(c);
    c.addEventListener('webglcontextlost', lost);
    c.addEventListener('webglcontextrestored', start);
    return () => {
      resize.disconnect();
      c.removeEventListener('webglcontextlost', lost);
      c.removeEventListener('webglcontextrestored', start);
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      pano.current?.dispose();
      pano.current = null;
    };
  }, [near]);

  // Small image first, then the detailed one, unless the visitor asked to save data.
  useEffect(() => {
    const p = pano.current;
    if (!p) return;
    let stale = false;
    const id = `${size}-${view}`;
    const show = (img: HTMLImageElement, sharpen: boolean) => {
      if (stale || pano.current !== p) return;
      p.show(img, performance.now(), sharpen);
      if (!sharpen) {
        // Changing the size keeps the direction, so that cabins can be compared; walking turns to the new view.
        if (shown.current.split('-')[1] !== view) {
          Object.assign(look.current, firstLook(size, view));
          spin.current = { yaw: 0, pitch: 0 };
        }
        shown.current = id;
        setStatus('ready');
      }
      invalidate();
    };
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    setStatus('loading');
    loadImage(panoramaUrl(size, view, false))
      .then((img) => {
        show(img, false);
        if (stale || saveData || p.maxTextureSize < 4096) return;
        loadImage(panoramaUrl(size, view, true)).then((big) => show(big, true)).catch(() => undefined);
      })
      .catch(() => { if (!stale) setStatus('error'); });
    return () => { stale = true; };
  }, [size, view, attempt]);

  useEffect(() => { if (auto) { last.current = performance.now(); invalidate(); } }, [auto]);
  // New hotspots need a position before they can be seen.
  useEffect(() => { invalidate(); }, [status, view]);

  useEffect(() => {
    if (!full) return;
    const key = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') setFull(false); };
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', key);
    return () => { document.body.style.overflow = before; window.removeEventListener('keydown', key); };
  }, [full]);

  // Ctrl + wheel (and the trackpad pinch) zooms; the plain wheel keeps scrolling the page, except in full screen.
  useEffect(() => {
    const c = canvas.current!;
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !full) return;
      e.preventDefault();
      zoom(Math.exp(e.deltaY * 0.0015));
    };
    c.addEventListener('wheel', wheel, { passive: false });
    return () => c.removeEventListener('wheel', wheel);
  }, [full]);

  const zoom = (k: number) => {
    look.current.fov = clamp(look.current.fov * k, FOV.min, FOV.max);
    setTouched(true);
    invalidate();
  };

  const down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    spin.current = { yaw: 0, pitch: 0 };
    last.current = e.timeStamp;
    setTouched(true);
  };
  const move = (e: PointerEvent) => {
    const all = pointers.current;
    const prev = all.get(e.pointerId);
    if (!prev) return;
    const spread = () => { const [a, b] = [...all.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    const before = all.size === 2 ? spread() : 0;
    all.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (all.size === 2) {
      if (before) zoom(before / Math.max(1, spread()));
      return;
    }
    const perPx = look.current.fov / canvas.current!.clientHeight;
    const dx = -(e.clientX - prev.x) * perPx;
    const dy = (e.clientY - prev.y) * perPx;
    look.current.yaw += dx;
    look.current.pitch = clamp(look.current.pitch + dy, -MAX_PITCH, MAX_PITCH);
    const dt = Math.max(8, e.timeStamp - last.current);
    last.current = e.timeStamp;
    spin.current = { yaw: dx / dt, pitch: dy / dt };
    invalidate();
  };
  const up = (e: PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (reduce || e.timeStamp - last.current > 80) spin.current = { yaw: 0, pitch: 0 };
    last.current = performance.now();
    invalidate();
  };
  const key = (e: KeyboardEvent) => {
    const turn: Record<string, [number, number]> = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] };
    if (turn[e.key]) {
      look.current.yaw += turn[e.key][0];
      look.current.pitch = clamp(look.current.pitch + turn[e.key][1], -MAX_PITCH, MAX_PITCH);
      setTouched(true);
      invalidate();
    } else if (e.key === '+' || e.key === '=') zoom(0.88);
    else if (e.key === '-') zoom(1.14);
    else return;
    e.preventDefault();
  };

  const tool = 'grid h-11 w-11 place-items-center bg-charcoal/70 text-ivory backdrop-blur-sm transition-colors hover:bg-charcoal focus-visible:outline-ivory';
  const name = t(`investment.tour.views.${view}`);
  return (
    <div ref={box} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}
      className={clsx('overflow-hidden bg-sand', full ? 'fixed inset-0 z-[100]' : 'relative h-[72svh] max-h-[780px] min-h-[440px]')}>
      {/* On a phone a vertical swipe scrolls the page and a horizontal one looks around. */}
      <canvas ref={canvas} tabIndex={0} role="application" aria-label={t('investment.tour.canvas', { view: name, size })}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
        className={clsx('absolute inset-0 h-full w-full cursor-grab select-none active:cursor-grabbing focus-visible:-outline-offset-4 focus-visible:outline-ivory', full ? 'touch-none' : 'touch-pan-y', noGl && 'hidden')} />
      {noGl && <img src={panoramaUrl(size, view, true)} alt={t('investment.tour.canvas', { view: name, size })} className="absolute inset-0 h-full w-full object-cover" />}

      {!noGl && status === 'ready' && links.map((l) => (
        <button key={`${view}-${l.key}`} type="button" onClick={() => { setTouched(true); onView(l.key); }} style={{ visibility: 'hidden' }}
          ref={(el) => { if (el) spots.current.set(l.key, el); else spots.current.delete(l.key); }}
          className="absolute left-0 top-0 flex items-center gap-2 whitespace-nowrap rounded-full bg-ivory/90 py-2 pe-4 ps-2 text-[12px] font-semibold text-charcoal shadow-lg transition-colors hover:bg-charcoal hover:text-ivory">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-charcoal text-ivory"><Footprints className="h-3.5 w-3.5" aria-hidden="true" /></span>
          {t(`investment.tour.views.${l.key}`)}
        </button>
      ))}

      <p className="pointer-events-none absolute start-4 top-4 bg-charcoal/70 px-4 py-2.5 text-[13px] font-medium text-ivory backdrop-blur-sm" aria-live="polite">
        <span dir="ltr">{size} × {size} m</span> · {name}
      </p>
      <div className="absolute end-4 top-4 flex flex-col gap-1.5">
        <button type="button" className={tool} onClick={() => setFull((v) => !v)} aria-label={t(full ? 'investment.tour.exitFull' : 'investment.tour.full')}>
          {full ? <Minimize2 className="h-4 w-4" aria-hidden="true" /> : <Maximize2 className="h-4 w-4" aria-hidden="true" />}
        </button>
        {!noGl && <button type="button" className={tool} onClick={() => zoom(0.82)} aria-label={t('investment.tour.zoomIn')}><Plus className="h-4 w-4" aria-hidden="true" /></button>}
        {!noGl && <button type="button" className={tool} onClick={() => zoom(1.22)} aria-label={t('investment.tour.zoomOut')}><Minus className="h-4 w-4" aria-hidden="true" /></button>}
      </div>

      {status === 'loading' && near && !noGl && (
        <LoaderCircle className="pointer-events-none absolute left-1/2 top-1/2 -ms-4 -mt-4 h-8 w-8 animate-spin text-ivory drop-shadow" aria-label={t('investment.tour.loading')} />
      )}
      {status === 'error' && !noGl && (
        <div className="absolute inset-0 grid place-items-center">
          <button type="button" className="btn-dark" onClick={() => setAttempt((n) => n + 1)}><RotateCcw className="h-4 w-4" aria-hidden="true" />{t('investment.tour.retry')}</button>
        </div>
      )}
      {!touched && status === 'ready' && !noGl && (
        <p className="pointer-events-none absolute bottom-20 left-1/2 flex w-max max-w-[90%] -translate-x-1/2 items-center gap-2 bg-charcoal/70 px-4 py-2 text-[12px] text-ivory backdrop-blur-sm">
          <Hand className="h-4 w-4 shrink-0" aria-hidden="true" />{t('investment.tour.hint')}
        </p>
      )}
      {children && <div className="absolute inset-x-0 bottom-0">{children}</div>}
    </div>
  );
}
