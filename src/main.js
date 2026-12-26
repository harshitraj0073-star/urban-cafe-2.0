import './styles/ui.css';
import { scrollState } from './scroll/scrollState.js';
import { initScrollEngine } from './scroll/scrollEngine.js';
import { createFrameLoader } from './sequence/frameLoader.js';
import { createCanvasSequence } from './sequence/canvasSequence.js';
import { createChapterNav } from './ui/ChapterNav.js';
import { createMenuSection } from './ui/MenuSection.js';
import { createReservationTray } from './ui/ReservationTray.js';
import { createReservationForm } from './ui/ReservationForm.js';
import { createBookletOverlay } from './ui/BookletOverlay.js';
import { createDishCallout } from './ui/DishCallout.js';
import { createSeatingOverlay } from './ui/SeatingOverlay.js';

const CHAPTER_CAPTIONS = {
  exterior: {
    eyebrow: '01 · EXTERIOR',
    title: 'Urban Café',
    body: 'Handcrafted coffee, fresh kitchen plates, and a warm corner to slow down.',
    action: { label: 'SCROLL TO ENTER', type: 'scroll', frame: 26 },
  },
  entrance: {
    eyebrow: '02 · ENTRANCE',
    title: 'Step Inside',
    body: 'Open daily 9 AM – 10:30 PM.',
  },
  interior: {
    eyebrow: '03 · INTERIOR',
    title: 'The Dining Room',
    body: 'Warm walnut, soft pendants, sunlit hardwood.',
  },
  coffee: {
    eyebrow: '04 · COFFEE BAR',
    title: 'Double-Shot Espresso',
    body: 'South Indian Arabica, chilled Spanish lattes, and fresh mint coolers.',
    action: { label: 'Iced Spanish Latte →', type: 'scroll', frame: 144 },
  },
  menu: {
    eyebrow: '05 · KITCHEN',
    title: 'Freshly Prepared',
    body: 'Add dishes directly from the counter as you scroll.',
  },
  seating: {
    eyebrow: '06 · SEATING',
    title: 'Your Corner',
    body: 'Free High-Speed Wi-Fi · Power at every table.',
    action: { label: 'Book a Table →', type: 'scroll', frame: 342 },
  },
  reservation_table: {
    eyebrow: '07 · TABLE',
    title: 'Set For You',
    body: 'Your table is ready — keep scrolling to open the book.',
  },
  booklet_open: {
    eyebrow: '08 · RESERVATION',
    title: 'Book a Table',
    body: 'Write directly on the reservation book or pre-order dishes.',
  },
  outro: {
    eyebrow: '09 · OUTRO',
    title: 'See You Soon',
    body: 'Explore the full menu and complete your reservation below.',
    action: { label: 'Explore Full Menu ↓', type: 'anchor', href: '#menu' },
  },
};

