/**
 * APK photo picking. Android downscales each photo and stores it on disk;
 * we poll and pull it in small slices. Works even if the app was restarted
 * while the gallery was open.
 */
interface GuriNativeBridge {
  pickPhotos: (maxCount: number) => void;
  photoState: () => string;
  photoChunk: (index: number, seq: number) => string;
  clearPhotos: () => void;
}

declare global {
  interface Window {
    GuriNative?: GuriNativeBridge;
  }
}

const FAIL = 'Sawirka lama furi karin, mid kale dooro.';

export function hasNativePhotoPicker(): boolean {
  return typeof window.GuriNative?.photoState === 'function';
}

export function hasPendingNativePhotos(): boolean {
  return hasNativePhotoPicker() && window.GuriNative!.photoState() !== 'idle';
}

/** Waits for the current pick. Resolves [] if the user cancelled. */
export async function collectNativePhotos(): Promise<File[]> {
  const bridge = window.GuriNative!;
  const started = Date.now();
  for (;;) {
    const state = bridge.photoState();
    if (state === 'idle') return [];
    if (state === 'error') {
      bridge.clearPhotos();
      throw new Error(FAIL);
    }
    if (state.startsWith('ready:')) break;
    if (Date.now() - started > 300_000) {
      bridge.clearPhotos();
      throw new Error(FAIL);
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  const count = Number(bridge.photoState().slice(6));
  const files: File[] = [];
  for (let i = 0; i < count; i += 1) {
    const parts: Uint8Array<ArrayBuffer>[] = [];
    for (let seq = 0; ; seq += 1) {
      const b64 = bridge.photoChunk(i, seq);
      if (!b64) break;
      parts.push(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
    }
    if (parts.length) files.push(new File(parts, `sawir-${Date.now()}-${i + 1}.jpg`, { type: 'image/jpeg' }));
  }
  bridge.clearPhotos();
  if (!files.length) throw new Error(FAIL);
  return files;
}

export function pickNativePhotos(maxCount: number): Promise<File[]> {
  window.GuriNative!.pickPhotos(Math.max(1, maxCount));
  return collectNativePhotos();
}
