/* ─── Folio Notifications — Web Notifications API + reminder scheduling ─── */
(function() {
  'use strict';

  const _timers = new Map(); // eventId → timer IDs

  async function requestPermission() {
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied')  return false;
    const result = await Notification.requestPermission();
    return result === 'granted';
  }

  function cancelReminders(eventId) {
    if (_timers.has(eventId)) {
      _timers.get(eventId).forEach(id => clearTimeout(id));
      _timers.delete(eventId);
    }
  }

  function schedule(event) {
    cancelReminders(event.id);
    if (!event.reminder || event.reminder === 'none') return;
    if (event.allDay) return;

    const minutesBefore = parseInt(event.reminder, 10);
    if (isNaN(minutesBefore)) return;

    const now           = Date.now();
    const eventStart    = new Date(`${event.startDate}T${event.startTime}:00`).getTime();
    const fireAt        = eventStart - minutesBefore * 60000;
    const msUntilFire   = fireAt - now;

    if (msUntilFire < 0) return; // already past

    const ids = [];

    // Fire the notification
    const tid = setTimeout(async () => {
      const allowed = await requestPermission();
      if (!allowed) return;
      const label = minutesBefore === 0  ? 'Starting now'
                  : minutesBefore < 60   ? `${minutesBefore} min from now`
                  : minutesBefore === 60 ? '1 hour from now'
                  : '1 day from now';
      new Notification(event.title, {
        body: `${label} · ${FolioEvents.formatTime(event.startTime)}`,
        icon: 'favicon.ico',
        badge: 'favicon.ico',
        tag: event.id,
      });
    }, msUntilFire);

    ids.push(tid);

    // Handle repeating events: schedule next occurrence
    if (event.repeat !== 'none') {
      const REPEAT_MS = {
        daily:    86400000,
        weekly:   86400000 * 7,
        biweekly: 86400000 * 14,
        monthly:  null, // complex, skip ahead below
        yearly:   null,
      };
      const delta = REPEAT_MS[event.repeat];
      if (delta) {
        // Schedule next 3 occurrences
        for (let i = 1; i <= 3; i++) {
          const nextFire = fireAt + delta * i - now;
          if (nextFire < 0) continue;
          const rtid = setTimeout(async () => {
            const allowed = await requestPermission();
            if (!allowed) return;
            new Notification(event.title, {
              body: `Reminder · ${FolioEvents.formatTime(event.startTime)}`,
              icon: 'favicon.ico',
              tag: event.id + '-r' + i,
            });
          }, nextFire);
          ids.push(rtid);
        }
      }
    }

    _timers.set(event.id, ids);
  }

  async function scheduleAll() {
    const events = await FolioDb.getAll('events');
    events.forEach(e => schedule(e));
  }

  window.FolioNotifications = { requestPermission, schedule, scheduleAll, cancelReminders };
})();
