/* ─── Daily View ─── */
(function() {
  'use strict';

  const HOURS = Array.from({ length: 24 }, (_, i) => i);

  function timeToMinutes(t) {
    const [h, m] = (t || '00:00').split(':').map(Number);
    return h * 60 + m;
  }

  async function render(container, date, onSlotClick, onEventClick) {
    const dateStr   = date.toISOString().split('T')[0];
    const today     = new Date().toISOString().split('T')[0];
    const isToday   = dateStr === today;
    const events    = await FolioEvents.getEventsForDate(dateStr);
    const allDay    = events.filter(e =>  e.allDay);
    const timed     = events.filter(e => !e.allDay);

    const dayLabel     = date.toLocaleDateString('en-US', { day:'numeric', month:'long', year:'numeric' });
    const weekdayLabel = date.toLocaleDateString('en-US', { weekday:'long' });

    // Calculate now marker
    const nowPct = isToday
      ? (() => {
          const n = new Date();
          return ((n.getHours() * 60 + n.getMinutes()) / 1440) * 100;
        })()
      : -1;

    const html = ['<div class="daily-view view-enter">'];

    // Day title
    html.push(`<div class="daily-header">
      <div class="daily-weekday">${weekdayLabel}</div>
      <div class="daily-date-label">${dayLabel}</div>
    </div>`);

    // All-day events strip
    if (allDay.length > 0) {
      html.push('<div class="daily-allday-strip">');
      allDay.forEach(ev => {
        const c = FolioEvents.COLORS[ev.color] || FolioEvents.COLORS.rose;
        html.push(`<div class="daily-allday-pill ${ev.color ? 'evt-'+ev.color : ''}"
          data-event-id="${ev.id}" style="background:${c.bg};color:${c.text}">${ev.title}</div>`);
      });
      html.push('</div>');
    }

    // Timeline body
    html.push('<div class="daily-body">');

    // Time labels column
    html.push('<div class="daily-time-col">');
    HOURS.forEach(h => {
      const label = h === 0 ? '' : (h < 12 ? `${h}am` : h === 12 ? '12pm' : `${h-12}pm`);
      html.push(`<div class="daily-hour-label">${label}</div>`);
    });
    html.push('</div>');

    // Events column
    html.push('<div class="daily-events-col" id="daily-events-col">');
    HOURS.forEach(() => html.push('<div class="daily-hour-line"></div>'));

    // Current time line
    if (nowPct >= 0) {
      html.push(`<div class="daily-now-line" style="top:${nowPct}%"><div class="daily-now-dot"></div></div>`);
    }

    // Lay out timed events with simple overlap detection
    const laid = layoutEvents(timed);
    laid.forEach(({ ev, col, totalCols }) => {
      const startMin = timeToMinutes(ev.startTime);
      const endMin   = timeToMinutes(ev.endTime || ev.startTime);
      const dur      = Math.max(endMin - startMin, 30);
      const top      = (startMin / 1440) * 100; // percentage of day
      const height   = Math.max((dur / 1440) * 100, 2);
      const c        = FolioEvents.COLORS[ev.color] || FolioEvents.COLORS.rose;
      const left     = totalCols > 1 ? `${(col / totalCols) * 100}%` : '0%';
      const width    = totalCols > 1 ? `${(1 / totalCols) * 98}%`    : '98%';

      html.push(`<div class="daily-event-block" data-event-id="${ev.id}"
        style="top:${top}%;height:${height}%;left:${left};width:${width};
               background:${c.bg};color:${c.text};border-top:3px solid ${c.border}">
        <div class="daily-event-title">${ev.title}</div>
        <div class="daily-event-time">${FolioEvents.formatTime(ev.startTime)} – ${FolioEvents.formatTime(ev.endTime)}
          ${ev.repeat !== 'none' ? ' <span style="opacity:.6">↻</span>' : ''}
        </div>
      </div>`);
    });

    // Clickable hour slots (transparent, behind events)
    HOURS.forEach(h => {
      const top = (h / 24) * 100;
      html.push(`<div style="position:absolute;top:${top}%;left:0;right:0;height:${100/24}%;cursor:pointer;z-index:1"
        data-hour="${h}" class="daily-hour-clickzone"></div>`);
    });

    html.push('</div>'); // .daily-events-col
    html.push('</div>'); // .daily-body
    html.push('</div>'); // .daily-view

    container.innerHTML = html.join('');

    // Scroll to 8am or now
    const body = container.querySelector('.daily-body');
    if (body) {
      const scrollTo = isToday ? Math.max(0, (new Date().getHours() - 1) * 60) : 8 * 60;
      // daily-events-col is 1440px conceptually mapped to actual height
      requestAnimationFrame(() => {
        const col = container.querySelector('#daily-events-col');
        if (col) {
          const h = col.offsetHeight;
          body.scrollTop = (scrollTo / 1440) * h;
        }
      });
    }

    // Event click handlers
    container.querySelectorAll('.daily-event-block, .daily-allday-pill').forEach(blk => {
      blk.addEventListener('click', e => {
        e.stopPropagation();
        onEventClick(blk.dataset.eventId, dateStr, e);
      });
    });

    // Slot click
    container.querySelectorAll('.daily-hour-clickzone').forEach(z => {
      z.addEventListener('click', () => onSlotClick(dateStr, parseInt(z.dataset.hour)));
    });
  }

  // Simple column layout for overlapping events
  function layoutEvents(events) {
    if (!events.length) return [];
    const sorted = [...events].sort((a, b) =>
      a.startTime.localeCompare(b.startTime)
    );
    // Assign columns greedily
    const cols = []; // each col: last end time (minutes)
    const result = sorted.map(ev => {
      const start = timeToMinutes(ev.startTime);
      const end   = timeToMinutes(ev.endTime || ev.startTime) || start + 60;
      let col     = cols.findIndex(e => e <= start);
      if (col === -1) { cols.push(end); col = cols.length - 1; }
      else            { cols[col] = end; }
      return { ev, col };
    });
    const totalCols = cols.length;
    return result.map(r => ({ ...r, totalCols }));
  }

  window.FolioDaily = { render };
})();
