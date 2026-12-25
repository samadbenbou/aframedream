import { useEffect, useRef, useState } from 'react';

/** White area to sign with a finger, a pen or the mouse. Gives a PNG as a data address, or null while it is empty. */
export function SignaturePad({ label, clearLabel, onChange }: { label: string; clearLabel: string; onChange: (png: string | null) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const length = useRef(0);
  const [empty, setEmpty] = useState(true);

  const reset = () => {
    const el = canvas.current!;
    const ctx = el.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, el.width, el.height);
    ctx.strokeStyle = '#1d2a44';
    ctx.fillStyle = '#1d2a44';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    length.current = 0;
    setEmpty(true);
  };
  // Drawn at a fixed size and scaled by the page, so turning the phone does not erase it.
  useEffect(reset, []);

  const at = (e: React.PointerEvent) => {
    const box = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * canvas.current!.width, y: ((e.clientY - box.top) / box.height) * canvas.current!.height };
  };
  const stop = () => {
    if (!last.current) return;
    last.current = null;
    // A dot or a slip of the finger is not a signature.
    if (length.current > 120) onChange(canvas.current!.toDataURL('image/png'));
  };
  return (
    <div>
      <div className="relative">
        <canvas ref={canvas} width={900} height={330} role="img" aria-label={label} className="block w-full cursor-crosshair touch-none rounded-xl border border-black/20 bg-white"
          onPointerDown={(e) => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); last.current = at(e); setEmpty(false); }}
          onPointerMove={(e) => {
            if (!last.current) return;
            const p = at(e);
            const ctx = canvas.current!.getContext('2d')!;
            ctx.beginPath();
            ctx.moveTo(last.current.x, last.current.y);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
            length.current += Math.hypot(p.x - last.current.x, p.y - last.current.y);
            last.current = p;
          }}
          onPointerUp={stop} onPointerCancel={stop} />
        {empty && <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[15px] text-black/45">{label}</span>}
        <span className="pointer-events-none absolute inset-x-8 bottom-[22%] border-b border-black/15" aria-hidden="true" />
      </div>
      <button type="button" onClick={() => { reset(); onChange(null); }} disabled={empty} className="mt-2 py-1 text-[14px] underline underline-offset-4 disabled:opacity-40">{clearLabel}</button>
    </div>
  );
}
