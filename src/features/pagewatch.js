// رادار تغيّر الصفحات والمواعيد (Page Change Watcher)
// يراقب أي صفحة (موعد حكومي/سفارة، منتج غير متوفر، إعلان سيارة أو شقة) في الخلفية وينبّهك فور تغيّر محتواها!
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const WATCH_URL = 'https://watcher.mybrowser.invalid/';
const CHECK_MS = 30 * 60 * 1000; // كل 30 دقيقة

function normalizeText(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' ') // تجاهل الساعات المتغيرة
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40000);
}
const sha = (s) => crypto.createHash('sha256').update(String(s || '')).digest('hex');

const MSG = {
  ar: { added: 'تمت إضافة الصفحة لرادار المراقبة', changed: (t) => `🔔 تغيّرت الصفحة! ${t}`, view: 'فتح', none: 'افتح صفحة ويب أولاً لمراقبتها' },
  en: { added: 'Page added to Change Watcher', changed: (t) => `🔔 Page changed! ${t}`, view: 'Open', none: 'Open a web page first to watch it' },
  de: { added: 'Seite wird überwacht', changed: (t) => `🔔 Seite geändert! ${t}`, view: 'Öffnen', none: 'Zuerst eine Webseite öffnen' },
  fr: { added: 'Page ajoutée au radar', changed: (t) => `🔔 Page modifiée ! ${t}`, view: 'Ouvrir', none: 'Ouvrez d’abord une page web' },
  es: { added: 'Página añadida al radar', changed: (t) => `🔔 ¡Página cambiada! ${t}`, view: 'Abrir', none: 'Abre primero una página web' },
  it: { added: 'Pagina aggiunta al radar', changed: (t) => `🔔 Pagina cambiata! ${t}`, view: 'Apri', none: 'Apri prima una pagina web' },
  tr: { added: 'Sayfa izlemeye eklendi', changed: (t) => `🔔 Sayfa değişti! ${t}`, view: 'Aç', none: 'Önce bir web sayfası açın' }
};

