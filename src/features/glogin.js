// تسجيل الدخول المباشر بحساب Microsoft داخل Kovano (مثل Microsoft Edge!) + تنظيف تلقائي للحسابات الفارغة
// - عند الضغط على «تسجيل الدخول» أو «إضافة حساب جديد» يفتح تسجيل الدخول الرسمي عبر حساب Microsoft (Outlook / Hotmail / Live)
// - يقرأ تلقائياً اسم وبريد حساب Microsoft بعد تسجيل الدخول ويحفظه في ملفك داخل Kovano بدون الحاجة لأي متصفح خارجي!
// - تنظيف تلقائي لأي حساب فارغ أو مسجَّل خروجه + شريط مساعدة فوري (يدعم SPA) عند ظهور رفض Google
const { app, ipcMain, session, shell, BrowserWindow } = require('electron');
const path = require('path');

const GOOGLE_AUTH_RE = /^https:\/\/(accounts|apis|myaccount|oauth2)\.google\.com\//i;
const patchedSessions = new WeakSet();
const PROFILE_COLORS = ['#7c9cff', '#3ecf8e', '#ff8a65', '#ba68c8', '#4dd0e1', '#ffd54f', '#f06292', '#8B7CFF'];
const LOGIN_URLS = {
  microsoft: 'https://account.microsoft.com/',
  google: 'https://account.microsoft.com/', // الافتراضي في Kovano: حساب Microsoft الرسمي (يعمل 100% بدون رفض!)
  facebook: 'https://www.facebook.com/login',
  instagram: 'https://www.instagram.com/accounts/login/'
};

function cleanChromeUA() {
  const ch = process.versions.chrome || '134.0.0.0';
  return `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${ch} Safari/537.36`;
}

function patchSessionForGoogle(ses) {
  if (!ses || patchedSessions.has(ses)) return;
  patchedSessions.add(ses);
  const major = (process.versions.chrome || '134').split('.')[0];
  const ua = cleanChromeUA();

  try { ses.setUserAgent(ua); } catch {}

  try {
    ses.webRequest.onBeforeSendHeaders(
      { urls: ['https://accounts.google.com/*', 'https://apis.google.com/*', 'https://myaccount.google.com/*', 'https://*.google.com/o/oauth2/*'] },
      (details, callback) => {
        const h = details.requestHeaders || {};
        h['User-Agent'] = ua;
        h['Sec-CH-UA'] = `"Chromium";v="${major}", "Not:A-Brand";v="24", "Google Chrome";v="${major}"`;
        h['Sec-CH-UA-Mobile'] = '?0';
        h['Sec-CH-UA-Platform'] = '"Windows"';
        callback({ requestHeaders: h });
      }
    );
  } catch {}
}

// استخراج الاسم والبريد من صفحة حساب Microsoft بعد إتمام تسجيل الدخول بنجاح
const READ_MS_IDENTITY_JS = `(() => {
  try {
    const emailRe = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}/i;
    let email = '', name = '';
    const eEl = document.querySelector('#mectrl_currentAccount_secondary, [data-testid="me-control-email"], [id*="currentAccount_secondary"]');
    const nEl = document.querySelector('#mectrl_currentAccount_primary, [data-testid="me-control-display-name"], [id*="currentAccount_primary"], h1');
    if (eEl && emailRe.test(eEl.textContent || '')) email = (eEl.textContent || '').match(emailRe)[0];
    if (nEl) name = (nEl.textContent || '').trim();
    if (!email) {
      const m = (document.body && document.body.innerText || '').slice(0, 6000).match(emailRe);
      if (m) email = m[0];
    }
    if (!name || name.length > 60 || /microsoft|account|konto|حساب/i.test(name)) {
      name = email ? email.split('@')[0] : '';
    }
    return { email, name };
  } catch { return { email: '', name: '' }; }
})()`;

