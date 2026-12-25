import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Camera, ImageUp, UserPlus } from 'lucide-react';
import jsQR from 'jsqr';
import { api } from '@/lib/api';
import type { Client } from '@/lib/types';
import { useT } from '../../core/i18n';
import { Button, Modal, ProgressBar, Select } from '../../components/ui';
import { readCardText, readClientLink, readContactCode, type CardFields } from './readCard';

type Found = { fields: CardFields; matches: Client[] };

/** Reads a client's QR code, a contact code or a paper business card with the camera, then offers the client it knows or a filled form. */
export default function ScanClient({ onClose, onNew }: { onClose: () => void; onNew: (fields: CardFields) => void }) {
  const { t } = useT();
  const navigate = useNavigate();
  const video = useRef<HTMLVideoElement>(null);
  const [camera, setCamera] = useState<'starting' | 'on' | 'off'>('starting');
  const [script, setScript] = useState<'latin' | 'arabic'>('latin');
  const [progress, setProgress] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [found, setFound] = useState<Found | null>(null);
  const busy = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const show = async (fields: CardFields) => {
    let matches: Client[] = [];
    if (fields.email || fields.phone || fields.ice) {
      try { matches = (await api.get<{ data: Client[] }>('admin/clients/matches', { email: fields.email, phone: fields.phone, ice: fields.ice })).data; } catch { /* the form still opens */ }
    }
    if (alive.current) setFound({ fields, matches });
  };
  /** True once the code was one we understand. */
  const use = (text: string): boolean => {
    const id = readClientLink(text);
    if (id) { onClose(); navigate(`/admin/clients/${id}`); return true; }
    const fields = readContactCode(text);
    if (fields) { void show(fields); return true; }
    setProblem(t('scan.other_code'));
    return false;
  };
  const latest = useRef(use);
  latest.current = use;

  useEffect(() => {
    if (found) return;
    let stream: MediaStream | undefined;
    let timer = 0;
    let stopped = false;
    const canvas = document.createElement('canvas');
    const look = () => {
      const v = video.current;
      if (stopped) return;
      if (v && v.videoWidth && !busy.current) {
        const scale = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight));
        canvas.width = Math.round(v.videoWidth * scale);
        canvas.height = Math.round(v.videoHeight * scale);
        const text = codeIn(canvas, v);
        if (text && latest.current(text)) return;
      }
      timer = window.setTimeout(look, 220);
    };
    (async () => {
      try {
        if (!navigator.mediaDevices) throw new Error('camera');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
        if (stopped || !video.current) { stream.getTracks().forEach((x) => x.stop()); return; }
        video.current.srcObject = stream;
        await video.current.play();
        setCamera('on');
        look();
      } catch {
        if (!stopped) setCamera('off');
      }
    })();
    return () => { stopped = true; clearTimeout(timer); stream?.getTracks().forEach((x) => x.stop()); };
  }, [found]);

  const read = async (image: Blob) => {
    busy.current = true;
    setProblem(null);
    setProgress(0);
    try {
      const bitmap = await createImageBitmap(image, { imageOrientation: 'from-image' });
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      const code = codeIn(canvas, bitmap);
      bitmap.close();
      if (code && use(code)) return;
      const { readPhoto } = await import('./ocr');
      const fields = readCardText(await readPhoto(image, script, (p) => alive.current && setProgress(p)));
      if (!alive.current) return;
      if (Object.keys(fields).length) { setProblem(null); await show(fields); } else setProblem(t('scan.nothing'));
    } catch {
      if (alive.current) setProblem(t('scan.failed'));
    } finally {
      busy.current = false;
      if (alive.current) setProgress(null);
    }
  };
  const shoot = () => {
    const v = video.current!;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext('2d')!.drawImage(v, 0, 0);
    canvas.toBlob((b) => b && read(b), 'image/jpeg', 0.95);
  };

  return (
    <Modal open onClose={onClose} title={t('scan.title')} footer={found
      ? <><Button variant="ghost" onClick={() => setFound(null)}>{t('scan.again')}</Button><Button variant="primary" icon={<UserPlus className="h-4 w-4" />} onClick={() => onNew(found.fields)}>{t('scan.create')}</Button></>
      : <Button onClick={onClose}>{t('common.close')}</Button>}>
      {found ? (
        <div className="space-y-4">
          {found.matches.length > 0 && (
            <div className="rounded-md bg-sand-light/60 p-3.5 dark:bg-night-3">
              <p className="mb-2 text-[13.5px] font-medium">{t('scan.known')}</p>
              <ul className="space-y-1.5">{found.matches.map((c) => <li key={c.id}><Link to={`/admin/clients/${c.id}`} onClick={onClose} className="flex min-h-9 items-center justify-between gap-3 text-[13.5px] underline"><bdi className="truncate">{c.display_name}</bdi><span className="font-mono text-[12px]">{c.reference}</span></Link></li>)}</ul>
            </div>
          )}
          <dl className="space-y-2 text-[13.5px]">
            {(['name', 'company_name', 'phone', 'email', 'address', 'city', 'ice'] as const).filter((k) => found.fields[k]).map((k) => (
              <div key={k} className="flex justify-between gap-4 border-b border-line pb-2 dark:border-night-3"><dt className="shrink-0 text-taupe dark:text-ivory/60">{t(`clients.fields.${k}`)}</dt><dd className="min-w-0 break-words text-end font-medium"><bdi>{found.fields[k]}</bdi></dd></div>
            ))}
          </dl>
          <p className="text-[12.5px] text-taupe dark:text-ivory/60">{t('scan.check')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-[13.5px] text-taupe dark:text-ivory/60">{t('scan.help')}</p>
          <div className="relative overflow-hidden rounded-lg bg-charcoal" hidden={camera === 'off'}>
            <video ref={video} playsInline muted className="aspect-[4/3] w-full object-cover" aria-label={t('scan.camera')} />
          </div>
          {camera === 'off' && <p className="rounded-md bg-ivory p-3.5 text-[13.5px] dark:bg-night">{t('scan.no_camera')}</p>}
          {progress !== null && <div role="status"><p className="mb-1.5 text-[13px]">{t('scan.reading')}</p><ProgressBar value={Math.round(progress * 100)} /></div>}
          {problem && <p role="alert" className="text-[13.5px] text-[#9b3d33] dark:text-[#eba79d]">{problem}</p>}
          <div className="flex flex-wrap items-center gap-2">
            {camera === 'on' && <Button variant="primary" icon={<Camera className="h-4 w-4" />} disabled={progress !== null} onClick={shoot}>{t('scan.shoot')}</Button>}
            <label className="relative inline-flex">
              <span className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-line px-3.5 text-[13.5px] font-medium hover:bg-ivory dark:border-night-3 dark:hover:bg-night-3"><ImageUp className="h-4 w-4" />{t('scan.photo')}</span>
              <input type="file" accept="image/*" disabled={progress !== null} className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void read(f); }} />
            </label>
            <Select className="w-auto" value={script} onChange={(e) => setScript(e.target.value as typeof script)} aria-label={t('scan.script')}><option value="latin">{t('scan.latin')}</option><option value="arabic">{t('scan.arabic')}</option></Select>
          </div>
        </div>
      )}
    </Modal>
  );
}

function codeIn(canvas: HTMLCanvasElement, source: CanvasImageSource): string | null {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)?.data || null;
}
