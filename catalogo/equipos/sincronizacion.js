window.CatalogSync = (() => {
  let session;
  let ordersContext;
  const scopes = new Map();
  const brandNames = new Map();
  const photos = new Map();
  const inflightGets = new Map();
  const conflictLogKey = "smartfit.catalog.conflicts.v1";
  const conflictRows = new Map();
  const conflictStorageThrottle = new Map();
  let conflictRowsLoaded = false;
  let photoBytes = 0;
  const photoLimit = 32 * 1024 * 1024;
  function forgetPhoto(key) {
    const entry = photos.get(key);
    if (entry?.blob) photoBytes -= entry.blob.size;
    photos.delete(key);
  }
  function clearPhotos() { photos.clear(); photoBytes = 0; }
  const cleanLogText = (value, max = 120) => String(value ?? "").replace(/[\r\n\t|]+/g, " ").trim().slice(0, max);
  function loadConflictRows() {
    if (conflictRowsLoaded) return;
    conflictRowsLoaded = true;
    try {
      const saved = JSON.parse(localStorage.getItem(conflictLogKey) || "[]");
      if (Array.isArray(saved)) for (const row of saved.slice(-250)) {
        if (row && typeof row.fingerprint === "string" && typeof row.firstSeen === "string") conflictRows.set(row.fingerprint, row);
      }
    } catch { /* Si el almacenamiento está bloqueado, el registro sigue disponible en memoria. */ }
  }
  function persistConflictRows() {
    try { localStorage.setItem(conflictLogKey, JSON.stringify([...conflictRows.values()].slice(-250))); }
    catch { /* La descarga de texto sigue disponible durante esta sesión. */ }
  }
  async function recordEditConflict(details = {}) {
    try {
      loadConflictRows();
      const brand = cleanLogText(details.brand, 48);
      const model = cleanLogText(details.model, 72);
      const viewId = cleanLogText(details.viewId, 72);
      const viewName = cleanLogText(details.viewName, 100);
      const action = cleanLogText(details.action, 40) || "edicion";
      const items = (Array.isArray(details.items) ? details.items : []).slice(0, 40).map(part => ({
        item: cleanLogText(part?.item, 40),
        reference: cleanLogText(part?.reference, 80),
        sap: cleanLogText(part?.sap, 80),
      }));
      const identity = JSON.stringify([brand, model, viewId, action, items]);
      let fingerprint;
      if (crypto.subtle?.digest) {
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(identity));
        fingerprint = [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, "0")).join("");
      } else {
        let hash = 2166136261;
        for (let index = 0; index < identity.length; index++) hash = Math.imul(hash ^ identity.charCodeAt(index), 16777619);
        fingerprint = (hash >>> 0).toString(16).padStart(8, "0");
      }
      const now = new Date().toISOString();
      const current = conflictRows.get(fingerprint);
      const row = current ? { ...current, lastSeen: now, occurrences: current.occurrences + 1 }
        : { fingerprint, firstSeen: now, lastSeen: now, occurrences: 1, brand, model, viewId, viewName, action, code: cleanLogText(details.code, 16) || "PT409", items };
      conflictRows.delete(fingerprint);
      conflictRows.set(fingerprint, row);
      const lastPersisted = conflictStorageThrottle.get(fingerprint) || 0;
      if (!current || Date.now() - lastPersisted >= 15000) {
        while (conflictRows.size > 250) conflictRows.delete(conflictRows.keys().next().value);
        persistConflictRows();
        conflictStorageThrottle.set(fingerprint, Date.now());
      }
      return row;
    } catch { return null; }
  }
  function downloadConflictLog() {
    loadConflictRows();
    const rows = [...conflictRows.values()].sort((a, b) => a.firstSeen.localeCompare(b.firstSeen));
    const lines = ["Registro local de conflictos del Catálogo SmartFit", "Fechas en UTC. Un registro agrupa conflictos de la misma ruta y pieza.", ""];
    for (const row of rows) {
      const route = [row.brand, row.model, row.viewId, ...(row.items || []).map(part => [
        part.item && `item-${encodeURIComponent(part.item)}`, part.reference && `ref-${encodeURIComponent(part.reference)}`, part.sap && `sap-${encodeURIComponent(part.sap)}`,
      ].filter(Boolean).join("/") || "pieza-sin-codigo")].filter(Boolean).join("/");
      lines.push(`${row.firstSeen} | última=${row.lastSeen} | ruta=${route || "no-disponible"} | vista=${row.viewName || row.viewId || "no-disponible"} | acción=${row.action} | error=${row.code} | repeticiones=${row.occurrences}`);
    }
    const blob = new Blob([lines.join("\n") + "\n"], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `catalogo-conflictos-${new Date().toISOString().replace(/[:.]/g, "-")}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return rows.length;
  }
  function trimPhotos() {
    for (const [key, entry] of photos) {
      if (photoBytes <= photoLimit && photos.size <= 64) break;
      if (!entry.pending) forgetPhoto(key);
    }
  }
  const bucket = "catalogo-fotos-compartidas";

  async function request(path, options = {}) {
    if (!session) throw new Error("Inicia sesión para conectar el catálogo.");
    const current = session;
    const { url, key, getToken } = current;
    const token = await getToken();
    if (session !== current) throw new Error("La sesión cambió.");
    const started = performance.now();
    const target = url + path;
    const method = String(options.method || "GET").toUpperCase();
    const fetchOptions = {
      ...options,
      cache: "no-store",
      headers: { apikey: key, Authorization: `Bearer ${token}`, ...options.headers },
    };
    if (method !== "GET") {
      return fetch(target, fetchOptions).finally(() => window.catalogMeasure?.("Catálogo · petición", started));
    }
    const requestKey = `${token}\n${target}`;
    let pending = inflightGets.get(requestKey);
    if (!pending) {
      pending = fetch(target, fetchOptions)
        .finally(() => window.catalogMeasure?.("Catálogo · petición", started))
        .finally(() => { if (inflightGets.get(requestKey) === pending) inflightGets.delete(requestKey); });
      inflightGets.set(requestKey, pending);
    }
    return (await pending).clone();
  }

  async function checked(response) {
    if (response.ok) return response;
    const detail = await response.json().catch(() => null);
    throw Object.assign(new Error(detail?.message || `Supabase devolvió un error (${response.status}).`), {
      code: detail?.code, status: response.status,
    });
  }

  const photoPath = (item, model = "") => `/storage/v1/object/${bucket}/mtm3839/${model ? model + "/" : ""}${encodeURIComponent(item)}`;
  const canWrite = () => ["administrador", "supervisor", "bodega"].includes(session?.role);
  const changed = modelId => {
    brandNames.clear();
    window.dispatchEvent(new CustomEvent("catalog-data-changed", { detail: { modelId } }));
  };
  const scopedChange = (row, prefix) => {
    const { global: shared, ...change } = row;
    if (shared && (!['nombre','foto'].includes(row.tipo) || !row.clave.startsWith("pieza:"))) throw new Error("Dato compartido inválido.");
    return { ...change, clave: shared ? row.clave : prefix + row.clave };
  };
  async function readBrandNames(brand, force = false) {
    // Metadatos de piezas, sin descargar archivos; una lectura por familia.
    if (!/^[a-z0-9-]+$/.test(brand)) throw new Error("Marca inválida.");
    const cacheKey=window.catalogPartFamily?.(brand) || brand;
    const cached = brandNames.get(cacheKey);
    if (cached?.pending) return cached.pending;
    if (!force && cached?.rows && Date.now() - cached.time < 5000) return cached.rows;
    const current = session;
    const entry = {};
    const aliases = window.catalogPartBrands?.(brand) || [brand];
    const family = window.catalogPartFamily?.(brand) || brand;
    const patterns = [...new Set([family,...aliases])].map(id=>`clave.like.pieza:${id}:*`);
    aliases.forEach(id=>patterns.push(`clave.like.modelo:${id}-*`));
    if (aliases.includes("hammer-strength")) patterns.push("clave.like.modelo:hs-abc:*");
    if (brand === "matrix") patterns.push("clave.like.modelo:e-es-f:*");
    if (brand === "matrix") patterns.push("and(clave.not.like.modelo:*,clave.not.like.pieza:*)");
    if (brand === "movement") patterns.push("clave.like.modelo:rt-g2:*");
    entry.pending = (async () => {
      const rows = [];
      for (let offset = 0; ; offset += 500) {
        const response = await checked(await request(`/rest/v1/rpc/catalogo_cambios?tipo=in.(nombre,foto,referencia,marcador)&or=${encodeURIComponent("(" + patterns.join(",") + ")")}&order=clave&limit=500&offset=${offset}`));
        const page = await response.json();
        rows.push(...page);
        if (page.length < 500) break;
      }
      if (current !== session) throw new Error("La sesión cambió.");
      entry.rows = cached?.rows && JSON.stringify(cached.rows) === JSON.stringify(rows) ? cached.rows : rows;
      entry.time = Date.now();
      return entry.rows;
    })().finally(() => {
      entry.pending = null;
      if (!entry.rows && brandNames.get(cacheKey) === entry) brandNames.delete(cacheKey);
    });
    brandNames.set(cacheKey, entry);
    return entry.pending;
  }

  function modelScope(id) {
    const model = id === "t600x-sf" ? "" : id;
    if (model && !/^[a-z0-9-]+$/.test(model)) throw new Error("Modelo inválido.");
    if (scopes.has(model)) return scopes.get(model);
    const prefix = model ? "modelo:" + model + ":" : "";
    let snapshot;
    let snapshotSession;
    let loadedAt = 0;
    let pending;
    let generation = 0;
    const scope = {
      get active() { return Boolean(session); },
      get canWrite() { return canWrite(); },
      async read(force = false) {
        if (!force && snapshot && snapshotSession === session && Date.now() - loadedAt < 5000) return snapshot;
        if (pending) return pending;
        const current = session;
        const revision = generation;
        pending = (async () => {
          const entries = [];
          const filter = prefix ? "clave=like." + encodeURIComponent(prefix + "*") : "clave=not.like.modelo%3A*";
          for (let offset = 0; ; offset += 500) {
            const response = await checked(await request(
              `/rest/v1/rpc/catalogo_cambios?order=tipo,clave&limit=500&offset=${offset}&${filter}`
            ));
            const page = await response.json();
            entries.push(...page.map(row => ({ ...row, clave: prefix ? row.clave.slice(prefix.length) : row.clave })));
            if (page.length < 500) break;
          }
          if (current !== session || revision !== generation) throw new Error("La sesión o el catálogo cambió. Vuelve a intentar.");
          if (!snapshot || snapshotSession !== session || JSON.stringify(snapshot) !== JSON.stringify(entries)) snapshot = entries;
          snapshotSession = session;
          loadedAt = Date.now();
          return snapshot;
        })().finally(() => { pending = null; });
        return pending;
      },
      async save(changes) {
        if (!canWrite()) throw new Error("Tu perfil no permite editar el catálogo.");
        await checked(await request("/rest/v1/rpc/catalogo_guardar_cambios", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cambios: changes.map(row => scopedChange(row, prefix)) }),
        }));
        generation++;
        loadedAt = 0;
        changed(id);
      },
      async edit(changes, conflictContext = {}) {
        if (!canWrite()) throw new Error("Tu perfil no permite editar el catálogo.");
        try {
          await checked(await request("/rest/v1/rpc/catalogo_editar", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ cambios: changes.map(row => scopedChange(row, prefix)) }),
          }));
        } catch (error) {
          if (error.code === "PT409" || error.code === "40001") {
            const firstValue = changes.find(row => row?.valor)?.valor;
            const modelInfo = window.catalogManuals?.find(entry => entry.id === id);
            const fallbackItems = changes.map(row => row?.valor?.part ||
              (row?.valor?.callout?.item ? { item: row.valor.callout.item } : row?.clave ? { item: row.clave } : null)).filter(Boolean);
            await recordEditConflict({
              brand: conflictContext.brand || modelInfo?.brand || (id.startsWith("hs-") ? "hammer-strength" : ""),
              model: conflictContext.model || id,
              viewId: conflictContext.viewId || firstValue?.viewId || "",
              viewName: conflictContext.viewName || "",
              action: conflictContext.action || [...new Set(changes.map(row => row.tipo))].join(","),
              code: error.code,
              items: conflictContext.items?.length ? conflictContext.items : fallbackItems,
            });
          }
          throw error;
        }
        generation++;
        loadedAt = 0;
        changed(id);
      },
      async readPhoto(item, version) {
        if (!session) throw new Error("Inicia sesión para conectar el catálogo.");
        const current = session;
        const key = photoPath(item, item.startsWith('pieza:') ? 'piezas' : model);
        // Solo reutilizar originales cuya revisión fue confirmada por el catálogo.
        const revision = typeof version === "string" && version ? version : null;
        const cached = photos.get(key);
        if (cached && cached.version === revision) {
          if (cached.pending) return cached.pending;
          if (revision) {
            photos.delete(key); photos.set(key, cached);
            return cached.blob;
          }
        }
        forgetPhoto(key);
        const entry = { version: revision };
        const started = performance.now();
        entry.pending = (async () => {
          const response = await request(key.replace("/object/", "/object/authenticated/"));
          let blob = null;
          let missing = response.status === 404;
          if (response.status === 400) {
            const error = await response.clone().json().catch(() => null);
            missing = String(error?.statusCode) === "404";
          }
          if (!missing) { await checked(response); blob = await response.blob(); }
          if (current !== session) throw new Error("La sesión cambió.");
          if (photos.get(key) !== entry) throw new Error("La fotografía cambió. Vuelve a intentar.");
          if (photos.get(key) === entry && revision) {
            entry.blob = blob;
            photoBytes += blob?.size || 0;
          }
          return blob;
        })().finally(() => {
          entry.pending = null;
          if (photos.get(key) === entry && (!revision || !("blob" in entry))) forgetPhoto(key);
          trimPhotos();
          window.catalogMeasure?.("Catálogo · descargar foto", started);
        });
        photos.set(key, entry);
        return entry.pending;
      },
      async savePhoto(item, blob) {
        if (!canWrite()) throw new Error("Tu perfil no permite publicar fotos.");
        const shared = item.startsWith('pieza:');
        const path = photoPath(item, shared ? 'piezas' : model);
        forgetPhoto(path);
        await checked(await request(path, {
          method: "POST", headers: { "Content-Type": blob.type, "x-upsert": "true" }, body: blob,
        }));
        await scope.save([{ tipo: "foto", clave: item, valor: crypto.randomUUID(), global:shared }]);
      },
      async importPhoto(item, blob) {
        if (!canWrite()) throw new Error("Tu perfil no permite compartir fotos.");
        const shared=item.startsWith('pieza:');
        const path=photoPath(item,shared?'piezas':model);
        forgetPhoto(path);
        const response = await request(path, {
          method: "POST", headers: { "Content-Type": blob.type, "x-upsert": "false" }, body: blob,
        });
        if (!response.ok) {
          const error = await response.clone().json().catch(() => null);
          if (response.status === 409 || String(error?.statusCode) === "409" || error?.error === "Duplicate") return false;
          await checked(response);
        }
        await scope.edit([{ tipo: "foto", clave: item, valor: crypto.randomUUID(), expected: null, global:shared }]);
        return true;
      },
      async removePhoto(item) {
        if (!canWrite()) throw new Error("Tu perfil no permite eliminar fotos.");
        const shared = item.startsWith('pieza:');
        const photoModel = shared ? 'piezas' : model;
        forgetPhoto(photoPath(item, photoModel));
        await checked(await request(`/storage/v1/object/${bucket}`, {
          method: "DELETE", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prefixes: [`mtm3839/${photoModel ? photoModel + "/" : ""}${item}`] }),
        }));
        await scope.save([{ tipo: "foto", clave: item, valor: "", global:shared }]);
      },
    };
    scopes.set(model, scope);
    return scope;
  }

  return {
    connect(settings) { session = settings; ordersContext = null; scopes.clear(); brandNames.clear(); clearPhotos(); },
    disconnect() { session = null; ordersContext = null; scopes.clear(); brandNames.clear(); clearPhotos(); window.dispatchEvent(new Event('catalog-session-ended')); },
    get role() { return session?.role || ''; },
    async readOrdersContext() {
      if (!session) throw new Error('Inicia sesión para consultar Pedidos.');
      if (ordersContext?.pending) return ordersContext.pending;
      if (ordersContext?.data && Date.now()-ordersContext.time < 60000) return ordersContext.data;
      const current = session;
      const entry = {};
      entry.pending = (async () => {
        const response = await checked(await request('/rest/v1/rpc/catalogo_pedidos_contexto', { method:'POST', headers:{'Content-Type':'application/json'}, body:'{}' }));
        const data = await response.json();
        if (current !== session) throw new Error('La sesión cambió.');
        if (!['administrador','supervisor','bodega'].includes(data?.role) ||
          !Array.isArray(data.sites) || !Array.isArray(data.technicians) ||
          data.allSites !== ['administrador','bodega'].includes(data.role) ||
          data.sites.some(row=>!row.id || typeof row.name !== 'string') ||
          data.technicians.some(row=>!row.id || typeof row.name !== 'string' || !Array.isArray(row.siteIds))) throw new Error('Alcance de Pedidos inválido.');
        entry.data = data; entry.time = Date.now(); return data;
      })().finally(() => { entry.pending = null; if (!entry.data && ordersContext === entry) ordersContext = null; });
      ordersContext = entry;
      return entry.pending;
    },
    readBrandNames,
    recordEditConflict,
    downloadConflictLog,
    forModel: modelScope,
    get active() { return Boolean(session); },
    get canWrite() { return canWrite(); },
    async readInventory() {
      const records = [];
      for (let offset = 0; ; offset += 500) {
        const response = await checked(await request(
          `/rest/v1/rpc/catalogo_inventario?order=id&limit=500&offset=${offset}`
        ));
        const page = await response.json();
        records.push(...page);
        if (page.length < 500) return records;
      }
    },
    async saveInventory(record, version = 0, createOnly = false) {
      const response = await checked(await request("/rest/v1/rpc/catalogo_inventario_guardar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registro: record, version_esperada: version, solo_crear: createOnly }),
      }));
      const result = await response.json();
      const saved = Array.isArray(result) ? result[0] : result;
      if (!saved?.id || !Array.isArray(saved.links) || !Number.isInteger(saved.version)) {
        throw new Error("No se pudo confirmar el guardado del inventario.");
      }
      return saved;
    },
    async removeInventory(id, version) {
      await checked(await request("/rest/v1/rpc/catalogo_inventario_eliminar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registro_id: id, version_esperada: version }),
      }));
    },
    read(force = false) { return modelScope("t600x-sf").read(force); },
    save(changes) { return modelScope("t600x-sf").save(changes); },
    edit(changes, conflictContext) { return modelScope("t600x-sf").edit(changes, conflictContext); },
    readPhoto(item) { return modelScope("t600x-sf").readPhoto(item); },
    savePhoto(item, blob) { return modelScope("t600x-sf").savePhoto(item, blob); },
    removePhoto(item) { return modelScope("t600x-sf").removePhoto(item); },
  };
})();

