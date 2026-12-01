// ملخّص فيديوهات يوتيوب والمقالات الطويلة بضغطة واحدة (1-Click AI Video & Page Summary)
// يستخرج نص/ترجمة فيديو يوتيوب أو محتوى المقال تلقائياً ويلخّصه في نقاط واضحة بلغة المستخدم داخل نافذة Kovano زجاجية
const { ipcMain, clipboard, BrowserWindow } = require('electron');

const L = {
  ar: { title: 'ملخّص Kovano الذكي', working: '⚡ جارٍ تحليل وتلخيص المحتوى...', copy: 'نسخ الملخص', copied: '✓ تم النسخ', close: 'إغلاق', na: 'افتح فيديو يوتيوب أو مقالاً لتلخيصه', fail: 'تعذر إنشاء الملخص حالياً' },
  en: { title: 'Kovano AI Summary', working: '⚡ Analyzing & summarizing content...', copy: 'Copy Summary', copied: '✓ Copied', close: 'Close', na: 'Open a YouTube video or article first', fail: 'Could not generate summary right now' },
  de: { title: 'Kovano KI-Zusammenfassung', working: '⚡ Inhalt wird zusammengefasst...', copy: 'Kopieren', copied: '✓ Kopiert', close: 'Schließen', na: 'Öffne zuerst ein YouTube-Video oder einen Artikel', fail: 'Zusammenfassung derzeit nicht möglich' },
  fr: { title: 'Résumé IA Kovano', working: '⚡ Analyse et résumé en cours...', copy: 'Copier', copied: '✓ Copié', close: 'Fermer', na: 'Ouvrez d’abord une vidéo ou un article', fail: 'Impossible de résumer pour le moment' },
  es: { title: 'Resumen IA Kovano', working: '⚡ Analizando y resumiendo...', copy: 'Copiar', copied: '✓ Copiado', close: 'Cerrar', na: 'Abre primero un vídeo o artículo', fail: 'No se pudo generar el resumen' },
  it: { title: 'Riassunto IA Kovano', working: '⚡ Analisi e riassunto in corso...', copy: 'Copia', copied: '✓ Copiato', close: 'Chiudi', na: 'Apri prima un video o un articolo', fail: 'Impossibile generare il riassunto' },
  tr: { title: 'Kovano Yapay Zeka Özeti', working: '⚡ İçerik özetleniyor...', copy: 'Özeti Kopyala', copied: '✓ Kopyalandı', close: 'Kapat', na: 'Önce bir YouTube videosu veya makale açın', fail: 'Özet oluşturulamadı' }
};

const LANG_NAME = { ar: 'Arabic', en: 'English', de: 'German', fr: 'French', es: 'Spanish', it: 'Italian', tr: 'Turkish' };

const EXTRACT_JS = `(async () => {
  const url = location.href;
  const title = document.title || '';
  const isYt = /(^|\\.)youtube\\.com$/i.test(location.hostname) && /watch|shorts/i.test(location.pathname);
  if (isYt) {
    let desc = '';
    try {
      const pr = window.ytInitialPlayerResponse;
      if (pr && pr.videoDetails) desc = (pr.videoDetails.shortDescription || '').slice(0, 2500);
      const tracks = pr && pr.captions && pr.captions.playerCaptionsTracklistRenderer && pr.captions.playerCaptionsTracklistRenderer.captionTracks;
      if (Array.isArray(tracks) && tracks.length) {
        const tr = tracks.find(t => t.baseUrl) || tracks[0];
        const r = await fetch(tr.baseUrl + '&fmt=json3');
        const j = await r.json();
        const lines = [];
        for (const ev of (j.events || [])) {
          if (!Array.isArray(ev.segs)) continue;
          const txt = ev.segs.map(s => s.utf8 || '').join('').replace(/\\s+/g, ' ').trim();
          if (txt) {
            const sec = Math.floor((ev.tStartMs || 0) / 1000);
            const mm = String(Math.floor(sec / 60)).padStart(2, '0');
            const ss = String(sec % 60).padStart(2, '0');
            lines.push('[' + mm + ':' + ss + '] ' + txt);
          }
          if (lines.join(' ').length > 7500) break;
        }
        if (lines.length) return { kind: 'youtube', title, url, text: ('Description: ' + desc + '\\n\\nTranscript:\\n' + lines.join('\\n')).slice(0, 9000) };
      }
    } catch {}
    const pageTxt = (document.querySelector('#description-inner, ytd-watch-metadata')?.innerText || document.body.innerText || '').slice(0, 6000);
    return { kind: 'youtube', title, url, text: (desc + '\\n' + pageTxt).slice(0, 8000) };
  }
  const main = document.querySelector('article, main, [role="main"]') || document.body;
  const text = String(main && main.innerText || '').replace(/\\n{3,}/g, '\\n\\n').trim().slice(0, 8500);
  return { kind: 'page', title, url, text };
})()`;

