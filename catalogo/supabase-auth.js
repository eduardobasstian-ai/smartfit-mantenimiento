/* Cliente público para el inicio de sesión por usuario/RUT. La clave publishable
   puede estar en el frontend; la service_role se usa solo dentro de la Edge Function. */
(function (global) {
  "use strict";

  const SUPABASE_URL = "https://acmcksmiqrfrxopceies.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_uWaLgff_Xc03iC68QpUUuQ_QkmCLLGy";
  const LOGIN_FUNCTION_URL = `${SUPABASE_URL}/functions/v1/login-by-username`;
  const SESSION_KEY = "smartfit.catalog.session.v1";
  let database, queue = Promise.resolve(), signedOut = false;
  let channel;
  try { channel = new BroadcastChannel('smartfit.catalog.auth'); } catch (_) { /* Navegadores sin canales. */ }
  function serial(action) {
    const pending = queue.then(action);
    queue = pending.catch(() => {});
    return pending;
  }
  function openDatabase() {
    if (database) return database;
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open('smartfit-catalog-session-v1', 1);
      let expired = false;
      const timer = setTimeout(() => { expired = true; reject(new Error('Almacenamiento no disponible.')); }, 3000);
      request.onupgradeneeded = () => request.result.createObjectStore('session');
      request.onerror = () => { clearTimeout(timer); reject(request.error); };
      request.onsuccess = () => {
        clearTimeout(timer);
        const db = request.result;
        if (expired) { db.close(); return; }
        db.onversionchange = () => { db.close(); database = null; };
        resolve(db);
      };
    }).catch(error => { database = null; throw error; });
    return database;
  }
  async function stored(operation, value) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('session', operation === 'get' ? 'readonly' : 'readwrite');
      const store = tx.objectStore('session');
      const request = operation === 'get' ? store.get('current') : store.put(value, 'current');
      let result;
      request.onsuccess = () => { result = request.result; };
      tx.oncomplete = () => resolve(result);
      tx.onerror = tx.onabort = () => reject(tx.error || request.error || new Error('No se pudo guardar la sesión.'));
    });
  }
  function compact(auth) {
    if (!auth?.access_token || !auth?.refresh_token) throw new Error('La sesión recibida está incompleta.');
    return { access_token: auth.access_token, refresh_token: auth.refresh_token,
      expires_at: auth.expires_at, expires_in: auth.expires_in, token_type: auth.token_type || 'bearer' };
  }
  function readSession() {
    return serial(async () => {
      if (signedOut) return null;
      let current, legacy;
      try { current = await stored('get'); } catch (_) {}
      try { legacy = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (_) {}
      const auth = !current || (legacy?.saved_at || 0) > (current.saved_at || 0) ? legacy : current;
      return auth?.signedOut ? null : auth?.access_token && auth?.refresh_token ? auth : null;
    });
  }
  function saveSession(auth) {
    const value = { ...compact(auth), saved_at: Date.now() };
    return serial(async () => {
      try {
        await stored('put', value);
        // Se retira únicamente la sesión antigua, nunca fotos ni ediciones.
        try { localStorage.removeItem(SESSION_KEY); } catch (_) {}
      } catch (_) {
        try { localStorage.setItem(SESSION_KEY, JSON.stringify(value)); }
        catch (_) { throw new Error('No se pudo guardar la sesión. Permite el almacenamiento de este sitio y vuelve a intentar; tus datos del catálogo se conservan.'); }
      }
      signedOut = false;
      return value;
    });
  }
  async function login(username, password) {
    const normalizedUsername = String(username || "").trim();
    if (!normalizedUsername) throw new Error("Ingresa tu RUT o nombre de usuario.");
    const response = await fetch(LOGIN_FUNCTION_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      },
      body: JSON.stringify({ username: normalizedUsername, password: String(password || "") }),
    });

    let result = {};
    try { result = await response.json(); } catch (error) { /* respuesta vacía */ }
    if (!response.ok) throw new Error(result.error || "No se pudo iniciar sesión.");
    if (!result.user || !result.auth?.access_token || !result.auth?.refresh_token) {
      throw new Error("La respuesta de autenticación está incompleta.");
    }

    await saveSession(result.auth);
    return result.user;
  }

  function clearSession() {
    signedOut = true;
    return serial(async () => {
      try { await stored('put', { signedOut: true, saved_at: Date.now() }); } catch (_) {}
      try { localStorage.removeItem(SESSION_KEY); } catch (_) {}
      try { channel?.postMessage('signed-out'); } catch (_) {}
    });
  }
  if (channel) channel.onmessage = event => {
    if (event.data === 'signed-out') global.dispatchEvent(new Event('catalog-auth-signout'));
  };

  global.SmartFitSupabaseAuth = { login, clearSession, readSession, saveSession, SESSION_KEY };
})(window);
