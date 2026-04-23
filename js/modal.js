/* ─── Folio Modal — event create / edit form ─── */
(function() {
  'use strict';

  let _currentId    = null;
  let _currentColor = 'rose';
  let _onSaved      = null;
  let _onDeleted    = null;

  /* ── Timezone list ── */
  function populateTimezones() {
    const sel = document.getElementById('event-tz');
    if (!sel || sel.options.length > 0) return;
    const zones = [
      'UTC',
      'America/New_York','America/Chicago','America/Denver','America/Los_Angeles',
      'America/Sao_Paulo','Europe/London','Europe/Paris','Europe/Berlin',
      'Europe/Moscow','Africa/Cairo','Asia/Dubai','Asia/Kolkata','Asia/Bangkok',
      'Asia/Shanghai','Asia/Tokyo','Australia/Sydney','Pacific/Auckland',
    ];
    const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    let matched  = false;
    zones.forEach(z => {
      const opt      = document.createElement('option');
      opt.value      = z;
      opt.textContent= z.replace('_',' ');
      if (z === userTz) { opt.selected = true; matched = true; }
      sel.appendChild(opt);
    });
    if (!matched) {
      const opt = document.createElement('option');
      opt.value = userTz; opt.textContent = userTz; opt.selected = true;
      sel.insertBefore(opt, sel.firstChild);
    }
  }

  /* ── Open ── */
  function open(opts = {}) {
    /*
      opts: {
        eventId?  string         → edit mode
        date?     'YYYY-MM-DD'   → pre-fill start date
        hour?     number         → pre-fill start hour
        onSaved?  fn
        onDeleted?fn
      }
    */
    _onSaved   = opts.onSaved   || null;
    _onDeleted = opts.onDeleted || null;
    const overlay = document.getElementById('event-modal-overlay');
    const form    = document.getElementById('event-form');
    const title   = document.getElementById('event-modal-title');

    populateTimezones();
    form.reset();

    if (opts.eventId) {
      _currentId = opts.eventId;
      title.textContent = 'Edit Event';
      document.getElementById('btn-delete-event').classList.remove('hidden');
      _loadEvent(opts.eventId);
    } else {
      _currentId = null;
      title.textContent = 'New Event';
      document.getElementById('btn-delete-event').classList.add('hidden');

      const startDate = opts.date || new Date().toISOString().split('T')[0];
      const startHour = opts.hour != null ? opts.hour : 9;
      document.getElementById('event-start-date').value = startDate;
      document.getElementById('event-start-time').value = `${String(startHour).padStart(2,'0')}:00`;
      document.getElementById('event-end-date').value   = startDate;
      document.getElementById('event-end-time').value   = `${String(startHour+1).padStart(2,'0')}:00`;
      _setColor('rose');
    }

    overlay.classList.remove('hidden');
    requestAnimationFrame(() => {
      document.getElementById('event-title').focus();
    });
  }

  async function _loadEvent(id) {
    const ev = await FolioDb.get('events', id);
    if (!ev) return;
    document.getElementById('event-title').value       = ev.title;
    document.getElementById('event-desc').value        = ev.description || '';
    document.getElementById('event-allday').checked    = ev.allDay;
    document.getElementById('event-start-date').value  = ev.startDate;
    document.getElementById('event-start-time').value  = ev.startTime || '';
    document.getElementById('event-end-date').value    = ev.endDate   || ev.startDate;
    document.getElementById('event-end-time').value    = ev.endTime   || '';
    document.getElementById('event-repeat').value      = ev.repeat    || 'none';
    document.getElementById('event-reminder').value    = ev.reminder  || 'none';
    document.getElementById('event-id').value          = ev.id;
    const tz = document.getElementById('event-tz');
    if (ev.timezone) {
      for (let o of tz.options) { if (o.value === ev.timezone) { o.selected = true; break; } }
    }
    _setColor(ev.color || 'rose');
    _toggleAllDay(ev.allDay);
  }

  function _setColor(color) {
    _currentColor = color;
    document.querySelectorAll('#event-color-strip .color-dot').forEach(d => {
      d.classList.toggle('active', d.dataset.color === color);
    });
  }

  function _toggleAllDay(allDay) {
    const dtField = document.getElementById('field-datetime');
    const st      = document.getElementById('event-start-time');
    const et      = document.getElementById('event-end-time');
    if (allDay) {
      st.style.display = 'none';
      et.style.display = 'none';
    } else {
      st.style.display = '';
      et.style.display = '';
    }
  }

  function close() {
    document.getElementById('event-modal-overlay').classList.add('hidden');
    _currentId = null;
  }

  /* ── Save ── */
  async function _save() {
    const title = document.getElementById('event-title').value.trim();
    if (!title) {
      document.getElementById('event-title').focus();
      document.getElementById('event-title').style.borderBottomColor = 'var(--rose)';
      FolioApp.toast('Please add a title 📝', 'error');
      return;
    }

    const data = {
      title,
      description: document.getElementById('event-desc').value.trim(),
      color:       _currentColor,
      allDay:      document.getElementById('event-allday').checked,
      startDate:   document.getElementById('event-start-date').value,
      startTime:   document.getElementById('event-start-time').value,
      endDate:     document.getElementById('event-end-date').value,
      endTime:     document.getElementById('event-end-time').value,
      repeat:      document.getElementById('event-repeat').value,
      reminder:    document.getElementById('event-reminder').value,
      timezone:    document.getElementById('event-tz').value,
    };

    if (!data.startDate) {
      FolioApp.toast('Please pick a start date', 'error');
      return;
    }
    if (!data.endDate) data.endDate = data.startDate;

    let ev;
    if (_currentId) {
      ev = await FolioEvents.updateEvent(_currentId, data);
      FolioApp.toast('Event updated ✓', 'success');
    } else {
      ev = await FolioEvents.createEvent(data);
      FolioApp.toast('Event created ✨', 'success');
    }

    close();
    if (_onSaved) _onSaved(ev);
  }

  /* ── Delete ── */
  async function _delete() {
    if (!_currentId) return;
    // Immediate deletion
    try {
      await FolioEvents.deleteEvent(_currentId);
      FolioNotifications.cancelReminders(_currentId);
      FolioApp.toast('Event deleted', '');
      close();
      if (_onDeleted) _onDeleted(_currentId);
    } catch(err) {
      FolioApp.toast('Modal err: ' + err.message, 'error');
    }
  }

  /* ── Duplicate ── */
  async function _duplicate() {
    if (!_currentId) return;
    const copy = await FolioEvents.duplicateEvent(_currentId);
    FolioApp.toast('Event duplicated 📋', 'success');
    close();
    if (_onSaved) _onSaved(copy);
  }

  /* ── Wire up DOM ── */
  function init() {
    // Color strip
    document.querySelectorAll('#event-color-strip .color-dot').forEach(dot => {
      dot.addEventListener('click', () => _setColor(dot.dataset.color));
    });

    // All-day toggle
    document.getElementById('event-allday').addEventListener('change', function() {
      _toggleAllDay(this.checked);
    });

    // Start date auto-fill end date
    document.getElementById('event-start-date').addEventListener('change', function() {
      const ed = document.getElementById('event-end-date');
      if (!ed.value || ed.value < this.value) ed.value = this.value;
    });

    // Form submit
    document.getElementById('event-form').addEventListener('submit', e => {
      e.preventDefault();
      _save();
    });

    // Buttons
    document.getElementById('btn-save-event').addEventListener('click',      () => _save());
    document.getElementById('btn-cancel-event').addEventListener('click',    () => close());
    document.getElementById('event-modal-close').addEventListener('click',   () => close());
    document.getElementById('btn-delete-event').addEventListener('click',    () => _delete());
    document.getElementById('btn-duplicate-event').addEventListener('click', () => _duplicate());

    // Close on overlay click
    document.getElementById('event-modal-overlay').addEventListener('click', e => {
      if (e.target === e.currentTarget) close();
    });

    // Event popup edit button
    document.getElementById('popup-edit').addEventListener('click', (e) => {
      e.stopPropagation();
      const id = document.getElementById('event-popup').dataset.eventId;
      if (id) {
        FolioApp.hidePopup();
        open({ eventId: id, onSaved: FolioApp.refreshCurrentView, onDeleted: FolioApp.refreshCurrentView });
      }
    });
    document.getElementById('popup-delete').addEventListener('click', async (e) => {
      e.stopPropagation(); // prevent _closePopupOutside from firing
      const popup = document.getElementById('event-popup');
      const id = popup.dataset.eventId; // capture BEFORE hidePopup clears it
      if (!id) return;
      // Immediate deletion
      try {
        FolioApp.hidePopup();
        await FolioEvents.deleteEvent(id);
        FolioNotifications.cancelReminders(id);
        FolioApp.toast('Event deleted ✓', 'success');
        // Force full hard reload to guarantee UI refresh regardless of state
        setTimeout(() => window.location.reload(), 400);
      } catch(err) {
        FolioApp.toast('Error deleting: ' + err.message, 'error');
      }
    });
  }

  window.FolioModal = { open, close, init };
})();
