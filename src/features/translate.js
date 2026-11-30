// ترجمة الصفحات المتقدمة (مجاناً، بلا مفتاح) — Ctrl+Shift+Y للترجمة/الرجوع
// - دعم اختيار أي لغة للترجمة (15 لغة عالمية محفوظة في الإعدادات)
// - دعم الترجمة التلقائية لموقع محدد أو لجميع الصفحات تلقائياً (مع تخطي الصفحات المكتوبة بنفس اللغة)
// - دعم ترجمة النص المحدد فقط داخل الصفحة + إرجاع النص الأصلي في أي لحظة
const { app, ipcMain } = require('electron');

const COLLECT = `(() => {
  const SKIP = new Set(['SCRIPT','STYLE','NOSCRIPT','TEXTAREA','CODE','PRE','SVG','CANVAS']);
  window.__mbtr = { nodes: {}, orig: {} };
  const items = []; let id = 0;
  const root = document.body; if (!root) return items;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      const v = n.nodeValue; if (!v || !v.trim() || v.trim().length < 2) return NodeFilter.FILTER_REJECT;
      if (!/[\\p{L}]/u.test(v)) return NodeFilter.FILTER_REJECT;
      const p = n.parentElement; if (!p || SKIP.has(p.tagName)) return NodeFilter.FILTER_REJECT;
      if (p.isContentEditable) return NodeFilter.FILTER_REJECT;
      const s = getComputedStyle(p); if (s.display === 'none' || s.visibility === 'hidden') return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  let n; while ((n = walker.nextNode()) && items.length < 800) {
    const key = 't' + (id++); window.__mbtr.nodes[key] = n; window.__mbtr.orig[key] = n.nodeValue;
    items.push({ id: key, text: n.nodeValue.trim() });
  }
  return items;
})()`;

const applyScript = (mapJson) => `(() => {
  const m = ${mapJson}; const S = window.__mbtr; if (!S) return 0; let c = 0;
  for (const k in m) { const node = S.nodes[k]; if (!node) continue; const orig = S.orig[k] || node.nodeValue;
    const lead = (orig.match(/^\\s*/) || [''])[0], tail = (orig.match(/\\s*$/) || [''])[0];
    node.nodeValue = lead + m[k] + tail; c++; }
  return c;
})()`;

const REVERT = `(() => { const S = window.__mbtr; if (!S) return 0; let c = 0;
  for (const k in S.nodes) { const node = S.nodes[k]; if (node && S.orig[k] != null) { node.nodeValue = S.orig[k]; c++; } }
  window.__mbtr = null; return c; })()`;

async function translateBatch(strings, target, fetchImpl) {
  const uniq = [...new Set(strings)];
  const out = new Map();
  const one = async (text) => {
    try {
      const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' +
        encodeURIComponent(target) + '&dt=t&q=' + encodeURIComponent(text);
      const r = await fetchImpl(url);
      const j = await r.json();
      const tr = Array.isArray(j && j[0]) ? j[0].map(s => (s && s[0]) || '').join('') : '';
      out.set(text, tr || text);
    } catch { out.set(text, text); }
  };
  const pool = 6;
  for (let i = 0; i < uniq.length; i += pool) await Promise.all(uniq.slice(i, i + pool).map(one));
  return out;
}

