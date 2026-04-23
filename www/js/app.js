/* ─── Folio App — main controller ─── */
(function() {
  'use strict';

  /* ══════════════════════════════
     STATE
  ══════════════════════════════ */
  let currentScreen    = 'home';
  let currentView      = 'monthly';
  let currentDate      = new Date();
  let popupEventId     = null;
  let _isOfflineMode   = false;

  const MONTHS  = ['January','February','March','April','May','June',
                   'July','August','September','October','November','December'];
  const WEEKDAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

  /* ══════════════════════════════
     JOURNAL BOOK COVERS
  ══════════════════════════════ */
  const COVER_DEFS = {
    rose: {
      bg: '#F4B8C8', spine: '#C97A8F', text: '#7A3049',
      pattern: `<circle cx="60" cy="30" r="22" fill="none" stroke="#C97A8F" stroke-width="1.2" opacity=".3"/>
        <circle cx="60" cy="30" r="14" fill="none" stroke="#C97A8F" stroke-width=".8" opacity=".25"/>
        <path d="M60 10 Q68 22 60 30 Q52 22 60 10Z" fill="#C97A8F" opacity=".2"/>
        <path d="M45 25 Q58 28 60 30 Q52 38 45 25Z" fill="#C97A8F" opacity=".15"/>
        <path d="M75 25 Q62 28 60 30 Q68 38 75 25Z" fill="#C97A8F" opacity=".15"/>
        <path d="M55 50 Q60 62 65 50" stroke="#C97A8F" stroke-width=".8" fill="none" opacity=".3"/>`,
    },
    sage: {
      bg: '#C8D5B9', spine: '#7D9E6B', text: '#2D5016',
      pattern: `<line x1="22" y1="15" x2="90" y2="15" stroke="#7D9E6B" stroke-width=".8" opacity=".3"/>
        <line x1="22" y1="25" x2="90" y2="25" stroke="#7D9E6B" stroke-width=".8" opacity=".3"/>
        <line x1="22" y1="35" x2="90" y2="35" stroke="#7D9E6B" stroke-width=".8" opacity=".3"/>
        <line x1="22" y1="45" x2="90" y2="45" stroke="#7D9E6B" stroke-width=".8" opacity=".3"/>
        <circle cx="36" cy="20" r="2" fill="#7D9E6B" opacity=".4"/>
        <circle cx="36" cy="30" r="2" fill="#7D9E6B" opacity=".4"/>
        <circle cx="36" cy="40" r="2" fill="#7D9E6B" opacity=".4"/>
        <path d="M55 55 Q65 40 75 55 Q65 65 55 55Z" fill="#7D9E6B" opacity=".25"/>
        <path d="M60 50 Q68 42 72 52" stroke="#7D9E6B" stroke-width=".8" fill="none" opacity=".3"/>`,
    },
    lavender: {
      bg: '#C9B8D7', spine: '#9B87B8', text: '#3D2469',
      pattern: `<circle cx="65" cy="35" r="1.5" fill="#9B87B8" opacity=".4"/>
        <circle cx="40" cy="20" r="1" fill="#9B87B8" opacity=".3"/>
        <circle cx="80" cy="22" r="1.5" fill="#9B87B8" opacity=".35"/>
        <circle cx="50" cy="55" r="1" fill="#9B87B8" opacity=".3"/>
        <circle cx="72" cy="58" r="2" fill="#9B87B8" opacity=".4"/>
        <circle cx="35" cy="45" r="1" fill="#9B87B8" opacity=".3"/>
        <path d="M55 5 L57 12 L65 12 L59 16 L61 24 L55 19 L49 24 L51 16 L45 12 L53 12Z" fill="#9B87B8" opacity=".25"/>
        <path d="M70 40 L71 44 L75 44 L72 47 L73 51 L70 48 L67 51 L68 47 L65 44 L69 44Z" fill="#9B87B8" opacity=".2"/>`,
    },
    peach: {
      bg: '#F4C5A0', spine: '#CC7C50', text: '#7A3A10',
      pattern: `<path d="M30 60 Q50 30 70 60 Q50 80 30 60Z" fill="#CC7C50" opacity=".2"/>
        <path d="M40 35 Q50 15 60 35 Q50 50 40 35Z" fill="#CC7C50" opacity=".18"/>
        <line x1="50" y1="35" x2="50" y2="60" stroke="#CC7C50" stroke-width=".8" opacity=".25"/>
        <circle cx="35" cy="18" r="6" fill="none" stroke="#CC7C50" stroke-width=".8" opacity=".25"/>
        <circle cx="72" cy="22" r="4" fill="none" stroke="#CC7C50" stroke-width=".8" opacity=".2"/>`,
    },
    sky: {
      bg: '#B8D4E8', spine: '#6C9EBD', text: '#1A4A6B',
      pattern: `<path d="M25 40 Q40 25 55 40 Q40 50 25 40Z" fill="#6C9EBD" opacity=".2"/>
        <path d="M50 55 Q65 40 80 55 Q65 65 50 55Z" fill="#6C9EBD" opacity=".18"/>
        <path d="M35 20 Q47 8  60 20 Q47 28 35 20Z" fill="#6C9EBD" opacity=".15"/>
        <path d="M20 50 Q55 42 85 50" stroke="#6C9EBD" stroke-width=".7" fill="none" opacity=".3"/>
        <path d="M20 58 Q55 50 85 58" stroke="#6C9EBD" stroke-width=".5" fill="none" opacity=".2"/>`,
    },
    gold: {
      bg: '#F0C878', spine: '#B87E2E', text: '#5C3A00',
      pattern: `<rect x="25" y="12" width="55" height="55" fill="none" stroke="#B87E2E" stroke-width=".8" opacity=".25"/>
        <rect x="32" y="19" width="41" height="41" fill="none" stroke="#B87E2E" stroke-width=".6" opacity=".2"/>
        <line x1="25" y1="12" x2="80" y2="67" stroke="#B87E2E" stroke-width=".6" opacity=".18"/>
        <line x1="80" y1="12" x2="25" y2="67" stroke="#B87E2E" stroke-width=".6" opacity=".18"/>
        <circle cx="52" cy="39" r="8" fill="none" stroke="#B87E2E" stroke-width=".8" opacity=".25"/>`,
    },
  };

  function renderBookCover(coverId, w = 80, h = 108, name = '', fontSize = 8) {
    const def = COVER_DEFS[coverId] || COVER_DEFS.rose;
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${w}" height="${h}" fill="${def.bg}" rx="2"/>
      ${def.pattern}
      <rect x="0" y="0" width="8" height="${h}" fill="${def.spine}" rx="2"/>
      ${name ? `<text x="${w/2+4}" y="${h-10}" text-anchor="middle"
        font-family="Playfair Display,Georgia,serif" font-size="${fontSize}"
        font-style="italic" fill="${def.text}" opacity=".85">${name}</text>` : ''}
    </svg>`;
  }

  /* ══════════════════════════════
     TEMPLATES
  ══════════════════════════════ */
  const TEMPLATES = [
    { name:'Morning Ritual', type:'Daily', emoji:'☀️', bg:'linear-gradient(135deg,#F4C5A0,#F4B8C8)', premium:false },
    { name:'Spring Weekly',  type:'Weekly',emoji:'🌸', bg:'linear-gradient(135deg,#C8D5B9,#C9B8D7)', premium:false },
    { name:'Amethyst Month', type:'Monthly',emoji:'💜',bg:'linear-gradient(135deg,#C9B8D7,#B8D4E8)', premium:true },
    { name:'Fitness Tracker',type:'Weekly', emoji:'🏋️',bg:'linear-gradient(135deg,#B8D4E8,#C8D5B9)', premium:true },
    { name:'Travel Journal', type:'Custom', emoji:'✈️',bg:'linear-gradient(135deg,#F0C878,#F4C5A0)', premium:true },
  ];

  /* ══════════════════════════════
     TOAST
  ══════════════════════════════ */
  function toast(message, type = '') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast' + (type ? ' toast-' + type : '');
    el.innerHTML = `<span>${type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ'}</span> ${message}`;
    container.appendChild(el);
    setTimeout(() => {
      el.classList.add('removing');
      setTimeout(() => el.remove(), 280);
    }, 2800);
  }

  /* ══════════════════════════════
     EVENT POPUP
  ══════════════════════════════ */
  async function showPopup(eventId, dateStr, mouseEvent) {
    const ev  = await FolioDb.get('events', eventId);
    if (!ev) return;
    popupEventId = eventId;

    const popup = document.getElementById('event-popup');
    const c     = FolioEvents.COLORS[ev.color] || FolioEvents.COLORS.rose;

    document.getElementById('popup-color-bar').style.background = c.border;
    document.getElementById('popup-title').textContent = ev.title;
    document.getElementById('popup-desc').textContent  = ev.description || '';
    document.getElementById('popup-time').textContent  = ev.allDay
      ? 'All day · ' + FolioEvents.formatDateShort(dateStr)
      : `${FolioEvents.formatTime(ev.startTime)} – ${FolioEvents.formatTime(ev.endTime)}`;

    popup.dataset.eventId  = eventId;
    popup.dataset.occDate  = dateStr;

    // Position near cursor
    const vw = window.innerWidth, vh = window.innerHeight;
    let left = mouseEvent.clientX + 10;
    let top  = mouseEvent.clientY + 10;
    if (left + 230 > vw) left = mouseEvent.clientX - 240;
    if (top  + 160 > vh) top  = mouseEvent.clientY - 170;

    popup.style.left = left + 'px';
    popup.style.top  = top  + 'px';
    popup.classList.remove('hidden');

    // Close on outside click — use named function so we can properly remove it on popup close
    setTimeout(() => {
      document.addEventListener('click', _closePopupOutside);
    }, 50);
  }

  function hidePopup() {
    document.getElementById('event-popup').classList.add('hidden');
    document.removeEventListener('click', _closePopupOutside); // always clean up listener
    popupEventId = null;
  }

  function _closePopupOutside(e) {
    const popup = document.getElementById('event-popup');
    // If click is inside popup, do nothing (preserve popup for Edit/Delete interaction)
    if (popup && popup.contains(e.target)) return;
    hidePopup(); // this also removes the listener
  }

  /* ══════════════════════════════
     NAVIGATION
  ══════════════════════════════ */
  function switchScreen(screenId) {
    if (screenId === currentScreen) return;

    document.querySelectorAll('.screen').forEach(s => {
      s.classList.remove('active');
    });
    document.querySelectorAll('.nav-item').forEach(n => {
      n.classList.toggle('active', n.dataset.screen === screenId);
    });

    const target = document.getElementById('screen-' + screenId);
    if (target) {
      target.classList.add('active');
      currentScreen = screenId;
    }

    if (screenId === 'home')     refreshHome();
    if (screenId === 'calendar') refreshCalendar();
    if (screenId === 'studio')   setTimeout(() => FolioStudio.init(), 300);
  }

  /* ══════════════════════════════
     HOME SCREEN
  ══════════════════════════════ */
  async function refreshHome() {
    _updateGreeting();
    _renderJournals();
    _renderTemplates();
    _renderTodayEvents();
    _updateStats();
  }

  function _updateGreeting() {
    const h = new Date().getHours();
    const greeting = h < 12 ? 'Good Morning ✨'
                   : h < 17 ? 'Good Afternoon 🌿'
                   : h < 21 ? 'Good Evening 🌙'
                   :          'Good Night 🕯️';
    const d = new Date();
    const dateStr = d.toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric', year:'numeric' });
    document.getElementById('home-greeting').textContent = greeting;
    document.getElementById('home-date').textContent     = dateStr;
  }

  async function _renderJournals() {
    const grid     = document.getElementById('journals-grid');
    const journals = await FolioEvents.getJournals();
    document.getElementById('stat-journals').textContent = journals.length;

    const items = journals.map(j => {
      const cover = renderBookCover(j.cover, 80, 108, j.name, 7);
      return `<div class="journal-book" data-journal-id="${j.id}" tabindex="0" role="button" aria-label="${j.name}">
        <div class="book-cover">${cover}</div>
        <div class="journal-book-name">${j.name}</div>
      </div>`;
    });

    items.push(`<button class="journal-add-btn" id="btn-inner-add-journal" aria-label="Create new journal">
      <div class="journal-add-cover">+</div>
      <div class="journal-add-label">New Journal</div>
    </button>`);

    grid.innerHTML = items.join('');

    // Attach click to open journal (just navigate to calendar for now)
    grid.querySelectorAll('.journal-book').forEach(book => {
      book.addEventListener('click', () => {
        currentView = 'monthly';
        switchScreen('calendar');
      });
    });
    grid.querySelector('#btn-inner-add-journal')?.addEventListener('click', () => openNewJournalModal());
  }

  function _renderTemplates() {
    const scroll = document.getElementById('templates-scroll');
    scroll.innerHTML = TEMPLATES.map(t => `
      <div class="template-card" tabindex="0" role="button" aria-label="${t.name}">
        <div class="template-visual" style="background:${t.bg}">
          ${t.emoji}
          ${t.premium ? '<span class="template-badge">PRO</span>' : ''}
        </div>
        <div class="template-info">
          <div class="template-name">${t.name}</div>
          <div class="template-type">${t.type}</div>
        </div>
      </div>`).join('');

    scroll.querySelectorAll('.template-card').forEach((card, i) => {
      card.addEventListener('click', () => {
        if (TEMPLATES[i].premium) {
          _showPaywall('template');
        } else {
          currentView = TEMPLATES[i].type.toLowerCase() === 'daily'  ? 'daily'
                      : TEMPLATES[i].type.toLowerCase() === 'weekly' ? 'weekly'
                      : 'monthly';
          switchScreen('calendar');
          toast(`Opening ${TEMPLATES[i].name} 📖`, 'success');
        }
      });
    });
  }

  async function _renderTodayEvents() {
    const todayStr = new Date().toISOString().split('T')[0];
    const events   = await FolioEvents.getEventsForDate(todayStr);
    const list     = document.getElementById('today-list');

    if (events.length === 0) {
      list.innerHTML = `<div class="today-empty">
        <p>🌿</p>
        <p>Your pages are empty today — a blank canvas!</p>
      </div>`;
      return;
    }

    events.sort((a, b) => {
      if (a.allDay && !b.allDay) return -1;
      if (!a.allDay && b.allDay) return  1;
      return (a.startTime || '').localeCompare(b.startTime || '');
    });

    list.innerHTML = events.map(ev => {
      const c       = FolioEvents.COLORS[ev.color] || FolioEvents.COLORS.rose;
      const timeStr = ev.allDay ? 'All day' : FolioEvents.formatTime(ev.startTime);
      const EMOJIS  = { rose:'💗', sage:'🌿', lavender:'✨', peach:'🍑', sky:'☁️', gold:'⭐', ink:'📌' };
      return `<div class="today-event-item" data-event-id="${ev.id}">
        <div class="today-event-bar" style="background:${c.border}"></div>
        <div class="today-event-info">
          <div class="today-event-title">${ev.title}</div>
          <div class="today-event-time">${timeStr}</div>
        </div>
        <div class="today-event-emoji">${EMOJIS[ev.color] || '📌'}</div>
      </div>`;
    }).join('');

    list.querySelectorAll('.today-event-item').forEach(item => {
      item.addEventListener('click', (e) => {
        FolioModal.open({
          eventId: item.dataset.eventId,
          onSaved:   () => { refreshHome(); },
          onDeleted: () => { refreshHome(); },
        });
      });
    });
  }

  async function _updateStats() {
    const todayStr = new Date().toISOString().split('T')[0];
    // Week range
    const weekStart = new Date(); weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const weekEnd   = new Date(weekStart); weekEnd.setDate(weekStart.getDate() + 6);
    const ws = weekStart.toISOString().split('T')[0];
    const we = weekEnd.toISOString().split('T')[0];

    const [todayEvts, weekEvts] = await Promise.all([
      FolioEvents.getEventsForDate(todayStr),
      FolioEvents.getEventsForRange(ws, we),
    ]);
    // Deduplicate week events by id
    const uniqueWeek = [...new Set(weekEvts.map(e => e.id))].length;

    document.getElementById('stat-today').textContent = todayEvts.length;
    document.getElementById('stat-week').textContent  = uniqueWeek;
  }

  /* ══════════════════════════════
     CALENDAR SCREEN
  ══════════════════════════════ */
  async function refreshCalendar() {
    hidePopup();
    _updateCalendarHeader();
    await _renderCurrentView();
  }

  function _updateCalendarHeader() {
    const titleEl    = document.getElementById('cal-period-title');
    const subtitleEl = document.getElementById('cal-period-subtitle');
    if (!titleEl) return;

    const y = currentDate.getFullYear();
    const m = currentDate.getMonth();
    const d = currentDate.getDate();

    const viewLabels = { yearly:'Yearly View', monthly:'Monthly View', weekly:'Weekly View', daily:'Daily View', agenda:'Agenda' };
    let title;

    if (currentView === 'yearly') {
      title = `${y}`;
    } else if (currentView === 'monthly') {
      title = `${MONTHS[m]} ${y}`;
    } else if (currentView === 'weekly') {
      const ws = FolioWeekly.getWeekStart(currentDate);
      const we = new Date(ws); we.setDate(ws.getDate() + 6);
      const wsLabel = ws.toLocaleDateString('en-US', { month:'short', day:'numeric' });
      const weLabel = we.toLocaleDateString('en-US', { month:'short', day:'numeric' });
      title = `${wsLabel} – ${weLabel}`;
    } else if (currentView === 'daily') {
      title = currentDate.toLocaleDateString('en-US', { month:'long', day:'numeric', year:'numeric' });
    } else {
      title = `Next 60 days`;
    }

    titleEl.textContent    = title;
    subtitleEl.textContent = viewLabels[currentView] || '';
  }

  async function _renderCurrentView() {
    const container = document.getElementById('calendar-content');
    if (!container) return;
    container.innerHTML = '<div style="padding:32px;text-align:center;color:var(--ink-faint);font-style:italic">Loading…</div>';

    const onEventClick = (id, dateStr, e) => showPopup(id, dateStr, e);
    const onDayClick   = (dateStr) => {
      currentDate = new Date(dateStr + 'T12:00:00');
      currentView = 'daily';
      _setActiveTab('daily');
      refreshCalendar();
    };
    const onSlotClick  = (dateStr, hour) => {
      FolioModal.open({
        date: dateStr, hour,
        onSaved:   () => refreshCalendar(),
        onDeleted: () => refreshCalendar(),
      });
    };

    const onMonthClick = (monthIdx) => {
      currentDate = new Date(currentDate.getFullYear(), monthIdx, 1, 12, 0, 0);
      currentView = 'monthly';
      _setActiveTab('monthly');
      refreshCalendar();
    };

    switch (currentView) {
      case 'yearly':  await FolioYearly.render(container, currentDate, onDayClick, onMonthClick); break;
      case 'monthly': await FolioMonthly.render(container, currentDate, onDayClick, onEventClick); break;
      case 'weekly':  await FolioWeekly.render(container, currentDate, onSlotClick, onEventClick);  break;
      case 'daily':   await FolioDaily.render(container, currentDate, onSlotClick, onEventClick);   break;
      case 'agenda':  await FolioAgenda.render(container, currentDate, onEventClick);               break;
    }
  }

  function refreshCurrentView() {
    if (currentScreen === 'calendar') refreshCalendar();
    else if (currentScreen === 'home') refreshHome();
  }

  /* ── Navigate prev/next ── */
  function _navigate(dir) {
    hidePopup();
    switch (currentView) {
      case 'yearly':
        currentDate.setFullYear(currentDate.getFullYear() + dir);
        break;
      case 'monthly':
        currentDate.setMonth(currentDate.getMonth() + dir);
        break;
      case 'weekly':
        currentDate.setDate(currentDate.getDate() + dir * 7);
        break;
      case 'daily':
        currentDate.setDate(currentDate.getDate() + dir);
        break;
      case 'agenda':
        currentDate.setDate(currentDate.getDate() + dir * 30);
        break;
    }
    refreshCalendar();
  }

  function _setActiveTab(view) {
    currentView = view;
    document.querySelectorAll('.view-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.view === view);
      t.setAttribute('aria-selected', t.dataset.view === view);
    });
  }

  /* ══════════════════════════════
     AUTH SCREEN
  ══════════════════════════════ */
  function showAuthScreen() {
    document.getElementById('screen-auth').classList.remove('hidden');
    document.getElementById('screen-profile').classList.remove('active');
  }
  function hideAuthScreen() {
    document.getElementById('screen-auth').classList.add('hidden');
  }

  function _initAuthScreen() {
    // Tab switching
    document.querySelectorAll('.auth-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.auth-tab').forEach(t => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        document.querySelectorAll('.auth-form').forEach(f => f.classList.add('hidden'));
        document.getElementById(tab.dataset.form).classList.remove('hidden');
      });
    });

    // Show/hide password
    document.querySelectorAll('.auth-eye').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.target);
        input.type = input.type === 'password' ? 'text' : 'password';
      });
    });

    // Sign In
    document.getElementById('form-signin').addEventListener('submit', async e => {
      e.preventDefault();
      const email    = document.getElementById('signin-email').value.trim();
      const password = document.getElementById('signin-password').value;
      const errEl    = document.getElementById('signin-error');
      const btn      = document.getElementById('btn-signin');
      btn.disabled = true; btn.textContent = 'Signing in…';
      errEl.classList.add('hidden');
      const { error } = await FolioAuth.signIn(email, password);
      btn.disabled = false; btn.textContent = 'Sign In';
      if (error) {
        errEl.textContent = error.message;
        errEl.classList.remove('hidden');
      } else {
        hideAuthScreen();
        await _postLogin();
      }
    });

    // Sign Up
    document.getElementById('form-signup').addEventListener('submit', async e => {
      e.preventDefault();
      const name     = document.getElementById('signup-name').value.trim();
      const email    = document.getElementById('signup-email').value.trim();
      const password = document.getElementById('signup-password').value;
      const errEl    = document.getElementById('signup-error');
      const btn      = document.getElementById('btn-signup');
      btn.disabled = true; btn.textContent = 'Creating…';
      errEl.classList.add('hidden');
      const { error } = await FolioAuth.signUp(email, password, name);
      btn.disabled = false; btn.textContent = 'Create Account';
      if (error) {
        errEl.textContent = error.message;
        errEl.classList.remove('hidden');
      } else {
        const msg = document.getElementById('auth-status-msg');
        msg.textContent = '✅ Account created! Check your email to confirm, then sign in.';
        msg.classList.remove('hidden');
      }
    });

    // Google sign in
    document.getElementById('btn-google').addEventListener('click', async () => {
      const { error } = await FolioAuth.signInWithGoogle();
      if (error) toast(error.message, 'error');
    });

    // Forgot password
    document.getElementById('btn-forgot').addEventListener('click', async () => {
      const email = document.getElementById('signin-email').value.trim();
      if (!email) { toast('Enter your email first', 'error'); return; }
      const { error } = await FolioAuth.resetPassword(email);
      if (error) { toast(error.message, 'error'); return; }
      const msg = document.getElementById('auth-status-msg');
      msg.textContent = '📬 Reset email sent — check your inbox.';
      msg.classList.remove('hidden');
    });

    // Continue offline
    document.getElementById('btn-offline').addEventListener('click', () => {
      _isOfflineMode = true;
      hideAuthScreen();
      document.getElementById('sync-chip-text').textContent = 'Offline';
    });
  }

  async function _postLogin() {
    _updateSyncChipConnected();
    _updateProfileUI();
    toast(`Welcome back, ${FolioAuth.getDisplayName()} 🌿`, 'success');
    await FolioSync.syncAll();
    refreshHome();
  }

  function _updateSyncChipConnected() {
    const chip = document.getElementById('sync-chip-text');
    if (chip) chip.textContent = 'Synced';
  }

  /* ══════════════════════════════
     PROFILE SCREEN
  ══════════════════════════════ */
  function _showProfileScreen() {
    _updateProfileUI();
    document.getElementById('screen-profile').classList.add('active');
  }
  function _hideProfileScreen() {
    document.getElementById('screen-profile').classList.remove('active');
  }

  function _updateProfileUI() {
    const user    = FolioAuth.getUser();
    const isLoggedIn = !!user;
    const initial = isLoggedIn ? FolioAuth.getInitial()       : 'G';
    const name    = isLoggedIn ? FolioAuth.getDisplayName()   : 'Guest User';
    const email   = isLoggedIn ? FolioAuth.getEmail()         : 'Not signed in';

    // Header avatar
    document.getElementById('user-avatar').textContent = initial;
    // Profile screen
    document.getElementById('profile-avatar-lg').textContent = initial;
    document.getElementById('profile-name').textContent      = name;
    document.getElementById('profile-email').textContent     = email;

    // Show/hide sign-in vs sign-out buttons in profile
    const signOutBtn   = document.getElementById('btn-signout');
    const goSignInBtn  = document.getElementById('btn-goto-signin');
    if (signOutBtn)  signOutBtn.style.display  = isLoggedIn ? '' : 'none';
    if (goSignInBtn) goSignInBtn.style.display = isLoggedIn ? 'none' : '';
  }

  function _initProfileScreen() {
    document.getElementById('btn-profile')?.addEventListener('click', () => _showProfileScreen());
    document.getElementById('btn-profile-back')?.addEventListener('click', () => _hideProfileScreen());

    document.getElementById('btn-signout')?.addEventListener('click', async () => {
      await FolioAuth.signOut();
      toast('Signed out successfully', '');
      _hideProfileScreen();
      _isOfflineMode = true;
      document.getElementById('sync-chip-text').textContent = 'Offline';
      _updateProfileUI();
    });

    document.getElementById('btn-goto-signin')?.addEventListener('click', () => {
      _hideProfileScreen();
      showAuthScreen();
    });

    document.getElementById('btn-sync-now')?.addEventListener('click', async () => {
      if (!FolioAuth.isOnline() || !FolioAuth.currentUser) {
        toast('Sign in to sync ☁️', 'error'); return;
      }
      await FolioSync.syncAll();
      toast('Sync complete ✓', 'success');
      const sub = document.getElementById('profile-sync-status');
      if (sub) sub.textContent = 'Synced just now';
    });

    document.getElementById('btn-upgrade')?.addEventListener('click', () => {
      _hideProfileScreen();
      document.getElementById('paywall-modal-overlay').classList.remove('hidden');
    });

    document.getElementById('btn-delete-account')?.addEventListener('click', async () => {
      toast('Account deletion requires contacting support.', 'error');
    });
  }

  let _selectedCover = 'rose';

  function openNewJournalModal() {
    _selectedCover = 'rose';
    const preview = document.getElementById('journal-preview-wrap');
    const picker  = document.getElementById('journal-cover-picker');
    document.getElementById('journal-name').value = '';

    // Preview large book
    preview.innerHTML = renderBookCover('rose', 100, 135, 'New Journal', 9);

    // Picker
    picker.innerHTML = Object.keys(COVER_DEFS).map(id => {
      const mini = renderBookCover(id, 48, 66);
      return `<button class="cover-pick-btn ${id === 'rose' ? 'selected' : ''}" data-cover="${id}" aria-label="${id}">${mini}</button>`;
    }).join('');

    picker.querySelectorAll('.cover-pick-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        picker.querySelectorAll('.cover-pick-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        _selectedCover = btn.dataset.cover;
        const name = document.getElementById('journal-name').value || 'My Journal';
        preview.innerHTML = renderBookCover(_selectedCover, 100, 135, name, 9);
      });
    });

    document.getElementById('journal-name').addEventListener('input', function() {
      preview.innerHTML = renderBookCover(_selectedCover, 100, 135, this.value || 'New Journal', 9);
    });

    document.getElementById('journal-modal-overlay').classList.remove('hidden');
  }

  /* ══════════════════════════════
     PAYWALL
  ══════════════════════════════ */
  function _showPaywall(reason) {
    const msgs = {
      journal:  'You\'ve reached the limit of 3 journals on the free plan. Subscribe to Folio Premium for unlimited journals and pages.',
      template: 'This template is part of the Folio Premium collection. Subscribe to access all premium templates and seasonal designs.',
      sticker:  'This sticker is a Folio Premium exclusive. Subscribe to unlock the full sticker & washi tape library.',
    };
    document.getElementById('paywall-body').textContent = msgs[reason] || msgs.journal;
    document.getElementById('paywall-modal-overlay').classList.remove('hidden');
  }

  /* ══════════════════════════════
     INIT — wire everything up
  ══════════════════════════════ */
  async function init() {
    // Seed DB if empty
    await FolioDb.seed();

    // Initialise auth with a 3-second timeout so slow/offline Supabase never blocks startup
    let restoredUser = null;
    try {
      const authTimeout = new Promise(resolve => setTimeout(() => resolve(null), 3000));
      restoredUser = await Promise.race([FolioAuth.init(), authTimeout]);
    } catch(e) {
      restoredUser = null;
    }

    // Auth state listener — handles login/logout after init
    FolioAuth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        hideAuthScreen();
        await _postLogin();
      } else if (event === 'SIGNED_OUT') {
        _updateProfileUI();
        document.getElementById('sync-chip-text').textContent = 'Offline';
        if (!_isOfflineMode) showAuthScreen();
      }
    });

    // Decide: show auth screen or go straight to home
    if (!restoredUser && !_isOfflineMode && FolioAuth.isOnline()) {
      showAuthScreen();
    } else {
      hideAuthScreen();
      if (restoredUser) {
        setTimeout(async () => {
          await FolioSync.syncAll();
          refreshHome();
        }, 1000);
      }
    }

    // Initialise auth screen interactivity
    _initAuthScreen();
    _initProfileScreen();

    // Wire bottom nav
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => switchScreen(btn.dataset.screen));
    });

    // View tabs
    document.querySelectorAll('.view-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        _setActiveTab(tab.dataset.view);
        refreshCalendar();
      });
    });

    // Prev / Next / Clear
    document.getElementById('btn-prev')?.addEventListener('click', () => _navigate(-1));
    document.getElementById('btn-next')?.addEventListener('click', () => _navigate(+1));
    document.getElementById('btn-clear-all')?.addEventListener('click', async () => {
      // Immediate deletion for eco-friendly fast planning
      try {
        const year  = currentDate.getFullYear();
        const month = currentDate.getMonth();

        // Safe visual grid bounds matching monthly.js logic exactly
        const firstDay = new Date(year, month, 1).getDay();
        const startOffset = firstDay;
        const gridStart = new Date(year, month, 1 - startOffset);
        const gridEnd   = new Date(year, month, 1 - startOffset + 41);

        const startStr = gridStart.toISOString().split('T')[0];
        const endStr   = gridEnd.toISOString().split('T')[0];

        const monthlyEvents = await FolioEvents.getEventsForRange(startStr, endStr);
        const idsToDelete = new Set(monthlyEvents.map(e => e.id));
        
        for (const id of idsToDelete) {
          await FolioDb.remove('events', id);
          if (window.FolioSync) FolioSync.deleteEvent(id);
        }
        
        toast(`${idsToDelete.size} events cleared ✓`, 'success');
        // Force full hard reload to guarantee UI refresh regardless of state
        setTimeout(() => window.location.reload(), 400);
      } catch (err) {
        toast('Error: ' + err.message, 'error');
      }
    });

    // FAB — new event
    document.getElementById('btn-new-event')?.addEventListener('click', () => {
      const dateStr = currentView === 'daily'
        ? currentDate.toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0];
      FolioModal.open({
        date: dateStr,
        onSaved:   () => refreshCalendar(),
        onDeleted: () => refreshCalendar(),
      });
    });

    // Home buttons
    document.getElementById('btn-new-journal')?.addEventListener('click', () => openNewJournalModal());
    document.getElementById('btn-view-today')?.addEventListener('click', () => {
      currentDate = new Date(); currentView = 'daily';
      switchScreen('calendar');
    });
    document.getElementById('btn-view-calendar')?.addEventListener('click', () => {
      currentDate = new Date(); currentView = 'daily';
      switchScreen('calendar');
    });
    document.getElementById('btn-see-templates')?.addEventListener('click', () => {
      document.getElementById('templates-scroll').scrollIntoView({ behavior:'smooth' });
    });

    // Journal modal
    document.getElementById('btn-save-journal')?.addEventListener('click', async () => {
      const name = (document.getElementById('journal-name').value || '').trim();
      if (!name) { toast('Give your journal a name 📝', 'error'); return; }
      const j = await FolioEvents.createJournal(name, _selectedCover);
      if (!j) { _showPaywall('journal'); return; }
      document.getElementById('journal-modal-overlay').classList.add('hidden');
      toast(`"${name}" created! 📓`, 'success');
      refreshHome();
    });
    document.getElementById('btn-cancel-journal')?.addEventListener('click', () => {
      document.getElementById('journal-modal-overlay').classList.add('hidden');
    });
    document.getElementById('journal-modal-close')?.addEventListener('click', () => {
      document.getElementById('journal-modal-overlay').classList.add('hidden');
    });
    document.getElementById('journal-modal-overlay')?.addEventListener('click', e => {
      if (e.target === e.currentTarget) e.currentTarget.classList.add('hidden');
    });

    // Paywall
    document.getElementById('btn-paywall-cancel')?.addEventListener('click', () => {
      document.getElementById('paywall-modal-overlay').classList.add('hidden');
    });
    document.getElementById('btn-subscribe')?.addEventListener('click', () => {
      toast('Redirecting to subscription… 🌟', 'success');
      setTimeout(() => document.getElementById('paywall-modal-overlay').classList.add('hidden'), 1500);
    });
    document.getElementById('paywall-modal-overlay')?.addEventListener('click', e => {
      if (e.target === e.currentTarget) e.currentTarget.classList.add('hidden');
    });

    // Init modal
    FolioModal.init();

    // Schedule any saved reminders
    FolioNotifications.scheduleAll();

    // Request notification permission
    setTimeout(() => FolioNotifications.requestPermission(), 3000);

    // Watch connectivity
    FolioSync.watchConnectivity();

    // Activate home screen
    document.getElementById('screen-home').classList.add('active');
    currentScreen = 'home';
    await refreshHome();

    // PRE-RENDER calendar in background
    setTimeout(() => {
      const test = document.getElementById('calendar-content');
      if (test) FolioMonthly.render(test, currentDate, () => {}, () => {});
    }, 500);

    // Hide splash — now that home is ready
    document.getElementById('splash-screen').classList.add('hidden');
  }

  // Hard safety net: always hide splash after 5s no matter what
  setTimeout(() => {
    const s = document.getElementById('splash-screen');
    if (s) s.classList.add('hidden');
  }, 5000);

  /* ══════════════════════════════
     EXPOSE GLOBAL API
  ══════════════════════════════ */
  window.FolioApp = {
    toast,
    showPopup,
    hidePopup,
    refreshCurrentView,
    switchScreen,
    showAuthScreen,
  };

  // Boot on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
