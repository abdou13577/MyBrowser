// ترقية الوضع الداكن العام في Kovano إلى محرك Chromium Blink الأصلي (Native Auto Dark Mode)
// - يلغي فلتر CSS القديم الضبابي (filter: invert(0.92)) الذي كان يبهت الألوان ويضعف وضوح النصوص
// - يستخدم محرك الوضع الداكن الحقيقي المدمج في Chromium/Blink (Emulation.setAutoDarkModeOverride):
//   * خلفيات سوداء/داكنة عميقة ونقية بدون أي ضبابية
//   * نصوص حادة 100% بتنعيم ClearType الأصلي
//   * ألوان الأزرار والأيقونات والصور والفيديوهات تبقى طبيعية وزاهية 100%
const { app, ipcMain } = require('electron');

module.exports = (ctx) => {
  // إيقاف فلتر invert(0.92) الضبابي الذي كان يحقنه main.js تلقائياً
  if (ctx && ctx.inj) {
    ctx.inj.DARK_CSS = '/* Native Chromium Blink Auto Dark Mode active */';
  }

  const attached = new WeakSet();

  async function syncWc(wc) {
    try {
      if (!wc || wc.isDestroyed()) return;
      const u = wc.getURL() || '';
      if (!/^https?:\/\//i.test(u)) return;
      const host = new URL(u).hostname.toLowerCase();
      const perSite = Boolean(ctx.settings && ctx.settings.smartDarkSites && ctx.settings.smartDarkSites[host]);
      const wantDark = Boolean((ctx.settings && ctx.settings.darkMode) || perSite);

      if (wantDark) {
        if (!wc.debugger.isAttached()) {
          wc.debugger.attach('1.3');
          attached.add(wc);
        }
        await wc.debugger.sendCommand('Emulation.setEmulatedMedia', {
          features: [{ name: 'prefers-color-scheme', value: 'dark' }]
        });
        await wc.debugger.sendCommand('Emulation.setAutoDarkModeOverride', { enabled: true });
      } else if (attached.has(wc)) {
        if (wc.debugger.isAttached()) {
          await wc.debugger.sendCommand('Emulation.setEmulatedMedia', {
            features: [{ name: 'prefers-color-scheme', value: '' }]
          }).catch(() => {});
          await wc.debugger.sendCommand('Emulation.setAutoDarkModeOverride', { enabled: false }).catch(() => {});
          try { wc.debugger.detach(); } catch {}
        }
        attached.delete(wc);
      }
    } catch {}
  }

  function syncAllTabs() {
    try {
      if (!ctx.tabs) return;
      for (const tb of ctx.tabs.values()) {
        if (tb && tb.view && tb.view.webContents) syncWc(tb.view.webContents);
      }
    } catch {}
  }

  ctx.syncGlobalDarkMode = syncAllTabs;

  // عند تبديل الوضع الداكن العام من الشريط أو الإعدادات
  ipcMain.on('dark-mode', () => { setTimeout(syncAllTabs, 40); });

  app.on('web-contents-created', (_e, wc) => {
    wc.on('dom-ready', () => syncWc(wc));
    wc.on('did-navigate', () => syncWc(wc));
    wc.on('did-finish-load', () => syncWc(wc));
  });

  ctx.logLine('darkfix: Native Chromium Blink Auto Dark Mode engine active (zero CSS blur)');
};
