// نسخ النص من داخل الصور والفيديوهات (Screen Text / OCR — Ctrl+Shift+O)
// اسحب مربعاً فوق أي نص داخل صورة أو فيديو يوتيوب أو إعلان، فيستخرج النص فوراً بأي لغة وينسخه للحافظة!
const { app, clipboard, ipcMain } = require('electron');

const L = {
  ar: { hint: 'اسحب مربعاً فوق النص داخل الصورة أو الفيديو (Esc للإلغاء)', working: 'جارٍ استخراج النص من الصورة…', copied: 'تم نسخ النص المستخرج ✓', none: 'لم يُعثر على نص واضح في المنطقة المحددة' },
  en: { hint: 'Drag a box over text in any image or video (Esc to cancel)', working: 'Extracting text from image…', copied: 'Extracted text copied ✓', none: 'No clear text found in selection' },
  de: { hint: 'Rahmen über Text in Bild/Video ziehen (Esc zum Abbrechen)', working: 'Text wird erkannt…', copied: 'Text kopiert ✓', none: 'Kein klarer Text erkannt' },
  fr: { hint: 'Tracez un cadre sur le texte d’une image/vidéo (Esc)', working: 'Extraction du texte…', copied: 'Texte copié ✓', none: 'Aucun texte détecté' },
  es: { hint: 'Arrastra un cuadro sobre texto en imagen/vídeo (Esc)', working: 'Extrayendo texto…', copied: 'Texto copiado ✓', none: 'No se encontró texto claro' },
  it: { hint: 'Trascina un riquadro sul testo in immagine/video (Esc)', working: 'Estrazione testo…', copied: 'Testo copiato ✓', none: 'Nessun testo rilevato' },
  tr: { hint: 'Görsel veya videodaki metni seçmek için sürükleyin (Esc)', working: 'Metin çıkarılıyor…', copied: 'Metin kopyalandı ✓', none: 'Net metin bulunamadı' }
};

const SELECT_SCRIPT = (hint, rtl) => `(() => new Promise((resolve) => {
  const prev = document.getElementById('__mbOcrOv'); if (prev) prev.remove();
  const ov = document.createElement('div');
  ov.id = '__mbOcrOv';
  ov.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(6,8,20,.32);cursor:crosshair;user-select:none;';
  const tip = document.createElement('div');
  tip.textContent = '🔍 ' + ${JSON.stringify(hint)};
  tip.style.cssText = 'position:fixed;top:16px;left:50%;transform:translateX(-50%);padding:8px 16px;border-radius:12px;background:#11132A;color:#EEF0FF;border:1px solid rgba(139,124,255,.55);font:600 13px/1.3 "Segoe UI","Noto Sans Arabic",system-ui,sans-serif;pointer-events:none;direction:' + (${JSON.stringify(rtl)} ? 'rtl' : 'ltr') + ';';
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;border:2px solid #2EE6D6;background:rgba(46,230,214,.14);border-radius:6px;display:none;pointer-events:none;';
  ov.append(tip, box);
  document.documentElement.append(ov);

  let sx = 0, sy = 0, dragging = false;
  const finish = (rect) => {
    document.removeEventListener('keydown', onKey);
    ov.remove();
    resolve(rect);
  };
  const onKey = (e) => { if (e.key === 'Escape') finish(null); };
  document.addEventListener('keydown', onKey);

  ov.addEventListener('mousedown', (e) => {
    dragging = true; sx = e.clientX; sy = e.clientY;
    box.style.display = 'block';
    box.style.left = sx + 'px'; box.style.top = sy + 'px'; box.style.width = '0px'; box.style.height = '0px';
  });
  ov.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const x = Math.min(sx, e.clientX), y = Math.min(sy, e.clientY);
    const w = Math.abs(e.clientX - sx), h = Math.abs(e.clientY - sy);
    box.style.left = x + 'px'; box.style.top = y + 'px'; box.style.width = w + 'px'; box.style.height = h + 'px';
  });
  ov.addEventListener('mouseup', (e) => {
    if (!dragging) return;
    dragging = false;
    const x = Math.round(Math.min(sx, e.clientX)), y = Math.round(Math.min(sy, e.clientY));
    const width = Math.round(Math.abs(e.clientX - sx)), height = Math.round(Math.abs(e.clientY - sy));
    if (width < 12 || height < 12) finish(null);
    else finish({ x, y, width, height });
  });
}))()`;

module.exports = (ctx) => {
  const tr = () => L[(ctx.lang() || 'en').slice(0, 2)] || L.en;

  async function runSnapOcr(w) {
    if (!w) return { ok: false };
    const wc = ctx.activeWc(w);
    if (!wc || wc.isDestroyed()) return { ok: false };
    try {
      const rect = await wc.executeJavaScript(SELECT_SCRIPT(tr().hint, ctx.isRTL()), true);
      if (!rect || !rect.width || !rect.height) return { ok: false };
      await new Promise(r => setTimeout(r, 80));
      ctx.toast(`🔍 ${tr().working}`, w);
      const img = await wc.capturePage(rect);
      const b64 = img.toPNG().toString('base64');
      const text = await ctx.askClaude(
        'You are a precise OCR engine. Extract ALL visible text from the image verbatim in its original language(s). Output ONLY the extracted text, no commentary, no markdown fences.',
        [{ role: 'user', content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/png', data: b64 } },
          { type: 'text', text: 'Extract all visible text verbatim.' }
        ] }],
        1200
      );
      const clean = String(text || '').trim();
      if (!clean) { ctx.toast(`🔍 ${tr().none}`, w); return { ok: false }; }
      try { clipboard.writeText(clean); } catch {}
      ctx.toast(`📋 ${tr().copied}: ${clean.replace(/\s+/g, ' ').slice(0, 70)}`, w);
      return { ok: true, text: clean };
    } catch {
      ctx.toast(`🔍 ${tr().none}`, w);
      return { ok: false };
    }
  }

  ctx.runSnapOcr = runSnapOcr;
  ipcMain.handle('ocr:snap', (e) => runSnapOcr(ctx.W(e)));

  const ownerOf = (wc) => {
    for (const w of ctx.windows) { try { if (w.ui && w.ui.webContents === wc) return w; } catch {} }
    const id = ctx.idByWc(wc.id);
    if (id != null) { const tb = ctx.tabs.get(id); if (tb) return tb.w; }
    return null;
  };
  app.on('web-contents-created', (_e, wc) => {
    wc.on('before-input-event', (ev, input) => {
      if (input.type === 'keyDown' && (input.control || input.meta) && input.shift && !input.alt && input.key && input.key.toLowerCase() === 'o') {
        const w = ownerOf(wc);
        if (w) { ev.preventDefault(); runSnapOcr(w); }
      }
    });
  });
};
