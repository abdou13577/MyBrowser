// مدير التنزيلات التوربو (Turbo Download Manager — حتى 16 اتصالاً متوازياً مثل IDM + نافذة تقدّم 3D عائمة)
// يلتقط أي تنزيل من أي موقع:
// - الملفات الكبيرة (>= 2 MB أو ISO/ZIP/EXE/MP4...) التي تدعم Range تتحول تلقائياً إلى 8–16 قناة متوازية بسرعة فائقة مع إيقاف/استئناف!
// - جميع التنزيلات تعرض نافذة التقدّم العائمة 3D الزجاجية مع السرعة والوقت المتبقي وأزرار فتح الملف والمجلد.
const { app, BrowserWindow, ipcMain, shell, session } = require('electron');
const path = require('path');
const fs = require('fs');
const { probeUrl, TurboTask, createPopupManager, MIN_TURBO_BYTES, BIG_EXT_RE } = require('./turbodl');

const DL_URL = 'https://downloads.mybrowser.invalid/';
const MAX = 500;

module.exports = (ctx) => {
  const file = () => path.join(app.getPath('userData'), 'downloads.json');
  let list = null;                // [{ id, name, url, path, total, got, state, ts, mime, turbo }]  newest first
  const items = new Map();        // id -> Electron DownloadItem حيّ
  const turbos = new Map();       // id -> TurboTask حيّ
  let seq = 0, saveT = null;

  function load() { if (list) return list; try { list = JSON.parse(fs.readFileSync(file(), 'utf8')); if (!Array.isArray(list)) list = []; } catch { list = []; } return list; }
  function saveSoon() { clearTimeout(saveT); saveT = setTimeout(() => { try { fs.writeFileSync(file(), JSON.stringify(load().slice(0, MAX))); } catch (e) { ctx.logLine('dl save', e); } }, 800); }
  function push(ch, data) { for (const win of wins) if (!win.isDestroyed()) win.webContents.send(ch, data); }
  function emit(rec) { push('dl:update', rec); saveSoon(); }

  const popup = createPopupManager(ctx, {
    pause: (id) => {
      const t = turbos.get(id); if (t) { t.pause(); return; }
      const it = items.get(id); if (it) { try { it.pause(); } catch {} }
    },
    resume: (id) => {
      const t = turbos.get(id); if (t) { t.resume(); return; }
      const it = items.get(id); if (it) { try { it.resume(); } catch {} }
    },
    cancel: (id) => {
      const t = turbos.get(id); if (t) { t.cancel(); return; }
      const it = items.get(id); if (it) { try { it.cancel(); } catch {} }
    }
  });

  // اسم فريد داخل مجلد التنزيلات (Windows11.iso, Windows11 (1).iso …)
  function uniquePath(name) {
    const dir = app.getPath('downloads');
    try { fs.mkdirSync(dir, { recursive: true }); } catch {}
    const safeName = String(name || 'download').replace(/[<>:"/\\|?*]+/g, '_');
    const ext = path.extname(safeName), base = path.basename(safeName, ext) || 'download';
    let p = path.join(dir, base + ext), i = 1;
    while (fs.existsSync(p) || fs.existsSync(p + '.mbpart')) p = path.join(dir, `${base} (${i++})${ext}`);
    return p;
  }

  async function buildHeaders(ses, url, wc) {
    const headers = { 'User-Agent': app.userAgentFallback || 'Mozilla/5.0' };
    try {
      const ref = wc && !wc.isDestroyed() ? wc.getURL() : '';
      if (ref && /^https?:\/\//i.test(ref)) headers.Referer = ref;
    } catch {}
    try {
      const cookies = await ses.cookies.get({ url });
      if (cookies && cookies.length) {
        headers.Cookie = cookies.map(c => `${c.name}=${c.value}`).join('; ');
      }
    } catch {}
    return headers;
  }

  function attach(ses) {
    if (!ses || ses.__mbDl) return; ses.__mbDl = true;
    ses.on('will-download', (_e, item, wc) => {
      const id = 'd' + (++seq) + '-' + Date.now().toString(36);
      const url = item.getURL() || '';
      const filename = item.getFilename() || 'download';
      const initTotal = item.getTotalBytes() || 0;
      let save = ''; try { save = uniquePath(filename); item.setSavePath(save); } catch (err) { ctx.logLine('dl path', err); }

      const rec = {
        id, name: filename, url, path: save, total: initTotal, got: 0,
        state: 'running', ts: Date.now(), mime: item.getMimeType() || '', turbo: false
      };
      load().unshift(rec); if (load().length > MAX) load().length = MAX;
      items.set(id, item);

      let handedToTurbo = false;
      let lastGot = 0, lastTs = Date.now(), speed = 0;

      const pushNativePopup = () => {
        if (handedToTurbo) return;
        const now = Date.now();
        const dt = Math.max(0.2, (now - lastTs) / 1000);
        if (rec.state === 'running') {
          const delta = Math.max(0, rec.got - lastGot);
          speed = speed ? (speed * 0.65 + (delta / dt) * 0.35) : (delta / dt);
          lastGot = rec.got; lastTs = now;
        } else {
          speed = 0;
        }
        const eta = (rec.state === 'running' && rec.total && speed > 1024) ? Math.ceil(Math.max(0, rec.total - rec.got) / speed) : 0;
        popup.push({
          id: rec.id, name: rec.name, path: rec.path, total: rec.total, got: rec.got,
          state: rec.state, speed: Math.round(speed), eta, turbo: false, canPause: true
        });
      };

      emit(rec);
      pushNativePopup();

      // تجربة الترقية التلقائية إلى محرّك التوربو متعدد القنوات (8–16 قناة متوازية) للملفات الكبيرة!
      const shouldTryTurbo = /^https?:\/\//i.test(url) && (initTotal >= MIN_TURBO_BYTES || (initTotal === 0 && BIG_EXT_RE.test(filename)));
      if (shouldTryTurbo) {
        try { item.pause(); } catch {}
        (async () => {
          try {
            const headers = await buildHeaders(ses, url, wc);
            const probe = await probeUrl(url, headers);
            if (probe && probe.ok && probe.total >= MIN_TURBO_BYTES && items.has(id)) {
              handedToTurbo = true;
              items.delete(id);
              try { item.cancel(); } catch {}
              // نحذف أي ملف فارغ أنشأه كروميوم مؤقتاً قبل بدء التوربو
              setTimeout(() => {
                try { if (fs.existsSync(save) && fs.statSync(save).size === 0) fs.unlinkSync(save); } catch {}
                rec.total = probe.total;
                rec.turbo = true;
                const task = new TurboTask({
                  id, url, finalUrl: probe.finalUrl, name: filename, savePath: save, total: probe.total, headers,
                  onUpdate: (snap) => {
                    rec.got = snap.got; rec.total = snap.total; rec.state = snap.state;
                    emit(rec);
                    popup.push({ ...snap, canPause: true });
                  },
                  onDone: (t) => {
                    turbos.delete(id);
                    rec.got = t.got; rec.state = t.state;
                    emit(rec);
                    popup.push({ ...t.snapshot(), canPause: false });
                    if (t.state === 'done') {
                      try { ctx.toast('⚡✅ ' + rec.name, ctx.wOfWc(wc)); } catch {}
                    }
                  }
                });
                turbos.set(id, task);
                task.start();
              }, 80);
              return;
            }
          } catch {}
          // إذا لم يدعم السيرفر Range -> نواصل التنزيل الأصلي بسلاسة بدون أي انقطاع
          if (!handedToTurbo && items.has(id)) {
            try { item.resume(); } catch {}
          }
        })();
      }

      item.on('updated', (_ev, state) => {
        if (handedToTurbo) return;
        rec.got = item.getReceivedBytes(); if (!rec.total) rec.total = item.getTotalBytes() || 0;
        rec.path = item.getSavePath() || rec.path;
        rec.state = item.isPaused() ? 'paused' : (state === 'interrupted' ? 'interrupted' : 'running');
        emit(rec);
        pushNativePopup();
      });

      item.on('done', (_ev, state) => {
        if (handedToTurbo) return;
        items.delete(id);
        rec.got = item.getReceivedBytes(); rec.path = item.getSavePath() || rec.path;
        rec.state = state === 'completed' ? 'done' : (state === 'cancelled' ? 'canceled' : 'error');
        if (rec.state === 'done') { try { ctx.toast('✅ ' + rec.name, ctx.wOfWc(wc)); } catch {} }
        emit(rec);
        pushNativePopup();
      });
    });
  }

  // اربط جلسة كل نافذة حساب + الجلسة الافتراضية
  ctx.hooks.windowReady.push((w) => { try { attach(ctx.sesOf(w)); } catch {} });
  app.whenReady().then(() => { try { attach(session.defaultSession); } catch {} for (const w of ctx.windows) { try { attach(ctx.sesOf(w)); } catch {} } });

  // ---------- نافذة قائمة التنزيلات ----------
  const wins = new Set();
  let theWin = null;
  function openDownloads() {
    if (theWin && !theWin.isDestroyed()) { if (theWin.isMinimized()) theWin.restore(); theWin.show(); theWin.focus(); return; }
    theWin = new BrowserWindow({
      width: 860, height: 700, minWidth: 520, minHeight: 420, title: 'Downloads', autoHideMenuBar: true, backgroundColor: '#090A16',
      icon: (() => { try { const p = path.join(path.dirname(process.execPath), 'icon.ico'); return fs.existsSync(p) ? p : undefined; } catch { return undefined; } })(),
      webPreferences: { preload: path.join(__dirname, '..', 'panels-preload.js'), contextIsolation: true, sandbox: true }
    });
    wins.add(theWin);
    theWin.loadFile(path.join(__dirname, '..', 'ui', 'downloads.html'), { query: { lang: ctx.lang() } });
    theWin.on('closed', () => { wins.delete(theWin); theWin = null; });
  }
  ctx.openDownloads = openDownloads;
  const fromWin = (e) => [...wins].some(win => !win.isDestroyed() && win.webContents === e.sender);

  ipcMain.handle('dlm:list', (e) => fromWin(e) ? load() : []);
  ipcMain.on('dlm:open', (e, p) => { if (fromWin(e) && p) shell.openPath(p).catch(() => {}); });
  ipcMain.on('dlm:show', (e, p) => { if (fromWin(e) && p) shell.showItemInFolder(p); });
  ipcMain.on('dlm:cancel', (e, id) => {
    if (!fromWin(e)) return;
    const t = turbos.get(id); if (t) { t.cancel(); return; }
    const it = items.get(id); if (it) try { it.cancel(); } catch {}
  });
  ipcMain.handle('dlm:remove', (e, id) => { if (!fromWin(e)) return false; const a = load(); const i = a.findIndex(x => x.id === id); if (i >= 0) { a.splice(i, 1); saveSoon(); } return true; });
  ipcMain.handle('dlm:clear', (e) => { if (!fromWin(e)) return false; list = load().filter(x => x.state === 'running' || x.state === 'paused'); saveSoon(); return true; });

  app.on('will-quit', () => {
    for (const t of turbos.values()) { try { t.cancel(); } catch {} }
  });

  // فتح: Ctrl+Shift+J أو زر التنزيلات في صفحة البداية
  app.on('web-contents-created', (_e, wc) => {
    wc.on('will-navigate', (ev, url) => { if (String(url).startsWith(DL_URL)) { ev.preventDefault(); openDownloads(); } });
    wc.on('before-input-event', (ev, input) => {
      if (input.type === 'keyDown' && (input.control || input.meta) && input.shift && !input.alt && input.key && input.key.toLowerCase() === 'j') { ev.preventDefault(); openDownloads(); }
    });
  });
};
