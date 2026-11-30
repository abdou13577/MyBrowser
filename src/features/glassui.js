// واجهة 3D زجاجية فاخرة (Liquid Glass 3D Chrome) + تجميع الأدوات في قائمة عائمة أنيقة (⊞)
// - يحوّل الشريط العلوي والأزرار والتبويبات وشريط العنوان إلى تصميم زجاجي ثلاثي الأبعاد بحواف ضوئية وظلال عميقة
// - يصغّر زر المساعد الذكي (#aiBtn) إلى كرة زجاجية مضيئة 34×34 (✨) بدون نص طويل يزاحم الشريط
// - يجمع جميع أيقونات الأدوات الثانوية (11 أيقونة) داخل قائمة 3D زجاجية عائمة بضغطة زر واحدة (#mbxToolsBtn)
const L = {
  ar: { tools: 'أدوات المتصفح', toolsHint: 'جميع المزايا في مكان واحد', turboDl: 'التنزيل التوربو', trPage: 'ترجمة الصفحة', trBi: 'ترجمة مزدوجة', shot: 'لقطة شاشة' },
  en: { tools: 'Browser Tools', toolsHint: 'All features in one place', turboDl: 'Turbo Downloads', trPage: 'Translate Page', trBi: 'Bilingual Reading', shot: 'Screenshot' },
  de: { tools: 'Browser-Werkzeuge', toolsHint: 'Alle Funktionen an einem Ort', turboDl: 'Turbo-Downloads', trPage: 'Seite übersetzen', trBi: 'Zweisprachig lesen', shot: 'Screenshot' },
  fr: { tools: 'Outils du navigateur', toolsHint: 'Toutes les fonctions réunies', turboDl: 'Téléchargements Turbo', trPage: 'Traduire la page', trBi: 'Lecture bilingue', shot: 'Capture d\'écran' },
  es: { tools: 'Herramientas', toolsHint: 'Todas las funciones en un lugar', turboDl: 'Descargas Turbo', trPage: 'Traducir página', trBi: 'Lectura bilingüe', shot: 'Captura' },
  it: { tools: 'Strumenti browser', toolsHint: 'Tutte le funzioni in un posto', turboDl: 'Download Turbo', trPage: 'Traduci pagina', trBi: 'Lettura bilingue', shot: 'Screenshot' },
  tr: { tools: 'Tarayıcı Araçları', toolsHint: 'Tüm özellikler tek yerde', turboDl: 'Turbo İndirmeler', trPage: 'Sayfayı çevir', trBi: 'Çift dilli okuma', shot: 'Ekran görüntüsü' }
};

