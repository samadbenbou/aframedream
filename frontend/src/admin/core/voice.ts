/** Records the microphone for at most a minute and gives back a small WAV file, which every speech model can read. */
import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_SECONDS = 60;
const RATE = 16_000;

export const canRecord = () => typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

export function useRecorder(onRecorded: (wav: File) => void) {
  const [seconds, setSeconds] = useState<number | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const cancelled = useRef(false);
  const done = useRef(onRecorded);
  done.current = onRecorded;

  const stop = useCallback(() => {
    if (recorder.current?.state === 'recording') recorder.current.stop();
  }, []);

  const start = async () => {
    cancelled.current = false;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    if (cancelled.current) return stream.getTracks().forEach((track) => track.stop()); // closed while the browser was asking
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream);
    recorder.current = rec;
    const began = Date.now();
    const clock = setInterval(() => {
      const now = Math.floor((Date.now() - began) / 1000);
      setSeconds(now);
      if (now >= MAX_SECONDS) stop();
    }, 250);
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = async () => {
      clearInterval(clock);
      stream.getTracks().forEach((track) => track.stop());
      setSeconds(null);
      if (cancelled.current || Date.now() - began < 600) return; // a tap by mistake
      const wav = await toWav(new Blob(chunks, { type: rec.mimeType })).catch(() => null);
      if (wav && !cancelled.current) done.current(wav);
    };
    rec.start();
    setSeconds(0);
  };

  useEffect(() => () => {
    cancelled.current = true;
    stop();
  }, [stop]);

  return { seconds, start, stop };
}

/** One channel, 16 kHz, 16 bits: what speech models work with, and about 2 MB for a minute. */
async function toWav(blob: Blob): Promise<File> {
  const context = new OfflineAudioContext(1, 1, RATE);
  const sound = await context.decodeAudioData(await blob.arrayBuffer());
  const length = Math.min(sound.length, MAX_SECONDS * RATE + RATE);
  const view = new DataView(new ArrayBuffer(44 + length * 2));
  const write = (at: number, text: string) => [...text].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  write(0, 'RIFF'); view.setUint32(4, 36 + length * 2, true); write(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true); view.setUint32(28, RATE * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  write(36, 'data'); view.setUint32(40, length * 2, true);
  const samples = sound.getChannelData(0);
  for (let i = 0; i < length; i++) view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 0x7fff, true);
  return new File([view.buffer], 'voice.wav', { type: 'audio/wav' });
}
