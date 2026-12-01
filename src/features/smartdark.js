// الوضع الليلي الذكي الاحترافي لكل موقع (Native Chromium Blink Auto Dark Mode — Alt+Shift+D)
// يستخدم محرك الوضع الداكن الحقيقي المدمج في Chromium/Blink (نفس محرك Chrome/Edge Force Dark)
// بدلاً من فلتر CSS الضبابي — نصوص حادة 100% بدون أي ضبابية، ألوان زاهية وطبيعية للصور والأيقونات والأزرار،
// مع احترام المواقع التي تملك وضعاً داكناً أصلياً وتذكّر اختيارك لكل موقع!
const { app, ipcMain } = require('electron');

// احتياطي CSS عالي التباين يُستخدم فقط إذا كانت أدوات المطور DevTools مفتوحة على نفس التبويب
const FALLBACK_CSS = `
  html {
    filter: invert(1) hue-rotate(180deg) contrast(1.05) saturate(1.12) !important;
    background: #0B0D14 !important;
  }
  img, video, picture, canvas, iframe, svg image, [style*="background-image"] {
    filter: invert(1) hue-rotate(180deg) !important;
  }
`;

const L = {
  ar: { on: '🌙 تم تفعيل الوضع الداكن الفائق لهذا الموقع', off: '☀️ تم إيقاف الوضع الداكن لهذا الموقع' },
  en: { on: '🌙 Pro Dark Mode enabled for this site', off: '☀️ Pro Dark Mode disabled for this site' },
  de: { on: '🌙 Pro Dark Mode für diese Seite aktiv', off: '☀️ Pro Dark Mode für diese Seite deaktiviert' },
  fr: { on: '🌙 Mode sombre Pro activé pour ce site', off: '☀️ Mode sombre Pro désactivé pour ce site' },
  es: { on: '🌙 Modo oscuro Pro activado para este sitio', off: '☀️ Modo oscuro Pro desactivado para este sitio' },
  it: { on: '🌙 Modalità scura Pro attivata per questo sito', off: '☀️ Modalità scura Pro disattivata per questo sito' },
  tr: { on: '🌙 Bu site için Pro Karanlık Mod açıldı', off: '☀️ Bu site için Pro Karanlık Mod kapatıldı' }
};

module.exports = (ctx) => {
  const fallbackKeys = new WeakMap();
  const cdpAttached = new WeakSet();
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

  async function applyNativeCdp(wc, enable) {
    try {
      if (!wc.debugger.isAttached()) {
        wc.debugger.attach('1.3');
        cdpAttached.add(wc);
      }
      await wc.debugger.sendCommand('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-color-scheme', value: enable ? 'dark' : '' }]
      });
      await wc.debugger.sendCommand('Emulation.setAutoDarkModeOverride', { enabled: !!enable });
      if (!enable && cdpAttached.has(wc)) {
        cdpAttached.delete(wc);
        try { wc.debugger.detach(); } catch {}
      }
      return true;
    } catch {
      return false;
    }
  }

  async function applyToWc(wc, enable) {
    if (!wc || wc.isDestroyed()) return;
    // إزالة أي فلتر CSS احتياطي قديم أولاً
    const prevKey = fallbackKeys.get(wc);
    if (prevKey) {
      fallbackKeys.delete(wc);
      try { await wc.removeInsertedCSS(prevKey); } catch {}
    }

    // 1) المحرك الأصلي لـ Chromium Blink (صفر ضبابية، نصوص ClearType حادة وألوان متوازنة 100%)
    const okNative = await applyNativeCdp(wc, enable);
    if (okNative) return;

    // 2) احتياطي فقط في حال كانت أدوات المطور تستخدم الـ debugger
    if (enable) {
      try {
        const key = await wc.insertCSS(FALLBACK_CSS, { cssOrigin: 'user' });
        fallbackKeys.set(wc, key);
      } catch {}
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
    const sync = () => {
      try {
        if (wc.isDestroyed()) return;
        const h = hostOf(wc.getURL());
        fallbackKeys.delete(wc);
        if (h && map()[h]) applyToWc(wc, true);
        else if (cdpAttached.has(wc)) applyToWc(wc, false);
      } catch {}
    };
    wc.on('dom-ready', sync);
    wc.on('did-navigate', sync);
    wc.on('before-input-event', (ev, input) => {
      if (input.type === 'keyDown' && input.alt && input.shift && !input.control && !input.meta && (input.key || '').toLowerCase() === 'd') {
        const id = ctx.idByWc(wc.id);
        const tb = id != null ? ctx.tabs.get(id) : null;
        if (tb && tb.w) { ev.preventDefault(); toggleSmartDark(tb.w); }
      }
    });
  });
};