const CSS = `
  /* إخفاء الدائرة الزائدة على يسار التبويبات */
  #tabstrip .brand { display: none !important; }

  /* دوائر 3D زجاجية مستقلة حول كل أيقونة من أزرار النافذة (— □ ×) بأسلوب ماك مع استمرار الشريط الملون بالكامل */
  #mbxWinCircles {
    position: fixed; top: 5px; right: 0; width: 138px; height: 28px;
    display: flex; align-items: center; justify-content: space-around;
    pointer-events: none; z-index: 6; direction: ltr;
  }
  #mbxWinCircles i {
    width: 28px; height: 28px; border-radius: 50%; display: block;
    background: linear-gradient(180deg, rgba(255,255,255,.15), rgba(255,255,255,.04));
    border: 1px solid rgba(255, 255, 255, .20);
    box-shadow: inset 0 1px 0 rgba(255,255,255,.32), 0 3px 10px rgba(0,0,0,.32);
    backdrop-filter: blur(12px);
  }
  #mbxWinCircles i.c-min { border-color: rgba(255, 209, 102, .45); background: linear-gradient(180deg, rgba(255,209,102,.18), rgba(255,209,102,.05)); }
  #mbxWinCircles i.c-max { border-color: rgba(62, 207, 142, .45); background: linear-gradient(180deg, rgba(62,207,142,.18), rgba(62,207,142,.05)); }
  #mbxWinCircles i.c-cls { border-color: rgba(255, 107, 126, .50); background: linear-gradient(180deg, rgba(255,107,126,.22), rgba(255,107,126,.06)); }

  /* ===== 1. شريط علوي زجاجي ثلاثي الأبعاد (Liquid Glass 3D) ===== */
  #toolbar {
    backdrop-filter: blur(26px) saturate(165%) !important;
    box-shadow:
      0 10px 30px rgba(0, 0, 0, .48),
      inset 0 1px 0 rgba(255, 255, 255, .14),
      inset 0 -1px 0 rgba(0, 0, 0, .45) !important;
  }

  /* التبويبات 3D زجاجية */
  .tab {
    border-radius: 12px !important;
    border: 1px solid rgba(255, 255, 255, .07) !important;
    background: linear-gradient(180deg, rgba(255,255,255,.06), rgba(255,255,255,.02)) !important;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.1), 0 2px 6px rgba(0,0,0,.22) !important;
    transition: transform .16s cubic-bezier(.2,.9,.3,1), background .16s, box-shadow .16s !important;
  }
  .tab:hover {
    transform: translateY(-1px);
    background: linear-gradient(180deg, rgba(255,255,255,.11), rgba(255,255,255,.04)) !important;
  }
  .tab.active {
    background: linear-gradient(180deg, color-mix(in srgb, var(--mbx, #8B7CFF) 24%, rgba(255,255,255,.15)), color-mix(in srgb, var(--mbx, #8B7CFF) 10%, rgba(16,18,38,.86))) !important;
    border-color: color-mix(in srgb, var(--mbx, #8B7CFF) 52%, rgba(255,255,255,.24)) !important;
    box-shadow:
      inset 0 1.5px 0 rgba(255, 255, 255, .34),
      inset 0 -1px 2px rgba(0, 0, 0, .35),
      0 6px 18px rgba(0, 0, 0, .42),
      0 0 16px color-mix(in srgb, var(--mbx, #8B7CFF) 22%, transparent) !important;
  }

  /* شريط العنوان 3D زجاجي غائر مع لمعة سفلية */
  #addressForm {
    border-radius: 999px !important;
    background: linear-gradient(180deg, rgba(10,12,26,.82), rgba(18,21,44,.76)) !important;
    border: 1px solid rgba(255, 255, 255, .13) !important;
    box-shadow:
      inset 0 2px 7px rgba(0, 0, 0, .5),
      inset 0 -1px 0 rgba(255, 255, 255, .12),
      0 4px 14px rgba(0, 0, 0, .28) !important;
    backdrop-filter: blur(18px) !important;
    transition: border-color .18s, box-shadow .18s !important;
  }
  #addressForm:focus-within {
    border-color: color-mix(in srgb, var(--mbx, #8B7CFF) 75%, #4F8CFF) !important;
    box-shadow:
      inset 0 2px 6px rgba(0, 0, 0, .45),
      0 0 0 3px color-mix(in srgb, var(--mbx, #8B7CFF) 24%, transparent),
      0 8px 22px rgba(0, 0, 0, .38) !important;
  }

  /* الأزرار الزجاجية ثلاثية الأبعاد */
  #navbar .ibtn, #mbxTopMicBtn, #mbxToolsBtn, #mbxTrBtn, #mbxSwitch {
    width: 34px !important; height: 34px !important; min-width: 34px !important;
    padding: 0 !important; border-radius: 11px !important;
    background: linear-gradient(180deg, rgba(255,255,255,.13), rgba(255,255,255,.04)) !important;
    border: 1px solid rgba(255, 255, 255, .15) !important;
    color: #E9ECFF !important;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, .28),
      inset 0 -2px 3px rgba(0, 0, 0, .35),
      0 4px 12px rgba(0, 0, 0, .3) !important;
    transition: transform .15s cubic-bezier(.2,.9,.3,1), box-shadow .15s, border-color .15s, background .15s !important;
  }
  #navbar .ibtn:hover, #mbxTopMicBtn:hover, #mbxToolsBtn:hover, #mbxTrBtn:hover, #mbxSwitch:hover {
    transform: translateY(-1.5px) scale(1.03);
    background: linear-gradient(180deg, rgba(255,255,255,.20), rgba(255,255,255,.07)) !important;
    border-color: rgba(160, 152, 255, .52) !important;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, .38),
      inset 0 -2px 3px rgba(0, 0, 0, .35),
      0 7px 16px rgba(0, 0, 0, .4) !important;
  }
  #navbar .ibtn:active, #mbxTopMicBtn:active, #mbxToolsBtn:active, #mbxTrBtn:active, #mbxSwitch:active {
    transform: translateY(1px) scale(.95);
    box-shadow: inset 0 2px 5px rgba(0, 0, 0, .48) !important;
  }
  #mbxTrBtn { cursor: pointer; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
  #mbxTrBtn svg { width: 17px; height: 17px; fill: none; stroke: #8BE9FD; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }

  /* زر الميكروفون في حالة التسجيل */
  #mbxTopMicBtn.rec {
    width: auto !important; padding: 0 10px !important;
    background: linear-gradient(180deg, #ff5f85, #d42b56) !important;
    border-color: rgba(255, 195, 210, .65) !important;
  }

  /* زر الذكاء الاصطناعي المدمج الأنيق (كرة زجاجية 3D مضيئة بدون نص طويل!) */
  #aiBtn.ai-pill {
    width: 34px !important; height: 34px !important; min-width: 34px !important;
    padding: 0 !important; border-radius: 11px !important;
    display: inline-flex !important; align-items: center !important; justify-content: center !important;
    background: linear-gradient(145deg, #9886FF 0%, #4F8CFF 55%, #2EE6D6 100%) !important;
    border: 1px solid rgba(255, 255, 255, .36) !important;
    color: #080A18 !important;
    box-shadow:
      inset 0 1.5px 1px rgba(255, 255, 255, .58),
      inset 0 -2px 4px rgba(10, 16, 48, .35),
      0 5px 16px rgba(96, 128, 255, .44) !important;
    transition: transform .15s cubic-bezier(.2,.9,.3,1), box-shadow .15s, filter .15s !important;
  }
  #aiBtn.ai-pill span { display: none !important; }
  #aiBtn.ai-pill svg { width: 18px !important; height: 18px !important; stroke: #070916 !important; stroke-width: 2 !important; }
  #aiBtn.ai-pill:hover {
    transform: translateY(-1.5px) scale(1.06);
    filter: brightness(1.08);
    box-shadow:
      inset 0 1.5px 1px rgba(255, 255, 255, .68),
      0 8px 22px rgba(79, 140, 255, .58) !important;
  }
  #aiBtn.ai-pill:active { transform: translateY(1px) scale(.95); }

  /* إخفاء شريط الأدوات المزدحم الأصلي بعد نقله إلى القائمة العائمة */
  #navbar .tools.mbx-collapsed { display: none !important; }

  /* زر مركز الأدوات (⊞) */
  #mbxToolsBtn {
    cursor: pointer; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  #mbxToolsBtn.open {
    border-color: #8B7CFF !important;
    background: linear-gradient(180deg, rgba(139,124,255,.35), rgba(79,140,255,.18)) !important;
  }
  #mbxToolsBtn svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }

  /* ===== 2. قائمة الأدوات العائمة ثلاثية الأبعاد (Liquid Glass 3D Hub) ===== */
  #mbxToolsBackdrop {
    position: fixed; inset: 0; z-index: 9990; background: transparent;
  }
  #mbxToolsPop {
    position: fixed; top: 86px; inset-inline-end: 14px; z-index: 9995;
    width: 318px; max-width: calc(100vw - 24px); padding: 14px;
    border-radius: 20px;
    background: radial-gradient(120% 90% at 50% 0%, rgba(139,124,255,.20) 0%, rgba(14,17,34,.95) 62%);
    border: 1px solid rgba(255, 255, 255, .18);
    box-shadow:
      0 26px 60px rgba(0, 0, 0, .68),
      inset 0 1.5px 0 rgba(255, 255, 255, .24),
      inset 0 -1px 0 rgba(0, 0, 0, .45);
    backdrop-filter: blur(28px) saturate(170%);
    color: #EEF0FF;
    animation: mbxPopIn .16s cubic-bezier(.2,.9,.3,1);
  }
  @keyframes mbxPopIn { from { opacity: 0; transform: translateY(-6px) scale(.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
  .mbx-th-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; padding: 0 4px; }
  .mbx-th-head b { font-size: 13.5px; font-weight: 700; color: #fff; }
  .mbx-th-head small { font-size: 11px; color: #9DA4C6; }
  .mbx-th-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .mbx-th-item {
    display: flex; align-items: center; gap: 9px; padding: 9px 10px; border-radius: 13px;
    border: 1px solid rgba(255, 255, 255, .11); cursor: pointer; text-align: start;
    background: linear-gradient(180deg, rgba(255,255,255,.09), rgba(255,255,255,.03));
    box-shadow: inset 0 1px 0 rgba(255,255,255,.16), 0 4px 10px rgba(0,0,0,.28);
    color: #E8ECFF; font: 600 12px/1.25 inherit;
    transition: transform .13s, border-color .13s, background .13s;
  }
  .mbx-th-item:hover {
    transform: translateY(-1.5px);
    border-color: rgba(139, 124, 255, .58);
    background: linear-gradient(180deg, rgba(139,124,255,.24), rgba(79,140,255,.11));
  }
  .mbx-th-item:active { transform: translateY(1px) scale(.97); }
  .mbx-th-item svg { width: 17px; height: 17px; flex: none; fill: none; stroke: #B8B2FF; stroke-width: 1.85; stroke-linecap: round; stroke-linejoin: round; }
  .mbx-th-item span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mbx-th-item.active {
    border-color: rgba(46, 230, 214, .65);
    background: linear-gradient(180deg, rgba(46,230,214,.22), rgba(79,140,255,.12));
  }
`;

