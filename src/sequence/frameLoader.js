/**
 * Two-Tier Progressive WebP Frame Preloader:
 * - Tier 1 (blobCache): retains compressed WebP Blobs in RAM (~34.4 MB for all 390 frames)
 *   so reverse scrolling and scrubbing NEVER re-fetch over the network.
 * - Tier 2 (bitmapCache): bounded sliding-window LRU of decoded ImageBitmaps
 *   (70 desktop / 35 mobile), calling ImageBitmap.close() on every eviction.
 * - HTTP/2 Concurrency: 10 parallel fetches.
 * - Priority Queue: Frame 0 -> 1..20 -> Active Lookahead -> Stride-4 -> Stride-2 -> Full Fill.
 */

const MAX_FALLBACK_DISTANCE = 4;
const MAX_BITMAPS_DESKTOP = 120;
const MAX_BITMAPS_MOBILE = 35;
const CONCURRENCY = 10;

export function formatFrameUrl(pattern, index) {
  const base = (import.meta.env && import.meta.env.BASE_URL) || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const template = pattern || '/frames/frame_{index:04d}.webp';
  const formatted = template
    .replace('{index:04d}', String(index + 1).padStart(4, '0'))
    .replace(/^\/+/, '');
  return `${normalizedBase}${formatted}`;
}

