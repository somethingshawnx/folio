/* ─── Folio DB — IndexedDB offline storage layer ─── */
(function() {
  'use strict';

  const DB_NAME    = 'folio-app';
  const DB_VERSION = 2;
  let _db = null;

  async function ensureDb() {
    if (_db) return _db;
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function(e) {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('events')) {
          const es = db.createObjectStore('events', { keyPath: 'id' });
          es.createIndex('startDate', 'startDate', { unique: false });
          es.createIndex('journalId', 'journalId', { unique: false });
        }
        if (!db.objectStoreNames.contains('journals')) {
          db.createObjectStore('journals', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('studio_pages')) {
          db.createObjectStore('studio_pages', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('pending_sync')) {
          const ps = db.createObjectStore('pending_sync', { keyPath: 'id' });
          ps.createIndex('queuedAt', 'queuedAt', { unique: false });
        }
      };
      req.onsuccess = function() { _db = req.result; resolve(_db); };
      req.onerror   = function() { reject(req.error); };
    });
  }

  async function getAll(store) {
    const db = await ensureDb();
    return new Promise((resolve, reject) => {
      const tx  = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror   = () => reject(req.error);
    });
  }

  async function get(store, id) {
    const db = await ensureDb();
    return new Promise((resolve, reject) => {
      const tx  = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).get(id);
      req.onsuccess = () => resolve(req.result);
      req.onerror   = () => reject(req.error);
    });
  }

  async function put(store, item) {
    const db = await ensureDb();
    return new Promise((resolve, reject) => {
      const tx  = db.transaction(store, 'readwrite');
      const req = tx.objectStore(store).put(item);
      req.onsuccess = () => resolve(req.result);
      req.onerror   = () => reject(req.error);
    });
  }

  async function remove(store, id) {
    const db = await ensureDb();
    return new Promise((resolve, reject) => {
      const tx  = db.transaction(store, 'readwrite');
      const req = tx.objectStore(store).delete(id);
      req.onsuccess = () => resolve();
      req.onerror   = () => reject(req.error);
    });
  }

  async function seed() {
    const journals = await getAll('journals');
    if (journals.length === 0) {
      await put('journals', {
        id: 'morning-pages',
        name: 'Morning Pages',
        cover: 'rose',
        createdAt: Date.now()
      });
      await put('journals', {
        id: 'work',
        name: 'Work Projects',
        cover: 'sage',
        createdAt: Date.now()
      });
      // Seed a couple sample events
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
      const tmrStr   = tomorrow.toISOString().split('T')[0];

      await put('events', {
        id: 'seed-1',
        title: 'Morning Journaling ☀️',
        description: 'Write 3 pages, Morning Pages style.',
        color: 'rose',
        allDay: false,
        startDate: todayStr, startTime: '07:00',
        endDate: todayStr,   endTime: '07:45',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        repeat: 'daily', reminder: '10',
        journalId: 'morning-pages',
        createdAt: Date.now(), updatedAt: Date.now()
      });
      await put('events', {
        id: 'seed-2',
        title: 'Team Stand-up 📋',
        description: 'Daily sync with the team.',
        color: 'sage',
        allDay: false,
        startDate: todayStr, startTime: '10:00',
        endDate: todayStr,   endTime: '10:30',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        repeat: 'weekly', reminder: '10',
        journalId: 'work',
        createdAt: Date.now(), updatedAt: Date.now()
      });
      await put('events', {
        id: 'seed-3',
        title: 'Evening Walk 🌿',
        description: 'Reset and move.',
        color: 'lavender',
        allDay: false,
        startDate: tmrStr, startTime: '18:30',
        endDate: tmrStr,   endTime: '19:15',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        repeat: 'none', reminder: '30',
        journalId: 'morning-pages',
        createdAt: Date.now(), updatedAt: Date.now()
      });
    }
  }

  window.FolioDb = { getAll, get, put, remove, seed };
})();
