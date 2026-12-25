/**
 * Interactive Seating Zone Picker for Chapter 06 · Seating.
 * Persists selected zone and syncs "Preferred seating: <Zone>" into
 * both BookletOverlay and the bottom ReservationForm Special Request field.
 */

const SEATING_ZONES = [
  {
    id: 'window-booth',
    name: 'Window Booth (2–4)',
    desc: 'Bright morning light, street view',
  },
  {
    id: 'power-desk',
    name: 'Power Desk (Solo Work)',
    desc: 'Quiet corner, dedicated plug points',
  },
  {
    id: 'candlelit-corner',
    name: 'Candlelit Corner (Date Night)',
    desc: 'Intimate warm glow, tucked away',
  },
];

const AMENITIES = ['Fast Wi-Fi', 'Plug Points', 'Quiet Zone', 'Live Acoustic Fri–Sun'];

const PEAK_HOURS = [
  { label: '9 AM', status: 'Quiet', level: 34 },
  { label: '1 PM', status: 'Busy', level: 88 },
  { label: '6 PM', status: 'Cozy', level: 62 },
];

export function createSeatingOverlay(container, { onSelectZone } = {}) {
  if (!container) {
    return { setVisible: () => {}, getSelectedZone: () => null, destroy: () => {} };
  }

  let selectedZone = null;

  container.innerHTML = `
    <div class="uc-seating-panel" role="region" aria-label="Choose Your Seating Zone">
      <div class="uc-seating-head">
        <span class="uc-seating-eyebrow">06 · SEATING ZONES</span>
        <h3 class="uc-seating-title">Pick Your Corner</h3>
      </div>

      <div class="uc-seating-zones" role="radiogroup" aria-label="Seating zones">
        ${SEATING_ZONES.map(
          (z) => `
          <button
            type="button"
            class="uc-zone-btn"
            data-zone-id="${z.id}"
            data-zone-name="${z.name}"
            aria-pressed="false"
          >
            <strong class="uc-zone-name">${z.name}</strong>
            <span class="uc-zone-desc">${z.desc}</span>
          </button>
        `
        ).join('')}
      </div>

      <div class="uc-seating-amenities" aria-label="Café amenities">
        ${AMENITIES.map((a) => `<span class="uc-amenity-chip">${a}</span>`).join('')}
      </div>

      <div class="uc-seating-busy" aria-label="Typical peak hours">
        ${PEAK_HOURS.map(
          (p) => `
          <div class="uc-busy-item">
            <div class="uc-busy-bar-track">
              <div class="uc-busy-bar-fill" style="height: ${p.level}%"></div>
            </div>
            <span class="uc-busy-label">${p.label}</span>
            <span class="uc-busy-status">${p.status}</span>
          </div>
        `
        ).join('')}
      </div>

      <blockquote class="uc-seating-quote">
        “Best Spanish latte and quiet work corner in Koregaon Park.”
        <footer>— Google 4.8★</footer>
      </blockquote>
    </div>
  `;

  const handleClick = (e) => {
    const btn = e.target.closest('[data-zone-id]');
    if (!btn) return;
    const id = btn.getAttribute('data-zone-id');
    const name = btn.getAttribute('data-zone-name');
    selectedZone = { id, name };

    container.querySelectorAll('[data-zone-id]').forEach((el) => {
      const isSelected = el.getAttribute('data-zone-id') === id;
      el.classList.toggle('is-selected', isSelected);
      el.setAttribute('aria-pressed', String(isSelected));
    });

    if (typeof onSelectZone === 'function') {
      onSelectZone(selectedZone);
    }
  };

  container.addEventListener('click', handleClick);

  return {
    setVisible(visible) {
      container.classList.toggle('is-visible', Boolean(visible));
    },
    getSelectedZone() {
      return selectedZone;
    },
    destroy() {
      container.removeEventListener('click', handleClick);
    },
  };
}
