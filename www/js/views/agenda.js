/* ─── Agenda View ─── */
(function() {
  'use strict';

  async function render(container, date, onEventClick) {
    const today  = new Date().toISOString().split('T')[0];

    // Show next 60 days
    const start  = new Date(date);
    start.setHours(0,0,0,0);
    const end    = new Date(start);
    end.setDate(start.getDate() + 59);

    const startStr = start.toISOString().split('T')[0];
    const endStr   = end.toISOString().split('T')[0];

    const events = await FolioEvents.getEventsForRange(startStr, endStr);

    // Sort by date, then time
    events.sort((a, b) => {
      const ds = a._occDate.localeCompare(b._occDate);
      if (ds !== 0) return ds;
      return (a.startTime || '').localeCompare(b.startTime || '');
    });

    // Group by date
    const groups = {};
    const order  = [];
    events.forEach(e => {
      const ds = e._occDate;
      if (!groups[ds]) { groups[ds] = []; order.push(ds); }
      groups[ds].push(e);
    });

    if (order.length === 0) {
      container.innerHTML = `<div class="agenda-view view-enter">
        <div class="agenda-no-events">
          <div style="font-size:3rem;margin-bottom:12px">🌿</div>
          <div>No upcoming events — your pages are blank</div>
          <div style="font-size:.8rem;margin-top:8px;color:var(--ink-faint)">Tap + to add your first entry</div>
        </div>
      </div>`;
      return;
    }

    const html = ['<div class="agenda-view view-enter">'];

    order.forEach(ds => {
      const d        = new Date(ds + 'T12:00:00');
      const isToday  = ds === today;
      const isFuture = ds > today;
      const label    = isToday
        ? 'Today'
        : d.toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' });

      html.push(`<div class="agenda-date-group">`);
      html.push(`<div class="agenda-date-label ${isToday ? 'is-today' : ''}">${label}</div>`);

      groups[ds].forEach(ev => {
        const c        = FolioEvents.COLORS[ev.color] || FolioEvents.COLORS.rose;
        const timeStr  = ev.allDay
          ? 'All day'
          : `${FolioEvents.formatTime(ev.startTime)} – ${FolioEvents.formatTime(ev.endTime)}`;
        const rlabel   = FolioEvents.repeatLabel(ev.repeat);

        html.push(`<div class="agenda-event-card" data-event-id="${ev.id}" data-occ-date="${ds}"
          style="border-left-color:${c.border}">
          <div class="agenda-event-time">${timeStr}</div>
          <div class="agenda-event-info">
            <div class="agenda-event-title">${ev.title}</div>
            ${ev.description ? `<div class="agenda-event-desc">${ev.description}</div>` : ''}
            ${rlabel ? `<div class="agenda-event-repeat">${rlabel}</div>` : ''}
          </div>
          <div style="width:10px;height:10px;border-radius:50%;background:${c.bg};border:2px solid ${c.border};flex-shrink:0;margin-top:2px"></div>
        </div>`);
      });

      html.push('</div>');
    });

    html.push('</div>');
    container.innerHTML = html.join('');

    container.querySelectorAll('.agenda-event-card').forEach(card => {
      card.addEventListener('click', e => {
        e.stopPropagation();
        onEventClick(card.dataset.eventId, card.dataset.occDate, e);
      });
    });
  }

  window.FolioAgenda = { render };
})();
