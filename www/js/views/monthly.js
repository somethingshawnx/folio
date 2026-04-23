/* ─── Monthly View ─── */
(function() {
  'use strict';

  const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  async function render(container, date, onDayClick, onEventClick) {
    const year  = date.getFullYear();
    const month = date.getMonth();
    const today = new Date().toISOString().split('T')[0];

    // Range: first visible day → last visible day (full 6-week grid)
    const firstOfMonth = new Date(year, month, 1);
    const startOffset  = firstOfMonth.getDay(); // 0=Sun
    const gridStart    = new Date(year, month, 1 - startOffset);
    const gridEnd      = new Date(year, month, 1 - startOffset + 41);
    const startStr     = gridStart.toISOString().split('T')[0];
    const endStr       = gridEnd.toISOString().split('T')[0];

    // Fetch events for visible range
    const events = await FolioEvents.getEventsForRange(startStr, endStr);

    // Group events by date
    const byDate = {};
    events.forEach(e => {
      const ds = e._occDate;
      if (!byDate[ds]) byDate[ds] = [];
      byDate[ds].push(e);
    });

    // Build HTML
    const html = ['<div class="month-view view-enter">'];

    // Day-name headers
    html.push('<div class="month-day-names">');
    DAY_NAMES.forEach(d => html.push(`<div class="day-name">${d}</div>`));
    html.push('</div>');

    // Grid cells
    html.push('<div class="month-grid" id="month-grid">');
    for (let i = 0; i < 42; i++) {
      const cellDate    = new Date(year, month, 1 - startOffset + i);
      const cellStr     = cellDate.toISOString().split('T')[0];
      const isThisMonth = cellDate.getMonth() === month;
      const isToday     = cellStr === today;
      const dayEvts     = byDate[cellStr] || [];
      const maxShow     = 3;

      let cls = 'month-cell';
      if (!isThisMonth) cls += ' other-month';
      if (isToday)      cls += ' today';

      html.push(`<div class="${cls}" data-date="${cellStr}" id="mc-${cellStr}">`);
      html.push(`<span class="day-num">${cellDate.getDate()}</span>`);

      dayEvts.slice(0, maxShow).forEach(ev => {
        const c = FolioEvents.COLORS[ev.color] || FolioEvents.COLORS.rose;
        const label = ev.allDay ? ev.title : (FolioEvents.formatTime(ev.startTime) + ' ' + ev.title);
        html.push(`<div class="event-pill" data-event-id="${ev.id}" data-occ-date="${cellStr}"
          style="background:${c.bg};color:${c.text}" title="${ev.title}">${label}</div>`);
      });

      if (dayEvts.length > maxShow) {
        html.push(`<div class="more-events">+${dayEvts.length - maxShow} more</div>`);
      }

      html.push('</div>'); // .month-cell
    }
    html.push('</div>'); // .month-grid
    html.push('</div>'); // .month-view

    container.innerHTML = html.join('');

    // Attach click handlers
    container.querySelectorAll('.month-cell').forEach(cell => {
      cell.addEventListener('click', (e) => {
        const pill = e.target.closest('.event-pill');
        if (pill) {
          e.stopPropagation();
          onEventClick(pill.dataset.eventId, pill.dataset.occDate, e);
        } else {
          onDayClick(cell.dataset.date);
        }
      });
    });
  }

  window.FolioMonthly = { render };
})();
