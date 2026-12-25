import { useEffect, useState } from 'react';
import { toDataURL } from 'qrcode';

export function QrCode({ value, alt, className }: { value: string; alt: string; className?: string }) {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    let alive = true;
    toDataURL(value, { margin: 2, width: 720, errorCorrectionLevel: 'M', color: { dark: '#302e2a', light: '#ffffff' } }).then((url) => alive && setSrc(url));
    return () => { alive = false; };
  }, [value]);
  return src ? <img src={src} alt={alt} className={className} /> : <span className={className} />;
}
