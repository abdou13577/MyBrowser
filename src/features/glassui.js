// واجهة 3D زجاجية فاخرة (Liquid Glass 3D Chrome) + تجميع الأدوات في قائمة عائمة أنيقة (⊞)
// - يحوّل الشريط العلوي والأزرار والتبويبات وشريط العنوان إلى تصميم زجاجي ثلاثي الأبعاد بحواف ضوئية وظلال عميقة
// - يصغّر زر المساعد الذكي (#aiBtn) إلى كرة زجاجية مضيئة 34×34 (✨) بدون نص طويل يزاحم الشريط
// - يجمع جميع أيقونات الأدوات الثانوية (11 أيقونة) داخل قائمة 3D زجاجية عائمة بضغطة زر واحدة (#mbxToolsBtn)
const L = {
  ar: { tools: 'أدوات المتصفح', toolsHint: 'جميع المزايا في مكان واحد', turboDl: 'التنزيل التوربو', trPage: 'ترجمة الصفحة', trBi: 'ترجمة مزدوجة', shot: 'لقطة شاشة', print: 'طباعة (Ctrl+P)', pdf: 'حفظ كـ PDF', savePg: 'حفظ الصفحة', qr: 'رمز QR للهاتف', drop: 'Kovano Drop', aiSum: 'ملخّص ذكي', darkSite: 'وضع ليلي للموقع', ocr: 'نسخ نص من صورة', cleanSite: 'تنظيف الموقع', trTitle: 'الترجمة الفورية', trTo: 'ترجم إلى:', trFull: 'ترجمة الصفحة بالكامل', trRevert: 'إظهار النص الأصلي', trSel: 'ترجمة النص المحدد', trNoSel: 'حدّد أي نص في الصفحة أولاً ثم اضغط هنا', trAutoSite: 'ترجمة هذا الموقع تلقائياً', trAutoAll: 'ترجمة جميع الصفحات تلقائياً' },
  en: { tools: 'Browser Tools', toolsHint: 'All features in one place', turboDl: 'Turbo Downloads', trPage: 'Translate Page', trBi: 'Bilingual Reading', shot: 'Screenshot', print: 'Print (Ctrl+P)', pdf: 'Save as PDF', savePg: 'Save Page', qr: 'QR Code', drop: 'Kovano Drop', aiSum: 'AI Summary', darkSite: 'Site Dark Mode', ocr: 'Copy Image Text', cleanSite: 'Clean Site Data', trTitle: 'Instant Translate', trTo: 'Translate to:', trFull: 'Translate Full Page', trRevert: 'Show Original Text', trSel: 'Translate Selection', trNoSel: 'Highlight any text on the page first', trAutoSite: 'Always translate this site', trAutoAll: 'Auto-translate all pages' },
  de: { tools: 'Browser-Werkzeuge', toolsHint: 'Alle Funktionen an einem Ort', turboDl: 'Turbo-Downloads', trPage: 'Seite übersetzen', trBi: 'Zweisprachig lesen', shot: 'Screenshot', print: 'Drucken (Ctrl+P)', pdf: 'Als PDF speichern', savePg: 'Seite speichern', qr: 'QR-Code', drop: 'Kovano Drop', aiSum: 'KI-Zusammenfassung', darkSite: 'Smart Dark Mode', ocr: 'Text aus Bild (OCR)', cleanSite: 'Seite bereinigen', trTitle: 'Sofort-Übersetzer', trTo: 'Übersetzen in:', trFull: 'Ganze Seite übersetzen', trRevert: 'Originaltext anzeigen', trSel: 'Auswahl übersetzen', trNoSel: 'Markiere zuerst Text auf der Seite', trAutoSite: 'Diese Website immer übersetzen', trAutoAll: 'Alle Seiten automatisch übersetzen' },
  fr: { tools: 'Outils du navigateur', toolsHint: 'Toutes les fonctions réunies', turboDl: 'Téléchargements Turbo', trPage: 'Traduire la page', trBi: 'Lecture bilingue', shot: 'Capture d\'écran', print: 'Imprimer', pdf: 'Enregistrer PDF', savePg: 'Enregistrer page', qr: 'Code QR', drop: 'Kovano Drop', aiSum: 'Résumé IA', darkSite: 'Mode sombre site', ocr: 'Texte d\'image (OCR)', cleanSite: 'Nettoyer le site', trTitle: 'Traduction instantanée', trTo: 'Traduire en :', trFull: 'Traduire toute la page', trRevert: 'Afficher l\'original', trSel: 'Traduire la sélection', trNoSel: 'Sélectionnez d\'abord un texte', trAutoSite: 'Toujours traduire ce site', trAutoAll: 'Traduire toutes les pages automatiquement' },
  es: { tools: 'Herramientas', toolsHint: 'Todas las funciones en un lugar', turboDl: 'Descargas Turbo', trPage: 'Traducir página', trBi: 'Lectura bilingüe', shot: 'Captura', print: 'Imprimir', pdf: 'Guardar PDF', savePg: 'Guardar página', qr: 'Código QR', drop: 'Kovano Drop', aiSum: 'Resumen IA', darkSite: 'Modo oscuro sitio', ocr: 'Texto de imagen', cleanSite: 'Limpiar sitio', trTitle: 'Traductor instantáneo', trTo: 'Traducir a:', trFull: 'Traducir página completa', trRevert: 'Mostrar original', trSel: 'Traducir selección', trNoSel: 'Selecciona texto en la página primero', trAutoSite: 'Traducir siempre este sitio', trAutoAll: 'Traducir todas las páginas automáticamente' },
  it: { tools: 'Strumenti browser', toolsHint: 'Tutte le funzioni in un posto', turboDl: 'Download Turbo', trPage: 'Traduci pagina', trBi: 'Lettura bilingue', shot: 'Screenshot', print: 'Stampa', pdf: 'Salva PDF', savePg: 'Salva pagina', qr: 'Codice QR', drop: 'Kovano Drop', aiSum: 'Riassunto IA', darkSite: 'Modalità scura sito', ocr: 'Testo da immagine', cleanSite: 'Pulisci sito', trTitle: 'Traduzione istantanea', trTo: 'Traduci in:', trFull: 'Traduci tutta la pagina', trRevert: 'Mostra originale', trSel: 'Traduci selezione', trNoSel: 'Seleziona prima del testo nella pagina', trAutoSite: 'Traduci sempre questo sito', trAutoAll: 'Traduci tutte le pagine automaticamente' },
  tr: { tools: 'Tarayıcı Araçları', toolsHint: 'Tüm özellikler tek yerde', turboDl: 'Turbo İndirmeler', trPage: 'Sayfayı çevir', trBi: 'Çift dilli okuma', shot: 'Ekran görüntüsü', print: 'Yazdır', pdf: 'PDF Kaydet', savePg: 'Sayfayı kaydet', qr: 'QR Kodu', drop: 'Kovano Drop', aiSum: 'YZ Özeti', darkSite: 'Site Karanlık Mod', ocr: 'Görselden Metin', cleanSite: 'Siteyi Temizle', trTitle: 'Anlık Çeviri', trTo: 'Hedef dil:', trFull: 'Tüm sayfayı çevir', trRevert: 'Orijinali göster', trSel: 'Seçimi çevir', trNoSel: 'Önce sayfada metin seçin', trAutoSite: 'Bu siteyi her zaman çevir', trAutoAll: 'Tüm sayfaları otomatik çevir' }
};

