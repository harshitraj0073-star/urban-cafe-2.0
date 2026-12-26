import { MENU_ITEMS } from '../data/menuData.js';

/**
 * Exact Blender frame ranges for the 8 upgraded hero dishes in Chapter 05 Menu
 * (Blender frames 289–468). Matching by Blender frame keeps callouts aligned
 * regardless of WebP export frame count.
 */
const DEFAULT_DISH_RANGES = [
  { id: 'iced-spanish-latte', blenderStart: 289, blenderEnd: 296 },
  { id: 'fresh-mint-lemonade', blenderStart: 297, blenderEnd: 317 },
  { id: 'herb-potato-wedges', blenderStart: 318, blenderEnd: 338 },
  { id: 'chilli-cheese-toast', blenderStart: 339, blenderEnd: 358 },
  { id: 'pesto-paneer-sandwich', blenderStart: 359, blenderEnd: 394 },
  { id: 'creamy-mushroom-alfredo', blenderStart: 395, blenderEnd: 416 },
  { id: 'baked-ny-cheesecake', blenderStart: 417, blenderEnd: 436 },
  { id: 'hot-brownie-ice-cream', blenderStart: 437, blenderEnd: 450 },
];

/**
 * Syncs a compact floating dish callout card to the 8 counter dishes
 * using manifest.dishes (or verified defaults), with a working "+ Add" button.
 */
export function createDishCallout(container, { onAddDish, dishes } = {}) {
  if (!container) return { update: () => {}, destroy: () => {} };

  const dishRanges =
    Array.isArray(dishes) && dishes.length > 0 ? dishes : DEFAULT_DISH_RANGES;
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
      const match = dishRanges.find(
        (r) => blenderFrame >= r.blenderStart && blenderFrame <= r.blenderEnd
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
