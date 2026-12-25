import { MENU_ITEMS } from '../data/menuData.js';

/**
 * Exact Blender frame ranges for the 8 upgraded hero dishes in Chapter 05 Menu
 * (Blender frames 289–468). Matching by Blender frame keeps callouts aligned
 * regardless of WebP export frame count.
 */
const BLENDER_DISH_RANGES = [
  { start: 289, end: 295, id: 'iced-spanish-latte' },
  { start: 296, end: 317, id: 'fresh-mint-lemonade' },
  { start: 318, end: 338, id: 'herb-potato-wedges' },
  { start: 339, end: 347, id: 'chilli-cheese-toast' },
  { start: 365, end: 394, id: 'pesto-paneer-sandwich' },
  { start: 395, end: 416, id: 'creamy-mushroom-alfredo' },
  { start: 417, end: 436, id: 'baked-ny-cheesecake' },
  { start: 437, end: 448, id: 'hot-brownie-ice-cream' },
];

/**
 * Syncs a compact floating dish callout card to the 8 counter dishes
 * during Blender frames 289–468, with a working "+ Add" button.
 */
export function createDishCallout(container, { onAddDish } = {}) {
  if (!container) return { update: () => {}, destroy: () => {} };

  let currentDishId = null;

  const handleClick = (e) => {
    const btn = e.target.closest('[data-callout-add]');
    if (!btn) return;
    const id = btn.getAttribute('data-callout-add');
    const item = MENU_ITEMS.find((m) => m.id === id);
    if (item && typeof onAddDish === 'function') {
      onAddDish(item);
      btn.textContent = 'Added ✓';
      setTimeout(() => {
        if (btn) btn.textContent = '+ Add';
      }, 900);
    }
  };

  container.addEventListener('click', handleClick);

  return {
    update(blenderFrame) {
      const match = BLENDER_DISH_RANGES.find(
        (r) => blenderFrame >= r.start && blenderFrame <= r.end
      );
      if (!match) {
        if (currentDishId !== null) {
          currentDishId = null;
          container.classList.remove('is-visible');
        }
        return;
      }

      if (match.id === currentDishId) return;
      currentDishId = match.id;
      const item = MENU_ITEMS.find((m) => m.id === match.id);
      if (!item) return;

      const meta = [item.priceLabel, item.dietary, item.badge]
        .filter(Boolean)
        .join(' · ');

      container.innerHTML = `
        <div class="uc-dish-callout-card">
          <div class="uc-dish-callout-info">
            <span class="uc-dish-callout-meta">${meta}</span>
            <strong class="uc-dish-callout-name">${item.name}</strong>
          </div>
          <button type="button" class="uc-dish-callout-add" data-callout-add="${item.id}">+ Add</button>
        </div>
      `;
      container.classList.add('is-visible');
    },
    destroy() {
      container.removeEventListener('click', handleClick);
    },
  };
}
