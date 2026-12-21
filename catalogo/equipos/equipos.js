(() => {
  "use strict";

  // Marcas de equipos del directorio de Mantención (admin-store.js).
  const brands = [
    ["matrix", "Matrix", "marcas/matrix/Matrix_Logo.jpg"],
    ["booty-builder", "Booty Builder", "marcas/booty_builder/Bb_Logo.png"],
    ["shua", "Shua", "marcas/shua/Shua_Logo.avif"],
    ["lifefitness", "Life Fitness", "marcas/life_fitness/LifeFitness_Logo_BlancoNegro.png"],
    ["hammer-strength", "Hammer Strength", "marcas/hammer_strength/HS_Logo.jpg"],
    ["relan", "Relan", "marcas/relan/Relan_Logo_BlancoNegro.png"],
    ["ubian", "Ubian", "marcas/ubian/Ubian_Logo.jpg"],
    ["technogym", "Technogym", "marcas/techno_gym/Technogym_Logo.jpg"],
    ["water-rower", "Water Rower", "marcas/Waterrower_Logo.png"],
    ["movement", "Movement", "marcas/movement/Movement_Logo.png"],
    ["octane", "Octane", "marcas/octane/Octane_Logo.jpg"],
    ["illus", "Illus", "marcas/illus/Ilus_Logo.png"],
  ];
  const models = [
    {
      brand: "movement",
      id: "rt-g2",
      name: "Trotadora",
      model: "RT G2",
      image: "catalogo-assets/movement-rt-g2/rt250.jpg",
    },
    {
      brand: "matrix",
      id: "t600x-sf",
      name: "Trotadora",
      model: "T600X SF",
      // Misma foto de la T600X que usa Mantención en EQU/matrix-catalog.js.
      image: "https://assets.jhtbrand.co/files/product/bbc3ced95b806ab71099b268ac8fc8b3130b91fb/",
    },
    {
      brand: "matrix",
      id: "e-es-f",
      name: "Elíptica",
      model: "E-ES-F",
      image: "https://assets.jhtbrand.co/files/product/b6b93e1cb54a3628d2ae436e300f54ccff618613/",
    },
    {
      brand: "hammer-strength",
      id: "hs-abc",
      name: "Abdominal Crunch",
      model: "HS-ABC",
      image: "https://www.lifefitness.cl/cdn/shop/products/hammer-strength-abdominal-crunch.jpg?v=1706553479&width=1200",
    },
    ...window.catalogManuals.map(({ id, brand, name, model, imageKind }) => ({
      id, brand, name, model, imageKind, image: window.catalogMaintenancePhotos[id],
    })),
  ];
  const modelsById = new Map(models.map(model => [model.id, model]));
  const localThumbnails = new Set([
    "rt-g2", "t600x-sf", "e-es-f", "hammer-strength-ssm", "lifefitness-cmdap", "lifefitness-ssm", "mj4", "matrix-c-es-f", "matrix-led-endurance",
  ]);
  const thumbnailHosts = new Set(["www.lifefitness.cl", "shop.lifefitness.com"]);

  function photoSources(model) {
    const widths = [240, 384];
    const thumbnailName = model.model === "MJ4" ? "mj4" : model.id;
    const url = new URL(model.image, window.location.href);
    let images;
    if (localThumbnails.has(thumbnailName)) {
      images = widths.map(width => `catalogo-assets/miniaturas/${thumbnailName}-${width}.jpg`);
    } else if (thumbnailHosts.has(url.hostname) && url.pathname.startsWith("/cdn/shop/")) {
      images = widths.map(width => {
        url.searchParams.set("width", width);
        return url.href.replaceAll("&", "&amp;");
      });
    } else {
      return `src="${model.image.replaceAll("&", "&amp;")}"`;
    }
    return `src="${images[0]}" srcset="${images[0]} 240w, ${images[1]} 384w" sizes="auto, 126px"`;
  }

  const directory = document.getElementById("equipmentDirectory");
  const title = document.getElementById("equipmentTitle");
  const description = document.getElementById("equipmentDescription");
  const filter = document.getElementById("equipmentFilter");
  const search = document.getElementById("equipmentSearch");
  const searchStatus = document.getElementById("equipmentSearchStatus");
  const grid = document.getElementById("equipmentGrid");
  const parts = document.getElementById("partsView");
  const app = document.getElementById("catalogApp");
  const planLoad = document.getElementById("planLoad");
  const planLoadMessage = document.getElementById("planLoadMessage");
  const retryPlanLoad = document.getElementById("retryPlanLoad");
  const planWorkspace = document.getElementById("planWorkspace");
  const listQuery = new URLSearchParams(window.location.search).get("buscar") || "";
  const savedParts = document.getElementById("savedPartsView");
  document.getElementById("ordersFilters").addEventListener("submit", event => event.preventDefault());
  const summaryNav = document.getElementById("summaryNav");
  const equipmentNav = document.getElementById("equipmentNav");
  const inventoryNav = document.getElementById("inventoryNav");
  const partsNav = document.getElementById("partsNav");
  const sidebarNavs = [summaryNav, equipmentNav, inventoryNav, partsNav];
  const sidebarContext = document.getElementById("sidebarContext");
  const sidebarToggle = document.getElementById("sidebarToggle");
  const sidebarDisclosureByNav = new Map([
    [equipmentNav, document.getElementById("equipmentDisclosure")],
    [inventoryNav, document.getElementById("inventoryDisclosure")],
    [partsNav, document.getElementById("partsDisclosure")],
  ]);
  let sidebarViews = [];
  let sidebarContextNav = equipmentNav;
  let openSidebarNav = null;  let sidebarAlignmentFrame = 0;
  function scheduleSidebarBottomAlignment() {
    if (sidebarAlignmentFrame) return;
    sidebarAlignmentFrame = window.requestAnimationFrame(() => {
      sidebarAlignmentFrame = 0;
      const sidebar = app.querySelector(".sidebar");
      if (!sidebar) return;
      if (window.innerWidth <= 900) {
        sidebar.style.height = "";
        return;
      }
      const targets = [planWorkspace, parts, document.getElementById("inventoryView"), savedParts, directory];
      const target = targets.find(view => view && !view.hidden && view.getClientRects().length);
      if (!target) {
        sidebar.style.height = "";
        return;
      }
      const appTop = app.getBoundingClientRect().top + window.scrollY;
      const contentBottom = target.getBoundingClientRect().bottom + window.scrollY;
      sidebar.style.height = `${Math.max(0, contentBottom - appTop - 31)}px`;
    });
  }
  if (typeof ResizeObserver !== "undefined") {
    const sidebarAlignmentObserver = new ResizeObserver(scheduleSidebarBottomAlignment);
    for (const id of ["planWorkspace", "partsView", "inventoryView", "savedPartsView", "equipmentDirectory"]) {
      const view = document.getElementById(id);
      if (view) sidebarAlignmentObserver.observe(view);
    }
  }
  window.addEventListener("resize", scheduleSidebarBottomAlignment, { passive: true });
  let sidebarPositionFrame = 0;
  try {
    if (localStorage.getItem("smartfit.catalog.sidebarCollapsed.v1") === "1") {
      app.classList.add("sidebar-collapsed");
      sidebarToggle.setAttribute("aria-expanded", "false");
      sidebarToggle.setAttribute("aria-label", "Expandir menú");
      sidebarToggle.title = "Expandir menú";
      sidebarToggle.querySelector(".ico").textContent = "›";
    }
  } catch {}
  function positionSidebarContext() {
    if (!app.classList.contains("sidebar-collapsed") || window.innerWidth <= 900 || sidebarContext.hidden || sidebarContextNav !== openSidebarNav) return;
    const rect = sidebarContextNav.getBoundingClientRect();
    const panelHeight = Math.min(Math.max(sidebarContext.scrollHeight, 180), Math.max(120, window.innerHeight - 24));
    const top = Math.max(8, Math.min(rect.top, window.innerHeight - panelHeight - 8));
    const panelWidth = sidebarContext.offsetWidth;
    const left = Math.max(8, Math.min(rect.right, window.innerWidth - panelWidth - 8));
    sidebarContext.style.left = `${left}px`;
    sidebarContext.style.top = `${top}px`;
  }
  function scheduleSidebarContextPosition() {
    if (sidebarPositionFrame) return;
    sidebarPositionFrame = window.requestAnimationFrame(() => {
      sidebarPositionFrame = 0;
      positionSidebarContext();
    });
  }
  for (const [nav, disclosure] of sidebarDisclosureByNav) {
    // El submenú es una mejora progresiva: una diferencia temporal entre el HTML
    // y este controlador no debe impedir que se inicialice el resto de Equipos.
    if (!disclosure) continue;
    disclosure.addEventListener("click", () => {
      openSidebarNav = openSidebarNav === nav ? null : nav;
      updateSidebarContext(window.location.hash, nav);
    });
  }
  for (const nav of sidebarNavs) {
    const group = nav.closest(".sidebar-nav-group");
    group.addEventListener("pointerenter", () => {
      if (!app.classList.contains("sidebar-collapsed") || window.innerWidth <= 900) return;
      openSidebarNav = sidebarDisclosureByNav.has(nav) ? nav : null;
      updateSidebarContext(window.location.hash, nav);
    });
    group.addEventListener("pointerleave", () => {
      if (!app.classList.contains("sidebar-collapsed") || window.innerWidth <= 900 || openSidebarNav !== nav) return;
      openSidebarNav = null;
      updateSidebarContext(window.location.hash, nav);
    });
  }
  window.addEventListener("resize", scheduleSidebarContextPosition, { passive: true });
  window.addEventListener("scroll", scheduleSidebarContextPosition, { passive: true, capture: true });
  sidebarToggle.addEventListener("click", () => {
    const collapsed = app.classList.toggle("sidebar-collapsed");
    try { localStorage.setItem("smartfit.catalog.sidebarCollapsed.v1", collapsed ? "1" : "0"); } catch {}
    sidebarToggle.setAttribute("aria-expanded", String(!collapsed));
    sidebarToggle.setAttribute("aria-label", collapsed ? "Expandir menú" : "Contraer menú");
    sidebarToggle.title = collapsed ? "Expandir menú" : "Contraer menú";
    sidebarToggle.querySelector(".ico").textContent = collapsed ? "›" : "‹";
    scheduleSidebarContextPosition();
  });
  window.addEventListener("catalog-sidebar-views", event => {
    if (event.detail?.modelId !== window.catalogModelId) return;
    sidebarViews = Array.isArray(event.detail.views) ? event.detail.views : [];
    updateSidebarContext(window.location.hash, sidebarContextNav);
  });
  const inventory = document.getElementById("inventoryView");
  const inventoryBrandSelect = document.getElementById("inventoryListBrand");
  inventoryBrandSelect.addEventListener("change", () => {
    if (!inventory.hidden) updateSidebarContext(window.location.hash, inventoryNav);
  });
  const preview = document.getElementById("photoPreviewDialog");
  const previewImage = document.getElementById("photoPreviewImage");
  let activeBrand;
  let planLoading;
  let refreshPlan;
  let inventoryController;
  let inventoryLoading;
  let ordersController, ordersLoading;

  function routeSidebarNav(route = window.location.hash) {
    if (route === "#resumen") return summaryNav;
    if (route === inventoryNav.hash) return inventoryNav;
    if (route === partsNav.hash || route === "#repuestos") return partsNav;
    return equipmentNav;
  }

  function updateSidebarContext(route = window.location.hash, nav = routeSidebarNav(route)) {
    if (!sidebarContext) return;
    if (!nav || nav.hidden) nav = routeSidebarNav(route);
    sidebarContextNav = nav;
    nav.closest(".sidebar-nav-group")?.append(sidebarContext);
    const activeModel = modelsById.get(window.catalogModelId);
    let title = "";
    let entries = [];
    let activeKey = "";
    const showingParts = activeModel && (route === `#equipos/${activeModel.brand}/${activeModel.id}` ||
      (activeModel.id === "t600x-sf" && route === "#repuestos/matrix/t600x-sf"));

    if (nav === equipmentNav) {
      const equipmentRoute = route.startsWith("#equipos/") || route === "#equipos" || !route.startsWith("#");
      const allBrandsEntry = { key: "all-brands", label: "Todas las marcas", href: "#equipos" };
      if (showingParts && equipmentRoute) {
        title = `Vistas · ${activeModel.model}`;
        const activeBrandName = brands.find(([id]) => id === activeModel.brand)?.[1] || activeModel.brand;
        entries = [
          { key: "brand-models", label: `Ver todos los equipos ${activeBrandName}`, href: `#equipos/${activeModel.brand}` },
          ...sidebarViews.map(view => ({ key: view.id, label: view.label, viewId: view.id })),
        ];
        activeKey = sidebarViews.find(view => view.active)?.id || "";
      } else {
        const brand = brands.find(([id]) => route === `#equipos/${id}`);
        if (brand) {
          title = `Modelos · ${brand[1]}`;
          entries = [allBrandsEntry, ...models.filter(model => model.brand === brand[0]).map(model => {
            const params = new URLSearchParams();
            if (model.id !== "t600x-sf") params.set("equipo", model.id);
            if (search.value.trim()) params.set("buscar", search.value.trim());
            const query = params.toString();
            return {
              key: model.id,
              label: `${window.catalogEquipmentName(model).es} · ${model.model}`,
              href: `catalogo.html${query ? `?${query}` : ""}#equipos/${brand[0]}/${model.id}`,
            };
          })];
        } else {
          title = "Marcas";
          entries = [allBrandsEntry, ...brands.map(([id, name]) => ({ key: id, label: name, href: `#equipos/${id}` }))];
        }
      }
    } else if (nav === inventoryNav) {
      title = "Inventario";
      const inventoryModelIds = new Set(["t600x-sf", "e-es-f", "hs-abc", "rt-g2", ...(window.catalogManuals || []).map(manual => manual.id)]);
      const inventoryBrands = brands.filter(([brandId]) => models.some(model => model.brand === brandId && inventoryModelIds.has(model.id)));
      entries = inventoryBrands.map(([brandId, brandName]) => ({
        key: `brand-${brandId}`,
        label: brandName,
        action: () => {
          runSidebarAction(inventoryNav, inventoryPage, () => {
            inventoryBrandSelect.value = brandName;
            inventoryBrandSelect.dispatchEvent(new Event("change", { bubbles: true }));
          });
        },
      }));
      entries.unshift({
        key: "all-brands",
        label: "Todas las marcas",
        action: () => {
          runSidebarAction(inventoryNav, inventoryPage, () => {
            inventoryBrandSelect.value = "";
            inventoryBrandSelect.dispatchEvent(new Event("change", { bubbles: true }));
          });
        },
      });
      entries.push({ key: "search-inventory", label: "Buscar repuesto", action: () => runSidebarAction(inventoryNav, inventoryPage, () => document.getElementById("inventoryListSearch")?.focus()) });
      const createPart = document.getElementById("inventoryAdd");
      if (createPart && window.CatalogSync.canWrite && !inventory.hidden && !createPart.hidden) entries.push({ key: "create-part", label: "Crear repuesto", action: () => runSidebarAction(inventoryNav, inventoryPage, () => createPart.click()) });
    } else if (nav === partsNav) {
      title = window.CatalogSync.role === "bodega" ? "Bodega · Pedidos" : "Pedidos";
      entries = [
        { key: "all-orders", label: "Todos los pedidos", action: () => runSidebarAction(partsNav, ordersPage, () => document.getElementById("ordersFilters")?.reset()) },
        { key: "pending-orders", label: "Pendientes", action: () => runSidebarAction(partsNav, ordersPage, () => { const state = document.getElementById("ordersState"); if (state) { state.value = "pendiente"; state.dispatchEvent(new Event("change", { bubbles: true })); } }) },
        { key: "completed-orders", label: "Ejecutados", action: () => runSidebarAction(partsNav, ordersPage, () => { const state = document.getElementById("ordersState"); if (state) { state.value = "ejecutado"; state.dispatchEvent(new Event("change", { bubbles: true })); } }) },
        { key: "filter-orders-date", label: "Filtrar por fecha", action: () => runSidebarAction(partsNav, ordersPage, () => document.getElementById("ordersDate")?.focus()) },
      ];
    }
    sidebarContext.replaceChildren();
    const submenuOpen = Boolean(title && openSidebarNav === nav);
    sidebarContext.hidden = !submenuOpen;
    for (const menuNav of sidebarNavs) {
      menuNav.closest(".sidebar-nav-group")?.classList.toggle("submenu-open", submenuOpen && menuNav === nav);
    }
    for (const [menuNav, disclosure] of sidebarDisclosureByNav) {
      const expanded = submenuOpen && menuNav === nav;
      disclosure.setAttribute("aria-expanded", String(expanded));
      const menuLabel = menuNav.querySelector("span:not(.ico)")?.textContent.trim() || "sección";
      disclosure.setAttribute("aria-label", `${expanded ? "Ocultar" : "Mostrar"} submenú de ${menuLabel}`);
      disclosure.title = `${expanded ? "Ocultar" : "Mostrar"} submenú de ${menuLabel}`;
    }
    if (!title || !submenuOpen) return;
    for (const entry of entries) {
      const item = entry.viewId || entry.action ? document.createElement("button") : document.createElement("a");
      item.className = "sidebar-sub-link";
      item.textContent = entry.label;
      item.title = entry.label;
      item.dataset.sidebarKey = entry.key;
      if (entry.href) item.href = entry.href;
      if (entry.key === activeKey) item.setAttribute("aria-current", "page");
      if (entry.action) {
        item.type = "button";
        item.addEventListener("click", entry.action);
      }
      if (entry.viewId) {
        item.type = "button";
        item.addEventListener("click", () => window.dispatchEvent(new CustomEvent("catalog-sidebar-select-view", { detail: { modelId: activeModel.id, viewId: entry.viewId } })));
      }
      sidebarContext.append(item);
    }
    if (!entries.length) {
      const empty = document.createElement("span");
      empty.className = "sidebar-context-title";
      empty.textContent = showingParts ? "Cargando vistas…" : "No hay opciones disponibles.";
      sidebarContext.append(empty);
    }
    scheduleSidebarContextPosition();
  }

  function runSidebarAction(nav, loadSection, action) {
    const run = () => Promise.resolve(loadSection()).then(() => window.requestAnimationFrame(action));
    if (window.location.hash === nav.hash) {
      run();
      return;
    }
    window.addEventListener("hashchange", run, { once: true });
    window.location.hash = nav.hash;
  }

  function ordersPage() {
    if (ordersController) return ordersController();
    if (ordersLoading) return ordersLoading;
    window.catalogShowSkeleton(document.getElementById('ordersScope'), 'Verificando acceso a Pedidos…', 1);
    ordersLoading = window.catalogLoadScript('pedidos.js').then(() => {
      ordersController = window.createCatalogOrders();
      return ordersController();
    }).catch(() => {
      const scope = document.getElementById('ordersScope');
      scope.textContent = 'No se pudo cargar Pedidos. Vuelve a entrar para reintentar.';
      scope.removeAttribute('aria-busy');
    })
      .finally(() => { ordersLoading = null; });
    return ordersLoading;
  }
  function inventoryPage() {
    if (inventoryController) return inventoryController();
    if (inventoryLoading) return inventoryLoading;
    document.getElementById('inventoryAdd').disabled = true;
    const inventoryStatus = document.getElementById('inventoryStatus');
    inventoryStatus.textContent = 'Cargando inventario…';
    inventoryStatus.setAttribute('aria-busy', 'true');
    window.catalogShowSkeleton(document.getElementById('inventoryList'), 'Cargando inventario…', 12);
    document.getElementById('inventoryList').querySelector('.catalog-skeleton-grid')?.classList.add('catalog-inventory-skeleton');
    const started = Number(document.getElementById('inventoryList').dataset.catalogSkeletonStartedAt) || performance.now();
    inventoryLoading = Promise.all(['catalogo-cambios.js', 'inventario-fotos.js', 'inventario.js'].map(window.catalogLoadScript)).then(() => {
      return window.catalogWaitForSkeleton(started).then(() => {
        inventoryController = window.createCatalogInventory(brands, models);
        if (!inventory.hidden) {
          inventoryController();
          updateSidebarContext(window.location.hash, inventoryNav);
        }
        window.catalogMeasure('Catálogo · abrir inventario', started);
      });
    }).catch(error => {
      const status = document.getElementById('inventoryStatus');
      status.textContent = error.message;
      status.removeAttribute('aria-busy');
      const list = document.getElementById('inventoryList');
      list.replaceChildren();
      list.removeAttribute('aria-busy');
      delete list.dataset.catalogSkeletonStartedAt;
    })
      .finally(() => { inventoryLoading = null; });
    return inventoryLoading;
  }

  function renderBrands() {
    grid.innerHTML = brands.map(([id, name, logo]) => {
      const count = models.filter(model => model.brand === id).length;
      const countLabel = count === 1 ? "1 modelo" : `${count} modelos`;
      return `<a class="equipment-card equipment-brand-card" href="#equipos/${id}">
        <div class="equipment-brand-info">
          <strong>${name}</strong><span>${countLabel} · Ver equipos →</span>
        </div>
        ${logo ? `<span class="equipment-brand-logo"><img src="${id === 'shua' || id === 'illus' ? logo : 'catalogo-assets/logos-mini/' + id + '.png'}" alt="" width="72" height="72" loading="lazy" decoding="async"></span>` : ""}
      </a>`;
    }).join("");
    watchSkeletonImages(grid);
  }

  function watchSkeletonImages(root) {
    for (const frame of root.querySelectorAll(".equipment-brand-logo,.equipment-thumbnail")) {
      const image = frame.querySelector("img");
      if (!image) continue;
      const finish = () => frame.classList.remove("is-image-loading");
      if (image.complete) {
        if (!image.naturalWidth) finish();
        continue;
      }
      frame.classList.add("is-image-loading");
      image.addEventListener("load", finish, { once: true });
      image.addEventListener("error", finish, { once: true });
    }
  }

  function normalizeSearch(value) {
    return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  }

  function renderModels(brand) {
    const terms = normalizeSearch(search.value).match(/[\p{L}\p{N}]+/gu) || [];
    const matches = models.filter(model => {
      if (model.brand !== brand) return false;
      const label = window.catalogEquipmentName(model);
      const searchable = normalizeSearch(`${label.es} ${label.en} ${model.model}`).replace(/[^\p{L}\p{N}]/gu, "");
      return terms.every(term => searchable.includes(term));
    });
    grid.innerHTML = matches.map(model => {
      const label = window.catalogEquipmentName(model);
      const params = new URLSearchParams();
      if (model.id !== "t600x-sf") params.set("equipo", model.id);
      if (search.value.trim()) params.set("buscar", search.value.trim());
      const query = params.toString();
      return `
      <article class="equipment-card equipment-model-card">
        <button class="equipment-thumbnail" data-equipment-photo="${model.id}" type="button" aria-label="Ampliar imagen de ${label.es} ${model.model}">
          <img ${photoSources(model)} alt="${label.es} ${model.model}" width="240" height="240" loading="lazy" decoding="async">
          <span>${model.imageKind === 'plan' ? 'Ampliar plano' : 'Ampliar imagen'}</span>
        </button>
        <div class="equipment-model-info">
          <strong>${label.es}</strong>
          <small class="equipment-original-name" lang="en">${label.en}</small>
          <span>Modelo ${model.model}</span>
          <a class="btn primary equipment-link" href="catalogo.html${query ? "?" + query : ""}#equipos/${brand}/${model.id}">Ver repuestos →</a>
        </div>
      </article>`;
    }).join("");
    watchSkeletonImages(grid);
    if (!matches.length) {
      const message = terms.length
        ? "No se encontraron equipos que coincidan con la búsqueda."
        : "Todavía no hay modelos con catálogo de repuestos para esta marca.";
      grid.innerHTML = `<p class="equipment-empty">${message}</p>`;
    }
    searchStatus.textContent = terms.length
      ? (matches.length === 1 ? "1 equipo encontrado." : `${matches.length} equipos encontrados.`)
      : "";
  }

  search.addEventListener("input", () => renderModels(activeBrand));

  grid.addEventListener("click", event => {
    const thumbnail = event.target.closest("[data-equipment-photo]");
    const model = modelsById.get(thumbnail?.dataset.equipmentPhoto);
    if (!model) return;
    const image = thumbnail.querySelector("img");
    previewImage.src = model.image;
    previewImage.alt = image.alt;
    previewImage.setAttribute("data-equipment", "");
    preview.setAttribute("aria-label", image.alt);
    preview.showModal();
  });
  preview.addEventListener("close", () => {
    if (previewImage.hasAttribute("data-equipment")) previewImage.removeAttribute("src");
    previewImage.removeAttribute("data-equipment");
    preview.setAttribute("aria-label", "Fotografía ampliada");
  });
  document.getElementById("closePhotoPreview").onclick = () => preview.close();
  preview.addEventListener("click", event => {
    if (event.target === preview) preview.close();
  });

  function loadPlan() {
    if (refreshPlan) {
      refreshPlan();
      return;
    }
    if (app.hidden || planLoading) return;
    planLoad.hidden = false;
    retryPlanLoad.hidden = true;
    planLoadMessage.textContent = "Cargando plano…";
    planLoad.classList.add("is-loading");
    if (!planLoad.querySelector(".catalog-plan-skeleton")) planLoad.insertAdjacentHTML("afterbegin", window.catalogPlanSkeletonMarkup());
    planLoad.setAttribute("aria-busy", "true");
    const started = performance.now();
    planLoading = window.openCatalogPlan().then(async refresh => {
      await window.catalogWaitForSkeleton(started);
      refreshPlan = refresh;
      planWorkspace.hidden = false;
      scheduleSidebarBottomAlignment();
      planLoad.classList.remove("is-loading");
      planLoad.hidden = true;
      planLoad.removeAttribute("aria-busy");
    }).catch(error => {
      planLoad.classList.remove("is-loading");
      planLoad.querySelector(".catalog-plan-skeleton")?.remove();
      planLoad.removeAttribute("aria-busy");
      planLoadMessage.textContent = error.message || "No se pudo cargar el plano.";
      retryPlanLoad.hidden = false;
    }).finally(() => { planLoading = null; });
  }
  retryPlanLoad.onclick = loadPlan;

  function renderRoute(focusHeading = false) {
    const route = window.location.hash;
    const warehouse = window.CatalogSync.role === 'bodega';
    for (const link of [equipmentNav, inventoryNav, summaryNav]) {
      link.hidden = warehouse;
      link.closest(".sidebar-nav-group").hidden = warehouse;
    }
    if (warehouse && route !== '#pedidos' && route !== '#repuestos') {
      history.replaceState(history.state, '', '#pedidos');
      return renderRoute(focusHeading);
    }
    const currentNav = routeSidebarNav(route);
    if (openSidebarNav && openSidebarNav !== currentNav) openSidebarNav = null;
    const activeModel = modelsById.get(window.catalogModelId);
    const showingParts = route === `#equipos/${activeModel?.brand}/${activeModel?.id}` ||
      (window.catalogModelId === "t600x-sf" && route === "#repuestos/matrix/t600x-sf");
    const showingSavedParts = route === partsNav.hash || route === "#repuestos";
    const showingInventory = route === inventoryNav.hash;
    updateSidebarContext(route, currentNav);
    const brand = brands.find(([id]) => route === `#equipos/${id}`);
    directory.hidden = showingParts || showingSavedParts || showingInventory;
    parts.hidden = !showingParts;
    savedParts.hidden = !showingSavedParts;
    inventory.hidden = !showingInventory;
    scheduleSidebarBottomAlignment();
    for (const link of sidebarNavs) {
      link.classList.toggle("active", link === currentNav);
      link.closest(".sidebar-nav-group")?.classList.toggle("route-active", link === currentNav);
      if (link === currentNav) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }

    if (showingInventory) {
      inventoryPage();
      if (focusHeading) document.getElementById("inventoryTitle").focus();
      return;
    }

    if (showingParts) {
      const brandName = brands.find(([id]) => id === activeModel.brand)[1];
      window.catalogPlanModelLabel = `${brandName} · ${activeModel.model}`;
      loadPlan();
      if (focusHeading) document.getElementById("viewTitle").focus();
      return;
    }
    if (showingSavedParts) {
      ordersPage();
      if (focusHeading) document.getElementById("savedPartsTitle").focus();
      return;
    }

    filter.hidden = !brand;
    if (activeBrand !== brand?.[0]) search.value = activeBrand === undefined && brand ? listQuery : "";
    activeBrand = brand?.[0];
    title.textContent = brand ? `Equipos ${brand[1]}` : "Marcas de equipos";
    description.textContent = brand
      ? "Selecciona un modelo para consultar sus repuestos."
      : "Consulta los modelos con catálogo de repuestos por marca.";
    if (activeBrand) renderModels(activeBrand);
    else {
      searchStatus.textContent = "";
      renderBrands();
    }
    if (focusHeading) title.focus();
  }

  window.addEventListener("hashchange", () => {
    if (window.CatalogSync.active) renderRoute(true);
  });
  window.addEventListener("catalog-session-ready", () => {
    renderRoute();
    if (!parts.hidden && !refreshPlan) loadPlan();
  });
})();