module.exports = (ctx) => {
  const tr = () => L[(ctx.lang() || 'ar').slice(0, 2)] || L.en;
  let sumWin = null;

  function showModal(w, pageTitle, summaryText) {
    try { if (sumWin && !sumWin.isDestroyed()) sumWin.close(); } catch {}
    const lang = (ctx.lang() || 'ar').slice(0, 2);
    const rtl = lang === 'ar';
    const t = tr();
    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const bodyHtml = esc(summaryText).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
    const html = `<!doctype html><html lang="${lang}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${esc(t.title)}</title><style>
      *{box-sizing:border-box;margin:0;padding:0;font-family:"Segoe UI Variable","Segoe UI","Noto Sans Arabic",system-ui,sans-serif}
      html,body{width:100%;height:100%;overflow:hidden;background:radial-gradient(120% 60% at 50% 0%,rgba(139,124,255,.24) 0%,rgba(14,17,34,0) 60%),#0E1122;color:#F4F6FF}
      .wrap{display:flex;flex-direction:column;height:100%;padding:18px 20px 16px;gap:12px}
      .head{display:flex;align-items:center;gap:10px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,.12)}
      .ic{width:38px;height:38px;border-radius:12px;flex:none;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#8B7CFF,#4F8CFF,#2EE6D6);color:#070916;font-size:19px;font-weight:900}
      .head h1{font-size:15px;font-weight:800;color:#fff}.head small{display:block;font-size:11.5px;color:#9EA7C8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:440px}
      .body{flex:1;overflow-y:auto;padding:12px 14px;border-radius:14px;background:#131830;border:1px solid rgba(255,255,255,.1);font-size:13.5px;line-height:1.7;color:#EEF1FF;user-select:text}
      .body b{color:#7CEEE4}
      .foot{display:flex;gap:8px}
      button{flex:1;height:38px;border-radius:11px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.08);color:#fff;font-size:13px;font-weight:700;cursor:pointer}
      button:hover{background:rgba(255,255,255,.16)}
      button.pri{border:0;background:linear-gradient(135deg,#8B7CFF,#4F8CFF,#2EE6D6);color:#070916}
    </style></head><body><div class="wrap">
      <div class="head"><div class="ic">⚡</div><div style="min-width:0"><h1>${esc(t.title)}</h1><small>${esc(pageTitle)}</small></div></div>
      <div class="body" id="content">${bodyHtml}</div>
      <div class="foot"><button id="btnCopy">${esc(t.copy)}</button><button class="pri" id="btnClose">${esc(t.close)}</button></div>
    </div><script>
      const raw = ${JSON.stringify(summaryText)};
      document.getElementById('btnCopy').onclick = async () => {
        try { await navigator.clipboard.writeText(raw); document.getElementById('btnCopy').textContent = ${JSON.stringify(t.copied)}; } catch {}
      };
      document.getElementById('btnClose').onclick = () => window.close();
      window.addEventListener('keydown', e => { if (e.key === 'Escape') window.close(); });
    </script></body></html>`;

    const parent = w && w.win && !w.win.isDestroyed() ? w.win : undefined;
    sumWin = new BrowserWindow({
      width: 580, height: 500, parent, title: t.title, backgroundColor: '#0E1122', autoHideMenuBar: true, show: false,
      webPreferences: { contextIsolation: true, nodeIntegration: false }
    });
    sumWin.setMenuBarVisibility(false);
    sumWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
    const showNow = () => {
      try {
        if (!sumWin || sumWin.isDestroyed() || sumWin.isVisible()) return;
        if (parent && !parent.isDestroyed()) {
          const b = parent.getBounds();
          sumWin.setPosition(Math.round(b.x + (b.width - 580) / 2), Math.round(b.y + (b.height - 500) / 2));
        }
        sumWin.show();
      } catch {}
    };
    sumWin.once('ready-to-show', showNow);
    setTimeout(showNow, 300);
  }

  async function summarizeCurrent(w) {
    const wc = w && ctx.activeWc(w);
    if (!wc || wc.isDestroyed()) return { ok: false };
    const u = wc.getURL() || '';
    if (!/^https?:\/\//i.test(u)) { ctx.toast(tr().na, w); return { ok: false }; }
    ctx.toast(tr().working, w);
    try {
      const data = await wc.executeJavaScript(EXTRACT_JS, true);
      if (!data || !data.text || data.text.length < 30) { ctx.toast(tr().na, w); return { ok: false }; }
      const lang = (ctx.lang() || 'ar').slice(0, 2);
      const langName = LANG_NAME[lang] || 'English';
      const sys = data.kind === 'youtube'
        ? `You are Kovano AI. Summarize this YouTube video clearly in ${langName}. Give: 1) A 1-sentence core takeaway, 2) 5-7 crisp bullet points with timestamps [mm:ss] if present in the transcript. Be concise and accurate.`
        : `You are Kovano AI. Summarize this webpage clearly in ${langName}. Give: 1) A 1-sentence core takeaway, 2) 5-7 crisp bullet points covering the key facts. Be concise and accurate.`;
      const summary = await ctx.askClaude(sys, [{ role: 'user', content: `Title: ${data.title}\nURL: ${data.url}\n\n${data.text}` }], 900);
      const clean = String(summary || '').trim();
      if (!clean) { ctx.toast(tr().fail, w); return { ok: false }; }
      try { clipboard.writeText(clean); } catch {}
      showModal(w, data.title || data.url, clean);
      return { ok: true };
    } catch {
      ctx.toast(tr().fail, w);
      return { ok: false };
    }
  }

  ctx.summarizeCurrent = summarizeCurrent;
  try { ipcMain.removeHandler('yt:summary'); } catch {}
  ipcMain.handle('yt:summary', (e) => summarizeCurrent(ctx.W(e)));
};
