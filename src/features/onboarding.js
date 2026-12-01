// معالج الإعداد الأولي (First-Run Onboarding Wizard — مثل Chrome وEdge وFirefox)
// يظهر مرة واحدة فقط لأي مستخدم يثبّت Kovano لأول مرة:
// 1) اختيار التسجيل بحساب Google أو Microsoft أو المتابعة بدون حساب
// 2) اختيار محرك البحث الافتراضي (Google / DuckDuckGo / Bing / Brave Search)
// 3) تفعيل حاجب الإعلانات والترجمة التلقائية ومحرك السرعة
// + دعم محركات البحث الإضافية (Bing وBrave Search) عند اختيارها!
const { app, ipcMain, BrowserWindow } = require('electron');
const path = require('path');

module.exports = (ctx) => {
  let welcomeWin = null;

  function openWelcome(w) {
    try { if (welcomeWin && !welcomeWin.isDestroyed()) { welcomeWin.focus(); return; } } catch {}
    const lang = (ctx.lang() || 'ar').slice(0, 2);
    const parent = w && w.win && !w.win.isDestroyed() ? w.win : undefined;
    welcomeWin = new BrowserWindow({
      width: 580,
      height: 570,
      parent,
      title: 'Welcome to Kovano',
      backgroundColor: '#0D1020',
      autoHideMenuBar: true,
      resizable: false,
      show: false,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        preload: path.join(__dirname, '..', 'preload.js')
      }
    });
    welcomeWin.setMenuBarVisibility(false);
    welcomeWin.loadFile(path.join(__dirname, '..', 'ui', 'welcome.html'), { query: { lang } });
    const showNow = () => {
      try {
        if (!welcomeWin || welcomeWin.isDestroyed() || welcomeWin.isVisible()) return;
        if (parent && !parent.isDestroyed()) {
          const b = parent.getBounds();
          welcomeWin.setPosition(Math.round(b.x + (b.width - 580) / 2), Math.round(b.y + (b.height - 570) / 2));
        }
        welcomeWin.show();
      } catch {}
    };
    welcomeWin.once('ready-to-show', showNow);
    setTimeout(showNow, 300);
    welcomeWin.on('closed', () => {
      welcomeWin = null;
      if (!ctx.settings.onboardingDone) {
        ctx.settings.onboardingDone = true;
        try { ctx.saveSettings(); } catch {}
      }
    });
  }

  ctx.openWelcomeWizard = openWelcome;

  try { ipcMain.removeHandler('onboard:finish'); } catch {}
  ipcMain.handle('onboard:finish', (_e, opts) => {
    const o = opts || {};
    ctx.settings.onboardingDone = true;
    if (o.search) ctx.settings.search = String(o.search);
    if (typeof o.adblock === 'boolean') ctx.settings.adblock = o.adblock;
    if (typeof o.autoTranslate === 'boolean') ctx.settings.translateAutoAll = o.autoTranslate;
    try { ctx.saveSettings(); } catch {}

    const w = [...ctx.windows][0] || null;
    if (w) {
      if (o.accountChoice === 'google' && typeof ctx.startGoogleSignIn === 'function') {
        setTimeout(() => ctx.startGoogleSignIn(w), 250);
      } else if (o.accountChoice === 'microsoft' && typeof ctx.openMicrosoftLogin === 'function') {
        setTimeout(() => ctx.openMicrosoftLogin(w), 250);
      }
    }
    return { ok: true };
  });

  // دعم محركات البحث الإضافية (Bing وBrave Search) بشفافية تامة إذا اختارها المستخدم في الإعداد الأولي
  app.on('web-contents-created', (_e, wc) => {
    wc.on('will-navigate', (ev, url) => {
      const eng = ctx.settings && ctx.settings.search;
      if (eng !== 'bing' && eng !== 'brave') return;
      try {
        const u = new URL(url);
        if (u.hostname === 'www.google.com' && u.pathname === '/search' && u.searchParams.get('q')) {
          const q = encodeURIComponent(u.searchParams.get('q'));
          ev.preventDefault();
          const target = eng === 'bing' ? `https://www.bing.com/search?q=${q}` : `https://search.brave.com/search?q=${q}`;
          wc.loadURL(target);
        }
      } catch {}
    });
  });

  // عرض معالج الترحيب تلقائياً لأي مستخدم جديد يفتح Kovano لأول مرة فقط
  ctx.hooks.windowReady.push((w) => {
    try {
      if (!w || w.guest) return;
      if (ctx.settings.onboardingDone) return;
      const profiles = Array.isArray(ctx.settings.profiles) ? ctx.settings.profiles : [];
      const alreadySetUp = profiles.some(p => p && p.email);
      if (alreadySetUp) {
        ctx.settings.onboardingDone = true;
        ctx.saveSettings();
        return;
      }
      setTimeout(() => openWelcome(w), 650);
    } catch {}
  });
};
