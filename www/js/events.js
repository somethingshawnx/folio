/* ─── Folio Events — data model, CRUD, repeat engine ─── */
(function() {
  'use strict';

  const COLORS = {
    rose:     { bg: '#F4B8C8', border: '#C97A8F', text: '#7A3049', cls: 'evt-rose',     bcls: 'evtb-rose' },
    sage:     { bg: '#C8D5B9', border: '#7D9E6B', text: '#2D5016', cls: 'evt-sage',     bcls: 'evtb-sage' },
    lavender: { bg: '#C9B8D7', border: '#9B87B8', text: '#3D2469', cls: 'evt-lavender', bcls: 'evtb-lavender' },
    peach:    { bg: '#F4C5A0', border: '#CC7C50', text: '#7A3A10', cls: 'evt-peach',    bcls: 'evtb-peach' },
    sky:      { bg: '#B8D4E8', border: '#6C9EBD', text: '#1A4A6B', cls: 'evt-sky',      bcls: 'evtb-sky' },
    gold:     { bg: '#F0C878', border: '#B87E2E', text: '#5C3A00', cls: 'evt-gold',     bcls: 'evtb-gold' },
    ink:      { bg: '#7A6B52', border: '#4A3D2A', text: '#F5F3E9', cls: 'evt-ink',      bcls: 'evtb-ink' },
  };

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function todayStr() {
    return new Date().toISOString().split('T')[0];
  }

  function formatTime(timeStr) {
    if (!timeStr) return '';
    const [h, m] = timeStr.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12  = h % 12 || 12;
    return `${h12}:${String(m).padStart(2,'0')} ${ampm}`;
  }

  function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T12:00:00');
    return d.toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' });
  }

  function formatDateShort(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T12:00:00');
    return d.toLocaleDateString('en-US', { month:'short', day:'numeric' });
  }

  function repeatLabel(r) {
    const m = { none:'', daily:'· Daily', weekly:'· Weekly', biweekly:'· Every 2 wks', monthly:'· Monthly', yearly:'· Yearly' };
    return m[r] || '';
  }

  /* ── Repeat engine ── */
  function occursOnDate(event, dateStr) {
    if (event.startDate === dateStr) return true;
    if (event.repeat === 'none') return false;

    const start = new Date(event.startDate + 'T00:00:00');
    const check = new Date(dateStr        + 'T00:00:00');
    if (check < start) return false;

    const diff = Math.round((check - start) / 86400000);

    switch (event.repeat) {
      case 'daily':    return true;
      case 'weekly':   return diff % 7 === 0;
      case 'biweekly': return diff % 14 === 0;
      case 'monthly':  return check.getDate() === start.getDate();
      case 'yearly':   return check.getDate() === start.getDate() && check.getMonth() === start.getMonth();
      default: return false;
    }
  }

  async function getEventsForDate(dateStr) {
    const all = await FolioDb.getAll('events');
    return all.filter(e => occursOnDate(e, dateStr));
  }

  async function getEventsForRange(startStr, endStr) {
    const all    = await FolioDb.getAll('events');
    const result = [];
    const end    = new Date(endStr + 'T00:00:00');
    let   cur    = new Date(startStr + 'T00:00:00');

    while (cur <= end) {
      const ds = cur.toISOString().split('T')[0];
      all.forEach(e => {
        if (occursOnDate(e, ds)) {
          result.push({ ...e, _occDate: ds });
        }
      });
      cur.setDate(cur.getDate() + 1);
    }
    return result;
  }

  /* ── CRUD ── */
  async function createEvent(data) {
    const now = Date.now();
    const ev  = {
      id:          uid(),
      title:       (data.title || 'Untitled').trim(),
      description: (data.description || '').trim(),
      color:       data.color      || 'rose',
      allDay:      data.allDay     || false,
      startDate:   data.startDate  || todayStr(),
      startTime:   data.startTime  || '09:00',
      endDate:     data.endDate    || data.startDate || todayStr(),
      endTime:     data.endTime    || '10:00',
      timezone:    data.timezone   || Intl.DateTimeFormat().resolvedOptions().timeZone,
      repeat:      data.repeat     || 'none',
      reminder:    data.reminder   || 'none',
      journalId:   data.journalId  || 'morning-pages',
      createdAt:   now,
      updatedAt:   now,
    };
    await FolioDb.put('events', ev);
    FolioNotifications.schedule(ev);
    if (window.FolioSync) FolioSync.pushEvent(ev);
    return ev;
  }

  async function updateEvent(id, data) {
    const existing = await FolioDb.get('events', id);
    if (!existing) throw new Error('Event not found: ' + id);
    const updated  = { ...existing, ...data, id, updatedAt: Date.now() };
    await FolioDb.put('events', updated);
    FolioNotifications.schedule(updated);
    if (window.FolioSync) FolioSync.pushEvent(updated);
    return updated;
  }

  async function deleteEvent(id) {
    await FolioDb.remove('events', id);
    if (window.FolioSync) FolioSync.deleteEvent(id);
  }

  async function duplicateEvent(id) {
    const ev = await FolioDb.get('events', id);
    if (!ev) return null;
    const copy = { ...ev, id: uid(), title: ev.title + ' (copy)', createdAt: Date.now(), updatedAt: Date.now() };
    await FolioDb.put('events', copy);
    return copy;
  }

  async function clearAllEvents() {
    const all = await FolioDb.getAll('events');
    const promises = all.map(async (ev) => {
      await FolioDb.remove('events', ev.id);
      if (window.FolioSync) FolioSync.deleteEvent(ev.id);
    });
    await Promise.all(promises);
  }

  /* ── Journals ── */
  async function getJournals() {
    return FolioDb.getAll('journals');
  }
  async function createJournal(name, cover) {
    const journals = await getJournals();
    if (journals.length >= 3) return null; // free tier limit
    const j = { id: uid(), name, cover, createdAt: Date.now(), updatedAt: Date.now() };
    await FolioDb.put('journals', j);
    if (window.FolioSync) FolioSync.pushJournal(j);
    return j;
  }

  window.FolioEvents = {
    COLORS,
    formatTime,
    formatDate,
    formatDateShort,
    repeatLabel,
    occursOnDate,
    getEventsForDate,
    getEventsForRange,
    createEvent,
    updateEvent,
    deleteEvent,
    duplicateEvent,
    clearAllEvents,
    getJournals,
    createJournal,
  };
})();
