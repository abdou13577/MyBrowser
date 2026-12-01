// إصلاح فيسبوك وإنستغرام للأداء الخفيف ومنع خطأ "Si è verificato un errore" عند العودة من الفيديوهات/الريلز إلى الرئيسية:
// 1) استثناء شبكة facebook.com من حجب الطلبات الشبكية لـ Ghostery (التي كانت تكسر طلبات React/GraphQL وتسبب خطأ الصفحة)
//    مع الاستمرار في إخفاء المنشورات الممولة (Sponsored / Sponsorizzato / ممول / Gesponsert) عبر سكربت خفيف جداً داخل DOM!
// 2) إضافة اللغة الإيطالية (Sponsorizzato) وإزالة أي تعديل ضار لـ img.src أثناء انتقال React بين Reels وHome
const { app } = require('electron');

const FAST_FACEBOOK_ADS = `(() => {
  if (window.__mbFBFast) return;
  window.__mbFBFast = true;
  window.__mbFB = true;
  const WORDS = new Set(['Sponsored', 'Sponsorizzato', 'ممول', 'مُموَّل', 'إعلان ممول', 'Gesponsert', 'Sponsorisé', 'Patrocinado', 'Sponsorlu']);
  const hide = (el) => { if (el && el.style.display !== 'none') el.style.display = 'none'; };

  const scan = () => {
    if (document.hidden) return;
    try {
      const links = document.querySelectorAll('a[href*="/ads/about"], a[href*="ads/preferences"]');
      for (let i = 0; i < links.length; i++) {
        const unit = links[i].closest('[data-pagelet^="FeedUnit"], div[role="article"]');
        if (unit) hide(unit);
      }
      const articles = document.querySelectorAll('[data-pagelet^="FeedUnit"], div[role="article"]');
      for (let i = 0; i < articles.length; i++) {
        const art = articles[i];
        if (art.style.display === 'none' || art.__mbChecked) continue;
        const spans = art.querySelectorAll('a[aria-label="Sponsored"], a[aria-label="Sponsorizzato"], a[aria-label="ممول"], a[aria-label="Gesponsert"], span');
        let isAd = false;
        for (let j = 0; j < spans.length && j < 45; j++) {
          const s = spans[j];
          if (s.children.length > 0) continue;
          const t = (s.textContent || '').trim();
          if (t.length >= 4 && t.length <= 18 && WORDS.has(t)) { isAd = true; break; }
        }
        if (isAd) hide(art);
        else art.__mbChecked = true;
      }
      const rail = document.querySelector('[data-pagelet="RightRail"]');
      if (rail) {
        rail.querySelectorAll('h3, span, [aria-label="Sponsored"], [aria-label="Sponsorizzato"], [aria-label="ممول"], [aria-label="Gesponsert"]').forEach(h => {
          const t = (h.textContent || h.getAttribute('aria-label') || '').trim();
          if (WORDS.has(t)) hide(h.closest('div[class]') && h.closest('div[class]').parentElement);
        });
      }
    } catch {}
  };

  const schedule = () => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(scan, { timeout: 1200 });
    else scan();
  };
  setInterval(schedule, 2200);
  setTimeout(schedule, 900);
})();`;

const FAST_INSTAGRAM_ADS = `(() => {
  if (window.__mbIGFast) return;
  window.__mbIGFast = true;
  window.__mbIG = true;
  const WORDS = new Set(['Sponsored', 'Sponsorizzato', 'ممول', 'مُموَّل', 'Gesponsert', 'Sponsorisé', 'Publicidad', 'Sponsorlu']);
  const scan = () => {
    if (document.hidden) return;
    const arts = document.querySelectorAll('article');
    for (let i = 0; i < arts.length; i++) {
      const a = arts[i];
      if (a.style.display === 'none' || a.__mbChecked) continue;
      const nodes = a.querySelectorAll('span, a');
      let isAd = false;
      for (let j = 0; j < nodes.length && j < 30; j++) {
        if (nodes[j].children.length > 0) continue;
        const t = (nodes[j].textContent || '').trim();
        if (t.length >= 4 && t.length <= 18 && WORDS.has(t)) { isAd = true; break; }
      }
      if (isAd) a.style.display = 'none';
      else a.__mbChecked = true;
    }
  };
  setInterval(() => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(scan, { timeout: 1200 });
    else scan();
  }, 2000);
})();`;

module.exports = (ctx) => {
  // 1) منع حاجب الشبكة (Ghostery) من كسر طلبات React/GraphQL الخاصة بفيسبوك
  // مهم جداً: نؤخر الحفظ إلى ما بعد جاهزية التطبيق وتحميل settings.json بالكامل حتى لا يُكتب فوق الحسابات المحفوظة!
  app.whenReady().then(() => {
    setTimeout(() => {
      try {
        if (!ctx.settings) return;
        if (!ctx.settings.siteModes || typeof ctx.settings.siteModes !== 'object') ctx.settings.siteModes = {};
        if (!ctx.settings.siteModes['facebook.com']) {
          ctx.settings.siteModes['facebook.com'] = 'off';
          ctx.saveSettings();
        }
      } catch {}
    }, 2500);
  });

  if (ctx && ctx.inj && ctx.inj.ADS_SCRIPT) {
    ctx.inj.ADS_SCRIPT.facebook = FAST_FACEBOOK_ADS;
    ctx.inj.ADS_SCRIPT.instagram = FAST_INSTAGRAM_ADS;
  }

  // 2) حقن سكربت إخفاء المنشورات الممولة الآمن مباشرة على فيسبوك (دون كسر أي طلب شبكي)
  app.on('web-contents-created', (_e, wc) => {
    wc.on('dom-ready', () => {
      try {
        if (wc.isDestroyed() || !ctx.settings.adblock) return;
        const u = wc.getURL() || '';
        if (/^https?:\/\/([^/]+\.)?facebook\.com\//i.test(u)) {
          wc.executeJavaScript(FAST_FACEBOOK_ADS).catch(() => {});
        }
      } catch {}
    });
  });

  ctx.logLine('fbfix: Facebook GraphQL network-safe mode + Sponsored DOM filter active');
};
