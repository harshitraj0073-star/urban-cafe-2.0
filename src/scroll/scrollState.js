/**
 * Mutable singleton for scroll and sequence state.
 * Never store scroll-tick values in React/DOM state.
 */

const chapterListeners = new Set();

export const scrollState = {
  /** Raw normalized scroll progress [0..1] */
  progress: 0,
  /** Frame-rate-independent damped progress [0..1] */
  dampedProgress: 0,
  /** Current scroll velocity from Lenis */
  velocity: 0,
  /** Scroll direction: 1 (forward/down) or -1 (reverse/up) */
  direction: 1,
  /** Active chapter id */
  chapter: 'exterior',
  /** Normalized progress within the active chapter [0..1] */
  chapterProgress: 0,
  /** Whether prefers-reduced-motion is active */
  reducedMotion:
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  /** Loaded animation-manifest.json object */
  manifest: null,

  /**
   * Subscribe to active chapter changes.
   * @param {(chapterId: string) => void} cb
   * @returns {() => void} Unsubscribe function
   */
  onChapterChange(cb) {
    chapterListeners.add(cb);
    return () => {
      chapterListeners.delete(cb);
    };
  },

  /**
   * Update active chapter and notify subscribers only on change.
   * @param {string} chapterId
   */
  setChapter(chapterId) {
    if (!chapterId || chapterId === this.chapter) return;
    this.chapter = chapterId;
    for (const cb of chapterListeners) {
      cb(chapterId);
    }
  },
};

/**
 * Resolve the active chapter and local chapterProgress for a given [0..1] progress.
 * @param {number} progress
 * @param {Array<{id: string, startProgress: number, endProgress: number}>} chapters
 * @returns {{ id: string, chapterProgress: number }}
 */
export function getChapterForProgress(progress, chapters) {
  if (!chapters || chapters.length === 0) {
    return { id: 'exterior', chapterProgress: 0 };
  }

  const p = Math.max(0, Math.min(1, progress));
  for (let i = chapters.length - 1; i >= 0; i--) {
    const ch = chapters[i];
    if (p >= ch.startProgress || i === 0) {
      const nextStart = i < chapters.length - 1 ? chapters[i + 1].startProgress : 1;
      const span = nextStart - ch.startProgress;
      const local = span > 0 ? Math.max(0, Math.min(1, (p - ch.startProgress) / span)) : 0;
      return { id: ch.id, chapterProgress: local };
    }
  }

  return { id: chapters[0].id, chapterProgress: 0 };
}
