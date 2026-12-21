window.createCatalogInventory = (brands, models) => {
  const $ = id => document.getElementById(id);
  const key = "smartfit.catalog.inventory.v1";
  const sharedKey = "smartfit.catalog.inventory.shared.v1";
  const importedKey = "smartfit.catalog.inventory.imported.v1";
  const dialog = $("inventoryDialog");
  const form = $("inventoryForm");
  const search = $("inventorySearch");
  const brandFilter = $("inventoryBrand");
  const modelFilter = $("inventoryModel");
  const picker = $("inventoryPicker");
  const addLink = $("inventoryAddLink");
  const shared = $("inventoryShared");
  const modelsDialog = $("inventoryModelsDialog");
  const modelChoices = $("inventoryModelChoices");
  const modelSearch = $("inventoryModelSearch");
  const modelDraftList = $("inventoryModelDraft");
  const selectedModelsList = $("inventorySelectedModels");
  const quantity = $("inventoryQuantity");
  const untracked = $("inventoryUntracked");
  const formStatus = $("inventoryFormStatus");
  const inventorySearch = $("inventoryListSearch");
  const inventoryBrand = $("inventoryListBrand");
  const esc = value => String(value ?? "").replace(/[&<>"']/g, char =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  const normalize = value => String(value ?? "").normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
  const sources = new Map([
    ["t600x-sf", ["Matrix-T600X-SF:MTM3839-00", false]],
    ["e-es-f", ["Matrix-E-ES-F:MEP1354-00", false]],
    ["hs-abc", ["Hammer-HS-ABC", true]],
    ["rt-g2", ["Movement-RT-G2", true]],
    ...window.catalogManuals.map(({ id }) => [id, [id, true, true]]),
  ]);
  const brandNames = new Map(brands);
  const catalogModels = models.filter(model => sources.has(model.id));
  const modelsById = new Map(catalogModels.map(model => [model.id, model]));
  inventoryBrand.innerHTML += brands
    .filter(([id]) => catalogModels.some(model => model.brand === id))
    .sort(([, a], [, b]) => a.localeCompare(b, "es"))
    .map(([, name]) => `<option value="${esc(name)}">${esc(name)}</option>`).join("");
  brandFilter.innerHTML = '<option value="">Selecciona una marca</option>' + brands
    .filter(([id]) => catalogModels.some(model => model.brand === id))
    .map(([id, name]) => `<option value="${esc(id)}">${esc(name)}</option>`).join("");
  const indexes = new Map();
  const partPhotos = new Map();
  let inventoryMarkup;
  const brandSelections=new Set();
  let equipmentSearch;
  let searchModule;
  const brandSearchReady=new Set(), brandSearchPending=new Map(), brandSearchErrors=new Set();
  const brandSearchWarnings=new Set();
  let modelSearchTimer;
  async function prepareEquipmentSearch(){
    if(!modelsDialog.open || !modelSearch.value.trim() || !brandSelections.size)return;
    if(!searchModule)searchModule=window.catalogLoadScript('inventario-busqueda.js').then(()=>{equipmentSearch=window.createCatalogEquipmentSearch();}).catch(error=>{searchModule=null;throw error;});
    await searchModule;
    await Promise.all([...brandSelections].map(brand=>{
      if(brandSearchReady.has(brand))return;
      if(brandSearchPending.has(brand))return brandSearchPending.get(brand);
      const revision=sessionVersion;
      const showAvailable=()=>{if(revision===sessionVersion){brandSearchReady.add(brand);if(modelsDialog.open)renderModelChoices(false);}};
      const task=equipmentSearch.prepare(brand,showAvailable).then(result=>{if(revision===sessionVersion){brandSearchReady.add(brand);if(result?.partial)brandSearchWarnings.add(brand);else brandSearchWarnings.delete(brand);}}).catch(()=>{if(revision===sessionVersion)brandSearchErrors.add(brand);}).finally(()=>{if(brandSearchPending.get(brand)===task)brandSearchPending.delete(brand);if(revision===sessionVersion&&modelsDialog.open)renderModelChoices(false);});
      brandSearchPending.set(brand,task);return task;
    }));
  }
  const brandChoices=document.createElement('fieldset');
  brandChoices.className='inventory-brand-choices';
  brandChoices.innerHTML='<legend>Selecciona las marcas</legend>'+brands.filter(([id])=>catalogModels.some(model=>model.brand===id)).map(([id,name])=>`<label><input type="checkbox" value="${esc(id)}"> ${esc(name)}</label>`).join('');
  modelSearch.closest('label').before(brandChoices);
  brandChoices.onchange=()=>{brandSelections.clear();brandChoices.querySelectorAll('input:checked').forEach(input=>brandSelections.add(input.value));renderModelChoices();};
  const thumbnails = window.createCatalogInventoryPhotos();
  const pickerErrors = new Set();
  let matrixChanges;
  let loading;
  let matrixRefreshedAt = 0;
  let sessionVersion = 0;
  let links = [];
  let selectedModels = [];
  let modelDraft = new Set();
  let assigningModel = "";
  let editing = null;
  let stockRaw;
  let stockCache = [];
  let sharedRecords = parseStored(storedValue(sharedKey), null);
  if (!Array.isArray(sharedRecords)) sharedRecords = null;
  let inventoryLoading;
  let inventoryReady = false;
  let inventorySkeletonStartedAt = null;
  let inventoryWriting = false;
  let lastInventoryRead = 0;
  let editingVersion = 0;

  function records() {
    if (sharedRecords) return sharedRecords;
    const raw = storedValue(key);
    if (raw !== stockRaw) {
      stockRaw = raw;
      const stored = parseStored(raw, []);
      stockCache = Array.isArray(stored) ? stored : [];
    }
    return stockCache;
  }

  function cacheInventory(rows) {
    sharedRecords = rows;
    try { localStorage.setItem(sharedKey, JSON.stringify(rows)); } catch { /* Se conserva la copia en memoria. */ }
  }

  function inventoryError(error) {
    if (error.code === "40001" || error.code === "23505") {
      inventoryReady = false;
      lastInventoryRead = 0;
    }
    return error.message || "No se pudo conectar el inventario compartido.";
  }

  async function syncInventory(force = false) {
    if (!window.CatalogSync.active || inventoryWriting) return;
    if (inventoryLoading) return inventoryLoading;
    if (!force && Date.now() - lastInventoryRead < 5000) return;
    const version = sessionVersion;
    inventoryLoading = (async () => {
      if (inventorySkeletonStartedAt === null) $("inventoryStatus").textContent = "Sincronizando inventario…";
      let rows = await window.CatalogSync.readInventory();
      if (version !== sessionVersion) return;
      let failedImport = false;
      if (window.CatalogSync.canWrite) {
        const legacy = parseStored(storedValue(key), []);
        const savedImports = parseStored(storedValue(importedKey), []);
        const migrated = new Set(Array.isArray(savedImports) ? savedImports : []);
        let imported = false;
        for (const record of Array.isArray(legacy) ? legacy : []) {
          if (!record?.id || !record.links?.length || migrated.has(record.id)) continue;
          if (version !== sessionVersion) return;
          try {
            await window.CatalogSync.saveInventory(record, 0, true);
            migrated.add(record.id);
            imported = true;
          } catch {
            failedImport = true;
          }
        }
        if (version !== sessionVersion) return;
        try { localStorage.setItem(importedKey, JSON.stringify([...migrated])); } catch {}
        if (imported) rows = await window.CatalogSync.readInventory();
      }
      if (version !== sessionVersion) return;
      const inventoryChanged = !inventoryReady || JSON.stringify(rows) !== JSON.stringify(sharedRecords);
      if (inventoryChanged) cacheInventory(rows);
      inventoryReady = true;
      lastInventoryRead = Date.now();
      if (inventorySkeletonStartedAt !== null) {
        if (!$("inventoryView").hidden) await window.catalogWaitForSkeleton(inventorySkeletonStartedAt);
        if (version !== sessionVersion) return;
        inventorySkeletonStartedAt = null;
        $("inventoryList").removeAttribute("aria-busy");
        delete $("inventoryList").dataset.catalogSkeletonStartedAt;
      }
      $("inventoryStatus").removeAttribute("aria-busy");
      $("inventoryStatus").textContent = failedImport
        ? "Algunos registros locales siguen pendientes de compartir. Conservamos sus datos en este dispositivo."
        : "Inventario compartido actualizado.";
      if (!$("inventoryView").hidden) {
        if (inventoryChanged) renderInventory();
        if (referencesLoading) await referencesLoading;
        await refreshReferences(force);
      }
    })().catch(error => {
      if (version === sessionVersion) {
        $("inventoryStatus").textContent = inventoryError(error);
        $("inventoryStatus").removeAttribute("aria-busy");
        if (inventorySkeletonStartedAt !== null) {
          $("inventoryList").replaceChildren(document.createTextNode("No se pudo cargar el inventario. Reintenta la sincronización."));
          $("inventoryList").removeAttribute("aria-busy");
          delete $("inventoryList").dataset.catalogSkeletonStartedAt;
          inventorySkeletonStartedAt = null;
        }
      }
    }).finally(() => {
      if (version === sessionVersion) inventoryLoading = null;
    });
    return inventoryLoading;
  }

  function storedValue(storageKey) {
    try { return localStorage.getItem(storageKey); } catch { return null; }
  }

  function parseStored(raw, fallback) {
    try { return JSON.parse(raw) ?? fallback; } catch { return fallback; }
  }

  async function indexModel(modelId, force = false, loadedBrandRows) {
    const model = modelsById.get(modelId);
    if (!model) return;
    const [prefix, scoped, manual] = sources.get(modelId);
    const storage = "smartfit-catalog:" + prefix;
    const [base, remote, brandRows] = await Promise.all([
      window.catalogLoadModel(modelId),
      window.CatalogSync.active ? window.CatalogSync.forModel(modelId).read(force)
        : modelId === "t600x-sf" ? matrixChanges : undefined,
      loadedBrandRows || (window.CatalogSync.active ? window.CatalogSync.readBrandNames(model.brand,force) : []),
    ]);
    const localNames = remote ? null : storedValue(storage + ":technical-names:v1");
    const localMarkers = remote ? null : storedValue(storage + ":manual-refs:v1");
    const sharedNames = window.catalogNameIndex(model.brand,brandRows);
    const cached = indexes.get(modelId);
    if (cached && cached.remote === remote && cached.brandRows === brandRows && cached.localNames === localNames && cached.localMarkers === localMarkers) return false;
    for (const [id, photo] of partPhotos) if (photo.modelId === modelId) partPhotos.delete(id);
    const data = window.catalogApplyChanges(structuredClone(base), remote ||
      parseStored(localMarkers, []).map(valor => ({ tipo: "marcador", valor })));
    const names = remote
      ? Object.fromEntries(remote.filter(row => row.tipo === "nombre").map(row => [row.clave, row.valor]))
      : parseStored(localNames, {});
    const partsById = new Map();
    const photoVersions = new Map((remote || []).filter(row => row.tipo === 'foto' && row.valor).map(row => [row.clave, row.valor]));
    const sharedPhotos = window.catalogPhotoIndex(model.brand,brandRows);
    const brand = brandNames.get(model.brand);
    const equipmentNames = window.catalogEquipmentName?.(model) || { es: model.name, en: "" };
    const equipment = equipmentNames.es + " " + model.model;
    for (const view of data.views) {
      const parts = [
        ...(view.id === "general" ? data.bom || [] : []),
        ...(view.bom || []),
        ...Object.values(view.parts || (view.id === "general" ? data.parts : {})),
      ];
      for (const part of parts) {
        if (!part || part.viewIds || !(part.item || part.reference || part.sap)) continue;
        const code = String(part.item || "").trim().toUpperCase();
        const itemKey = scoped ? view.id + ":" + code : code;
        const nameKey = part._catalogIdentityKey || (manual ? itemKey + ":" + (part.reference || "") : itemKey);
        const name = window.catalogTechnicalName(model.brand,part,names,nameKey,sharedNames);
        const original = window.catalogReferenceOriginal(part);
        const id = JSON.stringify([model.id, scoped ? view.id : "", original.item.trim().toUpperCase(), original.reference, original.sap]);
        const sharedPhotoKey = window.catalogPartNameKey(model.brand,part);
        if (sharedPhotos.has(sharedPhotoKey)) {
          const sharedPhoto=sharedPhotos.get(sharedPhotoKey);
          if(sharedPhoto)partPhotos.set(id,sharedPhoto);else partPhotos.delete(id);
        }
        else if (photoVersions.has(nameKey)) partPhotos.set(id, { modelId, key: nameKey, version: photoVersions.get(nameKey) });
        else partPhotos.delete(id);
        partsById.set(id, {
          id, modelId: model.id, brand, equipment, modelName: equipmentNames.es,
          modelEnglish: equipmentNames.en, model: model.model,
          supplierName: part.description || "", scope: scoped ? view.label : "",
          item: part.item, reference: part.reference, sap: part.sap, technicalName: name,
          name: name || part.description || part.reference || part.sap || code,
        });
      }
    }
    indexes.set(modelId, { partsById, remote, brandRows, localNames, localMarkers });
    return true;
  }

  const currentPart = link => indexes.get(link.modelId)?.partsById.get(link.id) || link;
  const partCode = part => [
    part.item && "Ítem " + part.item, part.reference && "Ref. " + part.reference, part.sap && "SAP " + part.sap,
  ].filter(Boolean).join(" · ");
  const pieceDialog=document.createElement('dialog');
  pieceDialog.className='ref-dialog inventory-piece-dialog';
  pieceDialog.setAttribute('aria-label','Repuesto y equipos vinculados');
  document.body.append(pieceDialog);
  function catalogLink(part){
    const model=modelsById.get(part.modelId);
    if(!model)return '';
    const url=new URL('catalogo.html',location.href);
    url.searchParams.set('equipo',part.modelId);
    const previewUser=new URLSearchParams(location.search).get('preview_user');
    if(previewUser)url.searchParams.set('preview_user',previewUser);
    url.hash=`equipos/${model.brand}/${model.id}`;
    return url.href;
  }
  function showRecord(record){
    if(!record)return;
    const parts=record.links.map(currentPart);
    const part=parts.find(link=>partTechnicalName(link))||parts[0];
    pieceDialog.innerHTML=`<form method="dialog"><h2>${esc(partTechnicalName(part)||part.name)}</h2><p>${record.quantity===null?'Sin control de stock':esc(record.quantity)+' unidades'}${record.links.length>1?' · Registro vinculado a varios equipos':''}</p><h3>Catálogos y equipos vinculados</h3><ul class="inventory-links">${parts.map(link=>`<li class="inventory-row"><div><strong>${esc(equipmentLabel(link))}</strong><small>${esc([link.model,partCode(link)].filter(Boolean).join(' · '))}</small></div>${catalogLink(link)?`<a class="btn" href="${esc(catalogLink(link))}">Ver catálogo →</a>`:''}</li>`).join('')}</ul><div class="ref-actions">${window.CatalogSync.canWrite?'<button class="btn primary" type="button" data-edit-piece>Editar repuesto</button>':''}<button class="btn" value="close">Cerrar</button></div></form>`;
    pieceDialog.querySelector('[data-edit-piece]')?.addEventListener('click',()=>{pieceDialog.close();open(record);});
    pieceDialog.showModal();
  }
  const equipmentLabel = part => [part.brand, part.equipment, part.scope].filter(Boolean).join(" · ");
  const modelLabel = model => {
    const names = window.catalogEquipmentName?.(model) || { es: model.name, en: "" };
    return [brandNames.get(model.brand), names.es, names.en, "Modelo: " + model.model].filter(Boolean).join(" · ");
  };
  const modelNameMarkup = model => {
    const names = window.catalogEquipmentName?.(model) || { es: model.name, en: "" };
    return `<strong>${esc(brandNames.get(model.brand))} · ${esc(names.es)}</strong><small>${esc([names.en, "Modelo: " + model.model].filter(Boolean).join(" · "))}</small>`;
  };
  const partTechnicalName = part => part.technicalName?.trim() || "";
  const partSupplierName = part => {
    const technicalName = partTechnicalName(part);
    const supplierName = part.supplierName?.trim() ||
      (part.name !== technicalName ? part.name : "");
    return technicalName && normalize(supplierName) !== normalize(technicalName) ? supplierName : "";
  };
  const partSearchValues = part => [
    part.technicalName, part.name, part.supplierName, part.brand, part.equipment,
    part.modelName, part.modelEnglish, part.model, part.item, part.reference, part.sap, part.scope,
  ];
  const matchesPartSearch = (part, value) => {
    const terms = normalize(value).match(/[\p{L}\p{N}]+/gu) || [];
    const fields = partSearchValues(part).map(normalize);
    return terms.every(term => fields.some(field => field.includes(term)));
  };

  function renderInventory() {
    const canWrite = window.CatalogSync.canWrite;
    $("inventoryAdd").hidden = !canWrite;
    $("inventoryAdd").disabled = !inventoryReady || inventoryWriting;
    const query = normalize(inventorySearch.value);
    const brand = inventoryBrand.value;
    $("inventoryBack").hidden = !brand;
    $("inventoryAdd").hidden=!canWrite || Boolean(brand);
    const stock = records();
    const list = $("inventoryList");
    if(!brand && !query){
      const counts=new Map();
      for(const record of stock)for(const name of new Set(record.links.map(link=>currentPart(link).brand)))counts.set(name,(counts.get(name)||0)+1);
      const markup='<div class="equipment-grid inventory-brand-grid">'+brands.map(([id,name])=>`<button class="equipment-card equipment-brand-card" type="button" data-inventory-brand="${esc(name)}"><span class="equipment-brand-info"><strong>${esc(name)}</strong><span>${counts.get(name)||0} repuestos · Ver inventario →</span></span><span class="equipment-brand-logo"><img src="${id==='shua'?'marcas/shua/Shua_Logo.avif':`catalogo-assets/logos-mini/${id}.png`}" alt="" width="72" height="72" loading="lazy" decoding="async"></span></button>`).join('')+'</div>';
      if(markup!==inventoryMarkup){inventoryMarkup=markup;list.innerHTML=markup;thumbnails.watch(list,new Map());}
      return;
    }
    const groups = new Map();
    const visiblePhotos = new Map();
    function photoMarkup(record, link) {
      const source = partPhotos.get(link.id) || record.links.map(part => partPhotos.get(part.id)).find(Boolean);
      const id = source ? JSON.stringify([source.modelId, source.key, source.version]) : '';
      if (source) visiblePhotos.set(id, source);
      return `<button class="inventory-part-photo" type="button" ${source ? `data-inventory-photo="${esc(id)}"` : ''} data-photo-label="${esc(partTechnicalName(link) || link.name)}" aria-label="Sin fotografía de ${esc(partTechnicalName(link) || link.name)}" disabled><span>Sin foto</span></button>`;
    }
    for (const record of stock) {
      const byBrand=new Map();
      for (const link of record.links.map(currentPart)) {
        if (brand && link.brand !== brand) continue;
        if(!byBrand.has(link.brand))byBrand.set(link.brand,[]);
        byBrand.get(link.brand).push(link);
      }
      for(const [group, linked] of byBrand){
        if(query && !linked.some(link=>matchesPartSearch(link,query)))continue;
        const matching=query ? linked.filter(part=>matchesPartSearch(part,query)) : linked;
        const link=matching.find(part=>partTechnicalName(part)) || matching[0];
        if(!groups.has(group))groups.set(group,{rows:[]});
        groups.get(group).rows.push({record,link,linked});
      }
    }
    const markup = ([...groups.entries()].sort(([a], [b]) => a.localeCompare(b, "es"))
      .map(([group, { rows }]) => {
        const brandId=brands.find(([,name])=>name===group)?.[0];
        const logo=brandId==='shua' ? 'marcas/shua/Shua_Logo.avif' : brandId ? `catalogo-assets/logos-mini/${brandId}.png` : '';
        return `
        <section class="inventory-group">
          <h3 class="inventory-brand-heading">${logo?`<img src="${logo}" alt="" width="42" height="42" loading="lazy" decoding="async">`:''}<span>${esc(group)}</span></h3>
          <ul>${rows.sort((a, b) => (partTechnicalName(a.link) || a.link.name || "").localeCompare(partTechnicalName(b.link) || b.link.name || "", "es")).map(({ record, link, linked }) => `
            <li class="inventory-row inventory-list-row">
              ${photoMarkup(record, link)}
              <div class="inventory-part-copy">
                <strong class="inventory-part-technical">${esc(partTechnicalName(link) || link.name)}</strong>
                ${partSupplierName(link) ? `<small class="inventory-part-supplier">${esc(partSupplierName(link))}</small>` : ""}
                <small>${esc([link.reference && 'Ref. '+link.reference,link.sap && 'SAP '+link.sap].filter(Boolean).join(' · '))}</small>
                <details class="inventory-equipment-links" data-inventory-links="${esc(record.id+':'+group)}">
                  <summary>Ver equipos vinculados (${new Set(linked.map(part=>part.modelId)).size})</summary>
                  <ul>${linked.map(part=>`<li><strong>${esc(part.modelName || part.equipment || 'Equipo')} ${esc(part.model || '')}</strong><small>${esc([part.scope,partCode(part)].filter(Boolean).join(' · '))}</small></li>`).join('')}</ul>
                </details>
              </div>
              <span class="inventory-stock-label">${record.quantity === null ? "Sin control de stock" : esc(record.quantity) + (record.links.length > 1 ? " unidades · stock compartido" : " unidades")}</span>
              <div class="inventory-row-actions">
                <button type="button" class="btn" data-view-stock="${esc(record.id)}">Ver</button>
              ${canWrite ? `
                <button type="button" class="btn" data-edit-stock="${esc(record.id)}">Editar</button>
                <button type="button" class="btn" data-delete-stock="${esc(record.id)}">Quitar del inventario</button>
              ` : ""}</div>
            </li>`).join("")}</ul>
        </section>`;}).join("") || `<p class="equipment-empty">${stock.length
      ? "No hay repuestos que coincidan con la búsqueda o el filtro."
      : "Todavía no hay repuestos en inventario."}</p>`);
    // No sustituir filas ni volver a decodificar miniaturas cuando nada cambió.
    if (markup === inventoryMarkup) return;
    inventoryMarkup = markup;
    const expanded=new Set([...list.querySelectorAll('details[open][data-inventory-links]')].map(node=>node.dataset.inventoryLinks));
    list.innerHTML = markup;
    list.querySelectorAll('[data-inventory-links]').forEach(node=>{node.open=expanded.has(node.dataset.inventoryLinks);});
    thumbnails.watch(list, visiblePhotos);
  }

  function renderPicker() {
    $("inventoryCompatibility").hidden = !shared.checked;
    $("inventoryPickerFilters").hidden = shared.checked;
    $("inventoryPickerHeading").hidden = !shared.checked || !assigningModel;
    const pendingModels = selectedModels.some(id => !links.some(link => link.modelId === id));
    const readyToSave = links.length > 0 && picker.hidden && (!shared.checked || !pendingModels);
    $("inventoryStock").hidden = !readyToSave;
    updateStockMode();
    $("inventorySave").disabled = !readyToSave || !inventoryReady || inventoryWriting;
    const modelId = shared.checked ? assigningModel : modelFilter.value;
    search.disabled = !modelId;
    addLink.textContent = selectedModels.length ? "Cambiar selección de equipos" : "Seleccionar equipos";
    selectedModelsList.innerHTML = selectedModels.map((id, index) => {
      const model = catalogModels.find(model => model.id === id);
      const assigned = links.filter(link => link.modelId === id).length;
      return `<li class="inventory-row">
        <div class="inventory-model-copy">${modelNameMarkup(model)}<small>${assigned ? assigned + (assigned === 1 ? " repuesto vinculado" : " repuestos vinculados") : "Pendiente de asignar repuesto"}</small></div>
        <button class="btn" type="button" data-assign-stock="${index}">${assigned ? "Agregar otro repuesto" : "Asignar repuesto"}</button>
      </li>`;
    }).join("");
    for (const button of selectedModelsList.querySelectorAll("[data-assign-stock]")) {
      button.onclick = () => {
        assigningModel = selectedModels[Number(button.dataset.assignStock)];
        $("inventoryPickerModel").textContent = modelLabel(catalogModels.find(model => model.id === assigningModel));
        search.value = "";
        picker.hidden = false;
        preparePicker(assigningModel);
        search.focus();
      };
    }
    const selected = new Set(links.map(link => link.id));
    const query = normalize(search.value);
    const index = indexes.get(modelId)?.partsById;
    const matches = [];
    if (query && index) {
      for (const part of index.values()) {
        if (!selected.has(part.id) && matchesPartSearch(part, query)) matches.push(part);
        if (matches.length === 30) break;
      }
    }
    const matchesContainer = $("inventoryMatches");
    matchesContainer.innerHTML = matches.map((part, index) => `
      <button type="button" data-stock-link="${index}">
        <strong>${esc(part.technicalName || part.name)}</strong>
        ${partSupplierName(part) ? `<small class="inventory-part-supplier">${esc(partSupplierName(part))}</small>` : ""}
        <span>${esc(equipmentLabel(part))}</span>
        ${part.modelEnglish ? `<small class="inventory-part-supplier">${esc([part.modelEnglish, "Modelo: " + part.model].filter(Boolean).join(" · "))}</small>` : ""}
        <span class="inventory-result-fields">
          <span>Ítem <strong>${esc(part.item || "—")}</strong></span>
          <span>Nombre técnico <strong>${esc(part.technicalName || "Sin asignar")}</strong></span>
          <span>Referencia <strong>${esc(part.reference || "—")}</strong></span>
          <span>SAP <strong>${esc(part.sap || "—")}</strong></span>
        </span>
      </button>`).join("") || (!modelId || picker.hidden ? ""
        : pickerErrors.has(modelId) ? '<p>No se pudo cargar el catálogo del equipo.</p><button type="button" data-retry-inventory-model>Reintentar</button>'
        : !index ? `<span class="sr-only">Cargando repuestos…</span>${window.catalogSkeletonMarkup(2)}`
        : query ? "<p>Sin coincidencias disponibles.</p>" : "");
    if (modelId && !picker.hidden && !index && !pickerErrors.has(modelId)) matchesContainer.setAttribute("aria-busy", "true");
    else matchesContainer.removeAttribute("aria-busy");
    const retry = matchesContainer.querySelector("[data-retry-inventory-model]");
    if (retry) retry.onclick = () => preparePicker(modelId);
    for (const button of matchesContainer.querySelectorAll("[data-stock-link]")) {
      button.onclick = () => {
        links.push(matches[Number(button.dataset.stockLink)]);
        formStatus.textContent = "";
        picker.hidden = true;
        assigningModel = "";
        renderPicker();
        (selectedModelsList.querySelector("[data-assign-stock]") || untracked).focus();
      };
    }
    $("inventoryLinks").innerHTML = links.map(currentPart).map((part, index) => `
      <li class="inventory-row">
        <div><strong>${esc(partTechnicalName(part) || part.name)}</strong>${partSupplierName(part) ? `<small class="inventory-part-supplier">${esc(partSupplierName(part))}</small>` : ""}<small>${esc([part.modelEnglish, "Modelo: " + part.model, part.scope, partCode(part)].filter(Boolean).join(" · "))}</small></div>
        <button type="button" class="btn" data-remove-stock-link="${index}">Quitar vínculo</button>
      </li>`).join("") || "<li>Agrega al menos una pieza del catálogo.</li>";
    for (const button of $("inventoryLinks").querySelectorAll("[data-remove-stock-link]")) {
      button.onclick = () => {
        links.splice(Number(button.dataset.removeStockLink), 1);
        if (!links.length && !shared.checked) openPicker();
        else {
          renderPicker();
          (picker.hidden ? (shared.checked ? addLink : untracked) : shared.checked ? search : brandFilter).focus();
        }
      };
    }
  }

  function renderModelChoices(prepare=true) {
    const terms = normalize(modelSearch.value).match(/[\p{L}\p{N}]+/gu) || [];
    const partMatches=new Map();
    const matches = terms.length ? catalogModels.filter(model => {
      if(!brandSelections.has(model.brand)||modelDraft.has(model.id))return false;
      const text = normalize(modelLabel(model)).replace(/[^\p{L}\p{N}]/gu, "");
      if(terms.every(term=>text.includes(term)))return true;
      const part=brandSearchReady.has(model.brand) && equipmentSearch?.find(model,terms,text);
      if(part)partMatches.set(model.id,part);
      return Boolean(part);
    }).sort((a, b) => modelLabel(a).localeCompare(modelLabel(b), "es")) : [];
    const waiting=terms.length && [...brandSelections].some(brand=>!brandSearchReady.has(brand)&&!brandSearchErrors.has(brand));
    const updating=terms.length && [...brandSelections].some(brand=>brandSearchPending.has(brand));
    const incomplete=[...brandSelections].some(brand=>brandSearchErrors.has(brand)||brandSearchWarnings.has(brand));
    modelChoices.innerHTML = matches.slice(0, 8).map(model => {
      const part=partMatches.get(model.id);
      return `<button type="button" data-select-model="${esc(model.id)}">＋ <span class="inventory-model-copy">${modelNameMarkup(model)}${part?`<small class="inventory-piece-match">${esc([part.technicalName&&'Nombre técnico: '+part.technicalName,part.reference&&'Ref. '+part.reference,part.sap&&'SAP '+part.sap].filter(Boolean).join(' · '))}</small>`:''}</span></button>`;
    }
    ).join("") || (!brandSelections.size ? '<p>Selecciona una o varias marcas y busca los equipos.</p>' : waiting||updating||incomplete ? '' : terms.length ? '<p>No hay coincidencias disponibles.</p>' : "");
    if(waiting||updating)modelChoices.insertAdjacentHTML('beforeend','<p role="status">Buscando en los repuestos de las marcas seleccionadas…</p>');
    if(terms.length && incomplete){
      const unavailable=[...brandSelections].filter(brand=>brandSearchErrors.has(brand)).map(id=>brandNames.get(id));
      modelChoices.insertAdjacentHTML('beforeend',`<p role="status">${unavailable.length?'No se pudo cargar el índice de '+esc(unavailable.join(', '))+'.':'No se pudieron actualizar los nombres y cambios compartidos. Se muestran los códigos y datos disponibles.'} La búsqueda puede estar incompleta.</p><button type="button" data-retry-model-search>Reintentar consulta</button>`);
    }
    if(prepare&&waiting){clearTimeout(modelSearchTimer);modelSearchTimer=setTimeout(()=>prepareEquipmentSearch().catch(()=>{brandSelections.forEach(brand=>brandSearchErrors.add(brand));renderModelChoices(false);}),200);}
    if (matches.length > 8) modelChoices.insertAdjacentHTML("beforeend", "<p>Escribe más detalles para acotar la búsqueda.</p>");
    modelDraftList.innerHTML = [...modelDraft].map(id => {
      const model = catalogModels.find(model => model.id === id);
      const linked = links.some(link => link.modelId === id);
      return `<li class="inventory-row"><div>${esc(modelLabel(model))}</div>
        <button class="btn" type="button" data-remove-model="${esc(id)}" ${linked ? 'disabled title="Tiene repuestos vinculados"' : ""}>Quitar</button></li>`;
    }).join("") || '<li>Aún no has seleccionado equipos.</li>';
  }

  modelSearch.oninput = renderModelChoices;
  modelChoices.onclick = event => {
    if(event.target.closest('[data-retry-model-search]')){brandSelections.forEach(brand=>{brandSearchErrors.delete(brand);brandSearchWarnings.delete(brand);brandSearchReady.delete(brand);});renderModelChoices();return;}
    const button = event.target.closest("[data-select-model]");
    if (!button) return;
    modelDraft.add(button.dataset.selectModel);
    $("inventoryModelsStatus").textContent = "";
    renderModelChoices();
    modelSearch.focus();
  };
  modelDraftList.onclick = event => {
    const button = event.target.closest("[data-remove-model]");
    if (!button || button.disabled) return;
    modelDraft.delete(button.dataset.removeModel);
    $("inventoryModelsStatus").textContent = "";
    renderModelChoices();
    modelSearch.focus();
  };

  function openModelsDialog() {
    modelDraft = new Set([...selectedModels, ...links.map(link => link.modelId)]
      .filter(id => catalogModels.some(model => model.id === id)));
    modelSearch.value = "";
    brandSearchReady.clear();brandSearchErrors.clear();brandSearchWarnings.clear();
    brandSelections.clear();
    for(const id of modelDraft){const brand=modelsById.get(id)?.brand;if(brand)brandSelections.add(brand);}
    brandChoices.querySelectorAll('input').forEach(input=>{input.checked=brandSelections.has(input.value);});
    $("inventoryModelsStatus").textContent = "";
    renderModelChoices();
    modelsDialog.showModal();
    modelSearch.focus();
  }

  $("inventoryModelsCancel").onclick = () => modelsDialog.close();
  modelsDialog.addEventListener("close", () => {
    if (!selectedModels.length) {
      shared.checked = false;
      if (!links.length) openPicker();
      else renderPicker();
      shared.focus();
    }
  });
  $("inventoryModelsForm").onsubmit = event => {
    event.preventDefault();
    const ids = [...modelDraft];
    if (ids.length < 2) {
      $("inventoryModelsStatus").textContent = "Selecciona al menos dos equipos.";
      return;
    }
    if (links.some(link => !ids.includes(link.modelId))) {
      $("inventoryModelsStatus").textContent = "Quita los repuestos vinculados a un equipo antes de retirarlo de la selección.";
      return;
    }
    selectedModels = ids;
    assigningModel = "";
    picker.hidden = true;
    renderPicker();
    modelsDialog.close();
    selectedModelsList.querySelector("[data-assign-stock]")?.focus();
  };

  function resetModels() {
    modelFilter.innerHTML = '<option value="">Selecciona un equipo</option>' + catalogModels
      .filter(model => model.brand === brandFilter.value)
      .map(model => `<option value="${esc(model.id)}">${esc(modelLabel(model))}</option>`).join("");
    modelFilter.value = "";
    modelFilter.disabled = !brandFilter.value;
    search.value = "";
    renderPicker();
  }

  function openPicker() {
    picker.hidden = false;
    brandFilter.value = "";
    resetModels();
    brandFilter.focus();
  }

  function updateStockMode() {
    quantity.disabled = untracked.checked || $("inventoryStock").hidden;
    quantity.closest("label").hidden = untracked.checked;
  }

  function open(record) {
    if (!window.CatalogSync.canWrite || !inventoryReady || inventoryWriting) return;
    editing = record?.id ?? null;
    editingVersion = record?.version ?? 0;
    links = [...(record?.links || [])];
    assigningModel = "";
    form.reset();
    shared.checked = record?.shared === true || links.length > 1;
    selectedModels = shared.checked
      ? [...new Set(links.map(link => link.modelId))].filter(id => catalogModels.some(model => model.id === id))
      : [];
    untracked.checked = record?.quantity === null;
    quantity.value = record?.quantity ?? 1;
    $("inventoryDialogTitle").textContent = editing ? "Editar repuesto" : "Crear repuesto";
    $("inventorySave").textContent = editing ? "Guardar cambios" : "Crear repuesto";
    formStatus.textContent = "";
    dialog.showModal();
    if (links.length) {
      picker.hidden = true;
      renderPicker();
      shared.focus();
    } else {
      openPicker();
      shared.focus();
    }
  }

  $("inventoryAdd").onclick = () => open();
  inventorySearch.oninput = renderInventory;
  inventoryBrand.onchange = renderInventory;
  $("inventoryBack").onclick = () => { inventoryBrand.value=''; inventorySearch.value=''; renderInventory(); };
  $("inventoryCancel").onclick = () => dialog.close();
  $("inventoryList").onclick = async event => {
    const brandCard=event.target.closest('[data-inventory-brand]');
    if(brandCard){inventoryBrand.value=brandCard.dataset.inventoryBrand;renderInventory();return;}
    const viewButton=event.target.closest('[data-view-stock]');
    if(viewButton){showRecord(records().find(record=>record.id===viewButton.dataset.viewStock));return;}
    const photo = event.target.closest('[data-inventory-photo]');
    if (photo) { await thumbnails.open(photo); return; }
    if (!window.CatalogSync.canWrite || !inventoryReady || inventoryWriting) return;
    const remove = event.target.closest("[data-delete-stock]");
    if (remove) {
      const id = remove.dataset.deleteStock;
      const record = records().find(entry => entry.id === id);
      if (!record) return;
      const name = currentPart(record.links[0]).name;
      const message = `¿Quitar «${name}» del inventario${record.links.length>1?' y de sus vínculos de stock compartido':''}? Los equipos, planos y referencias del catálogo se conservan.`;
      if (!window.confirm(message)) return;
      inventoryWriting = true;
      remove.disabled = true;
      try {
        await inventoryLoading;
        await window.CatalogSync.removeInventory(id, record.version);
        cacheInventory(records().filter(entry => entry.id !== id));
        lastInventoryRead = 0;
      } catch (error) {
        $("inventoryStatus").textContent = inventoryError(error);
        return;
      } finally {
        inventoryWriting = false;
        remove.disabled = false;
        if (!inventoryReady) syncInventory(true);
      }
      renderInventory();
      $("inventoryStatus").textContent = "Repuesto eliminado del inventario.";
      $("inventoryListSearch").focus();
      return;
    }
    const button = event.target.closest("[data-edit-stock]");
    if (button) open(records().find(record => record.id === button.dataset.editStock));
  };
  untracked.onchange = updateStockMode;
  shared.onchange = () => {
    if (!shared.checked && new Set(links.map(link => link.modelId)).size > 1) {
      shared.checked = true;
      formStatus.textContent = "Quita los vínculos adicionales para dejar un solo equipo.";
      return;
    }
    formStatus.textContent = "";
    if (shared.checked) {
      openModelsDialog();
      return;
    }
    selectedModels = [];
    assigningModel = "";
    if (!links.length) openPicker();
    else {
      picker.hidden = true;
      renderPicker();
    }
  };
  addLink.onclick = openModelsDialog;
  $("inventoryCancelAssignment").onclick = () => {
    assigningModel = "";
    picker.hidden = true;
    renderPicker();
    selectedModelsList.querySelector("[data-assign-stock]")?.focus();
  };
  brandFilter.onchange = resetModels;
  modelFilter.onchange = () => {
    search.value = "";
    preparePicker(modelFilter.value);
    if (!search.disabled) search.focus();
  };
  search.oninput = renderPicker;
  form.onsubmit = async event => {
    event.preventDefault();
    if (!window.CatalogSync.canWrite) return;
    if ($("inventorySave").disabled) return;
    if (!links.length) {
      formStatus.textContent = "Vincula al menos una pieza del catálogo.";
      return;
    }
    const count = untracked.checked ? null : quantity.valueAsNumber;
    if (count !== null && (!Number.isSafeInteger(count) || count < 0)) return;
    const stock = records();
    if (stock.some(record => record.id !== editing && record.links.some(link => links.some(part => part.id === link.id)))) {
      formStatus.textContent = "Una de las piezas ya está en inventario. Edita su registro para agregar compatibilidades.";
      return;
    }
    const id = editing || crypto.randomUUID();
    inventoryWriting = true;
    $("inventorySave").disabled = true;
    try {
      await inventoryLoading;
      const record = await window.CatalogSync.saveInventory(
        { id, quantity: count, shared: shared.checked, links: links.map(currentPart) }, editingVersion
      );
      cacheInventory([
        ...records().filter(record => record.id !== id),
        record,
      ]);
      lastInventoryRead = 0;
    } catch (error) {
      formStatus.textContent = inventoryError(error);
      return;
    } finally {
      inventoryWriting = false;
      renderPicker();
      if (!inventoryReady) syncInventory(true);
    }
    dialog.close();
    renderInventory();
    $("inventoryStatus").textContent = "Registro guardado en el inventario compartido.";
  };

  let referencesLoading;
  async function refreshReferences(force = false) {
    if (!window.CatalogSync.active || referencesLoading) return referencesLoading;
    const version = sessionVersion;
    const relevant = new Set(records().flatMap(record => record.links.map(link => link.modelId)));
    if (dialog.open && modelFilter.value) relevant.add(modelFilter.value);
    referencesLoading = (async () => {
      const brands = [...new Set([...relevant].map(id => modelsById.get(id)?.brand).filter(Boolean))];
      const rowsByBrand = new Map(brands.map(brand => [brand, window.CatalogSync.readBrandNames(brand, force)]));
      return Promise.allSettled([...relevant].map(id => indexModel(id, force, rowsByBrand.get(modelsById.get(id)?.brand))));
    })().then(results => {
      if (version !== sessionVersion) return;
      if (results.some(result => result.status === 'rejected')) $("inventoryStatus").textContent =
        "Algunos nombres compartidos no se pudieron actualizar. Se conservan los datos disponibles.";
      const changed = results.some(result => result.status === 'fulfilled' && result.value);
      if (changed && !$("inventoryView").hidden) renderInventory();
      if (changed && dialog.open) renderPicker();
    }).catch(error => { if (version === sessionVersion) $("inventoryStatus").textContent = inventoryError(error); })
      .finally(() => { if (version === sessionVersion) referencesLoading = null; });
    return referencesLoading;
  }
  async function preparePicker(modelId) {
    pickerErrors.delete(modelId);
    const startedAt = performance.now();
    renderPicker();
    if (!modelId) return;
    try { await indexModel(modelId, true); }
    catch { pickerErrors.add(modelId); }
    await window.catalogWaitForSkeleton(startedAt);
    if (dialog.open) renderPicker();
  }
  function refresh() {
    const list = $("inventoryList");
    if (window.CatalogSync.active && !inventoryReady && records().length === 0) {
      inventorySkeletonStartedAt = Number(list.dataset.catalogSkeletonStartedAt) ||
        window.catalogShowSkeleton(list, "Cargando inventario compartido…", 12);
      list.querySelector(".catalog-skeleton-grid")?.classList.add("catalog-inventory-skeleton");
      $("inventoryStatus").textContent = "Cargando inventario compartido…";
      $("inventoryStatus").setAttribute("aria-busy", "true");
    } else {
      inventorySkeletonStartedAt = null;
      renderInventory();
      $("inventoryStatus").removeAttribute("aria-busy");
      if (!window.CatalogSync.active) $("inventoryStatus").textContent = "";
      list.removeAttribute("aria-busy");
      delete list.dataset.catalogSkeletonStartedAt;
    }
    syncInventory();
    refreshReferences();
  }

  window.addEventListener("catalog-session-ready", () => {
    sessionVersion++;
    clearTimeout(modelSearchTimer);brandSearchReady.clear();brandSearchErrors.clear();brandSearchWarnings.clear();brandSearchPending.clear();if(equipmentSearch)equipmentSearch=window.createCatalogEquipmentSearch();
    matrixChanges = undefined;
    matrixRefreshedAt = 0;
    loading = null;
    inventoryLoading = null;
    inventoryReady = false;
    inventorySkeletonStartedAt = null;
    lastInventoryRead = 0;
    indexes.clear();
    inventoryMarkup = undefined;
    partPhotos.clear();
    referencesLoading = null;
    syncInventory(true);
    if (!$("inventoryView").hidden) refresh();
  });
  window.addEventListener("focus", () => {
    if (!$("inventoryView").hidden) syncInventory(true);
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !$("inventoryView").hidden) syncInventory(true);
  });
  window.addEventListener("online", () => syncInventory(true));
  setInterval(() => {
    if (!document.hidden && !$("inventoryView").hidden) syncInventory();
  }, 5000);
  window.addEventListener("catalog-data-changed", () => {
    brandSearchReady.clear();brandSearchErrors.clear();brandSearchWarnings.clear();
    if(modelsDialog.open)renderModelChoices();
    if (!$("inventoryView").hidden || dialog.open) refreshReferences(true);
  });
  return refresh;
};