module.exports = (ctx) => {
  const translated = new WeakSet();
  const inFlight = new WeakSet();

  const targetLang = () => (ctx.settings && ctx.settings.translateTargetLang) || (ctx.lang() || 'ar').slice(0, 2);
  const autoSites = () => Array.isArray(ctx.settings && ctx.settings.autoTranslateSites) ? ctx.settings.autoTranslateSites : [];
  const hostOf = (wc) => {
    try {
      const u = wc && !wc.isDestroyed() ? wc.getURL() : '';
      if (!/^https?:\/\//i.test(u)) return '';
      const h = new URL(u).hostname.replace(/^www\./, '').toLowerCase();
      return /\.mybrowser\.invalid$/i.test(h) ? '' : h;
    } catch { return ''; }
  };

  function ownerOf(wc) {
    for (const w of ctx.windows) { try { if (w.ui && w.ui.webContents === wc) return w; } catch {} }
    const id = ctx.idByWc(wc.id); if (id != null) { const tb = ctx.tabs.get(id); if (tb) return tb.w; }
    return null;
  }

  async function translatePage(w, customLang, opts = {}) {
    const wc = ctx.activeWc(w); if (!wc || wc.isDestroyed()) return { ok: false };
    const silent = !!opts.silent;
    const force = !!opts.force;
    const target = (customLang || targetLang() || 'ar').trim();

    if (translated.has(wc) && !force) {
      await wc.executeJavaScript(REVERT).catch(() => {});
      translated.delete(wc);
      if (!silent) ctx.toast('↩ ' + (ctx.t('trRevert') || 'Original text'), w);
      return { ok: true, translated: false };
    }
    if (inFlight.has(wc)) return { ok: false };
    inFlight.add(wc);
    try {
      // إذا كانت الترجمة مفعّلة مسبقاً وطلب المستخدم لغة جديدة -> نرجع للأصل أولاً ثم نترجم للغة الجديدة
      if (translated.has(wc) && force) {
        await wc.executeJavaScript(REVERT).catch(() => {});
        translated.delete(wc);
      }
      let items = [];
      try { items = await wc.executeJavaScript(COLLECT); } catch { items = []; }
      if (!items || !items.length) {
        if (!silent) ctx.toast(ctx.t('trNone') || 'Nothing to translate', w);
        return { ok: false };
      }
      if (!silent) ctx.toast('🌐 ' + (ctx.t('trWorking') || 'Translating…'), w);
      const fetchImpl = (url) => ctx.sesOf(w).fetch(url);
      const map = await translateBatch(items.map(i => i.text), target, fetchImpl);
      const out = {}; for (const it of items) out[it.id] = map.get(it.text) || it.text;
      const n = await wc.executeJavaScript(applyScript(JSON.stringify(out))).catch(() => 0);
      if (n) {
        translated.add(wc);
        if (!silent) ctx.toast('✅ ' + (ctx.t('trDone') || 'Page translated'), w);
        return { ok: true, translated: true, count: n };
      }
      if (!silent) ctx.toast(ctx.t('trNone') || 'Nothing to translate', w);
      return { ok: false };
    } finally {
      inFlight.delete(wc);
    }
  }

  async function translateSelection(w, customLang) {
    const wc = ctx.activeWc(w); if (!wc || wc.isDestroyed()) return { ok: false, error: 'no_tab' };
    const sel = await wc.executeJavaScript('String(window.getSelection ? window.getSelection() : "").trim()').catch(() => '');
    if (!sel) return { ok: false, error: 'empty' };
    const target = (customLang || targetLang() || 'ar').trim();
    const fetchImpl = (url) => ctx.sesOf(w).fetch(url);
    const map = await translateBatch([sel.slice(0, 1800)], target, fetchImpl);
    const tr = map.get(sel.slice(0, 1800)) || sel;
    return { ok: true, orig: sel.slice(0, 1800), translated: tr, lang: target };
  }

  ctx.translatePage = translatePage;

  try { ipcMain.removeHandler('translate:page'); } catch {}
  ipcMain.handle('translate:page', (e, opts) => {
    const w = ctx.W(e);
    const lang = opts && opts.lang ? opts.lang : targetLang();
    return translatePage(w, lang, { force: !!(opts && opts.force) });
  });

  try { ipcMain.removeHandler('translate:selection'); } catch {}
  ipcMain.handle('translate:selection', (e, lang) => translateSelection(ctx.W(e), lang));

  try { ipcMain.removeHandler('translate:state'); } catch {}
  ipcMain.handle('translate:state', (e) => {
    const w = ctx.W(e);
    const wc = w ? ctx.activeWc(w) : null;
    const host = hostOf(wc);
    return {
      lang: targetLang(),
      host,
      isTranslated: !!(wc && translated.has(wc)),
      autoSite: !!(host && autoSites().includes(host)),
      autoAll: !!(ctx.settings && ctx.settings.autoTranslateAll)
    };
  });

  try { ipcMain.removeHandler('translate:setOpts'); } catch {}
  ipcMain.handle('translate:setOpts', (e, opts) => {
    const w = ctx.W(e);
    const wc = w ? ctx.activeWc(w) : null;
    const host = hostOf(wc);
    if (opts && typeof opts.lang === 'string' && opts.lang.trim()) {
      ctx.settings.translateTargetLang = opts.lang.trim();
    }
    if (opts && typeof opts.autoAll === 'boolean') {
      ctx.settings.autoTranslateAll = opts.autoAll;
    }
    if (opts && typeof opts.autoSite === 'boolean' && host) {
      const set = new Set(autoSites());
      if (opts.autoSite) set.add(host); else set.delete(host);
      ctx.settings.autoTranslateSites = [...set];
    }
    ctx.saveSettings();
    return { ok: true, lang: targetLang(), host, autoSite: !!(host && autoSites().includes(host)), autoAll: !!ctx.settings.autoTranslateAll };
  });

  ctx.hooks.navigated.push((_w, _id, wc) => translated.delete(wc));

  // الترجمة التلقائية عند فتح أي صفحة مطابقة (سواء لموقع محدد أو لجميع المواقع)
  app.on('web-contents-created', (_e, wc) => {
    wc.on('did-finish-load', () => {
      try {
        if (wc.isDestroyed()) return;
        const host = hostOf(wc);
        if (!host) return;
        const shouldAuto = !!(ctx.settings && ctx.settings.autoTranslateAll) || autoSites().includes(host);
        if (!shouldAuto || translated.has(wc)) return;
        const w = ownerOf(wc);
        if (!w || ctx.activeWc(w) !== wc) return;
        const tgt = targetLang().slice(0, 2).toLowerCase();
        setTimeout(async () => {
          try {
            if (wc.isDestroyed() || translated.has(wc)) return;
            const pageLang = await wc.executeJavaScript('(document.documentElement.lang || "").slice(0,2).toLowerCase()').catch(() => '');
            if (pageLang && pageLang === tgt) return; // الصفحة مكتوبة أصلاً بنفس اللغة المطلوبة
            await translatePage(w, targetLang(), { silent: true, force: true });
          } catch {}
        }, 650);
      } catch {}
    });

    wc.on('before-input-event', (ev, input) => {
      if (input.type === 'keyDown' && (input.control || input.meta) && input.shift && !input.alt && input.key && input.key.toLowerCase() === 'y') {
        const w = ownerOf(wc); if (w) { ev.preventDefault(); translatePage(w); }
      }
    });
  });
};
module.exports.translateBatch = translateBatch;
module.exports._scripts = { COLLECT, applyScript, REVERT };
