/* ─── Folio Auth — authentication flows ─── */
(function() {
  'use strict';

  let currentUser    = null;
  let _stateListeners = [];

  /* ── Check if Supabase is available ── */
  function isOnline() {
    return !!window.FolioSupabase;
  }

  /* ── Sign Up ── */
  async function signUp(email, password, displayName) {
    if (!isOnline()) return { error: { message: 'No cloud connection' } };
    const { data, error } = await FolioSupabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName || email.split('@')[0] } },
    });
    if (!error && data.user) currentUser = data.user;
    return { data, error };
  }

  /* ── Sign In ── */
  async function signIn(email, password) {
    if (!isOnline()) return { error: { message: 'No cloud connection' } };
    const { data, error } = await FolioSupabase.auth.signInWithPassword({ email, password });
    if (!error && data.user) currentUser = data.user;
    return { data, error };
  }

  /* ── Google OAuth ── */
  async function signInWithGoogle() {
    if (!isOnline()) return { error: { message: 'No cloud connection' } };
    const { error } = await FolioSupabase.auth.signInWithOAuth({
      provider: 'google',
      options:  { redirectTo: window.location.origin + window.location.pathname },
    });
    return { error };
  }

  /* ── Sign Out ── */
  async function signOut() {
    if (!isOnline()) return { error: null };
    const { error } = await FolioSupabase.auth.signOut();
    currentUser = null;
    _notifyListeners('SIGNED_OUT', null);
    return { error };
  }

  /* ── Reset Password ── */
  async function resetPassword(email) {
    if (!isOnline()) return { error: { message: 'No cloud connection' } };
    const { error } = await FolioSupabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + window.location.pathname,
    });
    return { error };
  }

  /* ── Get User ── */
  function getUser() { return currentUser; }

  /* ── Get Display Name ── */
  function getDisplayName() {
    if (!currentUser) return 'Guest';
    return (
      currentUser.user_metadata?.display_name ||
      currentUser.user_metadata?.full_name     ||
      currentUser.email?.split('@')[0]         ||
      'User'
    );
  }

  /* ── Get Avatar Initial ── */
  function getInitial() {
    const n = getDisplayName();
    return n.charAt(0).toUpperCase();
  }

  /* ── Get Email ── */
  function getEmail() {
    return currentUser?.email || '';
  }

  /* ── Auth state listeners ── */
  function onAuthStateChange(cb) {
    _stateListeners.push(cb);
    return () => { _stateListeners = _stateListeners.filter(l => l !== cb); };
  }
  function _notifyListeners(event, session) {
    _stateListeners.forEach(cb => cb(event, session));
  }

  /* ── Initialise: restore session from Supabase storage ── */
  async function init() {
    if (!isOnline()) return null;

    // Listen to all auth state changes from Supabase
    FolioSupabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        currentUser = session.user;
      } else {
        currentUser = null;
      }
      _notifyListeners(event, session);
    });

    // Try to restore existing session
    const { data: { session } } = await FolioSupabase.auth.getSession();
    if (session?.user) {
      currentUser = session.user;
      return session.user;
    }
    return null;
  }

  window.FolioAuth = {
    init,
    signUp,
    signIn,
    signInWithGoogle,
    signOut,
    resetPassword,
    getUser,
    getEmail,
    getDisplayName,
    getInitial,
    onAuthStateChange,
    get currentUser() { return currentUser; },
    isOnline,
  };
})();
