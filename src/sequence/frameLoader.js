/**
 * Progressive WebP frame preloader with priority queue:
 * 1. Frame 0 poster immediately
 * 2. Frames 1–10
 * 3. Remaining frames in batches of 4, prioritized around currentFrame + direction
 * Includes nearest-loaded-frame fallback for missing or in-flight frames.
 */

const MAX_FALLBACK_DISTANCE = 3;
const MAX_CACHED_FRAMES = 100;
const MOBILE_MAX_CACHED_FRAMES = 70;

/**
 * Format a frame URL from manifest pattern (e.g. "/frames/frame_{index:04d}.webp").
 * @param {string} pattern
 * @param {number} index
 * @returns {string}
 */
export function formatFrameUrl(pattern, index) {
  const base = (import.meta.env && import.meta.env.BASE_URL) || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const template = pattern || '/frames/frame_{index:04d}.webp';
  const formatted = template
    .replace('{index:04d}', String(index + 1).padStart(4, '0'))
    .replace(/^\/+/, '');
  return `${normalizedBase}${formatted}`;
}

/**
 * Create a progressive frame loader for an animation manifest.
 * @param {object} manifest
 * @param {number} manifest.totalFrames
 * @param {string} manifest.framePathPattern
 * @param {object} [options]
 * @param {(index: number) => void} [options.onFrameLoaded]
 * @returns {object}
 */
export function createFrameLoader(manifest, { onFrameLoaded } = {}) {
  const totalFrames = manifest?.totalFrames ?? 0;
  const pattern = manifest?.framePathPattern ?? '/frames/frame_{index:04d}.webp';

  /** @type {Map<number, HTMLImageElement>} */
  const cache = new Map();
  /** @type {Set<number>} */
  const inFlight = new Set();
  /** @type {Set<number>} */
  const failed = new Set();

  let currentFrame = 0;
  let currentDirection = 1;
  let destroyed = false;
  let pumpScheduled = false;

  const getMaxCached = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      return MOBILE_MAX_CACHED_FRAMES;
    }
    if (typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 4) {
      return MOBILE_MAX_CACHED_FRAMES;
    }
    return MAX_CACHED_FRAMES;
  };

  const evictIfNeeded = () => {
    const limit = getMaxCached();
    if (cache.size <= limit) return;
    const candidates = [];
    for (const idx of cache.keys()) {
      if (idx === 0 || Math.abs(idx - currentFrame) <= 5) continue;
      candidates.push({ idx, dist: Math.abs(idx - currentFrame) });
    }
    candidates.sort((a, b) => b.dist - a.dist);
    let toRemove = cache.size - limit;
    for (const { idx } of candidates) {
      if (toRemove <= 0) break;
      const img = cache.get(idx);
      if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) {
        img.close();
      }
      cache.delete(idx);
      toRemove -= 1;
    }
  };

  const isReady = (img) =>
    Boolean(
      img &&
        ((typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) ||
          (img.complete && img.naturalWidth > 0))
    );

  const loadSingle = async (index) => {
    if (
      destroyed ||
      index < 0 ||
      index >= totalFrames ||
      cache.has(index) ||
      inFlight.has(index) ||
      failed.has(index)
    ) {
      return cache.get(index) || null;
    }

    inFlight.add(index);
    const url = formatFrameUrl(pattern, index);

    try {
      if (typeof createImageBitmap === 'function') {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        const bitmap = await createImageBitmap(blob);
        inFlight.delete(index);
        if (!destroyed) {
          cache.set(index, bitmap);
          evictIfNeeded();
          if (onFrameLoaded) onFrameLoaded(index);
        } else {
          bitmap.close?.();
        }
        return bitmap;
      }
    } catch {
      // Fallback to HTMLImageElement + decode() below
    }

    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = async () => {
        try {
          if (img.decode) await img.decode();
        } catch {
          // ignore decode error if already loaded
        }
        inFlight.delete(index);
        if (!destroyed) {
          cache.set(index, img);
          evictIfNeeded();
          if (onFrameLoaded) onFrameLoaded(index);
        }
        resolve(img);
      };
      img.onerror = () => {
        inFlight.delete(index);
        failed.add(index);
        resolve(null);
      };
      img.src = url;
    });
  };

  const getNextBatch = (batchSize = 4) => {
    const candidates = [];
    // Prioritize frames ahead in the current scroll direction, then behind
    for (let offset = 0; offset < totalFrames && candidates.length < batchSize; offset++) {
      const forwardIdx = currentFrame + offset * currentDirection;
      if (
        forwardIdx >= 0 &&
        forwardIdx < totalFrames &&
        !cache.has(forwardIdx) &&
        !inFlight.has(forwardIdx) &&
        !failed.has(forwardIdx)
      ) {
        candidates.push(forwardIdx);
      }
      if (candidates.length >= batchSize) break;

      if (offset > 0) {
        const backwardIdx = currentFrame - offset * currentDirection;
        if (
          backwardIdx >= 0 &&
          backwardIdx < totalFrames &&
          !cache.has(backwardIdx) &&
          !inFlight.has(backwardIdx) &&
          !failed.has(backwardIdx)
        ) {
          candidates.push(backwardIdx);
        }
      }
    }
    return candidates;
  };

  const pump = async () => {
    pumpScheduled = false;
    if (destroyed || totalFrames === 0) return;

    const batch = getNextBatch(4);
    if (batch.length === 0) return;

    await Promise.all(batch.map(loadSingle));

    if (!destroyed && cache.size + failed.size < totalFrames) {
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
    // 1. Frame 0 poster first
    await loadSingle(0);
    if (destroyed) return;

    // 2. Frames 1–10
    const initial = [];
    for (let i = 1; i <= Math.min(10, totalFrames - 1); i++) {
      initial.push(loadSingle(i));
    }
    await Promise.all(initial);

    // 3. Remaining frames in batches of 4
    schedulePump();
  };

  /**
   * Update priority cursor for forward/reverse scrolling.
   * @param {number} frameIndex
   * @param {1 | -1} direction
   */
  const setPriority = (frameIndex, direction = 1) => {
    currentFrame = Math.max(0, Math.min(totalFrames - 1, Math.round(frameIndex)));
    currentDirection = direction === -1 ? -1 : 1;
  };

  /**
   * Get loaded image for frameIndex, or nearest loaded frame as fallback.
   * @param {number} frameIndex
   * @returns {HTMLImageElement | null}
   */
  const getFrame = (frameIndex) => {
    if (totalFrames === 0) return null;
    const target = Math.max(0, Math.min(totalFrames - 1, Math.round(frameIndex)));
    const exact = cache.get(target);
    if (isReady(exact)) {
      return exact;
    }

    // Nearest-loaded-frame fallback (capped at ±MAX_FALLBACK_DISTANCE to prevent cross-chapter flashes)
    for (let offset = 1; offset <= MAX_FALLBACK_DISTANCE; offset++) {
      const prev = target - offset;
      if (prev >= 0) {
        const img = cache.get(prev);
        if (isReady(img)) return img;
      }
      const next = target + offset;
      if (next < totalFrames) {
        const img = cache.get(next);
        if (isReady(img)) return img;
      }
    }
    return null;
  };

  const destroy = () => {
    destroyed = true;
    for (const img of cache.values()) {
      if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) {
        img.close();
      }
    }
    cache.clear();
    inFlight.clear();
    failed.clear();
  };

  return {
    start,
    setPriority,
    getFrame,
    destroy,
    getCacheSize: () => cache.size,
    getLoadedCount: () => cache.size,
    get loadedCount() {
      return cache.size;
    },
  };
}
