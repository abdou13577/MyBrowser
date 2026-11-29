// التحديث التلقائي الموقّع رقمياً (منذ 2.6.1)
// 1) نقرأ update/latest.json وتوقيعه من GitHub، ونتحقق من التوقيع بالمفتاح العام (المفتاح الخاص عند المالك فقط)
// 2) الملف الموقّع يذكر الملفات التي تغيّرت مع بصمة SHA-256 لكل ملف
// 3) نحمّل كل ملف من المستودع ونرفض أي ملف لا تطابق بصمته ما في الملف الموقّع
// 4) عند «تثبيت الآن» (أو عند إغلاق المتصفح) نكتب الملفات في مجلد البرنامج مع نسخة احتياطية، ثم نعيد التشغيل
const { ipcMain, app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAEIvzAu2yzvXu+xak8Ybt7QeQxh+oaOkT2JizpgD1GhQ=
-----END PUBLIC KEY-----
`;
const ROOT = (process.env.MB_UPDATE_ROOT || 'https://raw.githubusercontent.com/abdou13577/MyBrowser/main/').replace(/\/?$/, '/');
const FEED = ROOT + 'update/';

const cmp = (a, b) => {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 ? 1 : -1; }
  return 0;
};
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
// مسار آمن داخل مجلد البرنامج فقط
const SAFE = /^(package\.json|src\/[A-Za-z0-9_\-./]+)$/;

module.exports = (ctx) => {
  const { t, send, logLine } = ctx;
  const current = () => ctx.APP_VERSION;
  const appDir = () => process.env.MB_UPDATE_APPDIR || app.getAppPath();
  const st = { status: 'idle', version: '', notes: '', error: '', staged: null };
  const broadcast = () => { for (const w of ctx.windows) send(w, 'update', publicState()); };
  const publicState = () => ({ status: st.status, version: st.version, notes: st.notes, error: st.error, current: current() });
  const notesFor = (m) => (m.notes && (m.notes[ctx.lang()] || m.notes.en || m.notes.ar)) || '';
  const canWrite = () => !/\.asar$/i.test(appDir()); // نسخة قديمة مثبّتة كملف asar تحتاج المثبّت الكامل

  async function get(url) {
    const r = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
    return Buffer.from(await r.arrayBuffer());
  }
  let busy = false;
  async function check(manual) {
    if (busy || st.status === 'ready') { if (manual) broadcast(); return; }
    busy = true;
    st.status = 'checking'; st.error = ''; if (manual) broadcast();
    try {
      // محررات الويب قد تغيّر نهاية السطر أو الفراغ الأخير فقط؛ نقبل هذه الفروق وحدها (المحتوى نفسه يبقى موقّعاً)
      const text = (await get(FEED + 'latest.json')).toString('utf8').replace(/\r\n/g, '\n').replace(/\s+$/, '') + '\n';
      const sig = (await get(FEED + 'latest.json.sig')).toString('utf8').trim();
      if (!crypto.verify(null, Buffer.from(text, 'utf8'), PUBLIC_KEY, Buffer.from(sig, 'base64'))) {
        st.status = 'badsig'; logLine('UPDATE: bad signature, ignored'); return;
      }
      const m = JSON.parse(text);
      if (cmp(m.version, current()) <= 0) { st.status = 'latest'; return; }
      st.version = m.version; st.notes = notesFor(m);
      if ((m.minElectron && cmp(process.versions.electron, m.minElectron) < 0) ||
          (m.minBase && cmp(current(), m.minBase) < 0) || !canWrite() || !Array.isArray(m.files)) { st.status = 'needsFull'; return; }
      st.status = 'downloading'; broadcast();
      const staged = [];
      // الملفات من نسخة محددة في GitHub (إن وُجدت) حتى لا نأخذ نسخة قديمة من ذاكرة التخزين المؤقت
      const base = /^[0-9a-f]{40}$/.test(m.ref || '') ? ROOT.replace(/\/main\/$/, '/' + m.ref + '/') : ROOT;
      for (const f of m.files) {
        if (!SAFE.test(f.path) || f.path.includes('..')) throw new Error('unsafe path ' + f.path);
        const dest = path.join(appDir(), f.path);
        // الملف عندنا مطابق أصلاً؟ لا حاجة لتنزيله
        try { if (sha(fs.readFileSync(dest)) === f.sha256) continue; } catch (e) {}
        const buf = await get(base + f.path);
        if (sha(buf) !== f.sha256) { st.status = 'badsig'; logLine('UPDATE: hash mismatch', f.path); return; }
        staged.push({ path: f.path, buf });
      }
      st.staged = staged;
      st.status = 'ready';
      ctx.settings.pendingUpdate = { version: m.version, notes: m.notes || {} };
      ctx.saveSettings();
      logLine('UPDATE ready', m.version, staged.length + ' files');
    } catch (e) {
      st.status = 'error'; st.error = e.message; logLine('UPDATE check failed', e.message);
    } finally {
      busy = false;
      if (manual || st.status === 'ready' || st.status === 'needsFull') broadcast();
    }
  }

  // الكتابة: نسخة احتياطية أولاً، ثم استبدال كل ملف عبر ملف مؤقت + rename
  let applied = false;
  function apply() {
    if (applied || st.status !== 'ready' || !st.staged) return false;
    applied = true;
    const base = appDir();
    const bak = path.join(app.getPath('userData'), 'update-backup', current());
    const done = [];
    try {
      for (const f of st.staged) {
        const dest = path.join(base, f.path);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        if (fs.existsSync(dest)) { fs.mkdirSync(path.dirname(path.join(bak, f.path)), { recursive: true }); fs.copyFileSync(dest, path.join(bak, f.path)); }
        fs.writeFileSync(dest + '.new', f.buf);
        fs.renameSync(dest + '.new', dest);
        done.push(f.path);
      }
      logLine('UPDATE applied', st.version, done.length + ' files');
      return true;
    } catch (e) {
      // فشل في المنتصف: نرجع الملفات التي غيّرناها
      for (const p of done) { try { fs.copyFileSync(path.join(bak, p), path.join(base, p)); } catch (x) {} }
      applied = false; st.status = 'error'; st.error = e.message;
      ctx.settings.pendingUpdate = null; ctx.saveSettings();
      logLine('UPDATE apply failed, rolled back', e);
      return false;
    }
  }
  ipcMain.handle('update:install', () => {
    if (!apply()) { broadcast(); return false; }
    setTimeout(() => { app.relaunch(); app.quit(); }, 200);
    return true;
  });
  ipcMain.handle('update:check', () => check(true).then(publicState));
  ipcMain.handle('update:state', () => publicState());
  // «لاحقاً»: يُثبَّت تلقائياً عند إغلاق المتصفح
  app.on('will-quit', () => { if (st.status === 'ready') apply(); });

  function showWhatsNewModal(w, version, notes) {
    try {
      const lang = (ctx.lang() || 'ar').slice(0, 2);
      const rtl = lang === 'ar';
      const ui = {
        ar: { title: 'تم تحديث MyBrowser بنجاح', sub: 'ما الجديد في هذا الإصدار:', ok: 'رائع، لنبدأ' },
        en: { title: 'MyBrowser Updated', sub: "What's new in this version:", ok: 'Awesome, let’s go' },
        de: { title: 'MyBrowser wurde aktualisiert', sub: 'Neu in dieser Version:', ok: 'Super, weiter' },
        fr: { title: 'MyBrowser mis à jour', sub: 'Nouveautés de cette version :', ok: 'Parfait, continuer' },
        es: { title: 'MyBrowser actualizado', sub: 'Novedades de esta versión:', ok: 'Genial, continuar' },
        it: { title: 'MyBrowser aggiornato', sub: 'Novità di questa versione:', ok: 'Fantastico, continua' },
        tr: { title: 'MyBrowser Güncellendi', sub: 'Bu sürümdeki yenilikler:', ok: 'Harika, devam et' }
      }[lang] || { title: 'MyBrowser Updated', sub: "What's new:", ok: 'Got it' };

      const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const cleaned = String(notes || '').replace(/^(?:الإصدار|Version)\s+[0-9.]+\s*[:—-]\s*/i, '').trim();
      const rawItems = cleaned
        ? cleaned.split(/\s*[—•\n]\s*|\s*،\s*(?=(?:و|ت|إ|ا|م|ز|خ|ب|ف|ر|ل))|,\s+(?=[A-Z])/).map(s => s.trim()).filter(s => s.length > 4)
        : [];
      const items = (rawItems.length ? rawItems : (cleaned ? [cleaned] : [ui.title])).slice(0, 6);
      const listHtml = items.map(it => `<li><span class="dot">✦</span><span>${esc(it)}</span></li>`).join('');

      const html = `<!doctype html><html lang="${lang}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><style>
        *{box-sizing:border-box;margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,sans-serif}
        html,body{width:100%;height:100%;background:transparent;overflow:hidden;display:flex;align-items:center;justify-content:center}
        .card{
          width:420px;max-width:94vw;border-radius:20px;padding:22px 22px 18px;
          background:radial-gradient(120% 90% at 50% 0%, rgba(124,108,255,.22) 0%, rgba(16,19,35,.97) 58%);
          border:1px solid rgba(139,124,255,.36);color:#F1F3FF;
          box-shadow:0 22px 54px rgba(0,0,0,.62), inset 0 1px 0 rgba(255,255,255,.09);
          animation:pop .22s cubic-bezier(.2,.9,.3,1);
        }
        @keyframes pop{from{opacity:0;transform:scale(.94) translateY(8px)}to{opacity:1;transform:scale(1) translateY(0)}}
        .top{display:flex;align-items:center;gap:12px;margin-bottom:14px}
        .badge{
          width:44px;height:44px;border-radius:14px;flex:none;display:flex;align-items:center;justify-content:center;
          background:linear-gradient(135deg,#7C6CFF,#4F8CFF);box-shadow:0 8px 20px rgba(124,108,255,.4);font-size:21px
        }
        .head{flex:1;min-width:0}
        .head h1{font-size:16px;font-weight:700;line-height:1.3;color:#fff}
        .ver{
          display:inline-block;margin-top:4px;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:700;
          background:rgba(79,140,255,.18);border:1px solid rgba(79,140,255,.4);color:#9BC4FF;direction:ltr
        }
        .x{
          width:30px;height:30px;border-radius:10px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);
          color:#B7BEDB;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex:none
        }
        .x:hover{background:rgba(255,255,255,.14);color:#fff}
        .sub{font-size:12.5px;color:#A6AFCE;margin-bottom:10px}
        ul{list-style:none;display:flex;flex-direction:column;gap:8px;max-height:175px;overflow-y:auto;padding-inline-end:4px;margin-bottom:16px}
        li{
          display:flex;align-items:flex-start;gap:8px;font-size:13px;line-height:1.5;color:#E7EAFA;
          background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.06);border-radius:11px;padding:8px 10px
        }
        .dot{color:#8B7CFF;font-size:12px;margin-top:2px;flex:none}
        .ok{
          width:100%;height:38px;border:none;border-radius:11px;cursor:pointer;font-size:13.5px;font-weight:700;color:#fff;
          background:linear-gradient(135deg,#7C6CFF,#4F8CFF);box-shadow:0 6px 18px rgba(102,110,255,.35);transition:transform .12s,filter .15s
        }
        .ok:hover{filter:brightness(1.08)}
        .ok:active{transform:scale(.98)}
      </style></head><body>
        <div class="card">
          <div class="top">
            <div class="badge">✨</div>
            <div class="head">
              <h1>${esc(ui.title)}</h1>
              <span class="ver">v${esc(version)}</span>
            </div>
            <button class="x" id="btnX" aria-label="Close">×</button>
          </div>
          <div class="sub">${esc(ui.sub)}</div>
          <ul>${listHtml}</ul>
          <button class="ok" id="btnOk">${esc(ui.ok)}</button>
        </div>
        <script>
          const bye = () => window.close();
          document.getElementById('btnOk').onclick = bye;
          document.getElementById('btnX').onclick = bye;
          window.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') bye(); });
        </script>
      </body></html>`;

      const parent = w && w.win && !w.win.isDestroyed() ? w.win : undefined;
      const modal = new BrowserWindow({
        width: 460,
        height: 390,
        parent,
        frame: false,
        transparent: true,
        resizable: false,
        minimizable: false,
        maximizable: false,
        skipTaskbar: true,
        show: false,
        webPreferences: { contextIsolation: true, nodeIntegration: false }
      });
      modal.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
      modal.once('ready-to-show', () => {
        try {
          if (parent && !parent.isDestroyed()) {
            const b = parent.getBounds();
            modal.setPosition(Math.round(b.x + (b.width - 460) / 2), Math.round(b.y + (b.height - 390) / 2));
          }
          modal.show();
        } catch {}
      });
    } catch {}
  }

  ctx.hooks.windowReady.push((w) => {
    const p = ctx.settings.pendingUpdate;
    if (p && cmp(current(), p.version) >= 0) {
      const notes = (p.notes && (p.notes[ctx.lang()] || p.notes.en || p.notes.ar)) || '';
      setTimeout(() => showWhatsNewModal(w, p.version, notes), 1600);
      ctx.settings.pendingUpdate = null;
      ctx.saveSettings();
    }
    if (st.status === 'ready' || st.status === 'needsFull') setTimeout(() => send(w, 'update', publicState()), 3000);
  });
  // نبحث عن تحديث: بعد التشغيل، كل 30 دقيقة، وعند الرجوع إلى المتصفح (إن مرّت 10 دقائق على آخر بحث)
  let lastCheck = 0;
  const auto = () => { lastCheck = Date.now(); check(false); };
  setTimeout(auto, 15e3);
  setInterval(auto, 30 * 60e3);
  app.on('browser-window-focus', () => { if (Date.now() - lastCheck > 10 * 60e3) auto(); });
  ctx.hooks.windowReady.push((w) => { if (w.updFocusHooked) return; w.updFocusHooked = true; try { w.win.on('focus', () => { if (Date.now() - lastCheck > 10 * 60e3) auto(); }); } catch (e) {} });
};
