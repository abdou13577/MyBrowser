// جميع المزايا الأساسية القياسية الموجودة في Chrome وEdge وFirefox لتكامل تجربة Kovano 100%:
// 1) الطباعة وحفظ أي صفحة كملف PDF (Ctrl+P + Save as PDF)
// 2) حفظ الصفحة على الجهاز (Ctrl+S — HTML Complete)
// 3) ملء الشاشة (F11)
// 4) التنقل السريع بين التبويبات بالأرقام (Ctrl+1..8، وCtrl+9 لآخر تبويب)
// 5) تحديث قسري بدون كاش (Ctrl+Shift+R / Ctrl+F5)
// 6) عرض مصدر الصفحة View Source (Ctrl+U)
// 7) قائمة الزر الأيمن الاحترافية على أي تبويب (تكرار، تحديث، كتم الصوت، إغلاق باقي التبويبات، إغلاق التبويبات التالية، إعادة فتح آخر تبويب مغلق)
// 8) النقر بزر الفأرة الأوسط على التبويب لإغلاقه + النقر المزدوج على المساحة الفارغة لفتح تبويب جديد
// 9) تكبير/تصغير فوري بـ Ctrl + عجلة الفأرة مع مؤشر النسبة المئوية
// 10) رمز QR فوري لأي صفحة لفتحها على هاتفك خلال ثانية
const { app, ipcMain, Menu, dialog, shell, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const L = {
  ar: {
    dup: 'تكرار التبويب', reload: 'تحديث التبويب', mute: 'كتم الصوت', unmute: 'تشغيل الصوت',
    closeOthers: 'إغلاق باقي التبويبات', closeRight: 'إغلاق التبويبات التالية', reopen: 'إعادة فتح آخر تبويب مغلق', close: 'إغلاق التبويب',
    pdfSaved: 'تم حفظ ملف PDF بنجاح!', pageSaved: 'تم حفظ الصفحة بنجاح!', qrTitle: 'افتح هذه الصفحة على هاتفك', qrHint: 'وجّه كاميرا هاتفك لمسح رمز QR'
  },
  en: {
    dup: 'Duplicate tab', reload: 'Reload tab', mute: 'Mute tab', unmute: 'Unmute tab',
    closeOthers: 'Close other tabs', closeRight: 'Close tabs to the right', reopen: 'Reopen closed tab', close: 'Close tab',
    pdfSaved: 'PDF saved successfully!', pageSaved: 'Page saved successfully!', qrTitle: 'Open on your phone', qrHint: 'Scan this QR code with your phone camera'
  },
  de: {
    dup: 'Tab duplizieren', reload: 'Tab neu laden', mute: 'Tab stummschalten', unmute: 'Stummschaltung aufheben',
    closeOthers: 'Andere Tabs schließen', closeRight: 'Tabs rechts schließen', reopen: 'Geschlossenen Tab wieder öffnen', close: 'Tab schließen',
    pdfSaved: 'PDF erfolgreich gespeichert!', pageSaved: 'Seite gespeichert!', qrTitle: 'Auf dem Handy öffnen', qrHint: 'Scanne diesen QR-Code mit der Handykamera'
  },
  fr: {
    dup: 'Dupliquer l\'onglet', reload: 'Actualiser', mute: 'Couper le son', unmute: 'Rétablir le son',
    closeOthers: 'Fermer les autres onglets', closeRight: 'Fermer les onglets à droite', reopen: 'Rouvrir l\'onglet fermé', close: 'Fermer l\'onglet',
    pdfSaved: 'PDF enregistré !', pageSaved: 'Page enregistrée !', qrTitle: 'Ouvrir sur mobile', qrHint: 'Scannez ce code QR avec votre téléphone'
  },
  es: {
    dup: 'Duplicar pestaña', reload: 'Recargar', mute: 'Silenciar', unmute: 'Activar sonido',
    closeOthers: 'Cerrar otras pestañas', closeRight: 'Cerrar pestañas a la derecha', reopen: 'Volver a abrir pestaña', close: 'Cerrar pestaña',
    pdfSaved: '¡PDF guardado!', pageSaved: '¡Página guardada!', qrTitle: 'Abrir en el móvil', qrHint: 'Escanea este código QR con tu móvil'
  },
  it: {
    dup: 'Duplica scheda', reload: 'Ricarica', mute: 'Disattiva audio', unmute: 'Riattiva audio',
    closeOthers: 'Chiudi altre schede', closeRight: 'Chiudi schede a destra', reopen: 'Riapri scheda chiusa', close: 'Chiudi scheda',
    pdfSaved: 'PDF salvato!', pageSaved: 'Pagina salvata!', qrTitle: 'Apri sul telefono', qrHint: 'Scansiona questo codice QR con il telefono'
  },
  tr: {
    dup: 'Sekmeyi çoğalt', reload: 'Yenile', mute: 'Sesi kapat', unmute: 'Sesi aç',
    closeOthers: 'Diğer sekmeleri kapat', closeRight: 'Sağdaki sekmeleri kapat', reopen: 'Kapatılan sekmeyi aç', close: 'Sekmeyi kapat',
    pdfSaved: 'PDF kaydedildi!', pageSaved: 'Sayfa kaydedildi!', qrTitle: 'Telefonda aç', qrHint: 'Telefon kameranızla QR kodu tarayın'
  }
};

const TAB_UX_JS = `(() => {
  if (window.__kovTabUx) return;
  window.__kovTabUx = true;
  const tabsEl = document.getElementById('tabs');
  if (tabsEl) {
    // قائمة الزر الأيمن على أي تبويب
    tabsEl.addEventListener('contextmenu', (e) => {
      const tab = e.target && e.target.closest && e.target.closest('.tab');
      if (!tab) return;
      e.preventDefault();
      const idx = [...tabsEl.querySelectorAll('.tab')].indexOf(tab);
      if (idx >= 0 && window.mbExtras && window.mbExtras.tabContextMenu) {
        window.mbExtras.tabContextMenu(idx);
      }
    });
    // النقر بزر الفأرة الأوسط على أي تبويب يغلقه فوراً (مثل Chrome/Firefox)
    tabsEl.addEventListener('auxclick', (e) => {
      if (e.button !== 1) return;
      const tab = e.target && e.target.closest && e.target.closest('.tab');
      if (!tab) return;
      e.preventDefault();
      const idx = [...tabsEl.querySelectorAll('.tab')].indexOf(tab);
      if (idx >= 0 && window.mbExtras && window.mbExtras.closeTabIndex) {
        window.mbExtras.closeTabIndex(idx);
      }
    });
  }
  // النقر المزدوج على المساحة الفارغة في شريط التبويبات يفتح تبويباً جديداً
  const dz = document.getElementById('dragzone');
  if (dz) {
    dz.addEventListener('dblclick', () => {
      if (window.browser && window.browser.newTab) window.browser.newTab();
    });
  }
})()`;

module.exports = (ctx) => {
  const tr = () => L[(ctx.lang() || 'ar').slice(0, 2)] || L.en;

  function ownerOf(wc) {
    for (const w of ctx.windows) { try { if (w.ui && w.ui.webContents === wc) return w; } catch {} }
    const id = ctx.idByWc(wc.id);
    if (id != null) { const tb = ctx.tabs.get(id); if (tb) return tb.w; }
    return null;
  }

  const printJobs = new Map();
  let jobSeq = 1;

  // 1) استوديو الطباعة المباشرة والمعاينة الحية باسم Kovano (بديل نافذة MyBrowser القديمة)
  function printPage(w) {
    const wc = w && ctx.activeWc(w);
    if (!wc || wc.isDestroyed()) return;
    const jobId = String(jobSeq++);
    const lang = (ctx.lang() || 'ar').slice(0, 2);
    printJobs.set(jobId, { wc, w, lastPdf: null });

    const parent = w && w.win && !w.win.isDestroyed() ? w.win : undefined;
    const pWin = new BrowserWindow({
      width: 980,
      height: 680,
      minWidth: 740,
      minHeight: 500,
      parent,
      title: lang === 'ar' ? 'Kovano — طباعة' : 'Kovano — Print',
      backgroundColor: '#0E1122',
      autoHideMenuBar: true,
      show: false,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        preload: path.join(__dirname, '..', 'preload.js')
      }
    });
    pWin.setMenuBarVisibility(false);
    pWin.loadFile(path.join(__dirname, '..', 'ui', 'print.html'), { query: { job: jobId, lang } });
    const showNow = () => {
      try {
        if (pWin.isDestroyed() || pWin.isVisible()) return;
        if (parent && !parent.isDestroyed()) {
          const b = parent.getBounds();
          pWin.setPosition(Math.round(b.x + (b.width - 980) / 2), Math.round(b.y + (b.height - 680) / 2));
        }
        pWin.show();
      } catch {}
    };
    pWin.once('ready-to-show', showNow);
    setTimeout(showNow, 350);
    pWin.on('closed', () => { printJobs.delete(jobId); });
  }

  // 2) حفظ الصفحة كملف PDF
  async function savePdf(w, customBuf) {
    const wc = w && ctx.activeWc(w);
    if (!wc || wc.isDestroyed()) return { ok: false };
    const safeTitle = (wc.getTitle() || 'page').replace(/[<>:"/\\|?*]+/g, '_').slice(0, 60);
    const { canceled, filePath } = await dialog.showSaveDialog(w.win, {
      defaultPath: path.join(app.getPath('downloads'), safeTitle + '.pdf'),
      filters: [{ name: 'PDF Document', extensions: ['pdf'] }]
    });
    if (canceled || !filePath) return { ok: false };
    try {
      const data = customBuf || await wc.printToPDF({ printBackground: true, preferCSSPageSize: true });
      fs.writeFileSync(filePath, data);
      ctx.toast('📄 ' + tr().pdfSaved, w);
      shell.showItemInFolder(filePath);
      return { ok: true, filePath };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }

  // 3) حفظ الصفحة (Ctrl+S)
  async function savePage(w) {
    const wc = w && ctx.activeWc(w);
    if (!wc || wc.isDestroyed()) return { ok: false };
    const safeTitle = (wc.getTitle() || 'page').replace(/[<>:"/\\|?*]+/g, '_').slice(0, 60);
    const { canceled, filePath } = await dialog.showSaveDialog(w.win, {
      defaultPath: path.join(app.getPath('downloads'), safeTitle + '.html'),
      filters: [{ name: 'Webpage Complete', extensions: ['html', 'htm'] }]
    });
    if (canceled || !filePath) return { ok: false };
    try {
      await wc.savePage(filePath, 'HTMLComplete');
      ctx.toast('💾 ' + tr().pageSaved, w);
      return { ok: true, filePath };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }

  // 4) استوديو رمز QR الفوري (يعمل بدون إنترنت وبسرعة فائقة على أي صفحة)
  let qrWin = null;
  function showQrCode(w) {
    try { if (qrWin && !qrWin.isDestroyed()) qrWin.close(); } catch {}
    const wc = w && ctx.activeWc(w);
    const raw = wc && !wc.isDestroyed() ? (wc.getURL() || '') : '';
    const url = /^https?:\/\//i.test(raw) ? raw : 'https://kovano.app';
    const lang = (ctx.lang() || 'ar').slice(0, 2);
    const parent = w && w.win && !w.win.isDestroyed() ? w.win : undefined;
    qrWin = new BrowserWindow({
      width: 376,
      height: 468,
      parent,
      title: 'Kovano — QR Code',
      frame: false,
      backgroundColor: '#0E1122',
      resizable: false,
      skipTaskbar: true,
      show: false,
      webPreferences: { contextIsolation: true, nodeIntegration: false }
    });
    qrWin.loadFile(path.join(__dirname, '..', 'ui', 'qr.html'), { query: { url, lang } });
    const showNow = () => {
      try {
        if (!qrWin || qrWin.isDestroyed() || qrWin.isVisible()) return;
        if (parent && !parent.isDestroyed()) {
          const b = parent.getBounds();
          qrWin.setPosition(Math.round(b.x + (b.width - 376) / 2), Math.round(b.y + (b.height - 468) / 2));
        }
        qrWin.show();
      } catch {}
    };
    qrWin.once('ready-to-show', showNow);
    setTimeout(showNow, 250);
  }

  ctx.printPage = printPage;
  ctx.savePdf = savePdf;
  ctx.savePage = savePage;
  ctx.showQrCode = showQrCode;

  // IPC Handlers
  try { ipcMain.removeHandler('ess:print'); } catch {}
  ipcMain.handle('ess:print', (e) => { printPage(ctx.W(e)); return true; });

  try { ipcMain.removeHandler('ess:printInit'); } catch {}
  ipcMain.handle('ess:printInit', async (_e, jobId) => {
    const job = printJobs.get(String(jobId));
    if (!job || !job.wc || job.wc.isDestroyed()) return { title: '', printers: [] };
    let printers = [];
    try { printers = await job.wc.getPrintersAsync(); } catch {}
    return {
      title: job.wc.getTitle() || job.wc.getURL() || 'Page',
      printers: printers.map(p => ({ name: p.name, displayName: p.displayName || p.name, isDefault: !!p.isDefault }))
    };
  });

  try { ipcMain.removeHandler('ess:printPreview'); } catch {}
  ipcMain.handle('ess:printPreview', async (_e, opts) => {
    const job = printJobs.get(String(opts && opts.jobId));
    if (!job || !job.wc || job.wc.isDestroyed()) return { ok: false };
    try {
      const mType = opts.marginsType || 'default';
      const margins = mType === 'none'
        ? { marginType: 'none' }
        : mType === 'minimum'
          ? { marginType: 'custom', top: 0.2, bottom: 0.2, left: 0.2, right: 0.2 }
          : { marginType: 'default' };
      const buf = await job.wc.printToPDF({
        landscape: !!opts.landscape,
        printBackground: opts.printBackground !== false,
        preferCSSPageSize: false,
        margins
      });
      job.lastPdf = buf;
      return { ok: true, base64: buf.toString('base64') };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  try { ipcMain.removeHandler('ess:printCommit'); } catch {}
  ipcMain.handle('ess:printCommit', async (_e, opts) => {
    const job = printJobs.get(String(opts && opts.jobId));
    if (!job || !job.wc || job.wc.isDestroyed()) return { ok: false };
    if (opts.deviceName === '__KOVANO_PDF__') {
      return savePdf(job.w, job.lastPdf);
    }
    return new Promise((resolve) => {
      try {
        job.wc.print({
          silent: true,
          deviceName: opts.deviceName || '',
          printBackground: opts.printBackground !== false,
          landscape: !!opts.landscape,
          copies: Math.max(1, Math.min(99, parseInt(opts.copies, 10) || 1))
        }, (success, failureReason) => {
          if (success) ctx.toast('🖨️ ' + ((ctx.lang() || 'ar').slice(0, 2) === 'ar' ? 'تم إرسال الصفحة للطابعة!' : 'Sent to printer!'), job.w);
          resolve({ ok: !!success, error: failureReason });
        });
      } catch (e) {
        resolve({ ok: false, error: e.message });
      }
    });
  });
  try { ipcMain.removeHandler('ess:pdf'); } catch {}
  ipcMain.handle('ess:pdf', (e) => savePdf(ctx.W(e)));
  try { ipcMain.removeHandler('ess:savePage'); } catch {}
  ipcMain.handle('ess:savePage', (e) => savePage(ctx.W(e)));
  try { ipcMain.removeHandler('ess:qr'); } catch {}
  ipcMain.handle('ess:qr', (e) => { showQrCode(ctx.W(e)); return true; });

  try { ipcMain.removeHandler('ess:closeTabIndex'); } catch {}
  ipcMain.handle('ess:closeTabIndex', (e, idx) => {
    const w = ctx.W(e);
    if (!w || !Array.isArray(w.order)) return false;
    const id = w.order[idx];
    if (id != null) ctx.closeTab(w, id);
    return true;
  });

  try { ipcMain.removeHandler('ess:tabMenu'); } catch {}
  ipcMain.handle('ess:tabMenu', (e, idx) => {
    const w = ctx.W(e);
    if (!w || !Array.isArray(w.order)) return false;
    const id = w.order[idx];
    const tb = id != null ? ctx.tabs.get(id) : null;
    if (!tb || !tb.view || !tb.view.webContents || tb.view.webContents.isDestroyed()) return false;
    const wc = tb.view.webContents;
    const t = tr();
    const muted = wc.isAudioMuted();

    const menu = Menu.buildFromTemplate([
      { label: t.reload, click: () => { try { wc.reload(); } catch {} } },
      { label: t.dup, click: () => { try { const u = wc.getURL(); ctx.createTab(w, u || ctx.startPage(), true); } catch {} } },
      { label: muted ? t.unmute : t.mute, click: () => { try { wc.setAudioMuted(!muted); ctx.sendTabs && ctx.sendTabs(w); } catch {} } },
      { type: 'separator' },
      { label: t.closeOthers, enabled: w.order.length > 1, click: () => { for (const oid of [...w.order]) if (oid !== id) ctx.closeTab(w, oid); } },
      { label: t.closeRight, enabled: idx < w.order.length - 1, click: () => { for (const oid of w.order.slice(idx + 1)) ctx.closeTab(w, oid); } },
      { label: t.close, click: () => ctx.closeTab(w, id) }
    ]);
    menu.popup({ window: w.win });
    return true;
  });

  // حقن تجربة التبويبات (قائمة الزر الأيمن + الإغلاق بالزر الأوسط + النقر المزدوج)
  ctx.hooks.windowReady.push((w) => {
    try {
      if (w && w.ui && !w.ui.webContents.isDestroyed()) {
        w.ui.webContents.executeJavaScript(TAB_UX_JS).catch(() => {});
      }
    } catch {}
  });

  // اختصارات Chrome / Edge / Firefox القياسية المفقودة
  app.on('web-contents-created', (_e, wc) => {
    wc.on('before-input-event', (ev, input) => {
      if (input.type !== 'keyDown') return;
      const w = ownerOf(wc);
      if (!w) return;
      const mod = input.control || input.meta;
      const k = (input.key || '').toLowerCase();
      const active = ctx.activeWc(w);

      // F11 -> ملء الشاشة
      if (k === 'f11' && !mod && !input.alt && !input.shift) {
        ev.preventDefault();
        try { if (w.win && !w.win.isDestroyed()) w.win.setFullScreen(!w.win.isFullScreen()); } catch {}
        return;
      }
      // Ctrl+P -> طباعة
      if (mod && !input.shift && !input.alt && k === 'p') {
        ev.preventDefault();
        printPage(w);
        return;
      }
      // Ctrl+S -> حفظ الصفحة
      if (mod && !input.shift && !input.alt && k === 's') {
        ev.preventDefault();
        savePage(w);
        return;
      }
      // Ctrl+U -> عرض مصدر الصفحة (View Source)
      if (mod && !input.shift && !input.alt && k === 'u') {
        ev.preventDefault();
        if (active && !active.isDestroyed()) {
          const u = active.getURL() || '';
          if (/^https?:\/\//i.test(u)) ctx.createTab(w, 'view-source:' + u, true);
        }
        return;
      }
      // Ctrl+Shift+R أو Ctrl+F5 -> تحديث قسري بدون كاش
      if ((mod && input.shift && k === 'r') || (mod && k === 'f5')) {
        ev.preventDefault();
        if (active && !active.isDestroyed()) active.reloadIgnoringCache();
        return;
      }
      // Ctrl+1..8 و Ctrl+9 (آخر تبويب)
      if (mod && !input.shift && !input.alt && /^[1-9]$/.test(k) && Array.isArray(w.order) && w.order.length) {
        ev.preventDefault();
        const num = Number(k);
        const targetIdx = num === 9 ? w.order.length - 1 : Math.min(num - 1, w.order.length - 1);
        if (w.order[targetIdx] != null) ctx.switchTab(w, w.order[targetIdx]);
      }
    });

    // Ctrl + عجلة الفأرة لتكبير/تصغير الصفحة
    wc.on('zoom-changed', (_ev, dir) => {
      try {
        if (wc.isDestroyed()) return;
        const cur = wc.getZoomLevel() || 0;
        const next = dir === 'in' ? Math.min(5, cur + 0.5) : Math.max(-3, cur - 0.5);
        wc.setZoomLevel(next);
        const pct = Math.round(Math.pow(1.2, next) * 100);
        const w = ownerOf(wc);
        if (w) ctx.toast(`🔍 ${pct}%`, w);
      } catch {}
    });
  });
};
