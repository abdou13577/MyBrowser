// الترجمة المزدوجة الذكية (Bilingual Reading — Ctrl+Shift+L)
// تعرض الترجمة مباشرة أسفل كل فقرة أصلية بخط هادئ وأنيق دون إخفاء النص الأصلي!
// اضغط Ctrl+Shift+L مرة ثانية لإزالة الترجمة والعودة فوراً
const { app, ipcMain } = require('electron');

const COLLECT = `(() => {
  if (document.querySelector('.mb-bi-tr')) return { revert: true };
  const items = [];
  window.__mbBiNodes = {};
  const els = document.querySelectorAll('h1, h2, h3, h4, p, li, blockquote, td, th');
  let id = 0;
  for (const el of els) {
    if (items.length >= 70) break;
    if (el.closest('nav, header, footer, script, style, noscript, [aria-hidden="true"]')) continue;
    if (el.querySelector('p, h1, h2, h3, h4, li, blockquote')) continue;
    const text = (el.innerText || '').replace(/\\s+/g, ' ').trim();
    if (text.length < 10 || text.length > 900 || !/[\\p{L}]/u.test(text)) continue;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') continue;
    const k = 'b' + (id++);
    window.__mbBiNodes[k] = el;
    items.push({ id: k, text });
  }
  return { revert: false, items };
})()`;

const REVERT = `(() => {
  document.querySelectorAll('.mb-bi-tr').forEach(el => el.remove());
  const st = document.getElementById('mbBiStyle'); if (st) st.remove();
  window.__mbBiNodes = null;
  return true;
})()`;

const applyScript = (mapJson, rtl) => `(() => {
  const M = ${mapJson}, N = window.__mbBiNodes || {};
  if (!document.getElementById('mbBiStyle')) {
    const s = document.createElement('style');
    s.id = 'mbBiStyle';
    s.textContent = '.mb-bi-tr{display:block;margin-top:5px;padding:4px 10px;border-inline-start:3px solid #8B7CFF;background:rgba(139,124,255,.09);border-radius:6px;font-size:.92em;line-height:1.55;opacity:.92;direction:' + (${JSON.stringify(rtl)} ? 'rtl' : 'ltr') + ';text-align:start;}';
    document.head.append(s);
  }
  let n = 0;
  for (const k in M) {
    const el = N[k];
    if (!el || !M[k]) continue;
    const orig = (el.innerText || '').replace(/\\s+/g, ' ').trim();
    if (M[k].trim().toLowerCase() === orig.toLowerCase()) continue;
    const d = document.createElement('span');
    d.className = 'mb-bi-tr';
    d.textContent = M[k];
    el.append(d);
    n++;
  }
  return n;
})()`;

const MSG = {
  ar: { on: (n) => `تمت الترجمة المزدوجة (${n} فقرة)`, off: 'تم إخفاء الترجمة المزدوجة', working: 'جارٍ الترجمة المزدوجة…', none: 'لا يوجد نص لترجمته في هذه الصفحة' },
  en: { on: (n) => `Bilingual translation ready (${n} blocks)`, off: 'Bilingual translation hidden', working: 'Translating bilingually…', none: 'No text found to translate' },
  de: { on: (n) => `Zweisprachige Übersetzung (${n} Absätze)`, off: 'Übersetzung ausgeblendet', working: 'Übersetze zweisprachig…', none: 'Kein Text gefunden' },
  fr: { on: (n) => `Traduction bilingue (${n} blocs)`, off: 'Traduction masquée', working: 'Traduction bilingue…', none: 'Aucun texte trouvé' },
  es: { on: (n) => `Traducción bilingüe (${n} bloques)`, off: 'Traducción oculta', working: 'Traduciendo…', none: 'No se encontró texto' },
  it: { on: (n) => `Traduzione bilingue (${n} blocchi)`, off: 'Traduzione nascosta', working: 'Traduzione bilingue…', none: 'Nessun testo trovato' },
  tr: { on: (n) => `Çift dilli çeviri (${n} blok)`, off: 'Çeviri gizlendi', working: 'Çevriliyor…', none: 'Metin bulunamadı' }
};

async function translateBatch(items, target) {
  const out = {};
  const pool = 6;
  const one = async (it) => {
    try {
      const u = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + encodeURIComponent(target) + '&dt=t&q=' + encodeURIComponent(it.text);
      const r = await fetch(u, { signal: AbortSignal.timeout(6000) });
      const j = await r.json();
      const tr = Array.isArray(j && j[0]) ? j[0].map(s => (s && s[0]) || '').join('') : '';
      if (tr) out[it.id] = tr;
    } catch {}
  };
  for (let i = 0; i < items.length; i += pool) await Promise.all(items.slice(i, i + pool).map(one));
  return out;
}

module.exports = (ctx) => {
  const tr = () => MSG[(ctx.lang() || 'en').slice(0, 2)] || MSG.en;

  async function toggleBilingual(w) {
    if (!w) return { ok: false };
    const wc = ctx.activeWc(w);
    if (!wc || wc.isDestroyed()) return { ok: false };
    const url = wc.getURL() || '';
    if (!/^https?:\/\//i.test(url) || /\.mybrowser\.invalid\b/i.test(url)) return { ok: false };
    try {
      const res = await wc.executeJavaScript(COLLECT);
      if (res && res.revert) {
        await wc.executeJavaScript(REVERT).catch(() => {});
        ctx.toast(`🌐 ${tr().off}`, w);
        return { ok: true, active: false };
      }
      const items = (res && res.items) || [];
      if (!items.length) { ctx.toast(`🌐 ${tr().none}`, w); return { ok: false }; }
      ctx.toast(`🌐 ${tr().working}`, w);
      const target = (ctx.settings && ctx.settings.translateTargetLang) || (ctx.lang() || 'ar').slice(0, 2);
      const map = await translateBatch(items, target);
      const n = await wc.executeJavaScript(applyScript(JSON.stringify(map), /^ar|he|fa|ur/i.test(target))).catch(() => 0);
      ctx.toast(`🌐 ${tr().on(n)}`, w);
      return { ok: true, active: true, count: n };
    } catch { return { ok: false }; }
  }

  ctx.toggleBilingual = toggleBilingual;
  ipcMain.handle('bilingual:toggle', (e) => toggleBilingual(ctx.W(e)));

  const ownerOf = (wc) => {
    for (const w of ctx.windows) { try { if (w.ui && w.ui.webContents === wc) return w; } catch {} }
    const id = ctx.idByWc(wc.id);
    if (id != null) { const tb = ctx.tabs.get(id); if (tb) return tb.w; }
    return null;
  };
  app.on('web-contents-created', (_e, wc) => {
    wc.on('before-input-event', (ev, input) => {
      if (input.type === 'keyDown' && (input.control || input.meta) && input.shift && !input.alt && input.key && input.key.toLowerCase() === 'l') {
        const w = ownerOf(wc);
        if (w) { ev.preventDefault(); toggleBilingual(w); }
      }
    });
  });
};
