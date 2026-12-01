// الوضع الليلي الذكي لكل موقع (Smart OLED Dark Mode — Alt+Shift+D)
// يحوّل أي موقع أبيض ساطع إلى وضع ليلي مريح للعين مع الحفاظ على الألوان الطبيعية للصور والفيديوهات، ويتذكر اختيارك لكل موقع
const { app, ipcMain } = require('electron');

const DARK_CSS = `
  html {
    filter: invert(0.92) hue-rotate(180deg) !important;
    background: #10131e !important;
  }
  img, video, picture, canvas, iframe, svg image, [style*="background-image"] {
    filter: invert(1) hue-rotate(180deg) !important;
  }
`;

const L = {
  ar: { on: '🌙 تم تفعيل الوضع الليلي لهذا الموقع', off: '☀️ تم إيقاف الوضع الليلي لهذا الموقع' },
  en: { on: '🌙 Smart Dark Mode enabled for this site', off: '☀️ Smart Dark Mode disabled for this site' },
  de: { on: '🌙 Smart Dark Mode für diese Seite aktiv', off: '☀️ Smart Dark Mode für diese Seite deaktiviert' },
  fr: { on: '🌙 Mode sombre activé pour ce site', off: '☀️ Mode sombre désactivé pour ce site' },
  es: { on: '🌙 Modo oscuro activado para este sitio', off: '☀️ Modo oscuro desactivado para este sitio' },
  it: { on: '🌙 Modalità scura attivata per questo sito', off: '☀️ Modalità scura disattivata per questo sito' },
  tr: { on: '🌙 Bu site için Akıllı Karanlık Mod açıldı', off: '☀️ Bu site için Akıllı Karanlık Mod kapatıldı' }
};

module.exports = (ctx) => {
  const keysByWc = new WeakMap();
  const tr = () => L[(ctx.lang() || 'ar').slice(0, 2)] || L.en;

  function hostOf(u) {
    try { return /^https?:\/\//i.test(u || '') ? new URL(u).hostname.toLowerCase() : ''; } catch { return ''; }
  }

  function map() {
    if (!ctx.settings.smartDarkSites || typeof ctx.settings.smartDarkSites !== 'object') {
      ctx.settings.smartDarkSites = {};
    }
    return ctx.settings.smartDarkSites;
  }

  async function applyToWc(wc, enable) {
    if (!wc || wc.isDestroyed()) return;
    const prevKey = keysByWc.get(wc);
    if (enable) {
      if (prevKey) return;
      try {
        const key = await wc.insertCSS(DARK_CSS, { cssOrigin: 'user' });
        keysByWc.set(wc, key);
      } catch {}
    } else if (prevKey) {
      keysByWc.delete(wc);
      try { await wc.removeInsertedCSS(prevKey); } catch {}
    }
  }

  async function toggleSmartDark(w) {
    const wc = w && ctx.activeWc(w);
    if (!wc || wc.isDestroyed()) return { ok: false };
    const h = hostOf(wc.getURL());
    if (!h) return { ok: false };
    const m = map();
    const next = !m[h];
    if (next) m[h] = true; else delete m[h];
    try { ctx.saveSettings(); } catch {}
    await applyToWc(wc, next);
    ctx.toast(next ? tr().on : tr().off, w);
    return { ok: true, enabled: next };
  }

  ctx.toggleSmartDark = toggleSmartDark;
  try { ipcMain.removeHandler('smartdark:toggle'); } catch {}
  ipcMain.handle('smartdark:toggle', (e) => toggleSmartDark(ctx.W(e)));

  app.on('web-contents-created', (_e, wc) => {
    wc.on('dom-ready', () => {
      try {
        if (wc.isDestroyed()) return;
        const h = hostOf(wc.getURL());
        keysByWc.delete(wc);
        if (h && map()[h]) applyToWc(wc, true);
      } catch {}
    });
    wc.on('before-input-event', (ev, input) => {
      if (input.type === 'keyDown' && input.alt && input.shift && !input.control && !input.meta && (input.key || '').toLowerCase() === 'd') {
        const id = ctx.idByWc(wc.id);
        const tb = id != null ? ctx.tabs.get(id) : null;
        if (tb && tb.w) { ev.preventDefault(); toggleSmartDark(tb.w); }
      }
    });
  });
};
