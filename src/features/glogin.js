// تسجيل الدخول المباشر وإنشاء الحسابات داخل Kovano (بدون Firefox نهائياً!) + توافق Google OAuth
const { app, ipcMain } = require('electron');

const GOOGLE_AUTH_RE = /^https:\/\/(accounts|apis|myaccount|oauth2)\.google\.com\//i;
const patchedSessions = new WeakSet();
const PROFILE_COLORS = ['#7c9cff', '#3ecf8e', '#ff8a65', '#ba68c8', '#4dd0e1', '#ffd54f', '#f06292', '#8B7CFF'];
const LOGIN_URLS = {
  google: 'https://accounts.google.com/ServiceLogin?continue=https%3A%2F%2Fwww.google.com%2F',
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

  function openLoginTabIn(w, site) {
    if (!w) return;
    const url = LOGIN_URLS[site] || LOGIN_URLS.google;
    try { ctx.toggleSidebar && ctx.toggleSidebar(w, false); } catch {}
    const id = ctx.createTab(w, url, true);
    const tb = ctx.tabs && ctx.tabs.get(id);
    if (tb && tb.view && tb.view.webContents) {
      tb.view.webContents.on('did-navigate', (_ev, u) => {
        if (/^https:\/\/(www\.google\.|myaccount\.google\.|www\.youtube\.|mail\.google\.)/i.test(u || '')) {
          setTimeout(() => { try { ctx.refreshIdentity && ctx.refreshIdentity(ctx.profileOf(w)); } catch {} }, 1800);
        }
      });
    }
  }

  function addNativeProfile(parentWin) {
    // إغلاق قائمة الحسابات في النافذة الحالية إن كانت مفتوحة
    if (parentWin && parentWin.ui && !parentWin.ui.webContents.isDestroyed()) {
      parentWin.ui.webContents.executeJavaScript(`(() => {
        const pm = document.getElementById('profileMenu'), bd = document.getElementById('backdrop');
        if (pm) pm.hidden = true; if (bd) bd.hidden = true;
        if (window.browser && window.browser.setOverlay) window.browser.setOverlay(false);
      })()`).catch(() => {});
    }

    const profiles = ctx.settings && Array.isArray(ctx.settings.profiles) ? ctx.settings.profiles : [];
    const id = 'p' + Date.now().toString(36);
    const num = profiles.length + 1;
    const color = PROFILE_COLORS[profiles.length % PROFILE_COLORS.length];
    const p = { id, name: 'Kovano ' + num, email: '', photo: '', color, accounts: [] };
    profiles.push(p);
    ctx.saveSettings();
    try { ctx.sendProfiles && ctx.sendProfiles(); } catch {}

    const nw = ctx.openProfileWindow ? ctx.openProfileWindow(id) : ctx.createWindow(id);
    if (nw) {
      const openNow = () => {
        try {
          if (nw.win && !nw.win.isDestroyed()) { nw.win.show(); nw.win.focus(); }
          openLoginTabIn(nw, 'google');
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

  ctx.addNativeProfile = addNativeProfile;

  // 1) زر «تسجيل الدخول» -> يفتح صفحة تسجيل الدخول مباشرة داخل Kovano
  try { ipcMain.removeHandler('firefox:add-account'); } catch {}
  ipcMain.handle('firefox:add-account', (e, site) => {
    const w = ctx.W ? ctx.W(e) : ([...ctx.windows][0] || null);
    openLoginTabIn(w, site);
    return { ok: true, native: true };
  });

  // 2) زر «إضافة حساب جديد» -> ينشئ ملف Kovano جديداً ويفتح فيه تسجيل الدخول مباشرة
  try { ipcMain.removeHandler('profiles:add'); } catch {}
  ipcMain.handle('profiles:add', (e) => {
    const parentWin = ctx.W ? ctx.W(e) : null;
    addNativeProfile(parentWin);
    return { ok: false, openedNative: true };
  });
};
