/* ─── Weekly View ─── */
(function() {
  'use strict';

  const SHORT_DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const HOURS = Array.from({ length: 24 }, (_, i) => i);

  function getWeekStart(date) {
    const d = new Date(date);
    d.setDate(d.getDate() - d.getDay());
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function timeToMinutes(t) {
    const [h, m] = (t || '00:00').split(':').map(Number);
    return h * 60 + m;
  }

  async function render(container, date, onSlotClick, onEventClick) {
    const today     = new Date().toISOString().split('T')[0];
    const weekStart = getWeekStart(date);
    const days      = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      days.push(d);
    }
    const startStr = days[0].toISOString().split('T')[0];
    const endStr   = days[6].toISOString().split('T')[0];
    const allEvts  = await FolioEvents.getEventsForRange(startStr, endStr);

    // Group by day
    const byDay = {};
    days.forEach(d => { byDay[d.toISOString().split('T')[0]] = []; });
    allEvts.forEach(e => {
      const ds = e._occDate;
      if (byDay[ds]) byDay[ds].push(e);
    });

    const html = ['<div class="week-view view-enter">'];

    // Header row
    html.push('<div class="week-header-row">');
    html.push('<div class="week-time-gutter"></div>');
    days.forEach(d => {
      const ds      = d.toISOString().split('T')[0];
      const isTdy   = ds === today;
      const colCls  = isTdy ? 'week-day-col-header is-today' : 'week-day-col-header';
      html.push(`<div class="${colCls}" data-date="${ds}">
        <span class="week-day-num">${d.getDate()}</span>
        <span style="font-size:.65rem;letter-spacing:.06em;text-transform:uppercase">${SHORT_DAYS[d.getDay()]}</span>
      </div>`);
    });
    html.push('</div>');

    // Scrollable body
    html.push('<div class="week-body" id="week-body">');

    // Hour labels column
    html.push('<div class="week-hour-labels">');
    HOURS.forEach(h => {
      const label = h === 0 ? '' : (h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h-12} PM`);
      html.push(`<div class="hour-label">${label}</div>`);
    });
    html.push('</div>');

    // Day columns
    days.forEach(d => {
      const ds = d.toISOString().split('T')[0];
      html.push(`<div class="week-day-column" data-date="${ds}">`);

      // Hour slots (for click-to-create)
      HOURS.forEach(h => {
        html.push(`<div class="week-hour-slot" data-date="${ds}" data-hour="${h}"></div>`);
      });

      // Event blocks (positioned absolutely)
      byDay[ds].filter(e => !e.allDay).forEach(ev => {
        const startMin = timeToMinutes(ev.startTime);
        const endMin   = timeToMinutes(ev.endTime   || ev.startTime);
        const dur      = Math.max(endMin - startMin, 30);
        const top      = (startMin / 60) * 52; // 52px/hour
        const height   = Math.max((dur  / 60) * 52, 24);
        const c        = FolioEvents.COLORS[ev.color] || FolioEvents.COLORS.rose;
        html.push(`<div class="week-event-block" data-event-id="${ev.id}" data-occ-date="${ds}"
          style="top:${top}px;height:${height}px;background:${c.bg};color:${c.text};border-left:3px solid ${c.border}">
          <div style="font-weight:600;font-size:.67rem;line-height:1.3">${ev.title}</div>
          <div style="font-size:.6rem;opacity:.75">${FolioEvents.formatTime(ev.startTime)}</div>
        </div>`);
      });

      html.push('</div>');
    });

    html.push('</div>'); // .week-body
    html.push('</div>'); // .week-view

    container.innerHTML = html.join('');

    // Scroll to 8am by default
    const body = container.querySelector('#week-body');
    if (body) body.scrollTop = 8 * 52;

    // Attach handlers
    container.querySelectorAll('.week-hour-slot').forEach(slot => {
      slot.addEventListener('click', () => {
        onSlotClick(slot.dataset.date, parseInt(slot.dataset.hour));
      });
    });
    container.querySelectorAll('.week-event-block').forEach(blk => {
      blk.addEventListener('click', e => {
        e.stopPropagation();
        onEventClick(blk.dataset.eventId, blk.dataset.occDate, e);
      });
    });
  }

  window.FolioWeekly = { render, getWeekStart };
})();
