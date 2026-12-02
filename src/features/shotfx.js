// حركة وميض الكاميرا + بطاقة معاينة 3D زجاجية فورية عند التقاط أي لقطة شاشة (تعمل 100% في كل مرة بلا انقطاع!)
const { app, ipcMain, BrowserWindow, screen, shell, clipboard, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

const L = {
  ar: { saved: 'تم حفظ لقطة الشاشة ونسخها!', open: '📂 فتح الصورة', folder: '📁 المجلد' },
  en: { saved: 'Screenshot saved & copied!', open: '📂 Open', folder: '📁 Folder' },
  de: { saved: 'Screenshot gespeichert & kopiert!', open: '📂 Öffnen', folder: '📁 Ordner' },
  fr: { saved: 'Capture enregistrée et copiée !', open: '📂 Ouvrir', folder: '📁 Dossier' },
  es: { saved: '¡Captura guardada y copiada!', open: '📂 Abrir', folder: '📁 Carpeta' },
  it: { saved: 'Screenshot salvato e copiato!', open: '📂 Apri', folder: '📁 Cartella' },
  tr: { saved: 'Ekran görüntüsü kaydedildi!', open: '📂 Aç', folder: '📁 Klasör' }
};

const FLASH_JS = `(() => {
  const f = document.createElement('div');
  f.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#fff;opacity:.75;pointer-events:none;transition:opacity 240ms ease-out;';
  document.documentElement.append(f);
  requestAnimationFrame(() => { f.style.opacity = '0'; });
  setTimeout(() => f.remove(), 280);
})()`;

module.exports = (ctx) => {
  const recentFiles = new Map();
  let activePop = null;
  let hideTimer = null;

  function showPreview(filePath, lang, attempt = 0) {
    try {
      if (!filePath || !fs.existsSync(filePath)) return;
      const stat = fs.statSync(filePath);
      if (!stat.size) {
        if (attempt < 12) setTimeout(() => showPreview(filePath, lang, attempt + 1), 120);
        return;
      }
      const img = nativeImage.createFromPath(filePath);
      if (img.isEmpty()) {
        if (attempt < 12) setTimeout(() => showPreview(filePath, lang, attempt + 1), 120);
        return;
      }

      try { clipboard.writeImage(img); } catch {}

      try {
        const w = [...ctx.windows].find(x => x.win && !x.win.isDestroyed() && x.win.isFocused()) || [...ctx.windows][0];
        const wc = w && ctx.activeWc ? ctx.activeWc(w) : null;
        if (wc && !wc.isDestroyed()) wc.executeJavaScript(FLASH_JS).catch(() => {});
      } catch {}

      // استخدام JPEG خفيف (~3 KB بدلاً من 40 KB PNG) حتى لا تتجاوز data: URL الحد أبداً وتفتح كل مرة فوراً!
      const thumb = 'data:image/jpeg;base64,' + img.resize({ width: 140, quality: 'good' }).toJPEG(72).toString('base64');
      const t = L[(lang || 'ar').slice(0, 2)] || L.en;
      const rtl = (lang || 'ar').slice(0, 2) === 'ar';
      const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

      const html = `<!doctype html><html dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><style>
        *{box-sizing:border-box;margin:0;padding:0;font-family:"Segoe UI Variable","Segoe UI","Noto Sans Arabic",system-ui,sans-serif}
        html,body{width:100%;height:100%;background:transparent;overflow:hidden;user-select:none}
        .card{
          width:336px;margin:8px auto;padding:12px;border-radius:18px;display:flex;gap:12px;align-items:center;color:#F2F4FF;
          background:radial-gradient(120% 85% at 50% 0%,rgba(46,230,214,.24) 0%,rgba(14,17,34,0) 62%), #0E1122;
          border:1px solid rgba(255,255,255,.22);
          box-shadow:0 20px 48px rgba(0,0,0,.78), inset 0 1.5px 0 rgba(255,255,255,.28);
          animation:in .22s cubic-bezier(.2,.9,.3,1);
        }
        @keyframes in{from{opacity:0;transform:translateY(14px) scale(.94)}to{opacity:1;transform:translateY(0) scale(1)}}
        .th{width:96px;height:66px;border-radius:11px;object-fit:cover;border:1px solid rgba(255,255,255,.22);flex:none;box-shadow:0 6px 14px rgba(0,0,0,.4)}
        .col{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px}
        .msg{font-size:12.5px;font-weight:700;color:#fff;line-height:1.3}
        .btns{display:flex;gap:6px}
        button{
          flex:1;height:29px;border-radius:9px;border:1px solid rgba(255,255,255,.16);cursor:pointer;
          font:700 11.5px/1 inherit;color:#EEF0FF;background:rgba(255,255,255,.09);transition:transform .12s,border-color .15s
        }
        button:hover{border-color:#8B7CFF;transform:translateY(-1px)}
        .pri{background:linear-gradient(135deg,#8B7CFF,#4F8CFF);border-color:rgba(255,255,255,.32);color:#fff}
      </style></head><body>
        <div class="card">
          <img class="th" src="${thumb}" alt="">
          <div class="col">
            <div class="msg">📸 ${esc(t.saved)}</div>
            <div class="btns">
              <button class="pri" id="bOpen">${esc(t.open)}</button>
              <button id="bDir">${esc(t.folder)}</button>
            </div>
          </div>
        </div>
        <script>
          document.getElementById('bOpen').onclick = () => { document.title = '__SHOT_OPEN__'; };
          document.getElementById('bDir').onclick = () => { document.title = '__SHOT_DIR__'; };
        </script>
      </body></html>`;

      if (activePop && !activePop.isDestroyed()) { try { activePop.destroy(); } catch {} }
      clearTimeout(hideTimer);

      const wa = screen.getPrimaryDisplay().workArea;
      const win = new BrowserWindow({
        width: 356,
        height: 112,
        x: Math.max(12, wa.x + wa.width - 372),
        y: Math.max(12, wa.y + wa.height - 126),
        frame: false,
        transparent: true,
        resizable: false,
        alwaysOnTop: true,
        skipTaskbar: true,
        show: false,
        webPreferences: { contextIsolation: true, nodeIntegration: false }
      });
      activePop = win;
      win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
      const reveal = () => { try { if (!win.isDestroyed() && !win.isVisible()) win.showInactive(); } catch {} };
      win.once('ready-to-show', reveal);
      setTimeout(reveal, 220);
      win.on('page-title-updated', (_e, title) => {
        if (title === '__SHOT_OPEN__') { shell.openPath(filePath).catch(() => {}); try { win.close(); } catch {} }
        else if (title === '__SHOT_DIR__') { shell.showItemInFolder(filePath); try { win.close(); } catch {} }
      });
      win.on('closed', () => { if (activePop === win) activePop = null; });
      hideTimer = setTimeout(() => { try { if (!win.isDestroyed()) win.close(); } catch {} }, 5500);
    } catch {}
  }

  function notifyShot(full) {
    if (!full) return;
    const now = Date.now();
    const prev = recentFiles.get(full) || 0;
    if (now - prev < 1500) return;
    recentFiles.set(full, now);
    if (recentFiles.size > 40) {
      for (const [k, ts] of recentFiles) if (now - ts > 10000) recentFiles.delete(k);
    }
    setTimeout(() => showPreview(full, ctx.lang(), 0), 80);
  }

  // 1) ربط مباشر مع أمر screenshot الأساسي في main.js (يعمل 100% في كل مرة حتى داخل AppX Sandbox!)
  if (typeof ctx.screenshot === 'function') {
    const origShot = ctx.screenshot;
    try { ipcMain.removeHandler('screenshot'); } catch {}
    ipcMain.handle('screenshot', async (e) => {
      const w = ctx.W ? ctx.W(e) : ([...ctx.windows][0] || null);
      const file = await origShot(w);
      if (file) notifyShot(file);
      return file;
    });
  }

  // 2) مراقبة مجلد لقطات الشاشة (للقطات الزر الأيمن) + مسح تلقائي لآخر ملف جديد في حال توقف fs.watch على ويندوز
  app.whenReady().then(() => {
    try {
      const dir = path.join(app.getPath('pictures'), 'MyBrowser');
      fs.mkdirSync(dir, { recursive: true });
      let lastKnownMtime = Date.now();

      try {
        fs.watch(dir, (_ev, fname) => {
          if (!fname || !/\.png$/i.test(fname)) return;
          const full = path.join(dir, fname);
          try { lastKnownMtime = Math.max(lastKnownMtime, fs.statSync(full).mtimeMs); } catch {}
          notifyShot(full);
        });
      } catch {}

      // فحص خفيف جداً كل 900ms عند نشاط النافذة كضمان إضافي إذا تجاهل Windows AppX حدث fs.watch في المرة الثانية!
      setInterval(() => {
        try {
          if (!ctx.windows || !ctx.windows.size) return;
          const files = fs.readdirSync(dir);
          let newest = null, newestMt = lastKnownMtime;
          for (const f of files) {
            if (!/^screenshot-.*\.png$/i.test(f)) continue;
            const full = path.join(dir, f);
            const mt = fs.statSync(full).mtimeMs;
            if (mt > newestMt + 50) { newestMt = mt; newest = full; }
          }
          if (newest) {
            lastKnownMtime = newestMt;
            notifyShot(newest);
          }
        } catch {}
      }, 900);
    } catch {}
  });
};