const TR_LANGS = [
  ['ar', 'العربية (Arabic)'], ['en', 'English'], ['de', 'Deutsch (German)'], ['fr', 'Français (French)'],
  ['it', 'Italiano (Italian)'], ['es', 'Español (Spanish)'], ['tr', 'Türkçe (Turkish)'], ['ru', 'Русский (Russian)'],
  ['pt', 'Português'], ['nl', 'Nederlands'], ['pl', 'Polski'], ['zh-CN', '中文 (Chinese)'],
  ['ja', '日本語 (Japanese)'], ['ko', '한국어 (Korean)'], ['hi', 'हिन्दी (Hindi)']
];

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
    width: 332px; max-width: calc(100vw - 24px); max-height: calc(100vh - 108px); overflow-y: auto; padding: 14px;
    border-radius: 20px;
    background: radial-gradient(120% 85% at 50% 0%, rgba(139,124,255,.22) 0%, rgba(14,17,34,0) 62%), #0E1122;
    border: 1px solid rgba(255, 255, 255, .20);
    box-shadow:
      0 26px 60px rgba(0, 0, 0, .78),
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

  /* ===== 3. قائمة الترجمة الفورية 3D الزجاجية (#mbxTrPop) ===== */
  #mbxTrPop {
    position: fixed; top: 86px; inset-inline-end: 54px; z-index: 9996;
    width: 316px; max-width: calc(100vw - 24px); padding: 15px; border-radius: 20px;
    background: radial-gradient(120% 85% at 50% 0%, rgba(46,230,214,.22) 0%, rgba(14,17,34,0) 62%), #0E1122;
    border: 1px solid rgba(255, 255, 255, .20);
    box-shadow: 0 26px 60px rgba(0,0,0,.78), inset 0 1.5px 0 rgba(255,255,255,.24);
    backdrop-filter: blur(28px) saturate(170%); color: #EEF0FF;
    animation: mbxPopIn .16s cubic-bezier(.2,.9,.3,1);
    display: flex; flex-direction: column; gap: 10px;
  }
  #mbxTrPop[hidden] { display: none !important; }
  .mbx-tr-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12.5px; color: #C2C8E6; }
  #mbxTrLang {
    flex: 1; height: 34px; border-radius: 10px; border: 1px solid rgba(255,255,255,.18);
    background: rgba(18,22,46,.95); color: #fff; padding: 0 10px; font: 600 12.5px/1 inherit; outline: none; cursor: pointer;
  }
  #mbxTrLang:focus { border-color: #2EE6D6; }
  .mbx-tr-pri {
    width: 100%; height: 36px; border-radius: 11px; border: 1px solid rgba(255,255,255,.32); cursor: pointer;
    background: linear-gradient(135deg, #8B7CFF, #4F8CFF 58%, #2EE6D6); color: #070916; font: 800 13px/1 inherit;
    box-shadow: 0 6px 18px rgba(79,140,255,.38); transition: transform .12s, filter .15s;
  }
  .mbx-tr-pri:hover { filter: brightness(1.08); transform: translateY(-1px); }
  .mbx-tr-duo { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
  .mbx-tr-sec {
    height: 33px; border-radius: 10px; border: 1px solid rgba(255,255,255,.14); cursor: pointer;
    background: rgba(255,255,255,.07); color: #EEF0FF; font: 600 11.5px/1 inherit;
    transition: border-color .14s, background .14s;
  }
  .mbx-tr-sec:hover { border-color: #8B7CFF; background: rgba(139,124,255,.22); }
  .mbx-tr-chk { display: flex; align-items: center; gap: 8px; font-size: 12px; color: #D4DAFA; cursor: pointer; padding: 3px 2px; }
  .mbx-tr-chk input { width: 15px; height: 15px; accent-color: #2EE6D6; cursor: pointer; }
  #mbxTrOut {
    padding: 9px 11px; border-radius: 11px; background: rgba(255,255,255,.06); border: 1px solid rgba(46,230,214,.36);
    font-size: 12.5px; line-height: 1.5; color: #F2F4FF; max-height: 120px; overflow-y: auto; user-select: text;
  }
`;

function injectGlassScript(lbl) {
  return `(() => {
    const T = ${JSON.stringify(lbl)};
    const LANGS = ${JSON.stringify(TR_LANGS)};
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

      const backdrop = document.createElement('div');
      backdrop.id = 'mbxToolsBackdrop';
      backdrop.hidden = true;

      const pop = document.createElement('div');
      pop.id = 'mbxToolsPop';
      pop.hidden = true;

      const trPop = document.createElement('div');
      trPop.id = 'mbxTrPop';
      trPop.hidden = true;
      document.body.append(backdrop, pop, trPop);

      const closeAllPops = () => {
        if (pop.hidden && trPop.hidden) return;
        pop.hidden = true;
        trPop.hidden = true;
        backdrop.hidden = true;
        hubBtn.classList.remove('open');
        const tb = document.getElementById('mbxTrBtn');
        if (tb) tb.classList.remove('open');
        if (window.browser && window.browser.setOverlay) window.browser.setOverlay(false);
      };
      const closeHub = closeAllPops;

      async function openTrPop() {
        if (!trPop.hidden) { closeAllPops(); return; }
        pop.hidden = true; hubBtn.classList.remove('open');
        const B = window.mbExtras || {};
        const st = B.translateState ? await B.translateState() : { lang: 'ar', host: '', isTranslated: false, autoSite: false, autoAll: false };

        trPop.innerHTML = '';
        const head = document.createElement('div');
        head.className = 'mbx-th-head';
        head.innerHTML = '<b>🌐 ' + T.trTitle + '</b><small>' + (st.host || '') + '</small>';

        const row = document.createElement('div');
        row.className = 'mbx-tr-row';
        const lbl = document.createElement('span'); lbl.textContent = T.trTo;
        const sel = document.createElement('select'); sel.id = 'mbxTrLang';
        for (const [code, name] of LANGS) {
          const opt = document.createElement('option'); opt.value = code; opt.textContent = name;
          if (code === st.lang) opt.selected = true;
          sel.append(opt);
        }
        row.append(lbl, sel);

        const pri = document.createElement('button');
        pri.type = 'button'; pri.className = 'mbx-tr-pri';
        pri.textContent = st.isTranslated ? ('↩ ' + T.trRevert) : ('🌐 ' + T.trFull);

        const duo = document.createElement('div'); duo.className = 'mbx-tr-duo';
        const biBtn = document.createElement('button'); biBtn.type = 'button'; biBtn.className = 'mbx-tr-sec'; biBtn.textContent = '📖 ' + T.trBi;
        const selBtn = document.createElement('button'); selBtn.type = 'button'; selBtn.className = 'mbx-tr-sec'; selBtn.textContent = '📝 ' + T.trSel;
        duo.append(biBtn, selBtn);

        const gTrBtn = document.createElement('button');
        gTrBtn.type = 'button'; gTrBtn.className = 'mbx-tr-sec';
        gTrBtn.style.width = '100%';
        gTrBtn.textContent = 'G Google Translate';
        gTrBtn.onclick = async () => {
          const curUrl = B.currentUrl ? await B.currentUrl() : '';
          closeAllPops();
          if (window.browser && window.browser.openUrl) {
            const target = encodeURIComponent(sel.value || 'ar');
            const dest = /^https?:\/\//i.test(curUrl)
              ? ('https://translate.google.com/translate?sl=auto&tl=' + target + '&u=' + encodeURIComponent(curUrl))
              : ('https://translate.google.com/?sl=auto&tl=' + target);
            window.browser.openUrl(dest);
          }
        };

        const outBox = document.createElement('div'); outBox.id = 'mbxTrOut'; outBox.hidden = true;

        const chkSite = document.createElement('label'); chkSite.className = 'mbx-tr-chk';
        const c1 = document.createElement('input'); c1.type = 'checkbox'; c1.checked = !!st.autoSite;
        const s1 = document.createElement('span'); s1.textContent = T.trAutoSite + (st.host ? ' (' + st.host + ')' : '');
        chkSite.append(c1, s1);
        if (!st.host) chkSite.style.display = 'none';

        const chkAll = document.createElement('label'); chkAll.className = 'mbx-tr-chk';
        const c2 = document.createElement('input'); c2.type = 'checkbox'; c2.checked = !!st.autoAll;
        const s2 = document.createElement('span'); s2.textContent = T.trAutoAll;
        chkAll.append(c2, s2);

        sel.onchange = async () => {
          if (B.translateSetOpts) await B.translateSetOpts({ lang: sel.value });
          if (st.isTranslated && B.translatePage) { closeAllPops(); B.translatePage({ lang: sel.value, force: true }); }
        };
        pri.onclick = async () => {
          if (B.translateSetOpts) await B.translateSetOpts({ lang: sel.value });
          closeAllPops();
          if (B.translatePage) B.translatePage({ lang: sel.value, force: false });
        };
        biBtn.onclick = async () => {
          if (B.translateSetOpts) await B.translateSetOpts({ lang: sel.value });
          closeAllPops();
          if (B.bilingualToggle) B.bilingualToggle();
        };
        selBtn.onclick = async () => {
          if (B.translateSetOpts) await B.translateSetOpts({ lang: sel.value });
          outBox.hidden = false; outBox.textContent = '⏳ …';
          const r = B.translateSelection ? await B.translateSelection(sel.value) : null;
          outBox.textContent = (r && r.ok && r.translated) ? r.translated : T.trNoSel;
        };
        c1.onchange = async () => {
          if (B.translateSetOpts) await B.translateSetOpts({ autoSite: c1.checked, lang: sel.value });
          if (c1.checked && !st.isTranslated && B.translatePage) B.translatePage({ lang: sel.value, force: true });
        };
        c2.onchange = async () => {
          if (B.translateSetOpts) await B.translateSetOpts({ autoAll: c2.checked, lang: sel.value });
          if (c2.checked && !st.isTranslated && B.translatePage) B.translatePage({ lang: sel.value, force: true });
        };

        trPop.append(head, row, pri, duo, gTrBtn, outBox, chkSite, chkAll);
        if (window.browser && window.browser.setOverlay) window.browser.setOverlay(true);
        backdrop.hidden = false;
        trPop.hidden = false;
        const tb = document.getElementById('mbxTrBtn');
        if (tb) tb.classList.add('open');
      }

      // زر ترجمة الصفحة الفوري الظاهر مباشرة على الشريط العلوي (🌐 — يفتح قائمة اختيار اللغة والترجمة التلقائية!)
      if (!document.getElementById('mbxTrBtn')) {
        const trBtn = document.createElement('button');
        trBtn.id = 'mbxTrBtn';
        trBtn.type = 'button';
        trBtn.title = T.trTitle + ' (Ctrl+Shift+Y)';
        trBtn.setAttribute('aria-label', T.trTitle);
        trBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>';
        trBtn.onclick = openTrPop;
        navbar.insertBefore(trBtn, anchor || null);
      }

      navbar.insertBefore(hubBtn, anchor || null);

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
        addQuick('<path d="M6 9V4h12v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M6 15h12v5H6z"/>', '🖨️ ' + T.print, T.print, () => {
          if (window.mbExtras && window.mbExtras.printPage) window.mbExtras.printPage();
        });
        addQuick('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 14h6M9 17h4"/>', '📄 ' + T.pdf, T.pdf, () => {
          if (window.mbExtras && window.mbExtras.savePdf) window.mbExtras.savePdf();
        });
        addQuick('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM19 19h2v2h-2zM14 19h3"/>', '📱 ' + T.qr, T.qr, () => {
          if (window.mbExtras && window.mbExtras.showQr) window.mbExtras.showQr();
        });
        addQuick('<path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z"/>', '⚡ ' + T.drop, T.drop + ' (Wi-Fi Phone ↔ PC)', () => {
          if (window.mbExtras && window.mbExtras.dropOpen) window.mbExtras.dropOpen();
        });
        addQuick('<path d="M12 3a6 6 0 0 1 6 6c0 2.5-1.5 4.2-2.5 5.5-.5.7-.5 1.5-.5 2.5H9c0-1 0-1.8-.5-2.5C7.5 13.2 6 11.5 6 9a6 6 0 0 1 6-6z"/><path d="M9.5 21h5"/>', '🧠 ' + T.aiSum, T.aiSum, () => {
          if (window.mbExtras && window.mbExtras.ytSummary) window.mbExtras.ytSummary();
        });
        addQuick('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>', '🌙 ' + T.darkSite, T.darkSite + ' (Alt+Shift+D)', () => {
          if (window.mbExtras && window.mbExtras.smartDarkToggle) window.mbExtras.smartDarkToggle();
        });
        addQuick('<path d="M4 7V4h3M17 4h3v3M20 17v3h-3M7 20H4v-3"/><circle cx="12" cy="12" r="3"/>', '👁️ ' + T.ocr, T.ocr + ' (Ctrl+Shift+O)', () => {
          if (window.mbExtras && window.mbExtras.snapOcr) window.mbExtras.snapOcr();
        });
        addQuick('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>', '🧹 ' + T.cleanSite, T.cleanSite, () => {
          if (window.mbExtras && window.mbExtras.siteClean) window.mbExtras.siteClean();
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
