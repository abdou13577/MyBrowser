// الوضع الداكن العام الدائم (Global Pro Dark Mode — Alt+Shift+D)
// بضغطة واحدة يُفعَّل على جميع الصفحات المفتوحة وكل صفحة جديدة تفتحها لاحقاً (ويُحفظ دائماً حتى تضغط لإيقافه)
// يعمل بمحرك Chromium/Blink الأصلي (Emulation.setAutoDarkModeOverride) عبر darkfix.js بدون أي ضبابية!
const { app, ipcMain } = require('electron');

const L = {
  ar: { on: '🌙 تم تفعيل الوضع الداكن لجميع الصفحات', off: '☀️ تم إيقاف الوضع الداكن لجميع الصفحات' },
  en: { on: '🌙 Dark Mode enabled for all pages', off: '☀️ Dark Mode disabled for all pages' },
  de: { on: '🌙 Dunkelmodus für alle Seiten aktiviert', off: '☀️ Dunkelmodus für alle Seiten deaktiviert' },
  fr: { on: '🌙 Mode sombre activé pour toutes les pages', off: '☀️ Mode sombre désactivé pour toutes les pages' },
  es: { on: '🌙 Modo oscuro activado para todas las páginas', off: '☀️ Modo oscuro desactivado para todas las páginas' },
  it: { on: '🌙 Modalità scura attivata per tutte le pagine', off: '☀️ Modalità scura disattivata per tutte le pagine' },
  tr: { on: '🌙 Tüm sayfalar için Karanlık Mod açıldı', off: '☀️ Tüm sayfalar için Karanlık Mod kapatıldı' }
};

module.exports = (ctx) => {
  const tr = () => L[(ctx.lang() || 'ar').slice(0, 2)] || L.en;

  async function toggleSmartDark(w) {
    const next = !(ctx.settings && ctx.settings.darkMode);
    if (ctx.settings) {
      ctx.settings.darkMode = next;
      ctx.settings.smartDarkSites = {};
    }
    if (typeof ctx.setDarkMode === 'function') {
      try { ctx.setDarkMode(next); } catch {}
    } else {
      try { ctx.saveSettings && ctx.saveSettings(); } catch {}
    }
    try { ctx.syncGlobalDarkMode && ctx.syncGlobalDarkMode(); } catch {}
    ctx.toast(next ? tr().on : tr().off, w);
    return { ok: true, enabled: next };
  }

  ctx.toggleSmartDark = toggleSmartDark;
  try { ipcMain.removeHandler('smartdark:toggle'); } catch {}
  ipcMain.handle('smartdark:toggle', (e) => toggleSmartDark(ctx.W(e)));

  app.on('web-contents-created', (_e, wc) => {
    wc.on('before-input-event', (ev, input) => {
      if (input.type === 'keyDown' && input.alt && input.shift && !input.control && !input.meta && (input.key || '').toLowerCase() === 'd') {
        const id = ctx.idByWc(wc.id);
        const tb = id != null ? ctx.tabs.get(id) : null;
        if (tb && tb.w) { ev.preventDefault(); toggleSmartDark(tb.w); }
      }
    });
  });
};
