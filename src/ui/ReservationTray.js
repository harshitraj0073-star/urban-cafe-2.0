const COMBO_CODE = 'URBANBRUNCH';
const COMBO_PRICE = 399;
const COMBO_REQUIRED = [
  { id: 'pesto-paneer-sandwich', label: 'Pesto Paneer Sandwich', price: 249 },
  { id: 'iced-spanish-latte', label: 'Iced Spanish Latte', price: 179 },
  { id: 'hot-brownie-ice-cream', label: 'Hot Brownie with Ice Cream', price: 159 },
];
const COMBO_REGULAR_SUM = COMBO_REQUIRED.reduce((s, r) => s + r.price, 0);

/**
 * Live reservation selection tray: tracks selected dishes, quantities,
 * promo code (including URBANBRUNCH ₹399 combo math), subtotal, and notifies listeners.
 */
export function createReservationTray(container, { onChange } = {}) {
  const state = {
    items: [], // { id, name, price, qty }
    promoCode: null,
  };

  const notify = () => {
    render();
    if (typeof onChange === 'function') {
      onChange(getSnapshot());
    }
  };

  const getSnapshot = () => {
    const count = state.items.reduce((sum, it) => sum + it.qty, 0);
    const itemsSubtotal = state.items.reduce((sum, it) => sum + it.price * it.qty, 0);
    const hasComboCode = state.promoCode === COMBO_CODE;
    const missing = COMBO_REQUIRED.filter(
      (req) => !state.items.some((it) => it.id === req.id && it.qty >= 1)
    );
    const comboEligible = hasComboCode && missing.length === 0;
    const comboDiscount = comboEligible ? Math.max(0, COMBO_REGULAR_SUM - COMBO_PRICE) : 0;
    const subtotal = Math.max(0, itemsSubtotal - comboDiscount);
    const comboHint =
      hasComboCode && !comboEligible
        ? `Add ${missing.map((m) => m.label).join(', ')} for ₹${COMBO_PRICE} combo`
        : null;

    return {
      items: state.items.map((it) => ({ ...it })),
      promoCode: state.promoCode,
      hasComboCode,
      comboEligible,
      comboDiscount,
      comboHint,
      itemsSubtotal,
      count,
      subtotal,
    };
  };

  const render = () => {
    if (!container) return;
    const { items, promoCode, hasComboCode, comboEligible, comboDiscount, comboHint, count, subtotal } =
      getSnapshot();

    if (items.length === 0 && !promoCode) {
      container.innerHTML = `
        <div class="uc-tray uc-tray--empty" aria-live="polite">
          <span class="uc-tray-title">Pre-Order Selection</span>
          <p class="uc-tray-empty-msg">No dishes selected yet. Add items from the menu to pre-order with your table.</p>
        </div>
      `;
      return;
    }

    const listHtml = items
      .map(
        (it) => `
        <li class="uc-tray-item">
          <span class="uc-tray-item-name">${it.name}</span>
          <div class="uc-tray-item-controls">
            <button type="button" class="uc-tray-qty-btn" data-tray-dec="${it.id}" aria-label="Decrease ${it.name}">−</button>
            <span class="uc-tray-qty" aria-label="Quantity">${it.qty}</span>
            <button type="button" class="uc-tray-qty-btn" data-tray-inc="${it.id}" aria-label="Increase ${it.name}">+</button>
            <span class="uc-tray-item-price">₹${it.price * it.qty}</span>
            <button type="button" class="uc-tray-remove" data-tray-remove="${it.id}" aria-label="Remove ${it.name}">×</button>
          </div>
        </li>
      `
      )
      .join('');

    const promoHtml = promoCode
      ? `<div class="uc-tray-promo">
           <span>Promo: <strong>${promoCode}</strong>${
             comboEligible
               ? ` · Combo Applied (−₹${comboDiscount})`
               : comboHint
               ? ` · ${comboHint}`
               : ''
           }</span>
           <button type="button" class="uc-tray-remove" data-tray-clear-promo aria-label="Remove promo code">×</button>
         </div>`
      : '';

    const subtotalDisplay =
      items.length === 0 && hasComboCode ? 'Pick combo items' : `₹${subtotal}`;

    container.innerHTML = `
      <div class="uc-tray" aria-live="polite">
        <div class="uc-tray-header">
          <span class="uc-tray-title">Pre-Order Selection (${count})</span>
          <button type="button" class="uc-tray-clear" data-tray-clear>Clear all</button>
        </div>
        ${listHtml ? `<ul class="uc-tray-list">${listHtml}</ul>` : ''}
        ${promoHtml}
        <div class="uc-tray-footer">
          <span>Estimated Pre-Order Subtotal</span>
          <strong>${subtotalDisplay}</strong>
        </div>
      </div>
    `;
  };

  const handleClick = (e) => {
    const inc = e.target.closest('[data-tray-inc]');
    if (inc) {
      const id = inc.getAttribute('data-tray-inc');
      const found = state.items.find((it) => it.id === id);
      if (found) {
        found.qty += 1;
        notify();
      }
      return;
    }

    const dec = e.target.closest('[data-tray-dec]');
    if (dec) {
      const id = dec.getAttribute('data-tray-dec');
      const found = state.items.find((it) => it.id === id);
      if (found) {
        found.qty -= 1;
        if (found.qty <= 0) {
          state.items = state.items.filter((it) => it.id !== id);
        }
        notify();
      }
      return;
    }

    const rem = e.target.closest('[data-tray-remove]');
    if (rem) {
      const id = rem.getAttribute('data-tray-remove');
      state.items = state.items.filter((it) => it.id !== id);
      notify();
      return;
    }

    if (e.target.closest('[data-tray-clear-promo]')) {
      state.promoCode = null;
      notify();
      return;
    }

    if (e.target.closest('[data-tray-clear]')) {
      state.items = [];
      state.promoCode = null;
      notify();
    }
  };

  if (container) {
    container.addEventListener('click', handleClick);
    render();
  }

  return {
    addItem(dish) {
      if (!dish || !dish.id) return;
      const existing = state.items.find((it) => it.id === dish.id);
      if (existing) {
        existing.qty += 1;
      } else {
        state.items.push({ id: dish.id, name: dish.name, price: dish.price, qty: 1 });
      }
      notify();
    },
    setPromo(code) {
      state.promoCode = code || null;
      notify();
    },
    clear() {
      state.items = [];
      state.promoCode = null;
      notify();
    },
    getSnapshot,
    destroy() {
      if (container) container.removeEventListener('click', handleClick);
    },
  };
}
