const TIME_LABELS = {
  morning: 'Morning (9:00 AM – 12:00 PM)',
  afternoon: 'Afternoon (12:00 PM – 4:00 PM)',
  evening: 'Evening (4:00 PM – 8:00 PM)',
  night: 'Night (8:00 PM – 10:30 PM)',
};

function getTodayISO() {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Renders the Urban Café reservation form with validation, confirmation view,
 * and synchronization with the reservation selection tray.
 */
export function createReservationForm(container, { getTraySnapshot, onResetTray } = {}) {
  if (!container) return { syncTrayNote: () => {}, destroy: () => {} };

  const minDate = getTodayISO();

  container.innerHTML = `
    <div class="uc-form-card">
      <div class="uc-form-wrap" data-form-wrap>
        <h3 class="uc-form-title">Book a Table</h3>
        <p class="uc-form-subtitle">Fill this simple form to reserve your table. We will confirm shortly.</p>

        <form class="uc-booking-form" id="reservationForm" novalidate>
          <div class="uc-form-row">
            <div class="uc-form-group">
              <label for="fullName">Your Name *</label>
              <input type="text" id="fullName" name="fullName" placeholder="e.g. Harshit Raj" required />
            </div>
            <div class="uc-form-group">
              <label for="phone">Phone Number *</label>
              <input type="tel" id="phone" name="phone" placeholder="e.g. 9876543210" required />
            </div>
          </div>

          <div class="uc-form-row">
            <div class="uc-form-group">
              <label for="email">Email *</label>
              <input type="email" id="email" name="email" placeholder="e.g. harshit@gmail.com" required />
            </div>
            <div class="uc-form-group">
              <label for="guests">Number of Guests *</label>
              <select id="guests" name="guests" required>
                <option value="" disabled selected>Select Guests</option>
                <option value="1">1 Person</option>
                <option value="2">2 Persons</option>
                <option value="3-4">3 – 4 Persons</option>
                <option value="5+">5+ Persons</option>
              </select>
            </div>
          </div>

          <div class="uc-form-row">
            <div class="uc-form-group">
              <label for="resDate">Date *</label>
              <input type="date" id="resDate" name="resDate" min="${minDate}" required />
            </div>
            <div class="uc-form-group">
              <label for="resTime">Time Slot *</label>
              <select id="resTime" name="resTime" required>
                <option value="" disabled selected>Select Time</option>
                <option value="morning">Morning (9:00 AM – 12:00 PM)</option>
                <option value="afternoon">Afternoon (12:00 PM – 4:00 PM)</option>
                <option value="evening">Evening (4:00 PM – 8:00 PM)</option>
                <option value="night">Night (8:00 PM – 10:30 PM)</option>
              </select>
            </div>
          </div>

          <div class="uc-form-group">
            <label for="specialRequests">Special Request (Optional)</label>
            <textarea id="specialRequests" name="specialRequests" rows="3" placeholder="e.g. Need table near charging point, corner table..."></textarea>
          </div>

          <p class="uc-form-error" data-form-error role="alert" hidden></p>
          <button type="submit" class="uc-btn-submit">Submit Reservation</button>
        </form>
      </div>

      <div class="uc-booking-confirmation" id="booking-confirmation" data-form-conf data-form-confirmation hidden aria-live="polite">
        <div class="uc-conf-icon" aria-hidden="true">🎉</div>
        <h3>Table Reserved Successfully!</h3>
        <p class="uc-conf-intro">Thank you, <strong data-conf-name></strong>! We have received your booking request.</p>
        <dl class="uc-conf-details">
          <div><dt>Phone</dt><dd data-conf-phone></dd></div>
          <div><dt>Guests</dt><dd data-conf-guests></dd></div>
          <div><dt>Date</dt><dd data-conf-date></dd></div>
          <div><dt>Time</dt><dd data-conf-time></dd></div>
          <div data-conf-notes-row hidden><dt>Notes</dt><dd data-conf-notes></dd></div>
        </dl>
        <button type="button" class="uc-btn-reset" data-form-reset>Book Another Table</button>
      </div>
    </div>
  `;

  const form = container.querySelector('#reservationForm');
  const formWrap = container.querySelector('[data-form-wrap]');
  const confWrap = container.querySelector('[data-form-conf]');
  const errorEl = container.querySelector('[data-form-error]');
  const notesInput = container.querySelector('#specialRequests');
  const resetBtn = container.querySelector('[data-form-reset]');

  const handleSubmit = (e) => {
    e.preventDefault();
    const fullName = container.querySelector('#fullName').value.trim();
    const phone = container.querySelector('#phone').value.trim();
    const email = container.querySelector('#email').value.trim();
    const guests = container.querySelector('#guests').value;
    const resDate = container.querySelector('#resDate').value;
    const resTime = container.querySelector('#resTime').value;
    const notes = notesInput.value.trim();

    if (!fullName || !phone || !email || !guests || !resDate || !resTime) {
      errorEl.textContent = 'Please fill out all required fields before submitting.';
      errorEl.hidden = false;
      return;
    }

    errorEl.hidden = true;
    container.querySelector('[data-conf-name]').textContent = fullName;
    container.querySelector('[data-conf-phone]').textContent = phone;
    container.querySelector('[data-conf-guests]').textContent =
      guests + (guests === '1' ? ' Person' : ' Persons');
    container.querySelector('[data-conf-date]').textContent = resDate;
    container.querySelector('[data-conf-time]').textContent = TIME_LABELS[resTime] || resTime;

    const notesRow = container.querySelector('[data-conf-notes-row]');
    if (notes) {
      container.querySelector('[data-conf-notes]').textContent = notes;
      notesRow.hidden = false;
    } else {
      notesRow.hidden = true;
    }

    formWrap.hidden = true;
    confWrap.hidden = false;
  };

  const handleReset = () => {
    form.reset();
    errorEl.hidden = true;
    confWrap.hidden = true;
    formWrap.hidden = false;
    if (typeof onResetTray === 'function') onResetTray();
  };

  form.addEventListener('submit', handleSubmit);
  resetBtn.addEventListener('click', handleReset);

  return {
    syncTrayNote() {
      if (typeof getTraySnapshot !== 'function') return;
      const snap = getTraySnapshot();
      const parts = [];
      if (snap.items.length > 0) {
        parts.push(
          'Pre-order: ' + snap.items.map((it) => `${it.name} x${it.qty}`).join(', ')
        );
      }
      if (snap.promoCode) {
        parts.push(`Applied Promo Code: ${snap.promoCode} (Special Combo Offer)`);
      }
      notesInput.value = parts.join(' | ');
    },
    destroy() {
      form.removeEventListener('submit', handleSubmit);
      resetBtn.removeEventListener('click', handleReset);
    },
  };
}