export function createFrameLoader(manifest, { onFrameLoaded } = {}) {
  const totalFrames = manifest?.totalFrames ?? 0;
  const pattern = manifest?.framePathPattern ?? '/frames/frame_{index:04d}.webp';

  /** @type {Map<number, Blob>} Tier 1: compressed WebPs kept in RAM */
  const blobCache = new Map();
  /** @type {Map<number, ImageBitmap | HTMLImageElement>} Tier 2: bounded decoded bitmaps */
  const bitmapCache = new Map();
  /** @type {Set<number>} */
  const inFlightFetch = new Set();
  /** @type {Set<number>} */
  const inFlightDecode = new Set();
  /** @type {Set<number>} */
  const failed = new Set();

  let currentFrame = 0;
  let currentDirection = 1;
  let destroyed = false;
  let pumpScheduled = false;

  const getMaxBitmaps = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      return MAX_BITMAPS_MOBILE;
    }
    if (typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 4) {
      return MAX_BITMAPS_MOBILE;
    }
    return MAX_BITMAPS_DESKTOP;
  };

  const isReady = (img) =>
    Boolean(
      img &&
        ((typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) ||
          (img.complete && img.naturalWidth > 0))
    );

  const evictBitmapsIfNeeded = () => {
    const limit = getMaxBitmaps();
    if (bitmapCache.size <= limit) return;
    const candidates = [];
    for (const idx of bitmapCache.keys()) {
      if (idx === 0 || Math.abs(idx - currentFrame) <= 8) continue;
      candidates.push({ idx, dist: Math.abs(idx - currentFrame) });
    }
    candidates.sort((a, b) => b.dist - a.dist);
    let toRemove = bitmapCache.size - limit;
    for (const { idx } of candidates) {
      if (toRemove <= 0) break;
      const img = bitmapCache.get(idx);
      if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) {
        img.close();
      }
      bitmapCache.delete(idx);
      toRemove -= 1;
    }
  };

  const decodeFromBlob = async (index, blob) => {
    if (destroyed || bitmapCache.has(index) || inFlightDecode.has(index)) {
      return bitmapCache.get(index) || null;
    }
    inFlightDecode.add(index);
    try {
      if (typeof createImageBitmap === 'function') {
        const bitmap = await createImageBitmap(blob);
        inFlightDecode.delete(index);
        if (!destroyed) {
          bitmapCache.set(index, bitmap);
          evictBitmapsIfNeeded();
          if (onFrameLoaded) onFrameLoaded(index);
        } else {
          bitmap.close?.();
        }
        return bitmap;
      }
    } catch {
      // Fallback below
    }
    return new Promise((resolve) => {
      const objUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        inFlightDecode.delete(index);
        if (!destroyed) {
          bitmapCache.set(index, img);
          evictBitmapsIfNeeded();
          if (onFrameLoaded) onFrameLoaded(index);
        }
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        inFlightDecode.delete(index);
        resolve(null);
      };
      img.src = objUrl;
    });
  };

  const loadSingle = async (index, shouldDecode = true) => {
    if (destroyed || index < 0 || index >= totalFrames || failed.has(index)) {
      return null;
    }

    const existingBlob = blobCache.get(index);
    if (existingBlob) {
      if (shouldDecode && !bitmapCache.has(index)) {
        return decodeFromBlob(index, existingBlob);
      }
      return bitmapCache.get(index) || null;
    }

    if (inFlightFetch.has(index)) return null;
    inFlightFetch.add(index);
    const url = formatFrameUrl(pattern, index);

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      inFlightFetch.delete(index);
      if (destroyed) return null;
      blobCache.set(index, blob);
      if (shouldDecode) {
        return decodeFromBlob(index, blob);
      }
      if (onFrameLoaded) onFrameLoaded(index);
      return null;
    } catch {
      inFlightFetch.delete(index);
      failed.add(index);
      return null;
    }
  };

  const canFetch = (i) =>
    i >= 0 &&
    i < totalFrames &&
    !blobCache.has(i) &&
    !inFlightFetch.has(i) &&
    !failed.has(i);

  const getNextBatch = (batchSize = CONCURRENCY) => {
    const out = [];
    const seen = new Set();
    const push = (i) => {
      if (out.length < batchSize && !seen.has(i) && canFetch(i)) {
        seen.add(i);
        out.push(i);
      }
    };

    // 1. Active lookahead around currentFrame (+24 ahead, -8 behind)
    for (let d = 0; d <= 24 && out.length < batchSize; d++) {
      push(currentFrame + d * currentDirection);
    }
    for (let d = 1; d <= 8 && out.length < batchSize; d++) {
      push(currentFrame - d * currentDirection);
    }
    // 2. Stride-4 skeleton (0, 4, 8, ..., 388)
    for (let i = 0; i < totalFrames && out.length < batchSize; i += 4) {
      push(i);
    }
    // 3. Stride-2 fill
    for (let i = 2; i < totalFrames && out.length < batchSize; i += 4) {
      push(i);
    }
    // 4. Full fill
    for (let i = 1; i < totalFrames && out.length < batchSize; i += 2) {
      push(i);
    }
    return out;
  };

  const pump = async () => {
    pumpScheduled = false;
    if (destroyed || totalFrames === 0) return;

    const batch = getNextBatch(CONCURRENCY);
    if (batch.length === 0) return;

    await Promise.all(
      batch.map((idx) => {
        const nearActive = Math.abs(idx - currentFrame) <= 24;
        return loadSingle(idx, nearActive);
      })
    );

    if (!destroyed && blobCache.size + failed.size < totalFrames) {
      schedulePump();
    }
  };

  const schedulePump = () => {
    if (pumpScheduled || destroyed) return;
    pumpScheduled = true;
    setTimeout(() => pump(), 0);
  };

  const start = async () => {
    if (totalFrames === 0) return;
    // 1. Frame 0 immediately
    await loadSingle(0, true);
    if (destroyed) return;

    // 2. Startup burst: frames 1..20 (decoded for smooth start & preloader)
    const burst = [];
    for (let i = 1; i <= Math.min(20, totalFrames - 1); i++) {
      burst.push(loadSingle(i, true));
    }
    await Promise.all(burst);

    // 3. Background queue (Active Lookahead -> Stride-4 -> Stride-2 -> Full)
    schedulePump();
  };

  const setPriority = (frameIndex, direction = 1) => {
    currentFrame = Math.max(0, Math.min(totalFrames - 1, Math.round(frameIndex)));
    currentDirection = direction === -1 ? -1 : 1;

    // Proactively decode [-12, +30] window from Tier 1 blobCache (no network hit!)
    for (let d = 0; d <= 30; d++) {
      const idx = currentFrame + d * currentDirection;
      if (idx >= 0 && idx < totalFrames && !bitmapCache.has(idx) && blobCache.has(idx)) {
        decodeFromBlob(idx, blobCache.get(idx));
      }
    }
    for (let d = 1; d <= 12; d++) {
      const idx = currentFrame - d * currentDirection;
      if (idx >= 0 && idx < totalFrames && !bitmapCache.has(idx) && blobCache.has(idx)) {
        decodeFromBlob(idx, blobCache.get(idx));
      }
    }
  };

  const getFrame = (frameIndex) => {
    if (totalFrames === 0) return null;
    const target = Math.max(0, Math.min(totalFrames - 1, Math.round(frameIndex)));
    const exact = bitmapCache.get(target);
    if (isReady(exact)) return exact;

    // Trigger instant decode from Tier 1 blobCache if downloaded
    const blob = blobCache.get(target);
    if (blob && !inFlightDecode.has(target)) {
      decodeFromBlob(target, blob);
    }

    // Nearest-ready bitmap fallback capped at ±MAX_FALLBACK_DISTANCE
    for (let offset = 1; offset <= MAX_FALLBACK_DISTANCE; offset++) {
      const prev = target - offset;
      if (prev >= 0) {
        const img = bitmapCache.get(prev);
        if (isReady(img)) return img;
      }
      const next = target + offset;
      if (next < totalFrames) {
        const img = bitmapCache.get(next);
        if (isReady(img)) return img;
      }
    }
    return null;
  };

  const destroy = () => {
    destroyed = true;
    for (const img of bitmapCache.values()) {
      if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) {
        img.close();
      }
    }
    bitmapCache.clear();
    blobCache.clear();
    inFlightFetch.clear();
    inFlightDecode.clear();
    failed.clear();
  };

  return {
    start,
    setPriority,
    getFrame,
    destroy,
    getCacheSize: () => ({ bitmaps: bitmapCache.size, blobs: blobCache.size }),
    getLoadedCount: () => blobCache.size,
    get loadedCount() {
      return blobCache.size;
    },
  };
}
