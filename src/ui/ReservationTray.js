/**
 * Live reservation selection tray: tracks selected dishes, quantities,
 * promo code, subtotal, and notifies listeners on change.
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
    const subtotal = state.items.reduce((sum, it) => sum + it.price * it.qty, 0);
    return {
      items: state.items.map((it) => ({ ...it })),
      promoCode: state.promoCode,
      count,
      subtotal,
    };
  };

  const render = () => {
    if (!container) return;
    const { items, promoCode, count, subtotal } = getSnapshot();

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
           <span>Promo: <strong>${promoCode}</strong></span>
           <button type="button" class="uc-tray-remove" data-tray-clear-promo aria-label="Remove promo code">×</button>
         </div>`
      : '';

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
          <strong>₹${subtotal}</strong>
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
