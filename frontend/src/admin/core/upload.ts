import { ensureCsrf, ApiError } from '@/lib/api';
import i18n from '@/lib/i18n';
import { readCookie } from './utils';

/** Larger photos are resized first: some hosting services refuse requests over 4.5 MB, and pages load faster. */
const PHOTO_LIMIT = 3.5 * 1024 * 1024;
const PHOTO_SIDE = 2560;

/** Returns a lighter copy of a large photo. Other files, and photos the browser cannot read, are returned as they are. */
export async function fitForUpload(file: File): Promise<File> {
  if (file.size <= PHOTO_LIMIT || !/^image\/(jpeg|png|webp|avif)$/.test(file.type)) return file;
  try {
    const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, PHOTO_SIDE / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86));
    // Browsers that cannot write WebP answer with a PNG, which can be larger.
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, blob.type === 'image/webp' ? '.webp' : '.png'), { type: blob.type });
  } catch {
    return file;
  }
}

/** Multipart upload with progress (XHR — fetch has no upload progress). */
export async function uploadWithProgress<T>(url: string, form: FormData, onProgress?: (pct: number) => void): Promise<T> {
  await ensureCsrf();
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url.startsWith('/') ? url : `/api/v1/${url}`);
    xhr.withCredentials = true;
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
    const token = readCookie('XSRF-TOKEN');
    if (token) xhr.setRequestHeader('X-XSRF-TOKEN', token);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let json: any = null;
      try {
        json = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        /* ignore */
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(json as T);
      else if (xhr.status === 413) reject(new ApiError(413, i18n.t('errors.file_too_large', { ns: 'admin' })));
      else reject(new ApiError(xhr.status, json?.message ?? xhr.statusText, json?.errors ?? {}));
    };
    xhr.onerror = () => reject(new ApiError(0, 'Network error'));
    xhr.send(form);
  });
}

/** Portrait photo: the middle square of the picture, small enough to send, turned the right way up. */
export async function squarePhoto(file: File): Promise<File> {
  const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const side = Math.min(image.width, image.height);
  const size = Math.min(640, side);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size);
  image.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  if (!blob) throw new Error('image');
  return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
}
