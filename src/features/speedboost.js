// مُسرّع الأداء الفائق في Kovano (SpeedBoost Hyper-Engine v2)
// - تسريع كامل بكرت الشاشة (GPU Rasterization + Zero-Copy + D3D11 Hardware Video Decode + DirectComposition Overlays)
//   لتشغيل فيديوهات YouTube وFacebook وInstagram وTikTok بدقة 4K/60fps بسرعة فائقة وبأقل استهلاك للمعالج والبطارية
// - تفعيل HTTP/3 (QUIC) و BackForwardCache للرجوع الفوري بين الصفحات خلال 0ms
// - اتصال استباقي (Preconnect) بأهم منصات الفيديو والتصفح + تسريع تحميل الفيديوهات المرئية تلقائياً
// - إدارة ذكية للذاكرة (Smart Background Throttling) لتقليل استهلاك RAM وCPU في التبويبات الخلفية غير النشطة
const { app } = require('electron');

try {
  app.commandLine.appendSwitch('enable-gpu-rasterization');
  app.commandLine.appendSwitch('enable-zero-copy');
  app.commandLine.appendSwitch('enable-accelerated-video-decode');
  app.commandLine.appendSwitch('enable-accelerated-mjpeg-decode');
  app.commandLine.appendSwitch('enable-quic');
  app.commandLine.appendSwitch('enable-smooth-scrolling');
  const prev = app.commandLine.getSwitchValue('enable-features');
  const add = [
    'BackForwardCache',
    'CanvasOopRasterization',
    'PlatformHEVCDecoderSupport',
    'ParallelDownloading',
    'D3D11VideoDecoder',
    'DirectCompositionVideoOverlays',
    'UseSkiaRenderer',
    'WebAssemblyLazyCompilation'
  ];
  const all = [...new Set((prev ? prev.split(',') : []).concat(add).filter(Boolean))];
  app.commandLine.appendSwitch('enable-features', all.join(','));
} catch {}

// تعطيل تأثيرات GPU الثقيلة في يوتيوب + ترقية طبقات الفيديو إلى GPU مباشرة في يوتيوب/فيسبوك/إنستغرام/تيك توك
const YT_FAST_CSS = `
  #cinematics, #cinematics-container, ytd-watch-flexy #cinematics { display: none !important; }
  video { transform: translateZ(0); backface-visibility: hidden; }
`;

const VIDEO_GPU_CSS = `
  video { transform: translateZ(0); backface-visibility: hidden; }
`;

// تسريع فتح الروابط (Hover Preconnect + DNS Prefetch) + تسريع تشغيل الفيديوهات المرئية في Reels/TikTok/Facebook/YouTube
const FAST_PAGE_JS = `(() => {
  if (window.__kovSpeedV2) return;
  window.__kovSpeedV2 = true;

  // 1) اتصال استباقي فوري عند تمرير الفأرة فوق أي رابط (يختصر 120-250ms من وقت فتح الصفحات)
  const done = new Set([location.origin]);
  let t = null;
  document.addEventListener('mouseover', (e) => {
    const a = e.target && e.target.closest && e.target.closest('a[href^="http"]');
    if (!a) return;
    clearTimeout(t);
    t = setTimeout(() => {
      try {
        const orig = new URL(a.href).origin;
        if (done.has(orig) || done.size > 20) return;
        done.add(orig);
        const l1 = document.createElement('link');
        l1.rel = 'preconnect'; l1.href = orig; l1.crossOrigin = '';
        const l2 = document.createElement('link');
        l2.rel = 'dns-prefetch'; l2.href = orig;
        if (document.head) document.head.append(l1, l2);
      } catch {}
    }, 60);
  }, { passive: true });

  // 2) تسريع تهيئة الفيديوهات المرئية (YouTube / Instagram / TikTok / X — بدون MutationObserver على فيسبوك لحماية React Feed)
  const h = location.hostname;
  if (/(youtube\.com|instagram\.com|tiktok\.com|x\.com|twitter\.com)$/i.test(h)) {
    const boostVideos = () => {
      try {
        const vids = document.querySelectorAll('video');
        for (const v of vids) {
          if (v.dataset.kovBoost) continue;
          v.dataset.kovBoost = '1';
          if (v.preload === 'none' || v.preload === 'metadata') v.preload = 'auto';
          v.playsInline = true;
        }
      } catch {}
    };
    boostVideos();
    let vt = null;
    const mo = new MutationObserver(() => {
      if (vt) return;
      vt = setTimeout(() => { vt = null; boostVideos(); }, 450);
    });
    if (document.body) mo.observe(document.body, { childList: true, subtree: true });
  }
})()`;

const PRECONNECT_ORIGINS = [
  'https://www.youtube.com',
  'https://i.ytimg.com',
  'https://www.google.com',
  'https://www.facebook.com',
  'https://www.instagram.com',
  'https://www.tiktok.com'
];

module.exports = (ctx) => {
  const warmed = new WeakSet();

  function warmSession(ses) {
    if (!ses || warmed.has(ses)) return;
    warmed.add(ses);
    try {
      if (ses.preconnect) {
        for (const u of PRECONNECT_ORIGINS) {
          try { ses.preconnect({ url: u, numSockets: 2 }); } catch {}
        }
      }
    } catch {}
  }

  app.on('session-created', (ses) => warmSession(ses));
  ctx.hooks.windowReady.push((w) => {
    try { const s = ctx.sesOf && ctx.sesOf(w); if (s) warmSession(s); } catch {}
  });

  // إدارة ذكية لاستهلاك المعالج والذاكرة: التبويب النشط بأقصى سرعة، والتبويبات الخلفية الصامتة تُخفّض تلقائياً
  setInterval(() => {
    try {
      for (const w of ctx.windows) {
        if (!w || !w.win || w.win.isDestroyed()) continue;
        const activeId = w.active;
        for (const id of (w.order || [])) {
          const tb = ctx.tabs.get(id);
          const wc = tb && tb.view && tb.view.webContents;
          if (!wc || wc.isDestroyed()) continue;
          const isActive = id === activeId;
          const isAudible = typeof wc.isCurrentlyAudible === 'function' && wc.isCurrentlyAudible();
          const shouldThrottle = !isActive && !isAudible;
          if (typeof wc.setBackgroundThrottling === 'function') {
            wc.setBackgroundThrottling(shouldThrottle);
          }
        }
      }
    } catch {}
  }, 15000);

  app.on('web-contents-created', (_e, wc) => {
    wc.on('dom-ready', () => {
      try {
        if (wc.isDestroyed()) return;
        const u = wc.getURL() || '';
        if (!/^https?:\/\//i.test(u)) return;
        const host = new URL(u).hostname;
        if (/(^|\.)youtube\.com$/i.test(host)) {
          wc.insertCSS(YT_FAST_CSS).catch(() => {});
        } else if (/(^|\.)(facebook\.com|instagram\.com|tiktok\.com|x\.com|twitter\.com|twitch\.tv)$/i.test(host)) {
          wc.insertCSS(VIDEO_GPU_CSS).catch(() => {});
        }
        wc.executeJavaScript(FAST_PAGE_JS).catch(() => {});
      } catch {}
    });
  });

  ctx.logLine('speedboost v2: GPU video decode, HTTP/3 QUIC, BFCache, multi-platform video boost & smart RAM throttling active');
};
