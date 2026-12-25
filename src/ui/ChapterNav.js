/**
 * Bottom-center chapter scrub bar and top progress bar
 * subscribing to scrollState.onChapterChange.
 * No nested <nav> elements.
 */
export function createChapterNav({
  navContainer,
  progressBarEl,
  chapters = [],
  scrollState,
  onNavigate,
} = {}) {
  let activeId = chapters[0]?.id || null;
  let unsub = null;

  const render = () => {
    if (!navContainer) return;
    const itemsHtml = chapters
      .map((ch, idx) => {
        const isActive = ch.id === activeId;
        const num = String(idx + 1).padStart(2, '0');
        return `
          <button
            type="button"
            class="uc-scrub-btn${isActive ? ' is-active' : ''}"
            data-chapter-id="${ch.id}"
            aria-label="Jump to ${ch.label}"
            aria-pressed="${isActive ? 'true' : 'false'}"
          >
            <span class="uc-scrub-num">${num}</span>
            <span class="uc-scrub-label">${ch.label}</span>
          </button>
        `;
      })
      .join('');

    navContainer.innerHTML = `
      <div class="uc-chapter-scrub" role="region" aria-label="Story chapters">
        ${itemsHtml}
      </div>
    `;
  };

  const handleClick = (e) => {
    const btn = e.target.closest('[data-chapter-id]');
    if (!btn) return;
    const id = btn.getAttribute('data-chapter-id');
    const ch = chapters.find((c) => c.id === id);
    if (ch && typeof onNavigate === 'function') {
      onNavigate(ch);
    }
  };

  if (navContainer) {
    navContainer.addEventListener('click', handleClick);
    render();
  }

  if (scrollState && typeof scrollState.onChapterChange === 'function') {
    unsub = scrollState.onChapterChange((chapterId) => {
      activeId = chapterId;
      if (navContainer) {
        navContainer.querySelectorAll('[data-chapter-id]').forEach((el) => {
          const match = el.getAttribute('data-chapter-id') === chapterId;
          el.classList.toggle('is-active', match);
          el.setAttribute('aria-pressed', match ? 'true' : 'false');
        });
      }
    });
  }

  return {
    updateProgress(progress) {
      if (progressBarEl) {
        const clamped = Math.max(0, Math.min(1, progress));
        progressBarEl.style.transform = `scaleX(${clamped})`;
      }
    },
    setActiveChapter(chapterId) {
      activeId = chapterId;
      render();
    },
    destroy() {
      if (navContainer) navContainer.removeEventListener('click', handleClick);
      if (typeof unsub === 'function') unsub();
    },
  };
}