module.exports = (ctx) => {
  const ua = cleanChromeUA();
  try { app.userAgentFallback = ua; } catch {}

  app.on('session-created', (ses) => { patchSessionForGoogle(ses); });

  ctx.hooks.windowReady.push((w) => {
    try {
      const ses = ctx.sesOf && ctx.sesOf(w);
      if (ses) patchSessionForGoogle(ses);
    } catch {}
  });

  app.on('browser-window-created', (_e, win) => {
    const wc = win.webContents;
    if (!wc) return;
    try { patchSessionForGoogle(wc.session); } catch {}
    let shown = false;
    const check = (u) => {
      if (!shown && GOOGLE_AUTH_RE.test(u || '')) {
        shown = true;
        try {
          wc.setUserAgent(ua);
          win.show();
          win.focus();
        } catch {}
      }
    };
    try { check(wc.getURL()); } catch {}
    wc.on('did-start-navigation', (_ev, u, _inPage, isMain) => { if (isMain) check(u); });
    wc.on('did-navigate', (_ev, u) => check(u));
  });

  function partitionOfId(id) {
    if (ctx.partOf) { try { return ctx.partOf(id); } catch {} }
    return id === 'p1' ? 'persist:zaki' : 'persist:p-' + id;
  }

  async function removeProfileClean(id) {
    const profiles = ctx.settings && Array.isArray(ctx.settings.profiles) ? ctx.settings.profiles : [];
    const idx = profiles.findIndex(p => p.id === id);
    if (idx < 0 || profiles.length <= 1) return false;
    profiles.splice(idx, 1);
    if (ctx.settings.activeProfile === id) ctx.settings.activeProfile = profiles[0].id;
    ctx.saveSettings();
    try {
      const ses = session.fromPartition(partitionOfId(id));
      await ses.clearStorageData().catch(() => {});
      await ses.clearCache().catch(() => {});
    } catch {}
    for (const w of [...ctx.windows]) {
      if (!w.guest && w.profileId === id) {
        w.removing = true;
        try { if (w.win && !w.win.isDestroyed()) w.win.close(); } catch {}
      }
    }
    try { ctx.sendProfiles && ctx.sendProfiles(); } catch {}
    return true;
  }

  function pruneEmptyProfiles() {
    const profiles = ctx.settings && Array.isArray(ctx.settings.profiles) ? ctx.settings.profiles : [];
    const hasSignedIn = profiles.some(p => p && p.email);
    if (!hasSignedIn || profiles.length <= 1) return;
    const openIds = new Set([...ctx.windows].filter(w => !w.guest).map(w => w.profileId));
    const ghosts = profiles.filter(p => p && !p.email && (!p.accounts || !p.accounts.length) && !openIds.has(p.id));
    if (!ghosts.length) return;
    for (const g of ghosts) {
      if (profiles.length <= 1) break;
      const i = profiles.findIndex(x => x.id === g.id);
      if (i >= 0) {
        profiles.splice(i, 1);
        try { session.fromPartition(partitionOfId(g.id)).clearStorageData().catch(() => {}); } catch {}
      }
    }
    if (!profiles.some(p => p.id === ctx.settings.activeProfile)) {
      ctx.settings.activeProfile = profiles[0].id;
    }
    ctx.saveSettings();
    try { ctx.sendProfiles && ctx.sendProfiles(); } catch {}
  }

  try { pruneEmptyProfiles(); } catch {}
  app.whenReady().then(() => { setTimeout(pruneEmptyProfiles, 1500); });

  function attachMsIdentityCapture(w, wc) {
    if (!wc || wc.__kovMsHooked) return;
    wc.__kovMsHooked = true;
    const tryRead = () => {
      try {
        if (wc.isDestroyed()) return;
        const u = wc.getURL() || '';
        if (!/^https:\/\/account\.microsoft\.com\//i.test(u) || /login\.live\.com|login\.microsoftonline\.com/i.test(u)) return;
        setTimeout(async () => {
          try {
            if (wc.isDestroyed()) return;
            const info = await wc.executeJavaScript(READ_MS_IDENTITY_JS).catch(() => null);
            if (!info || !info.email) return;
            const p = ctx.profileOf ? ctx.profileOf(w) : null;
            if (!p) return;
            const changed = p.email !== info.email || p._pending;
            p.email = info.email;
            p.name = info.name || info.email.split('@')[0];
            delete p._pending;
            ctx.saveSettings();
            try { ctx.sendProfiles && ctx.sendProfiles(); } catch {}
            if (changed) {
              try { ctx.toast('✅ Microsoft: ' + p.name, w); } catch {}
            }
          } catch {}
        }, 1800);
      } catch {}
    };
    wc.on('did-finish-load', tryRead);
    wc.on('did-navigate', tryRead);
  }

  function openLoginTabIn(w, site) {
    if (!w) return;
    const url = LOGIN_URLS[site] || LOGIN_URLS.microsoft;
    try { ctx.toggleSidebar && ctx.toggleSidebar(w, false); } catch {}
    const id = ctx.createTab(w, url, true);
    const tb = ctx.tabs && ctx.tabs.get(id);
    if (tb && tb.view && tb.view.webContents) {
      attachMsIdentityCapture(w, tb.view.webContents);
    }
  }

  function createNewProfileAndSignIn(provider) {
    const profiles = ctx.settings && Array.isArray(ctx.settings.profiles) ? ctx.settings.profiles : [];
    const id = 'p' + Date.now().toString(36);
    const num = profiles.length + 1;
    const color = PROFILE_COLORS[profiles.length % PROFILE_COLORS.length];
    const p = { id, name: 'Kovano ' + num, email: '', photo: '', color, accounts: [], _pending: true };
    profiles.push(p);
    ctx.saveSettings();
    try { ctx.sendProfiles && ctx.sendProfiles(); } catch {}

    const nw = ctx.openProfileWindow ? ctx.openProfileWindow(id) : ctx.createWindow(id);
    if (nw) {
      try { ctx.resolveHiddenChooser && ctx.resolveHiddenChooser(id); } catch {}
      if (nw.win && !nw.win.isDestroyed()) {
        nw.win.once('closed', () => {
          const cur = (ctx.settings.profiles || []).find(x => x.id === id);
          if (cur && !cur.email && (!cur.accounts || !cur.accounts.length)) {
            removeProfileClean(id).catch(() => {});
          } else if (cur && cur._pending) {
            delete cur._pending;
            ctx.saveSettings();
          }
        });
      }
      const openNow = () => {
        try {
          if (nw.win && !nw.win.isDestroyed()) { nw.win.show(); nw.win.focus(); }
          if (provider === 'google' && typeof ctx.startGoogleSignIn === 'function') {
            ctx.startGoogleSignIn(nw);
          } else {
            openLoginTabIn(nw, 'microsoft');
          }
        } catch {}
      };
      if (nw.ui && nw.ui.webContents && nw.ui.webContents.isLoading()) {
        nw.ui.webContents.once('did-finish-load', () => setTimeout(openNow, 250));
      } else {
        setTimeout(openNow, 250);
      }
    }
    return nw;
  }

  let addModal = null;
  function addNativeProfile(parentWin) {
    if (parentWin && parentWin.ui && !parentWin.ui.webContents.isDestroyed()) {
      parentWin.ui.webContents.executeJavaScript(`(() => {
        const pm = document.getElementById('profileMenu'), bd = document.getElementById('backdrop');
        if (pm) pm.hidden = true; if (bd) bd.hidden = true;
        if (window.browser && window.browser.setOverlay) window.browser.setOverlay(false);
      })()`).catch(() => {});
    }
    try { if (addModal && !addModal.isDestroyed()) { addModal.focus(); return null; } } catch {}
    const lang = (ctx.lang() || 'ar').slice(0, 2);
    const parent = parentWin && parentWin.win && !parentWin.win.isDestroyed() ? parentWin.win : undefined;
    addModal = new BrowserWindow({
      width: 440,
      height: 390,
      parent,
      title: 'Kovano — Add Account',
      backgroundColor: '#0E1122',
      autoHideMenuBar: true,
      resizable: false,
      show: false,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        preload: path.join(__dirname, '..', 'preload.js')
      }
    });
    addModal.setMenuBarVisibility(false);
    addModal.loadFile(path.join(__dirname, '..', 'ui', 'add-account.html'), { query: { lang } });
    const showNow = () => {
      try {
        if (!addModal || addModal.isDestroyed() || addModal.isVisible()) return;
        if (parent && !parent.isDestroyed()) {
          const b = parent.getBounds();
          addModal.setPosition(Math.round(b.x + (b.width - 440) / 2), Math.round(b.y + (b.height - 390) / 2));
        }
        addModal.show();
      } catch {}
    };
    addModal.once('ready-to-show', showNow);
    setTimeout(showNow, 250);
    let pickedProvider = false;
    addModal.on('closed', () => {
      addModal = null;
      if (!pickedProvider) {
        setTimeout(() => {
          try {
            const hasVisible = [...(ctx.windows || [])].some(x => x && x.win && !x.win.isDestroyed() && x.win.isVisible());
            if (!hasVisible) {
              if (ctx.revealHiddenChooser) ctx.revealHiddenChooser();
              else if (ctx.openProfileWindow) ctx.openProfileWindow(ctx.settings.activeProfile);
            }
          } catch {}
        }, 150);
      }
    });
    addModal.__markPicked = () => { pickedProvider = true; };
    return null;
  }

  try { ipcMain.removeHandler('accounts:addChoice'); } catch {}
  ipcMain.handle('accounts:addChoice', (_e, provider) => {
    try { if (addModal && addModal.__markPicked) addModal.__markPicked(); } catch {}
    createNewProfileAndSignIn(provider === 'google' ? 'google' : 'microsoft');
    return { ok: true };
  });

  ctx.openMicrosoftLogin = (w) => openLoginTabIn(w, 'microsoft');
  ctx.addNativeProfile = addNativeProfile;

  // 1) زر «تسجيل الدخول»:
  // - إذا اختار المستخدم Google -> يفتح تدفق Google OAuth 2.0 الرسمي (بدلاً من تحويله إلى Microsoft!)
  // - إذا اختار Microsoft أو Facebook أو Instagram -> يفتح صفحتها الرسمية داخل Kovano
  try { ipcMain.removeHandler('firefox:add-account'); } catch {}
  ipcMain.handle('firefox:add-account', (e, site) => {
    const w = ctx.W ? ctx.W(e) : ([...ctx.windows][0] || null);
    if (site === 'google' && typeof ctx.startGoogleSignIn === 'function') {
      ctx.startGoogleSignIn(w);
      return { ok: true, oauth: true };
    }
    openLoginTabIn(w, site || 'microsoft');
    return { ok: true, native: true };
  });

  // 2) زر «إضافة حساب جديد» -> ينشئ ملف Kovano جديداً ويفتح فيه تسجيل الدخول بحساب Microsoft
  try { ipcMain.removeHandler('profiles:add'); } catch {}
  ipcMain.handle('profiles:add', (e) => {
    const parentWin = ctx.W ? ctx.W(e) : null;
    addNativeProfile(parentWin);
    return { ok: false, openedNative: true };
  });

  // 3) زر «تسجيل الخروج من هذا الحساب» -> يمسح بيانات الحساب ويزيله تماماً من القائمة إن كان هناك حسابات أخرى
  try { ipcMain.removeHandler('profiles:signout'); } catch {}
  ipcMain.handle('profiles:signout', async (e) => {
    const w = ctx.W ? ctx.W(e) : null;
    if (!w || w.guest) return false;
    const id = w.profileId;
    const profiles = ctx.settings && Array.isArray(ctx.settings.profiles) ? ctx.settings.profiles : [];

    if (profiles.length > 1) {
      const nextProf = profiles.find(p => p.id !== id);
      await removeProfileClean(id);
      if (nextProf && ctx.openProfileWindow) {
        const nw = ctx.openProfileWindow(nextProf.id);
        try { if (nw && nw.win && !nw.win.isDestroyed()) { nw.win.show(); nw.win.focus(); } } catch {}
      }
      return true;
    }

    const p = profiles.find(x => x.id === id);
    if (p) {
      p.email = '';
      p.photo = '';
      p.accounts = [];
      p.name = 'Kovano';
      delete p.provider;
      delete p._pending;
    }
    ctx.saveSettings();
    try {
      const ses = session.fromPartition(partitionOfId(id));
      await ses.clearStorageData().catch(() => {});
      await ses.clearCache().catch(() => {});
    } catch {}
    try { ctx.sendProfiles && ctx.sendProfiles(); } catch {}
    if (w && w.ui && !w.ui.webContents.isDestroyed()) {
      w.ui.webContents.executeJavaScript(`(() => {
        const pm = document.getElementById('profileMenu'), bd = document.getElementById('backdrop');
        if (pm) pm.hidden = true; if (bd) bd.hidden = true;
        if (window.browser && window.browser.setOverlay) window.browser.setOverlay(false);
      })()`).catch(() => {});
    }
    return true;
  });

  // 4) شريط مساعدة فوري (يدعم SPA عبر did-navigate-in-page) إذا ظهرت صفحة رفض Google
  function injectGoogleHelp(wc) {
    try {
      if (!wc || wc.isDestroyed()) return;
      const u = wc.getURL() || '';
      if (!/accounts\.google\.com\/.*signin\/rejected/i.test(u)) return;
      const ar = (ctx.lang() || 'ar').slice(0, 2) === 'ar';
      const txt = ar
        ? { t: 'حماية Google تمنع الدخول المباشر هنا — يمكنك الدخول بحساب Microsoft في Kovano أو الفتح في Edge:', ms: '🪟 الدخول بحساب Microsoft', edge: '🌐 فتح في Edge', yt: '▶ YouTube بدون إعلانات' }
        : { t: 'Google restricts direct sign-in here — sign in with Microsoft in Kovano or open in Edge:', ms: '🪟 Sign in with Microsoft', edge: '🌐 Open in Edge', yt: '▶ Ad-Free YouTube' };
      wc.executeJavaScript(`(() => {
        if (document.getElementById('kovEdgeHelp')) return;
        const b = document.createElement('div');
        b.id = 'kovEdgeHelp';
        b.dir = ${JSON.stringify(ar ? 'rtl' : 'ltr')};
        b.style.cssText = 'position:fixed;top:18px;left:50%;transform:translateX(-50%);z-index:999999;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 18px;border-radius:16px;background:rgba(15,18,38,.96);border:1px solid rgba(139,124,255,.55);color:#F2F4FF;box-shadow:0 18px 46px rgba(0,0,0,.6);font:600 13px/1.4 "Segoe UI","Noto Sans Arabic",sans-serif;max-width:94vw;';
        const s = document.createElement('span'); s.textContent = ${JSON.stringify(txt.t)};
        const b0 = document.createElement('a'); b0.href = 'https://account.microsoft.com/'; b0.textContent = ${JSON.stringify(txt.ms)};
        b0.style.cssText = 'padding:8px 14px;border-radius:10px;background:linear-gradient(135deg,#8B7CFF,#4F8CFF,#2EE6D6);color:#070916;text-decoration:none;font-weight:800;';
        const b1 = document.createElement('a'); b1.href = 'microsoft-edge:https://accounts.google.com/ServiceLogin'; b1.textContent = ${JSON.stringify(txt.edge)};
        b1.style.cssText = 'padding:8px 12px;border-radius:10px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);color:#fff;text-decoration:none;font-weight:700;';
        const b2 = document.createElement('a'); b2.href = 'https://www.youtube.com'; b2.textContent = ${JSON.stringify(txt.yt)};
        b2.style.cssText = 'padding:8px 12px;border-radius:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);color:#fff;text-decoration:none;font-weight:700;';
        b.append(s, b0, b1, b2);
        document.body.append(b);
      })()`).catch(() => {});
    } catch {}
  }

  app.on('web-contents-created', (_e, wc) => {
    wc.on('did-finish-load', () => injectGoogleHelp(wc));
    wc.on('did-navigate', () => injectGoogleHelp(wc));
    wc.on('did-navigate-in-page', () => injectGoogleHelp(wc));
  });
};
