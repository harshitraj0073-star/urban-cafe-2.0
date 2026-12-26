/**
 * Interactive Two-Page Stationery Overlay on Open 3D Booklet (Blender frames 666–708).
 * Uses a 4-point CSS matrix3d() homography solver calibrated to the exact cream
 * paper corners measured from frame_0680.png (1280×720), mapped relative to the
 * cover-scaled canvas draw rectangle so it stays pixel-locked on any viewport.
 */

// Exact normalized (x, y) corners of the two cream pages in frame_0680.png (1280×720)
// Inset slightly (3.5%) so ink & buttons never touch the spine or dark leather border.
const LEFT_PAGE_NORM = [
  [0.14453, 0.17083], // TL
  [0.44531, 0.22500], // TR (spine)
  [0.45312, 0.80417], // BR (spine)
  [0.05937, 0.76528], // BL
];

const RIGHT_PAGE_NORM = [
  [0.47500, 0.23611], // TL (spine)
  [0.76250, 0.22083], // TR
  [0.86094, 0.79028], // BR
  [0.48984, 0.81806], // BL (spine)
];

const PAGE_PLANE_W = 420;
const PAGE_PLANE_H = 490;

function insetQuad(quad, inset = 0.04) {
  const [tl, tr, br, bl] = quad;
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const topL = lerp(tl, tr, inset);
  const topR = lerp(tr, tl, inset);
  const botL = lerp(bl, br, inset);
  const botR = lerp(br, bl, inset);
  return [
    lerp(topL, botL, inset),
    lerp(topR, botR, inset),
    lerp(botR, topR, inset),
    lerp(botL, topL, inset),
  ];
}

function solveGaussian(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[maxRow][col])) maxRow = r;
    }
    [M[col], M[maxRow]] = [M[maxRow], M[col]];
    const pivot = M[col][col];
    if (Math.abs(pivot) < 1e-12) return null;
    for (let j = col; j <= n; j++) M[col][j] /= pivot;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r][col];
      for (let j = col; j <= n; j++) M[r][j] -= f * M[col][j];
    }
  }
  return M.map((row) => row[n]);
}

function computeMatrix3d(w, h, dst) {
  const src = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  const A = [];
  const b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  const hVec = solveGaussian(A, b);
  if (!hVec) return 'none';
  const [h11, h12, h13, h21, h22, h23, h31, h32] = hVec;
  // Column-major 4x4 CSS matrix3d
  const m = [
    h11, h21, 0, h31,
    h12, h22, 0, h32,
    0,   0,   1, 0,
    h13, h23, 0, 1,
  ];
  return `matrix3d(${m.map((v) => Number(v.toFixed(7))).join(',')})`;
}

