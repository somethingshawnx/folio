/* ─── Folio Supabase Client initialisation ─── */
(function() {
  'use strict';

  function isConfigured() {
    return (
      window.FolioConfig &&
      FolioConfig.supabaseUrl  &&
      FolioConfig.supabaseKey  &&
      !FolioConfig.supabaseUrl.startsWith('YOUR_') &&
      !FolioConfig.supabaseKey.startsWith('YOUR_') &&
      !FolioConfig.offlineOnly
    );
  }

  let client = null;

  if (isConfigured() && window.supabase) {
    try {
      client = window.supabase.createClient(
        FolioConfig.supabaseUrl,
        FolioConfig.supabaseKey,
        {
          auth: {
            persistSession:    true,
            storageKey:        'folio-auth-session',
            autoRefreshToken:  true,
            detectSessionInUrl:true,
          },
        }
      );
      console.log('[Folio] Supabase client initialised ✓');
    } catch (err) {
      console.warn('[Folio] Supabase init failed — running offline only:', err.message);
    }
  } else {
    console.log('[Folio] No Supabase config — running offline-only mode');
  }

  window.FolioSupabase = client; // null if offline-only or unconfigured
})();
