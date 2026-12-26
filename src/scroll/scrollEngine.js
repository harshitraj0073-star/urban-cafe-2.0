import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { scrollState, getChapterForProgress } from './scrollState.js';

gsap.registerPlugin(ScrollTrigger);

/**
 * Frame-rate-independent exponential damping (equivalent to THREE.MathUtils.damp).
 * @param {number} current
 * @param {number} target
 * @param {number} lambda
 * @param {number} deltaSeconds
 * @returns {number}
 */
export function damp(current, target, lambda, deltaSeconds) {
  return current + (target - current) * (1 - Math.exp(-lambda * deltaSeconds));
}

/**
 * Initialize the single-loop Lenis + GSAP ScrollTrigger scroll engine.
 * @param {object} [options]
 * @param {(state: typeof scrollState, delta: number) => void} [options.onTick]
 * @param {number} [options.lambda=8] Damping factor for dampedProgress
 * @returns {{ lenis: Lenis, scrollToProgress: (p: number) => void, destroy: () => void }}
 */
export function initScrollEngine({ onTick, lambda = 7 } = {}) {
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  scrollState.reducedMotion = motionQuery.matches;

  const lenis = new Lenis({
    lerp: 0.085,
    smoothWheel: !scrollState.reducedMotion,
    syncTouch: false,
    touchMultiplier: 1.5,
  });

  const onMotionChange = (e) => {
    scrollState.reducedMotion = e.matches;
    if (lenis.options) {
      lenis.options.smoothWheel = !e.matches;
    }
    if (e.matches) {
      scrollState.dampedProgress = scrollState.progress;
    }
  };
  motionQuery.addEventListener('change', onMotionChange);

  const stageEl = document.querySelector('.uc-scroll-stage');
  let stageTrigger = null;

  if (stageEl) {
    stageTrigger = ScrollTrigger.create({
      trigger: stageEl,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        const p = Number.isFinite(self.progress)
          ? Math.max(0, Math.min(1, self.progress))
          : 0;
        scrollState.progress = p;
        if (self.direction === 1 || self.direction === -1) {
          scrollState.direction = self.direction;
        }
      },
    });
  }

  const onLenisScroll = ({ progress, velocity, direction }) => {
    scrollState.velocity = velocity || 0;
    if (direction === 1 || direction === -1) {
      scrollState.direction = direction;
    }
    if (!stageTrigger) {
      const p = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
      scrollState.progress = p;
    }
    ScrollTrigger.update();
  };

  lenis.on('scroll', onLenisScroll);

  let lastTime = performance.now();

  const tick = (timeSeconds) => {
    const now = timeSeconds * 1000;
    const delta = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    lenis.raf(now);

    if (scrollState.reducedMotion) {
      scrollState.dampedProgress = scrollState.progress;
    } else {
      scrollState.dampedProgress = damp(
        scrollState.dampedProgress,
        scrollState.progress,
        14,
        delta
      );
      if (Math.abs(scrollState.progress - scrollState.dampedProgress) < 0.00015) {
        scrollState.dampedProgress = scrollState.progress;
      }
    }

    if (scrollState.manifest?.chapters) {
      const { id, chapterProgress } = getChapterForProgress(
        scrollState.dampedProgress,
        scrollState.manifest.chapters
      );
      scrollState.chapterProgress = chapterProgress;
      scrollState.setChapter(id);
    }

    if (onTick) {
      onTick(scrollState, delta);
    }
  };

  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  const scrollToProgress = (targetProgress) => {
    const clamped = Math.max(0, Math.min(1, targetProgress));
    let targetY;
    if (stageEl) {
      const scrollable = Math.max(0, stageEl.offsetHeight - window.innerHeight);
      targetY = stageEl.offsetTop + clamped * scrollable;
    } else {
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      targetY = clamped * maxScroll;
    }
    lenis.scrollTo(targetY, {
      immediate: scrollState.reducedMotion,
    });
  };

  const destroy = () => {
    gsap.ticker.remove(tick);
    if (stageTrigger) stageTrigger.kill();
    lenis.off('scroll', onLenisScroll);
    motionQuery.removeEventListener('change', onMotionChange);
    lenis.destroy();
  };

  return { lenis, scrollToProgress, destroy };
}