async function init() {
  let manifest = null;
  try {
    const res = await fetch('./animation-manifest.json');
    if (res.ok) {
      manifest = await res.json();
      scrollState.manifest = manifest;
    }
  } catch (err) {
    console.warn('[urban-cafe] Failed to load animation-manifest.json', err);
  }

  const canvas = document.getElementById('scene');
  const totalFrames = manifest?.totalFrames || 390;
  const chaptersById = Object.fromEntries(
    (manifest?.chapters || []).map((c) => [c.id, c])
  );
  const entranceStart = chaptersById.entrance?.startFrame ?? 42;
  const menuStart = chaptersById.menu?.startFrame ?? 144;
  const bookletHold = chaptersById.booklet_open?.holdRange ?? [332, 353];
  const bookletTarget = Math.round((bookletHold[0] + bookletHold[1]) / 2);

  CHAPTER_CAPTIONS.exterior.action.frame = entranceStart;
  CHAPTER_CAPTIONS.coffee.action.frame = menuStart;
  CHAPTER_CAPTIONS.seating.action.frame = bookletTarget;

  const preloaderEl = document.getElementById('uc-preloader');
  const preloaderBar = document.querySelector('[data-preloader-bar]');
  const preloaderPct = document.querySelector('[data-preloader-pct]');
  const PRELOAD_TARGET = Math.min(16, totalFrames);
  let preloaderDismissed = false;

  const dismissPreloader = () => {
    if (preloaderDismissed || !preloaderEl) return;
    preloaderDismissed = true;
    if (preloaderBar) preloaderBar.style.width = '100%';
    if (preloaderPct) preloaderPct.textContent = '100%';
    preloaderEl.classList.add('is-hidden');
  };

  if (scrollState.reducedMotion) {
    dismissPreloader();
  } else if (preloaderEl) {
    setTimeout(dismissPreloader, 5000);
  }

  const frameLoader = createFrameLoader(
    manifest || {
      totalFrames,
      framePathPattern: '/frames/frame_{index:04d}.webp',
    },
    {
      onFrameLoaded() {
        if (preloaderDismissed) return;
        const loaded = frameLoader.getLoadedCount();
        const pct = Math.min(100, Math.round((loaded / Math.max(1, PRELOAD_TARGET)) * 100));
        if (preloaderBar) preloaderBar.style.width = `${pct}%`;
        if (preloaderPct) preloaderPct.textContent = `${pct}%`;
        if (loaded >= PRELOAD_TARGET) {
          dismissPreloader();
        }
      },
    }
  );
  frameLoader.start();

  let chapterNav = null;
  let dishCallout = null;
  let bookletOverlay = null;
  let seatingOverlay = null;
  let engine = null;

  const canvasSeq = canvas
    ? createCanvasSequence({
        canvas,
        manifest: manifest || { totalFrames },
        loader: frameLoader,
        onResize(drawRect) {
          if (bookletOverlay) bookletOverlay.updateLayout(drawRect);
        },
      })
    : null;

  if (canvasSeq) {
    canvasSeq.update(0, 1);
  }

  const captionEl = document.getElementById('uc-scene-caption');
  const captionEyebrow = document.querySelector('[data-caption-eyebrow]');
  const captionTitle = document.querySelector('[data-caption-title]');
  const captionBody = document.querySelector('[data-caption-body]');
  const captionAction = document.querySelector('[data-caption-action]');
  const scrollHint = document.getElementById('uc-scroll-hint');
  const headerCountEl = document.getElementById('uc-header-count');

  const updateCaption = (chapterId) => {
    const copy = CHAPTER_CAPTIONS[chapterId];
    if (!copy) return;
    if (captionEyebrow) captionEyebrow.textContent = copy.eyebrow;
    if (captionTitle) captionTitle.textContent = copy.title;
    if (captionBody) captionBody.textContent = copy.body;
    if (captionAction) {
      if (copy.action?.type === 'scroll') {
        captionAction.innerHTML = `<button type="button" class="uc-callout-chip" data-jump-frame="${copy.action.frame}">${copy.action.label}</button>`;
      } else if (copy.action?.type === 'anchor') {
        captionAction.innerHTML = `<a href="${copy.action.href}" class="uc-callout-chip">${copy.action.label}</a>`;
      } else {
        captionAction.innerHTML = '';
      }
    }
  };

  if (captionAction) {
    captionAction.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-jump-frame]');
      if (!btn || !engine) return;
      const frame = Number(btn.getAttribute('data-jump-frame'));
      engine.scrollToProgress(frame / (totalFrames - 1));
    });
  }

  scrollState.onChapterChange(updateCaption);

  let isPageHidden = typeof document !== 'undefined' ? document.hidden : false;
  let isStageVisible = true;
  const stageEl = document.querySelector('.uc-scroll-stage');
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      isPageHidden = document.hidden;
    });
  }
  if (typeof IntersectionObserver !== 'undefined' && stageEl) {
    const stageObserver = new IntersectionObserver(
      (entries) => {
        isStageVisible = entries.some((entry) => entry.isIntersecting);
      },
      { rootMargin: '120px 0px' }
    );
    stageObserver.observe(stageEl);
  }

  engine = initScrollEngine({
    onTick(state) {
      if (isPageHidden || !isStageVisible) return;
      const frameIndex = Math.round(state.dampedProgress * (totalFrames - 1));
      const blenderFrame =
        manifest?.frameMap?.[frameIndex]?.blenderFrame ??
        Math.round(1 + (frameIndex / Math.max(1, totalFrames - 1)) * 779);
      if (canvasSeq) {
        canvasSeq.update(state.dampedProgress, state.direction);
      }
      const drawnFrameIndex = canvasSeq
        ? canvasSeq.getState().lastDrawnFrame
        : frameIndex;
      if (chapterNav) {
        chapterNav.updateProgress(state.dampedProgress);
      }
      if (dishCallout) {
        dishCallout.update(blenderFrame);
      }
      if (bookletOverlay) {
        const isBookletHold =
          frameIndex >= bookletHold[0] && frameIndex <= bookletHold[1] + 2;
        bookletOverlay.setVisible(isBookletHold);
        if (captionEl) {
          captionEl.classList.toggle('is-hidden', isBookletHold);
        }
      }
      if (seatingOverlay) {
        const seatingCh = chaptersById.seating;
        // Skip first 4 frames of seating transition to avoid counter/grinder overlap
        const drawnInSeating = seatingCh
          ? drawnFrameIndex >= seatingCh.startFrame + 4 &&
            drawnFrameIndex <= seatingCh.endFrame
          : true;
        seatingOverlay.setVisible(state.chapter === 'seating' && drawnInSeating);
      }
      if (scrollHint) {
        scrollHint.style.opacity = state.dampedProgress > 0.05 ? '0' : '1';
      }

      if (import.meta.env.DEV) {
        window.__UC_DEBUG__ = {
          loadedCount: frameLoader.getLoadedCount(),
          cacheSize: frameLoader.getCacheSize(),
          totalFrames,
          progress: state.progress,
          dampedProgress: state.dampedProgress,
          currentFrameIndex: canvasSeq ? canvasSeq.getState().currentFrameIndex : frameIndex,
          lastDrawnFrame: drawnFrameIndex,
          chapter: state.chapter,
        };
      }
    },
  });

  chapterNav = createChapterNav({
    navContainer: document.getElementById('chapter-nav-root'),
    progressBarEl: document.getElementById('scroll-progress-bar'),
    chapters: manifest?.chapters || [],
    scrollState,
    onNavigate: (ch) => {
      const targetProgress = ch.startProgress ?? ch.startFrame / (totalFrames - 1);
      engine.scrollToProgress(targetProgress);
    },
  });

  const headerReserveBtn = document.getElementById('uc-header-reserve');
  if (headerReserveBtn) {
    headerReserveBtn.addEventListener('click', (e) => {
      e.preventDefault();
      engine.scrollToProgress(bookletTarget / (totalFrames - 1));
    });
  }

  // Shared Order, Seating & Reservation State
  let formApi = null;
  let selectedSeatingZone = null;

  const syncUnifiedSpecialRequest = () => {
    const bottomInput = document.getElementById('specialRequests');
    const rawCurrent = (bottomInput?.value || '').trim();
    // Preserve any manual user note by stripping auto-generated segments
    const manualParts = rawCurrent
      .split(/\s*\|\s*/)
      .map((s) => s.trim())
      .filter(
        (s) =>
          s &&
          !/^Preferred seating:/i.test(s) &&
          !/^Pre-order:/i.test(s) &&
          !/^Applied Promo Code:/i.test(s)
      );

    const parts = [];
    if (selectedSeatingZone?.name) {
      parts.push(`Preferred seating: ${selectedSeatingZone.name}`);
    }
    const snap = trayApi.getSnapshot();
    if (snap.items.length > 0) {
      parts.push(
        'Pre-order: ' + snap.items.map((it) => `${it.name} x${it.qty}`).join(', ')
      );
    }
    if (snap.promoCode) {
      parts.push(`Applied Promo Code: ${snap.promoCode} (Special Combo Offer)`);
    }
    if (manualParts.length > 0) {
      parts.push(manualParts.join(' | '));
    }

    const unified = parts.join(' | ');
    if (bottomInput && bottomInput.value !== unified) {
      bottomInput.value = unified;
    }
    if (bookletOverlay) {
      bookletOverlay.syncField('specialRequests', unified);
    }
  };

  const trayApi = createReservationTray(
    document.getElementById('reservation-tray-root'),
    {
      onChange(snap) {
        syncUnifiedSpecialRequest();
        if (bookletOverlay) bookletOverlay.syncFromTray(snap);
        if (headerCountEl) headerCountEl.textContent = String(snap.count);
      },
    }
  );

  formApi = createReservationForm(
    document.getElementById('booking-form-wrap'),
    {
      getTraySnapshot: () => trayApi.getSnapshot(),
      onResetTray: () => {
        selectedSeatingZone = null;
        trayApi.clear();
      },
    }
  );

  bookletOverlay = createBookletOverlay(
    document.getElementById('uc-booklet-overlay'),
    {
      trayApi,
    }
  );
  bookletOverlay.syncFromTray(trayApi.getSnapshot());
  if (canvasSeq) {
    bookletOverlay.updateLayout(canvasSeq.getDrawRect());
  }

  // Interactive 06 · Seating Zone Picker -> unified sync to both forms
  seatingOverlay = createSeatingOverlay(
    document.getElementById('uc-seating-overlay'),
    {
      onSelectZone(zone) {
        selectedSeatingZone = zone;
        syncUnifiedSpecialRequest();
      },
    }
  );

  // Mirror #reservationForm inputs back to BookletOverlay in real time
  const formWrap = document.getElementById('booking-form-wrap');
  if (formWrap) {
    const mirrorToBooklet = (e) => {
      if (e.target.id && bookletOverlay) {
        bookletOverlay.syncField(e.target.id, e.target.value);
      }
    };
    formWrap.addEventListener('input', mirrorToBooklet);
    formWrap.addEventListener('change', mirrorToBooklet);
  }

  dishCallout = createDishCallout(document.getElementById('uc-dish-callout'), {
    dishes: manifest?.dishes,
    onAddDish(item) {
      trayApi.addItem(item);
    },
  });

  createMenuSection(document.getElementById('menu-grid-root'), {
    onAddDish(item) {
      trayApi.addItem(item);
    },
    onApplyPromo(code) {
      trayApi.setPromo(code);
      const contactEl = document.getElementById('contact');
      if (contactEl) contactEl.scrollIntoView({ behavior: 'smooth' });
    },
  });
}

init();
