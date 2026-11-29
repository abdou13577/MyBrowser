// مستخرج الجداول والبيانات إلى ملف Excel (CSV) بنقرة واحدة — Ctrl+Shift+X
// يستخرج أي جدول HTML (أو قوائم المنتجات/الإيميلات/الأرقام إن لم يوجد جدول) ويحفظه بترميز UTF-8 BOM ليعمل مباشرة في Excel بالعربية والألمانية!
const { app, dialog, ipcMain, shell } = require('electron');
const fs = require('fs');

const L = {
  ar: { saved: (n) => `تم حفظ ملف Excel بنجاح (${n} صف)`, none: 'لم يُعثر على جدول أو بيانات قابلة للاستخراج في هذه الصفحة' },
  en: { saved: (n) => `Excel CSV saved (${n} rows)`, none: 'No table or extractable data found on this page' },
  de: { saved: (n) => `Excel-CSV gespeichert (${n} Zeilen)`, none: 'Keine Tabelle oder Daten auf dieser Seite gefunden' },
  fr: { saved: (n) => `CSV Excel enregistré (${n} lignes)`, none: 'Aucun tableau trouvé sur cette page' },
  es: { saved: (n) => `CSV de Excel guardado (${n} filas)`, none: 'No se encontraron tablas en esta página' },
  it: { saved: (n) => `CSV Excel salvato (${n} righe)`, none: 'Nessuna tabella trovata in questa pagina' },
  tr: { saved: (n) => `Excel CSV kaydedildi (${n} satır)`, none: 'Bu sayfada tablo bulunamadı' }
};

const EXTRACT = `(() => {
  const clean = (s) => String(s || '').replace(/\\s+/g, ' ').trim();
  // 1) البحث عن أكبر جدول حقيقي في الصفحة
  const tables = [...document.querySelectorAll('table')];
  let bestRows = [];
  for (const tb of tables) {
    const rows = [];
    for (const tr of tb.querySelectorAll('tr')) {
      const cells = [...tr.querySelectorAll('th, td')].map(c => clean(c.innerText));
      if (cells.some(Boolean)) rows.push(cells);
    }
    if (rows.length > bestRows.length) bestRows = rows;
  }
  if (bestRows.length >= 2) return { title: document.title || 'table', rows: bestRows.slice(0, 2000) };

  // 2) بديل ذكي: استخراج العناوين + الروابط + الإيميلات + أرقام الهاتف الموجودة في الصفحة
  const rows = [['Type', 'Value', 'Link']];
  const text = document.body ? document.body.innerText : '';
  const emails = [...new Set(text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}/g) || [])];
  for (const em of emails.slice(0, 100)) rows.push(['Email', em, '']);
  const phones = [...new Set(text.match(/(?:\\+|00)\\d[\\d\\s().-]{7,18}\\d/g) || [])];
  for (const ph of phones.slice(0, 100)) rows.push(['Phone', clean(ph), '']);
  const links = [...document.querySelectorAll('a[href^="http"]')];
  const seen = new Set();
  for (const a of links) {
    const t = clean(a.innerText);
    if (t.length < 4 || t.length > 140 || seen.has(a.href)) continue;
    seen.add(a.href);
    rows.push(['Link', t, a.href]);
    if (rows.length >= 250) break;
  }
  return { title: document.title || 'data', rows: rows.length > 1 ? rows : [] };
})()`;

function toCsv(rows) {
  const esc = (v) => {
    const s = String(v == null ? '' : v);
    return /[",\r\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  // UTF-8 BOM حتى يفتح Microsoft Excel النصوص العربية والألمانية بدون رموز غريبة
  return '\uFEFF' + rows.map(r => r.map(esc).join(',')).join('\r\n') + '\r\n';
}

module.exports = (ctx) => {
  const tr = () => L[(ctx.lang() || 'en').slice(0, 2)] || L.en;

  async function exportTable(w) {
    if (!w) return { ok: false };
    const wc = ctx.activeWc(w);
    if (!wc || wc.isDestroyed()) return { ok: false };
    try {
      const res = await wc.executeJavaScript(EXTRACT);
      const rows = (res && res.rows) || [];
      if (!rows.length) { ctx.toast(`📊 ${tr().none}`, w); return { ok: false }; }
      const baseName = String(res.title || 'export').replace(/[\\/:*?"<>|]/g, '_').slice(0, 48) + '.csv';
      const { canceled, filePath } = await dialog.showSaveDialog(w.win, {
        defaultPath: baseName,
        filters: [{ name: 'Excel CSV', extensions: ['csv'] }]
      });
      if (canceled || !filePath) return { ok: false };
      fs.writeFileSync(filePath, toCsv(rows), 'utf8');
      ctx.toast(`📊 ${tr().saved(rows.length)}`, w);
      try { shell.showItemInFolder(filePath); } catch {}
      return { ok: true, count: rows.length };
    } catch {
      ctx.toast(`📊 ${tr().none}`, w);
      return { ok: false };
    }
  }

  ctx.exportPageTable = exportTable;
  ipcMain.handle('table:export', (e) => exportTable(ctx.W(e)));

  const ownerOf = (wc) => {
    for (const w of ctx.windows) { try { if (w.ui && w.ui.webContents === wc) return w; } catch {} }
    const id = ctx.idByWc(wc.id);
    if (id != null) { const tb = ctx.tabs.get(id); if (tb) return tb.w; }
    return null;
  };
  app.on('web-contents-created', (_e, wc) => {
    wc.on('before-input-event', (ev, input) => {
      if (input.type === 'keyDown' && (input.control || input.meta) && input.shift && !input.alt && input.key && input.key.toLowerCase() === 'x') {
        const w = ownerOf(wc);
        if (w) { ev.preventDefault(); exportTable(w); }
      }
    });
  });
};
