(() => {
  // Revisión por módulo: actualízala cuando cambie el archivo correspondiente.
  const scriptVersions = Object.freeze({
    'inventario-busqueda.js': '20261129-matrix1',
    'pedidos.js': '20261219-skeleton3',
    'inventario.js': '20261219-skeleton3',
    'equipos.js': '20261221-disclosure-guard1',
    'catalogo-edicion.js': '20261216-marker-delete1',
    'plano.js': '20261220-detail-panel-skeleton1',
    'catalogo-cambios.js': '20261216-marker-delete1',
    'inventario-fotos.js': '20261127-archivo1',
  });
  window.catalogSkeletonMarkup = (count = 3) => {
    const safeCount = Number.isSafeInteger(count) ? Math.max(1, Math.min(count, 12)) : 3;
    const card = '<div class="catalog-skeleton-card"><i></i><span></span><b></b></div>';
    return `<div class="catalog-skeleton-grid is-visible" aria-hidden="true">${card.repeat(safeCount)}</div>`;
  };
  window.catalogPlanSkeletonMarkup = ({ includeNavigation = false } = {}) => `
    ${includeNavigation ? '<div class="catalog-plan-skeleton-tabs" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' : ''}
    <div class="catalog-plan-skeleton" aria-hidden="true">
      <div class="catalog-plan-skeleton-toolbar">
        <div class="catalog-plan-skeleton-heading"><i></i><span></span></div>
        <div class="catalog-plan-skeleton-actions"><i></i><b></b><b></b></div>
      </div>
      <div class="catalog-plan-skeleton-layout">
        <section class="catalog-plan-skeleton-main">
          <div class="catalog-plan-skeleton-canvas">
            <div class="catalog-plan-skeleton-drawing">
              <i class="drawing-frame"></i><i class="drawing-part drawing-part-a"></i>
              <i class="drawing-part drawing-part-b"></i><i class="drawing-part drawing-part-c"></i>
              <i class="drawing-part drawing-part-d"></i><i class="drawing-callout callout-a"></i>
              <i class="drawing-callout callout-b"></i><i class="drawing-callout callout-c"></i>
              <i class="drawing-callout callout-d"></i><i class="drawing-callout callout-e"></i>
            </div>
          </div>
          <div class="catalog-plan-skeleton-caption"><i></i><span></span></div>
        </section>
        <aside class="catalog-plan-skeleton-detail">
          <i class="detail-heading"></i><i class="detail-subheading"></i><i class="detail-photo"></i>
          <i class="detail-row"></i><i class="detail-row"></i><i class="detail-row"></i><i class="detail-row"></i>
        </aside>
      </div>
    </div>`;
  window.catalogShowSkeleton = (element, label, count = 3, startedAt = performance.now()) => {
    if (!(element instanceof Element)) return startedAt;
    const accessibleLabel = document.createElement('span');
    accessibleLabel.className = 'sr-only';
    accessibleLabel.textContent = label;
    const template = document.createElement('template');
    template.innerHTML = window.catalogSkeletonMarkup(count);
    element.replaceChildren(accessibleLabel, template.content.cloneNode(true));
    element.setAttribute('aria-busy', 'true');
    element.dataset.catalogSkeletonStartedAt = String(startedAt);
    return startedAt;
  };
  window.catalogWaitForSkeleton = async (startedAt, minimumMs = 280) => {
    if (!Number.isFinite(startedAt)) return;
    if (!document.hidden) {
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
    }
    const remaining = minimumMs - (performance.now() - startedAt);
    if (remaining > 0) await new Promise(resolve => setTimeout(resolve, remaining));
  };
  const measurements = [];
  let reporting;
  function report() {
    reporting = null;
    if (!window.Sentry?.getClient?.()) return;
    for (const { name, start, end } of measurements.splice(0)) {
      const span = window.Sentry.startInactiveSpan({ name, op: 'ui.catalogo', forceTransaction: true,
        startTime: (performance.timeOrigin + start) / 1000 });
      span.end((performance.timeOrigin + end) / 1000);
    }
  }
  window.catalogMeasure = (name, start) => {
    if (!Number.isFinite(start)) return;
    const end = performance.now();
    performance.measure(name, { start, end });
    if (performance.getEntriesByName(name).length > 100) performance.clearMeasures(name);
    if (measurements.length < 20) measurements.push({ name, start, end });
    if (!reporting) reporting = setTimeout(report, 3000);
  };
  const pending = new Map();
  window.catalogLoadScript = name => {
    if (pending.has(name)) return pending.get(name);
    const promise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const version = scriptVersions[name] || '20261125-perf1';
      script.src = `equipos/${name}?v=${version}`;
      script.onload = () => { script.remove(); resolve(); };
      script.onerror = () => { script.remove(); reject(new Error('No se pudo cargar la vista. Vuelve a intentarlo.')); };
      document.head.append(script);
    }).catch(error => { pending.delete(name); throw error; });
    pending.set(name, promise);
    return promise;
  };
  window.openCatalogPlan = async () => {
    const started = performance.now();
    // Los módulos solo definen funciones: sus descargas no dependen entre sí.
    await Promise.all([
      ...['fotos.js', 'catalogo-cambios.js', 'catalogo-edicion.js', 'plano.js'].map(window.catalogLoadScript),
      window.catalogLoadModel(window.catalogModelId),
    ]);
    const refresh = await window.createCatalogPlan();
    window.catalogMeasure('Catálogo · abrir plano', started);
    return refresh;
  };
})();