export function createBookletOverlay(container, { trayApi, onConfirm } = {}) {
  if (!container) {
    return {
      setVisible: () => {},
      updateLayout: () => {},
      syncFromTray: () => {},
      syncField: () => {},
      destroy: () => {},
    };
  }

  container.innerHTML = `
    <div class="uc-booklet-spread" role="region" aria-label="Interactive Reservation Booklet">
      <!-- Left Open Page: Your Order & Visit -->
      <div class="uc-booklet-page uc-booklet-page--left">
        <div class="uc-ink-header">
          <span class="uc-ink-eyebrow">Urban Café · Koregaon Park</span>
          <h2 class="uc-ink-title">Your Order &amp; Visit</h2>
        </div>
        <div class="uc-ink-order-list" data-booklet-orders></div>
        <div class="uc-ink-footer">
          <div class="uc-ink-subtotal">
            <span>Subtotal</span>
            <strong data-booklet-subtotal>₹0</strong>
          </div>
          <button type="button" class="uc-ink-promo-btn" data-booklet-promo="URBANBRUNCH">
            Apply URBANBRUNCH (₹399 Combo)
          </button>
        </div>
      </div>

      <!-- Right Open Page: Reserve Your Table -->
      <div class="uc-booklet-page uc-booklet-page--right">
        <div class="uc-ink-header">
          <span class="uc-ink-eyebrow">Table Reservation</span>
          <h2 class="uc-ink-title">Reserve Your Table</h2>
        </div>

        <form class="uc-ink-form" data-booklet-form novalidate>
          <div class="uc-ink-row">
            <label class="uc-ink-field">
              <span>Name *</span>
              <input type="text" data-sync-field="fullName" placeholder="Harshit Raj" required />
            </label>
            <label class="uc-ink-field">
              <span>Phone *</span>
              <input type="tel" data-sync-field="phone" placeholder="9876543210" required />
            </label>
          </div>
          <div class="uc-ink-row">
            <label class="uc-ink-field">
              <span>Email *</span>
              <input type="email" data-sync-field="email" placeholder="harshit@gmail.com" required />
            </label>
            <label class="uc-ink-field">
              <span>Guests *</span>
              <select data-sync-field="guests" required>
                <option value="" disabled selected>Guests</option>
                <option value="1">1 Person</option>
                <option value="2">2 Persons</option>
                <option value="3-4">3 – 4 Persons</option>
                <option value="5+">5+ Persons</option>
              </select>
            </label>
          </div>
          <div class="uc-ink-row">
            <label class="uc-ink-field">
              <span>Date *</span>
              <input type="date" data-sync-field="resDate" required />
            </label>
            <label class="uc-ink-field">
              <span>Time Slot *</span>
              <select data-sync-field="resTime" required>
                <option value="" disabled selected>Time</option>
                <option value="morning">Morning (9 AM–12 PM)</option>
                <option value="afternoon">Afternoon (12–4 PM)</option>
                <option value="evening">Evening (4–8 PM)</option>
                <option value="night">Night (8–10:30 PM)</option>
              </select>
            </label>
          </div>
          <label class="uc-ink-field">
            <span>Special Request</span>
            <input type="text" data-sync-field="specialRequests" placeholder="Corner table, charging point..." />
          </label>
          <p class="uc-ink-error" data-booklet-error hidden></p>
          <button type="submit" class="uc-ink-submit">Confirm Reservation</button>
        </form>

        <div class="uc-ink-stamp" data-booklet-stamp hidden aria-live="polite">
          <div class="uc-ink-stamp-box">
            <span class="uc-ink-stamp-badge">CONFIRMED</span>
            <strong data-stamp-ref>Table Reserved · Ref #UC-1042</strong>
            <p data-stamp-summary></p>
          </div>
          <button type="button" class="uc-ink-reset" data-booklet-reset>Edit Reservation</button>
        </div>
      </div>
    </div>
  `;

  const ordersEl = container.querySelector('[data-booklet-orders]');
  const subtotalEl = container.querySelector('[data-booklet-subtotal]');
  const formEl = container.querySelector('[data-booklet-form]');
  const errorEl = container.querySelector('[data-booklet-error]');
  const stampEl = container.querySelector('[data-booklet-stamp]');
  const stampRefEl = container.querySelector('[data-stamp-ref]');
  const stampSummaryEl = container.querySelector('[data-stamp-summary]');
  const resetBtn = container.querySelector('[data-booklet-reset]');

  const syncFromTray = (snap) => {
    if (!snap) return;
    if (snap.items.length === 0 && snap.hasComboCode) {
      subtotalEl.textContent = 'Pick combo items';
      subtotalEl.style.opacity = '0.85';
      ordersEl.innerHTML = `<p class="uc-ink-empty">${snap.comboHint || 'Add combo dishes for ₹399 URBANBRUNCH.'}</p>`;
      return;
    }
    subtotalEl.textContent = snap.items.length === 0 ? '₹0' : `₹${snap.subtotal}`;
    subtotalEl.style.opacity = snap.items.length === 0 ? '0.55' : '1';
    if (snap.items.length === 0 && !snap.promoCode) {
      ordersEl.innerHTML = `<p class="uc-ink-empty">Scroll to the menu or tap + Add to pre-order.</p>`;
      return;
    }

    const listHtml = snap.items
      .map(
        (it) => `
        <div class="uc-ink-order-row">
          <span class="uc-ink-order-name">${it.name}</span>
          <div class="uc-ink-order-actions">
            <button type="button" data-bk-dec="${it.id}" aria-label="Decrease ${it.name}">−</button>
            <span>${it.qty}</span>
            <button type="button" data-bk-inc="${it.id}" aria-label="Increase ${it.name}">+</button>
            <span class="uc-ink-order-price">₹${it.price * it.qty}</span>
            <button type="button" data-bk-rem="${it.id}" aria-label="Remove ${it.name}">×</button>
          </div>
        </div>
      `
      )
      .join('');

    const promoHtml = snap.promoCode
      ? `<div class="uc-ink-promo-tag">${
          snap.comboEligible
            ? `<strong>${snap.promoCode}</strong> applied (−₹${snap.comboDiscount})`
            : snap.comboHint
            ? `<strong>${snap.promoCode}</strong>: ${snap.comboHint}`
            : `Promo applied: <strong>${snap.promoCode}</strong>`
        }</div>`
      : '';

    ordersEl.innerHTML = `${listHtml}${promoHtml}`;
  };

  const handleClick = (e) => {
    const inc = e.target.closest('[data-bk-inc]');
    if (inc && trayApi) {
      const id = inc.getAttribute('data-bk-inc');
      const snap = trayApi.getSnapshot();
      const item = snap.items.find((it) => it.id === id);
      if (item) trayApi.addItem(item);
      return;
    }
    const dec = e.target.closest('[data-bk-dec]');
    if (dec && trayApi) {
      const id = dec.getAttribute('data-bk-dec');
      const target = document.querySelector(`[data-tray-dec="${id}"]`);
      if (target) target.click();
      return;
    }
    const rem = e.target.closest('[data-bk-rem]');
    if (rem && trayApi) {
      const id = rem.getAttribute('data-bk-rem');
      const target = document.querySelector(`[data-tray-remove="${id}"]`);
      if (target) target.click();
      return;
    }
    const promo = e.target.closest('[data-booklet-promo]');
    if (promo && trayApi) {
      trayApi.setPromo(promo.getAttribute('data-booklet-promo'));
    }
  };

  const handleInput = (e) => {
    const field = e.target.getAttribute('data-sync-field');
    if (!field) return;
    const mirror = document.getElementById(field);
    if (mirror && mirror.value !== e.target.value) {
      mirror.value = e.target.value;
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const getVal = (name) =>
      container.querySelector(`[data-sync-field="${name}"]`)?.value.trim() || '';
    const fullName = getVal('fullName');
    const phone = getVal('phone');
    const email = getVal('email');
    const guests = getVal('guests');
    const resDate = getVal('resDate');
    const resTime = getVal('resTime');

    if (!fullName || !phone || !email || !guests || !resDate || !resTime) {
      errorEl.textContent = 'Please fill all required fields (*).';
      errorEl.hidden = false;
      return;
    }

    errorEl.hidden = true;
    const refCode = `UC-${Math.floor(1000 + Math.random() * 9000)}`;
    stampRefEl.textContent = `Table Reserved · Ref #${refCode}`;
    stampSummaryEl.textContent = `${fullName} · ${guests} guests · ${resDate}`;
    formEl.hidden = true;
    stampEl.hidden = false;
    if (typeof onConfirm === 'function') onConfirm();
  };

  const handleReset = () => {
    stampEl.hidden = true;
    formEl.hidden = false;
  };

  container.addEventListener('click', handleClick);
  container.addEventListener('input', handleInput);
  container.addEventListener('change', handleInput);
  formEl.addEventListener('submit', handleSubmit);
  resetBtn.addEventListener('click', handleReset);

  const leftPageEl = container.querySelector('.uc-booklet-page--left');
  const rightPageEl = container.querySelector('.uc-booklet-page--right');

  const updateLayout = (drawRect) => {
    if (!drawRect || !drawRect.drawW || !drawRect.drawH) return;
    const { offsetX, offsetY, drawW, drawH } = drawRect;
    const mapNorm = (quad) =>
      insetQuad(quad, 0.045).map(([nx, ny]) => [
        offsetX + nx * drawW,
        offsetY + ny * drawH,
      ]);

    if (leftPageEl) {
      leftPageEl.style.width = `${PAGE_PLANE_W}px`;
      leftPageEl.style.height = `${PAGE_PLANE_H}px`;
      leftPageEl.style.transform = computeMatrix3d(
        PAGE_PLANE_W,
        PAGE_PLANE_H,
        mapNorm(LEFT_PAGE_NORM)
      );
    }
    if (rightPageEl) {
      rightPageEl.style.width = `${PAGE_PLANE_W}px`;
      rightPageEl.style.height = `${PAGE_PLANE_H}px`;
      rightPageEl.style.transform = computeMatrix3d(
        PAGE_PLANE_W,
        PAGE_PLANE_H,
        mapNorm(RIGHT_PAGE_NORM)
      );
    }
  };

  return {
    setVisible(visible) {
      container.classList.toggle('is-visible', Boolean(visible));
    },
    updateLayout,
    syncFromTray,
    syncField(name, value) {
      const el = container.querySelector(`[data-sync-field="${name}"]`);
      if (el && el.value !== value) {
        el.value = value;
      }
    },
    destroy() {
      container.removeEventListener('click', handleClick);
      container.removeEventListener('input', handleInput);
      container.removeEventListener('change', handleInput);
      formEl.removeEventListener('submit', handleSubmit);
      resetBtn.removeEventListener('click', handleReset);
    },
  };
}