function injectGlassScript(lbl) {
  return `(() => {
    const T = ${JSON.stringify(lbl)};
    if (!document.getElementById('mbxGlassCss')) {
      const s = document.createElement('style');
      s.id = 'mbxGlassCss';
      s.textContent = ${JSON.stringify(CSS)};
      document.head.append(s);
    }
    if (!document.getElementById('mbxWinCircles')) {
      const wc = document.createElement('div');
      wc.id = 'mbxWinCircles';
      wc.setAttribute('aria-hidden', 'true');
      wc.innerHTML = '<i class="c-min"></i><i class="c-max"></i><i class="c-cls"></i>';
      document.body.append(wc);
    }
    document.title = 'Kovano';

    const aiBtn = document.getElementById('aiBtn');
    if (aiBtn && !aiBtn.title) {
      const sp = aiBtn.querySelector('span');
      aiBtn.title = (sp && sp.textContent) ? sp.textContent : 'AI Assistant (Ctrl+I)';
    }

    const setupHub = () => {
      const tools = document.querySelector('#navbar .tools');
      const navbar = document.getElementById('navbar');
      if (!tools || !navbar || document.getElementById('mbxToolsBtn')) return;

      tools.classList.add('mbx-collapsed');

      const hubBtn = document.createElement('button');
      hubBtn.id = 'mbxToolsBtn';
      hubBtn.type = 'button';
      hubBtn.title = T.tools;
      hubBtn.setAttribute('aria-label', T.tools);
      hubBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>';

      const anchor = document.getElementById('mbxTopMicBtn') || document.getElementById('aiBtn') || document.getElementById('profileBtn');

      // زر ترجمة الصفحة الفوري الظاهر مباشرة على الشريط العلوي (🌐 — بنقرة واحدة!)
      if (!document.getElementById('mbxTrBtn')) {
        const trBtn = document.createElement('button');
        trBtn.id = 'mbxTrBtn';
        trBtn.type = 'button';
        trBtn.title = T.trPage + ' (Ctrl+Shift+Y)';
        trBtn.setAttribute('aria-label', T.trPage);
        trBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>';
        trBtn.onclick = () => { if (window.mbExtras && window.mbExtras.translatePage) window.mbExtras.translatePage(); };
        navbar.insertBefore(trBtn, anchor || null);
      }

      navbar.insertBefore(hubBtn, anchor || null);

      const backdrop = document.createElement('div');
      backdrop.id = 'mbxToolsBackdrop';
      backdrop.hidden = true;

      const pop = document.createElement('div');
      pop.id = 'mbxToolsPop';
      pop.hidden = true;
      document.body.append(backdrop, pop);

      const closeHub = () => {
        if (pop.hidden) return;
        pop.hidden = true;
        backdrop.hidden = true;
        hubBtn.classList.remove('open');
        if (window.browser && window.browser.setOverlay) window.browser.setOverlay(false);
      };

      const renderItems = () => {
        pop.innerHTML = '';
        const head = document.createElement('div');
        head.className = 'mbx-th-head';
        head.innerHTML = '<b>' + T.tools + '</b><small>' + T.toolsHint + '</small>';
        const grid = document.createElement('div');
        grid.className = 'mbx-th-grid';

        // أزرار سريعة داخل قائمة الأدوات (⊞): التنزيل التوربو، ترجمة الصفحة، الترجمة المزدوجة، ولقطة الشاشة
        const addQuick = (iconSvg, label, title, fn) => {
          const it = document.createElement('button');
          it.type = 'button';
          it.className = 'mbx-th-item';
          it.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + iconSvg + '</svg><span></span>';
          it.querySelector('span').textContent = label;
          it.title = title;
          it.onclick = () => { closeHub(); setTimeout(fn, 20); };
          grid.append(it);
        };
        addQuick('<path d="M12 3v11m0 0l-4-4m4 4l4-4"/><path d="M5 20h14"/>', '⚡ ' + T.turboDl, T.turboDl + ' (Ctrl+Shift+J)', () => {
          if (window.browser && window.browser.openUrl) window.browser.openUrl('https://downloads.mybrowser.invalid/');
        });
        addQuick('<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', '🌐 ' + T.trPage, T.trPage + ' (Ctrl+Shift+Y)', () => {
          if (window.mbExtras && window.mbExtras.translatePage) window.mbExtras.translatePage();
        });
        addQuick('<path d="M4 6h7M7.5 4v2M5 6c.5 3.5 3 6 6 7M10 6c-.5 3.5-3 6-6 7"/><path d="M14 18l3-8 3 8M15 15.5h4"/>', '📖 ' + T.trBi, T.trBi + ' (Ctrl+Shift+L)', () => {
          if (window.mbExtras && window.mbExtras.bilingualToggle) window.mbExtras.bilingualToggle();
        });
        addQuick('<path d="M4 7h3l2-2h6l2 2h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.2"/>', '📸 ' + T.shot, T.shot, () => {
          if (window.mbExtras && window.mbExtras.takeScreenshot) window.mbExtras.takeScreenshot();
        });

        const origBtns = [...tools.querySelectorAll('button')];
        for (const orig of origBtns) {
          if (orig.hidden) continue;
          const item = document.createElement('button');
          item.type = 'button';
          item.className = 'mbx-th-item' + (orig.classList.contains('active') || orig.classList.contains('on') ? ' active' : '');
          const svg = orig.querySelector('svg');
          const rawTitle = (orig.title || orig.getAttribute('aria-label') || orig.id || '').replace(/\\s*\\([^)]*\\)\\s*/g, '').trim();
          item.innerHTML = (svg ? svg.outerHTML : '') + '<span></span>';
          item.querySelector('span').textContent = rawTitle || orig.id;
          item.title = orig.title || rawTitle;
          item.onclick = () => {
            closeHub();
            setTimeout(() => { try { orig.click(); } catch {} }, 20);
          };
          grid.append(item);
        }
        pop.append(head, grid);
      };

      hubBtn.onclick = () => {
        if (!pop.hidden) { closeHub(); return; }
        renderItems();
        if (window.browser && window.browser.setOverlay) window.browser.setOverlay(true);
        backdrop.hidden = false;
        pop.hidden = false;
        hubBtn.classList.add('open');
      };

      backdrop.onclick = closeHub;
      window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeHub(); });
    };

    setupHub();
    setTimeout(setupHub, 350);
  })()`;
}

module.exports = (ctx) => {
  const lbl = () => L[(ctx.lang() || 'ar').slice(0, 2)] || L.en;
  ctx.hooks.windowReady.push((w) => {
    try {
      if (!w || !w.ui || w.ui.webContents.isDestroyed()) return;
      // ننتظر 90ms حتى تكون extras.js و voicechat.js قد أضافت أزرارها
      setTimeout(() => {
        try {
          if (w && w.ui && !w.ui.webContents.isDestroyed()) {
            w.ui.webContents.executeJavaScript(injectGlassScript(lbl())).catch(() => {});
          }
        } catch {}
      }, 90);
    } catch {}
  });
};
