// وضع التوافق التلقائي مع متجر Microsoft Store (MSIX / AppX)
// - عند تشغيل التطبيق كحزمة Microsoft Store (process.windowsStore === true) يُخفي تلقائياً أدوات تنزيل فيديوهات YouTube التزاماً بسياسة حقوق الملكية للمتجر
// - يُبقي جميع المزايا الأخرى شغالة 100% (مانع الإعلانات، مُسرّع التنزيل التوربو للملفات، المساعد الذكي، الخلفيات، التصفح الخفي، إلخ)
module.exports = (ctx) => {
  const isStore = !!(process.windowsStore || process.env.KOVANO_STORE === '1');
  if (!isStore) return;

  ctx.hooks.windowReady.push((w) => {
    try {
      if (!w || !w.ui || w.ui.webContents.isDestroyed()) return;
      w.ui.webContents.executeJavaScript(`(() => {
        if (!document.getElementById('kovanoStoreCss')) {
          const s = document.createElement('style');
          s.id = 'kovanoStoreCss';
          s.textContent = '#videoPanel .row-btns, #dlVideo, #dlAudio, [data-dl-kind] { display: none !important; }';
          document.head.append(s);
        }
      })()`).catch(() => {});
    } catch {}
  });
};
