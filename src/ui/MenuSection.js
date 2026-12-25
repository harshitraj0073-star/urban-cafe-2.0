import { MENU_CATEGORIES, MENU_ITEMS, WEEKLY_SPECIAL } from '../data/menuData.js';

/**
 * Renders category filter tabs, dish cards, and weekly special promo trigger.
 * @param {HTMLElement} container
 * @param {{ onAddDish: (item: object) => void, onApplyPromo: (code: string) => void }} callbacks
 * @returns {{ setActiveCategory: (cat: string) => void, destroy: () => void }}
 */
export function createMenuSection(container, { onAddDish, onApplyPromo } = {}) {
  if (!container) return { setActiveCategory: () => {}, destroy: () => {} };

  let activeCategory = 'All';

  const render = () => {
    const filtered =
      activeCategory === 'All'
        ? MENU_ITEMS
        : MENU_ITEMS.filter((item) => item.category === activeCategory);

    const tabsHtml = MENU_CATEGORIES.map((cat) => {
      const isActive = cat === activeCategory;
      return `<button type="button" class="uc-cat-tab${isActive ? ' is-active' : ''}" data-category="${cat}" aria-pressed="${isActive}">${cat}</button>`;
    }).join('');

    const cardsHtml = filtered
      .map((item) => {
        const badgeHtml = item.badge
          ? `<span class="uc-badge uc-badge--${item.badgeType}">${item.badge}</span>`
          : '';
        return `
          <article class="uc-menu-card uc-dish-card" data-dish-id="${item.id}">
            <div class="uc-card-media">
              <img src="${item.image}" alt="${item.alt}" loading="lazy" />
              ${badgeHtml}
              <span class="uc-badge-veg">🌱 ${item.dietary}</span>
            </div>
            <div class="uc-card-body">
              <div class="uc-card-header">
                <h3 class="uc-card-title">${item.name}</h3>
                <span class="uc-card-price">${item.priceLabel}</span>
              </div>
              <span class="uc-card-category">${item.category}</span>
              <p class="uc-card-desc">${item.description}</p>
              <button type="button" class="uc-btn-add" data-add-dish="${item.id}" aria-label="Add ${item.name} to reservation">
                + Add to Reservation
              </button>
            </div>
          </article>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="uc-menu-shell">
        <div class="uc-menu-tabs" role="tablist" aria-label="Menu categories">
          ${tabsHtml}
        </div>
        <div class="uc-menu-grid">
          ${cardsHtml}
        </div>
        <div class="uc-special-banner">
          <div class="uc-special-copy">
            <span class="uc-special-tag">${WEEKLY_SPECIAL.tag}</span>
            <h3 class="uc-special-title">${WEEKLY_SPECIAL.title}</h3>
            <p class="uc-special-desc">${WEEKLY_SPECIAL.description}</p>
          </div>
          <button type="button" class="uc-promo-btn" data-promo="${WEEKLY_SPECIAL.promoCode}">
            Use Promo: <strong>${WEEKLY_SPECIAL.promoCode}</strong>
          </button>
        </div>
      </div>
    `;
  };

  const handleClick = (e) => {
    const tab = e.target.closest('[data-category]');
    if (tab) {
      activeCategory = tab.getAttribute('data-category');
      render();
      return;
    }

    const addBtn = e.target.closest('[data-add-dish]');
    if (addBtn) {
      const id = addBtn.getAttribute('data-add-dish');
      const item = MENU_ITEMS.find((m) => m.id === id);
      if (item && typeof onAddDish === 'function') {
        onAddDish(item);
      }
      return;
    }

    const promoBtn = e.target.closest('[data-promo]');
    if (promoBtn) {
      const code = promoBtn.getAttribute('data-promo');
      if (code && typeof onApplyPromo === 'function') {
        onApplyPromo(code);
      }
    }
  };

  container.addEventListener('click', handleClick);
  render();

  return {
    setActiveCategory(cat) {
      if (MENU_CATEGORIES.includes(cat)) {
        activeCategory = cat;
        render();
      }
    },
    destroy() {
      container.removeEventListener('click', handleClick);
    },
  };
}
