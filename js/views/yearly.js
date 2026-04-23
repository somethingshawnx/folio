/* ─── Yearly View ─── */
(function() {
  'use strict';

  const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  async function render(container, date, onDayClick, onMonthClick) {
    const year = date.getFullYear();
    const todayStr = new Date().toISOString().split('T')[0];

    // Range for the entire year
    const startStr = `${year}-01-01`;
    const endStr = `${year}-12-31`;

    // Fetch all events for the year
    const events = await FolioEvents.getEventsForRange(startStr, endStr);

    // Group events by date to show dots
    const byDate = {};
    events.forEach(e => {
      if (!byDate[e._occDate]) byDate[e._occDate] = [];
      byDate[e._occDate].push(e);
    });

    const html = ['<div class="yearly-view view-enter">'];
    
    // Grid for 12 months
    html.push('<div class="yearly-grid">');

    for (let m = 0; m < 12; m++) {
      html.push(`<div class="yearly-month" data-month="${m}">`);
      html.push(`<div class="yearly-month-header">${MONTH_NAMES[m]}</div>`);
      
      // Day initials (S, M, T...)
      html.push('<div class="yearly-month-day-names">');
      DAY_INITIALS.forEach(d => html.push(`<div>${d}</div>`));
      html.push('</div>');

      // Month grid
      html.push('<div class="yearly-month-grid">');
      
      const firstDay = new Date(year, m, 1).getDay();
      const numDays = new Date(year, m + 1, 0).getDate();
      
      // Pad empty cells before the 1st
      for (let i = 0; i < firstDay; i++) {
        html.push('<div></div>');
      }

      // Days of the month
      for (let d = 1; d <= numDays; d++) {
        const cellDateStr = `${year}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const isToday = cellDateStr === todayStr;
        const dayEvents = byDate[cellDateStr] || [];
        
        let cls = 'yearly-cell';
        if (isToday) cls += ' today';
        if (dayEvents.length > 0) cls += ' has-events';

        html.push(`<div class="${cls}" data-date="${cellDateStr}">`);
        html.push(`<span class="yearly-day-num">${d}</span>`);
        
        // Show up to 3 tiny dots for events
        if (dayEvents.length > 0) {
          html.push('<div class="yearly-dots">');
          dayEvents.slice(0, 3).forEach(ev => {
            const c = FolioEvents.COLORS[ev.color] || FolioEvents.COLORS.rose;
            html.push(`<div class="yearly-dot" style="background:${c.bg}; border: 1px solid ${c.border}"></div>`);
          });
          html.push('</div>');
        }
        
        html.push('</div>');
      }
      
      html.push('</div>'); // .yearly-month-grid
      html.push('</div>'); // .yearly-month
    }

    html.push('</div>'); // .yearly-grid
    html.push('</div>'); // .yearly-view

    container.innerHTML = html.join('');

    // Handlers
    container.querySelectorAll('.yearly-cell[data-date]').forEach(cell => {
      cell.addEventListener('click', (e) => {
        e.stopPropagation();
        onDayClick(cell.dataset.date);
      });
    });

    container.querySelectorAll('.yearly-month-header').forEach(header => {
      header.addEventListener('click', (e) => {
        const monthIndex = e.target.closest('.yearly-month').dataset.month;
        onMonthClick(monthIndex);
      });
    });
  }

  window.FolioYearly = { render };
})();
