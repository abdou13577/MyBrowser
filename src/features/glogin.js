// توافق تسجيل الدخول وإنشاء الحسابات عبر Google (OAuth & accounts.google.com) في جميع المواقع
// - يضمن استخدام User-Agent و Sec-CH-UA قياسية لمتصفح Chromium بدون أي أثر لـ Electron/MyBrowser
// - يضمن ظهور نوافذ «تسجيل الدخول عبر Google» المنبثقة في المقدمة بحجم مناسب ومشاركة جلسة المتصفح بشكل سليم
const { app } = require('electron');

const GOOGLE_AUTH_RE = /^https:\/\/(accounts|apis|myaccount|oauth2)\.google\.com\//i;
const patchedSessions = new WeakSet();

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
        // ضمان ترويسات Client Hints قياسية بدون ذكر Electron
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

  // تطبيق التوافق على كل جلسة (الحسابات العادية + نافذة التصفح الخفي)
  app.on('session-created', (ses) => { patchSessionForGoogle(ses); });

  ctx.hooks.windowReady.push((w) => {
    try {
      const ses = ctx.sesOf && ctx.sesOf(w);
      if (ses) patchSessionForGoogle(ses);
    } catch {}
  });

  // نوافذ «تسجيل الدخول عبر Google» المنبثقة: إظهار فوري في المقدمة + UA نظيف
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
};
