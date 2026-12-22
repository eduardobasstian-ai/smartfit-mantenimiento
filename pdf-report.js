(function () {
  "use strict";

  const PDF_IMAGE_MAX_SIDE = 1280;
  const PDF_IMAGE_TARGET_BYTES = 180 * 1024;
  const PDF_IMAGE_QUALITY_STEPS = [0.68, 0.60, 0.52];

  function isBrandImage(image) {
    return /logo|smart\s?fit|favicon|brand/i.test(`${image.alt || ""} ${image.currentSrc || image.src || ""}`);
  }

  function canvasBlob(canvas, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("No se pudo optimizar la imagen del informe.")), "image/jpeg", quality);
    });
  }

  async function compressReportImage(reportWindow, image, objectUrls) {
    if (isBrandImage(image) || !image.naturalWidth || !image.naturalHeight) return null;
    const source = image.currentSrc || image.src;
    if (!source || !/^(https?:|data:image\/|blob:)/i.test(source)) return null;

    let response;
    try {
      response = await reportWindow.fetch(source, { mode: "cors", credentials: "omit", cache: "force-cache" });
    } catch (error) {
      return null;
    }
    if (!response.ok) return null;
    const original = await response.blob();
    if (!original.type.startsWith("image/") || original.type === "image/svg+xml") return null;
    const dimensionsNeedWork = Math.max(image.naturalWidth, image.naturalHeight) > PDF_IMAGE_MAX_SIDE;
    if (!dimensionsNeedWork && original.size <= PDF_IMAGE_TARGET_BYTES) return null;

    let bitmap;
    try {
      bitmap = await reportWindow.createImageBitmap(original);
      let scale = Math.min(1, PDF_IMAGE_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
      let best = null;
      for (let pass = 0; pass < 5; pass += 1) {
        const canvas = reportWindow.document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext("2d", { alpha: false });
        if (!context) return null;
        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

        for (const quality of PDF_IMAGE_QUALITY_STEPS) {
          const candidate = await canvasBlob(canvas, quality);
          if (!best || candidate.size < best.size) best = candidate;
          if (candidate.size <= PDF_IMAGE_TARGET_BYTES) break;
        }
        canvas.width = 0;
        canvas.height = 0;
        if (best?.size <= PDF_IMAGE_TARGET_BYTES || scale <= 0.28) break;
        scale *= 0.82;
      }
      if (!best || best.size >= original.size * 0.92) return null;
      const optimizedUrl = reportWindow.URL.createObjectURL(best);
      objectUrls.push(optimizedUrl);
      image.src = optimizedUrl;
      return { originalBytes: original.size, outputBytes: best.size, optimizedUrl };
    } catch (error) {
      return null;
    } finally {
      bitmap?.close?.();
    }
  }

  async function preparePrintImages(reportWindow) {
    const images = [...reportWindow.document.images];
    const objectUrls = [];
    const uniqueSources = new Map();
    let cursor = 0;
    let optimizedCount = 0;
    let originalBytes = 0;
    let outputBytes = 0;

    async function worker() {
      while (cursor < images.length) {
        const image = images[cursor++];
        const key = image.currentSrc || image.src;
        if (!key) continue;
        if (!uniqueSources.has(key)) uniqueSources.set(key, compressReportImage(reportWindow, image, objectUrls));
        const result = await uniqueSources.get(key);
        if (result) {
          if (image.src !== result.optimizedUrl) image.src = result.optimizedUrl;
          optimizedCount += 1;
          originalBytes += result.originalBytes;
          outputBytes += result.outputBytes;
        }
      }
    }

    await Promise.all(Array.from({ length: Math.min(2, images.length) }, worker));
    reportWindow.__smartFitPdfImageStats = { optimizedCount, originalBytes, outputBytes };
    reportWindow.addEventListener("pagehide", () => objectUrls.forEach(url => reportWindow.URL.revokeObjectURL(url)), { once: true });
    return reportWindow.__smartFitPdfImageStats;
  }

  function showSaveSuccess(messageText = "Vista guardada exitosamente.") {
    const doc = window.document;
    let dialog = doc.getElementById("smartfitSaveSuccessDialog");
    if (!dialog) {
      dialog = doc.createElement("dialog");
      dialog.id = "smartfitSaveSuccessDialog";
      dialog.setAttribute("aria-label", "Confirmación de guardado");
      dialog.style.cssText = "width:min(380px,calc(100vw - 32px));padding:24px;border:1px solid #383b47;border-radius:16px;background:#191b22;color:#f5f6fa;text-align:center;font:600 16px Arial,sans-serif;box-shadow:0 18px 50px #0008";
      const message = doc.createElement("p");
      message.textContent = String(messageText || "Guardado exitosamente.");
      message.style.cssText = "margin:0 0 20px;line-height:1.5";
      const button = doc.createElement("button");
      button.type = "button";
      button.textContent = "Aceptar";
      button.style.cssText = "min-width:112px;min-height:42px;padding:0 18px;border:0;border-radius:10px;background:#ffb51b;color:#17191f;font:700 14px Arial,sans-serif;cursor:pointer";
      button.addEventListener("click", () => dialog.close());
      dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
      dialog.append(message, button);
      doc.body.append(dialog);
    }
    dialog.querySelector("p").textContent = String(messageText || "Guardado exitosamente.");
    if (!dialog.open) dialog.showModal();
  }

  function restoreMainWindow(reportWindow) {
    try {
      if (reportWindow.opener && !reportWindow.opener.closed) reportWindow.opener.focus();
    } catch (error) {
      // Some browsers restrict focus changes after printing; closing the report remains available.
    }
  }

  function attach(reportWindow) {
    if (!reportWindow) return Promise.resolve(null);
    if (reportWindow.__smartFitPdfControlsReady) return reportWindow.__smartFitPdfImagePreparation || Promise.resolve(null);
    reportWindow.__smartFitPdfControlsReady = true;

    const document = reportWindow.document;
    const style = document.createElement("style");
    style.textContent = `
      .smartfit-pdf-toolbar{position:sticky;top:0;z-index:9999;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px;margin:-8px -8px 18px;background:#17191f;color:#f7f8fb;border-bottom:1px solid #383b45;font:14px Arial,sans-serif}
      .smartfit-pdf-toolbar p{margin:0;color:#d5d8e0}
      .smartfit-pdf-toolbar-actions{display:flex;gap:8px}
      .smartfit-pdf-toolbar button{border:1px solid #444854;border-radius:7px;padding:9px 14px;background:#22252d;color:#f7f8fb;font:600 14px Arial,sans-serif;cursor:pointer}
      .smartfit-pdf-toolbar button.primary{background:#ffb51b;border-color:#ffb51b;color:#17191f}
      .smartfit-pdf-toolbar button:disabled{opacity:.65;cursor:wait}
      @media print{.smartfit-pdf-toolbar{display:none!important}}
      @media print{
        @page{margin:5mm!important}
        html,body{height:auto!important;min-height:0!important}
        body{margin:0!important;padding:0!important}
        table{margin:0!important}
        thead{display:table-header-group}
        tr{break-inside:auto!important;page-break-inside:auto!important}
        th,td{padding:3px 4px!important}
        footer{margin-top:5mm!important}
        .report-page,.page,.sheet{height:auto!important;min-height:0!important;margin-top:0!important;margin-bottom:3mm!important;padding-top:0!important;padding-bottom:2mm!important}
        .sheet{display:block!important}
        .sheet+.sheet{break-before:auto!important;page-break-before:auto!important}
        .sheet article{flex:none!important;padding:2mm 0!important}
      }
      @media(max-width:560px){.smartfit-pdf-toolbar{align-items:flex-start;flex-direction:column}.smartfit-pdf-toolbar-actions{width:100%}.smartfit-pdf-toolbar button{flex:1}}
    `;
    document.head.appendChild(style);

    const imagePreparation = preparePrintImages(reportWindow).catch(error => {
      console.warn("No se pudieron optimizar algunas fotografías del informe; se imprimirán con el original.");
      return { optimizedCount: 0, originalBytes: 0, outputBytes: 0, error: error?.message || "image-optimization-failed" };
    });
    reportWindow.__smartFitPdfImagePreparation = imagePreparation;

    const toolbar = document.createElement("div");
    toolbar.className = "smartfit-pdf-toolbar";
    toolbar.innerHTML = `<p>Informe listo. Puedes imprimir o guardar como PDF.</p><div class="smartfit-pdf-toolbar-actions"><button class="primary" type="button" data-pdf-print>Imprimir / Guardar PDF</button><button type="button" data-pdf-close>Cerrar informe</button></div>`;
    document.body.insertBefore(toolbar, document.body.firstChild);

    const printButton = toolbar.querySelector("[data-pdf-print]");
    const closeButton = toolbar.querySelector("[data-pdf-close]");
    let printing = false;

    const finishPrint = () => {
      if (!printing) return;
      printing = false;
      printButton.disabled = false;
      printButton.textContent = "Imprimir / Guardar PDF";
      restoreMainWindow(reportWindow);
    };

    reportWindow.addEventListener("afterprint", finishPrint);
    reportWindow.addEventListener("pagehide", () => restoreMainWindow(reportWindow), { once: true });

    printButton.addEventListener("click", async () => {
      if (printing) return;
      printing = true;
      printButton.disabled = true;
      printButton.textContent = "Optimizando fotografías…";
      await imagePreparation;
      printButton.textContent = "Preparando informe…";
      const imageReady = Promise.all([...document.images].map(image =>
        typeof image.decode === "function" ? image.decode().catch(() => undefined) : Promise.resolve()
      ));
      await Promise.race([imageReady, new Promise(resolve => setTimeout(resolve, 5000))]);
      printButton.textContent = "Imprimiendo…";
      try {
        reportWindow.focus();
        reportWindow.print();
      } catch (error) {
        finishPrint();
        const message = "No se pudo abrir la impresión. Intenta nuevamente desde este informe.";
        try {
          if (reportWindow.opener && !reportWindow.opener.closed) reportWindow.opener.alert(message);
          else reportWindow.alert(message);
        } catch (alertError) {
          reportWindow.alert(message);
        }
      }
    });

    closeButton.addEventListener("click", () => {
      restoreMainWindow(reportWindow);
      reportWindow.close();
    });
    return imagePreparation;
  }

  window.SmartFitPdfReport = Object.freeze({ attach });
  window.SmartFitUiFeedback = Object.freeze({ showSaveSuccess });
})();

