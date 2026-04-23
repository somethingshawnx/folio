/* ─── Folio Sync — bidirectional IndexedDB ↔ Supabase sync ─── */
(function() {
  'use strict';

  let _lastSyncedAt   = null;
  let _syncInProgress = false;
  let _onlineHandler  = null;

  /* ── Helpers ── */
  function isReady() {
    return !!window.FolioSupabase && !!FolioAuth.currentUser;
  }

  function userId() {
    return FolioAuth.currentUser?.id;
  }

  function _updateSyncChip(status) {
    const chip = document.getElementById('sync-chip');
    if (!chip) return;
    const t = document.getElementById('sync-chip-text');
    if (status === 'syncing') {
      chip.classList.add('syncing');
      if (t) t.textContent = 'Syncing…';
    } else if (status === 'done') {
      chip.classList.remove('syncing', 'error');
      _lastSyncedAt = new Date();
      if (t) {
        const timeStr = _lastSyncedAt.toLocaleTimeString('en-US', { hour:'numeric', minute:'2-digit' });
        t.textContent = `Synced · ${timeStr}`;
      }
    } else if (status === 'error') {
      chip.classList.add('error');
      if (t) t.textContent = 'Sync failed';
    } else if (status === 'offline') {
      if (t) t.textContent = 'Offline';
    }
  }

  /* ── Map local event → Supabase row ── */
  function _eventToRow(ev) {
    return {
      id:          ev.id,
      user_id:     userId(),
      journal_id:  ev.journalId   || null,
      title:       ev.title,
      description: ev.description || '',
      color:       ev.color       || 'rose',
      all_day:     ev.allDay      || false,
      start_date:  ev.startDate,
      start_time:  ev.startTime   || '09:00',
      end_date:    ev.endDate     || ev.startDate,
      end_time:    ev.endTime     || '10:00',
      timezone:    ev.timezone    || 'UTC',
      repeat:      ev.repeat      || 'none',
      reminder:    ev.reminder    || 'none',
      created_at:  ev.createdAt,
      updated_at:  ev.updatedAt,
    };
  }

  /* ── Map Supabase row → local event ── */
  function _rowToEvent(row) {
    return {
      id:          row.id,
      title:       row.title,
      description: row.description || '',
      color:       row.color       || 'rose',
      allDay:      row.all_day     || false,
      startDate:   row.start_date,
      startTime:   row.start_time  || '09:00',
      endDate:     row.end_date    || row.start_date,
      endTime:     row.end_time    || '10:00',
      timezone:    row.timezone    || 'UTC',
      repeat:      row.repeat      || 'none',
      reminder:    row.reminder    || 'none',
      journalId:   row.journal_id  || 'morning-pages',
      createdAt:   row.created_at,
      updatedAt:   row.updated_at,
    };
  }

  /* ── Map local journal → Supabase row ── */
  function _journalToRow(j) {
    return {
      id:         j.id,
      user_id:    userId(),
      name:       j.name,
      cover:      j.cover       || 'rose',
      created_at: j.createdAt,
      updated_at: j.updatedAt   || j.createdAt,
    };
  }

  /* ── Push single event to Supabase ── */
  async function pushEvent(ev) {
    if (!isReady()) { await _queuePending('event', 'upsert', ev.id); return; }
    try {
      const { error } = await FolioSupabase.from('events').upsert(_eventToRow(ev));
      if (error) console.warn('[Sync] pushEvent error:', error.message);
    } catch (e) {
      await _queuePending('event', 'upsert', ev.id);
    }
  }

  /* ── Push single journal to Supabase ── */
  async function pushJournal(j) {
    if (!isReady()) { await _queuePending('journal', 'upsert', j.id); return; }
    try {
      const { error } = await FolioSupabase.from('journals').upsert(_journalToRow(j));
      if (error) console.warn('[Sync] pushJournal error:', error.message);
    } catch (e) {
      await _queuePending('journal', 'upsert', j.id);
    }
  }

  /* ── Delete event from Supabase ── */
  async function deleteEvent(id) {
    if (!isReady()) { await _queuePending('event', 'delete', id); return; }
    try {
      await FolioSupabase.from('events').delete().eq('id', id).eq('user_id', userId());
    } catch (e) {
      await _queuePending('event', 'delete', id);
    }
  }

  /* ── Delete journal from Supabase ── */
  async function deleteJournal(id) {
    if (!isReady()) { await _queuePending('journal', 'delete', id); return; }
    try {
      await FolioSupabase.from('journals').delete().eq('id', id).eq('user_id', userId());
    } catch (e) {
      await _queuePending('journal', 'delete', id);
    }
  }

  /* ── Push ALL local data to Supabase ── */
  async function pushAll() {
    if (!isReady()) return;
    const [events, journals] = await Promise.all([
      FolioDb.getAll('events'),
      FolioDb.getAll('journals'),
    ]);

    if (journals.length) {
      const rows = journals.map(_journalToRow);
      const { error } = await FolioSupabase.from('journals').upsert(rows);
      if (error) console.warn('[Sync] pushAll journals error:', error.message);
    }

    if (events.length) {
      // Batch in chunks of 50
      for (let i = 0; i < events.length; i += 50) {
        const chunk = events.slice(i, i + 50).map(_eventToRow);
        const { error } = await FolioSupabase.from('events').upsert(chunk);
        if (error) console.warn('[Sync] pushAll events error:', error.message);
      }
    }
  }

  /* ── Pull ALL cloud data → merge into IndexedDB ── */
  async function pullAll() {
    if (!isReady()) return;
    const uid = userId();

    const [{ data: remoteJournals }, { data: remoteEvents }] = await Promise.all([
      FolioSupabase.from('journals').select('*').eq('user_id', uid),
      FolioSupabase.from('events').select('*').eq('user_id', uid),
    ]);

    // Merge journals: keep newest updatedAt
    if (remoteJournals?.length) {
      for (const row of remoteJournals) {
        const local = await FolioDb.get('journals', row.id);
        if (!local || (row.updated_at || 0) >= (local.updatedAt || 0)) {
          await FolioDb.put('journals', {
            id: row.id, name: row.name, cover: row.cover,
            createdAt: row.created_at, updatedAt: row.updated_at
          });
        }
      }
    }

    // Merge events: keep newest updatedAt
    if (remoteEvents?.length) {
      for (const row of remoteEvents) {
        const local = await FolioDb.get('events', row.id);
        if (!local || (row.updated_at || 0) >= (local.updatedAt || 0)) {
          await FolioDb.put('events', _rowToEvent(row));
        }
      }
    }
  }

  /* ── Full bidirectional sync ── */
  async function syncAll() {
    if (!isReady() || _syncInProgress) return;
    _syncInProgress = true;
    _updateSyncChip('syncing');
    try {
      await pushAll();
      await pullAll();
      await flushPending();
      _updateSyncChip('done');
    } catch (e) {
      console.warn('[Sync] syncAll error:', e);
      _updateSyncChip('error');
    } finally {
      _syncInProgress = false;
    }
  }

  /* ── Offline queue ── */
  async function _queuePending(storeType, action, id) {
    await FolioDb.put('pending_sync', {
      id:        Date.now() + '-' + id,
      storeType, action, recordId: id,
      queuedAt:  Date.now(),
    });
  }

  async function flushPending() {
    if (!isReady()) return;
    const pending = await FolioDb.getAll('pending_sync');
    for (const item of pending) {
      try {
        if (item.action === 'upsert') {
          const store = item.storeType === 'event' ? 'events' : 'journals';
          const record = await FolioDb.get(store, item.recordId);
          if (record) {
            if (item.storeType === 'event') await pushEvent(record);
            else                            await pushJournal(record);
          }
        } else if (item.action === 'delete') {
          if (item.storeType === 'event') await deleteEvent(item.recordId);
          else                            await deleteJournal(item.recordId);
        }
        await FolioDb.remove('pending_sync', item.id);
      } catch (e) {
        console.warn('[Sync] flush pending error:', e);
      }
    }
  }

  /* ── Listen for online/offline ── */
  function watchConnectivity() {
    window.addEventListener('online', async () => {
      if (isReady()) {
        FolioApp.toast('Back online — syncing ☁️', 'success');
        await syncAll();
      }
    });
    window.addEventListener('offline', () => {
      _updateSyncChip('offline');
    });
  }

  window.FolioSync = {
    pushEvent,
    pushJournal,
    deleteEvent,
    deleteJournal,
    syncAll,
    pushAll,
    pullAll,
    flushPending,
    watchConnectivity,
  };
})();