module.exports = (ctx) => {
  const tr = () => MSG[(ctx.lang() || 'en').slice(0, 2)] || MSG.en;
  const dir = () => path.join(app.getPath('userData'), 'pagewatch');
  const fileOf = (pid) => path.join(dir(), (pid || 'default') + '.json');

  function load(pid) {
    try { const arr = JSON.parse(fs.readFileSync(fileOf(pid), 'utf8')); return Array.isArray(arr) ? arr : []; }
    catch { return []; }
  }
  function save(pid, arr) {
    try { fs.mkdirSync(dir(), { recursive: true }); fs.writeFileSync(fileOf(pid), JSON.stringify(arr, null, 2)); }
    catch (e) { ctx.logLine('pagewatch save', e); }
  }

  const wins = new Map();
  const appIcon = () => { try { const p = path.join(path.dirname(process.execPath), 'icon.ico'); return fs.existsSync(p) ? p : undefined; } catch { return undefined; } };
  const ownerOf = (wc) => {
    for (const w of ctx.windows) { try { if (w.ui && w.ui.webContents === wc) return w; } catch {} }
    const id = ctx.idByWc(wc.id);
    if (id != null) { const tb = ctx.tabs.get(id); if (tb) return tb.w; }
    return null;
  };
  const pidOf = (e) => { for (const [pid, win] of wins) if (!win.isDestroyed() && win.webContents === e.sender) return pid; return null; };
  const winForPid = (pid) => [...ctx.windows].find(x => !x.guest && ctx.profileOf(x).id === pid) || [...ctx.windows].find(x => !x.guest) || null;

  async function fetchDigest(url) {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' },
      signal: AbortSignal.timeout(8000)
    });
    if (!r.ok) return null;
    const norm = normalizeText(await r.text());
    return norm ? { hash: sha(norm), snippet: norm.slice(0, 180) } : null;
  }

  async function watchActive(w) {
    if (!w) return { ok: false };
    const wc = ctx.activeWc(w);
    const url = wc ? wc.getURL() : '';
    if (!wc || !/^https?:\/\//i.test(url) || /\.mybrowser\.invalid\b/i.test(url)) {
      ctx.toast(`🔔 ${tr().none}`, w);
      return { ok: false };
    }
    const title = (wc.getTitle() || url).slice(0, 140);
    let dig = null;
    try { dig = await fetchDigest(url); } catch {}
    if (!dig) {
      const txt = await wc.executeJavaScript('(document.body && document.body.innerText || "").replace(/\\s+/g," ").trim().slice(0,40000)').catch(() => '');
      dig = { hash: sha(txt), snippet: String(txt).slice(0, 180) };
    }
    const pid = ctx.profileOf(w).id;
    const arr = load(pid).filter(x => x.url !== url);
    arr.unshift({
      id: 'pw_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      url, title, hash: dig.hash, snippet: dig.snippet,
      lastChecked: Date.now(), changed: false, changedAt: 0
    });
    save(pid, arr.slice(0, 50));
    const win = wins.get(pid);
    if (win && !win.isDestroyed()) win.webContents.send('pw:changed-list');
    ctx.toast(`🔔 ${tr().added}`, w);
    return { ok: true };
  }

  async function checkProfile(pid, force) {
    const arr = load(pid);
    if (!arr.length) return { checked: 0, changed: 0 };
    const now = Date.now();
    let checked = 0, changed = 0;
    for (const item of arr) {
      if (!force && item.lastChecked && now - item.lastChecked < CHECK_MS) continue;
      if (checked >= 8) break;
      try {
        const dig = await fetchDigest(item.url);
        item.lastChecked = Date.now();
        checked++;
        if (dig && item.hash && dig.hash !== item.hash) {
          item.hash = dig.hash;
          item.snippet = dig.snippet;
          item.changed = true;
          item.changedAt = Date.now();
          changed++;
          const w = winForPid(pid);
          if (w) ctx.send(w, 'action-toast', { text: tr().changed(item.title.slice(0, 44)), button: tr().view, action: 'open-url', data: { url: item.url } });
        }
        await new Promise(r => setTimeout(r, 1000));
      } catch {}
    }
    if (checked) {
      save(pid, arr);
      const win = wins.get(pid);
      if (win && !win.isDestroyed()) win.webContents.send('pw:changed-list');
    }
    return { checked, changed };
  }

  function openWatcher(w) {
    if (!w) return;
    const pid = ctx.profileOf(w).id;
    const cur = wins.get(pid);
    if (cur && !cur.isDestroyed()) { if (cur.isMinimized()) cur.restore(); cur.show(); cur.focus(); return; }
    const win = new BrowserWindow({
      width: 920, height: 700, minWidth: 560, minHeight: 420, title: 'Page Change Watcher',
      autoHideMenuBar: true, backgroundColor: '#090A16', icon: appIcon(),
      webPreferences: { preload: path.join(__dirname, '..', 'panels-preload.js'), contextIsolation: true, sandbox: true }
    });
    win.__pid = pid;
    wins.set(pid, win);
    win.loadFile(path.join(__dirname, '..', 'ui', 'pagewatch.html'), { query: { lang: ctx.lang() } });
    win.on('closed', () => { if (wins.get(pid) === win) wins.delete(pid); });
  }

  ctx.watchPageChange = watchActive;
  ctx.openPageWatcher = openWatcher;

  ipcMain.handle('pwatch:list', (e) => { const pid = pidOf(e); return pid == null ? [] : load(pid); });
  ipcMain.handle('pwatch:add', (e) => { const pid = pidOf(e); return watchActive(pid != null ? winForPid(pid) : ctx.W(e)); });
  ipcMain.handle('pwatch:checkAll', (e) => { const pid = pidOf(e); return pid == null ? { checked: 0, changed: 0 } : checkProfile(pid, true); });
  ipcMain.handle('pwatch:delete', (e, id) => { const pid = pidOf(e); if (pid == null) return false; save(pid, load(pid).filter(x => x.id !== id)); return true; });
  ipcMain.handle('pwatch:ack', (e, id) => {
    const pid = pidOf(e); if (pid == null) return false;
    const arr = load(pid);
    const it = arr.find(x => x.id === id);
    if (it) { it.changed = false; save(pid, arr); }
    return true;
  });
  ipcMain.on('pwatch:openUrl', (e, url) => {
    const pid = pidOf(e); if (pid == null || !url) return;
    let w = winForPid(pid) || ctx.openProfileWindow(pid);
    if (w) { ctx.createTab(w, url); try { if (w.win.isMinimized()) w.win.restore(); w.win.focus(); } catch {} }
  });

  const bgRun = async () => {
    for (const p of (ctx.settings.profiles || [])) {
      try { await checkProfile(p.id, false); } catch {}
    }
  };
  setTimeout(bgRun, 90e3);
  setInterval(bgRun, CHECK_MS);

  app.on('web-contents-created', (_e, wc) => {
    wc.on('will-navigate', (ev, url) => { if (String(url).startsWith(WATCH_URL)) { ev.preventDefault(); const w = ownerOf(wc); if (w) openWatcher(w); } });
  });
};
