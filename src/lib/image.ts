/**
 * Resizes and re-encodes a photo as JPEG so previews and uploads stay light
 * on mobile data — and so a full-resolution camera photo is never decoded
 * into the page at original size (that can OOM-kill an Android WebView
 * renderer and leave a white screen).
 */
export async function compressImage(file: File, maxSide = 1600, quality = 0.82): Promise<Blob> {
  const bitmap = await loadBitmap(file, maxSide);
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('App-kaagu ma taageero sawirada.');
    ctx.drawImage(bitmap as CanvasImageSource, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    // Free the canvas backing store promptly on low-memory phones.
    canvas.width = 0;
    canvas.height = 0;
    if (!blob) throw new Error('Sawirka lama habayn karo.');
    return blob;
  } finally {
    if ('close' in bitmap) (bitmap as ImageBitmap).close();
  }
}

/**
 * Downscale a picked photo BEFORE it is previewed or stored in form state.
 * Returns a light JPEG File (max ~1600px) whose object URL is safe to show.
 * Throws with a Somali message when the file cannot be decoded.
 */
export async function preparePhoto(file: File, maxSide = 1600, quality = 0.82): Promise<File> {
  let blob: Blob;
  try {
    blob = await compressImage(file, maxSide, quality);
  } catch {
    throw new Error('Sawirka lama furi karin, mid kale dooro.');
  }
  const base = file.name.replace(/\.[^.]+$/, '') || 'sawir';
  return new File([blob], `${base}.jpg`, { type: 'image/jpeg', lastModified: Date.now() });
}

async function loadBitmap(file: File, maxSide: number): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    // Ask the decoder itself to scale down (libjpeg/libpng scaled decode),
    // so the full-resolution bitmap may never exist in memory. Width first,
    // then height for tall portrait photos.
    try {
      let bitmap = await createImageBitmap(file, { resizeWidth: maxSide, resizeQuality: 'high' });
      if (bitmap.height > maxSide) {
        const tall = await createImageBitmap(bitmap, { resizeHeight: maxSide, resizeQuality: 'high' });
        bitmap.close();
        bitmap = tall;
      }
      if (bitmap.width > 0 && bitmap.height > 0) return bitmap;
      bitmap.close();
    } catch {
      /* fall through to plain decode / <img> */
    }
    try {
      return await createImageBitmap(file);
    } catch {
      /* fall through to <img> */
    }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Faylkan sawir ma aha.'));
    };
    img.src = url;
  });
}
