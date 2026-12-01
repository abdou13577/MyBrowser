// أيقونة المتصفح: تُرسم من ملف SVG (نص) داخل البرنامج، فيمكن تغييرها بتحديث تلقائي عادي
// - أيقونة النوافذ وشريط المهام: تُضبط عند كل تشغيل
// - أيقونة الاختصارات (سطح المكتب وقائمة ابدأ): نكتب icon.ico بجانب البرنامج ونحدّث ذاكرة الأيقونات في ويندوز
const { app, BrowserWindow, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const cp = require('child_process');

const SVG_FILE = path.join(__dirname, '..', 'assets', 'icon.svg');

async function render(svg, size) {
  const w = new BrowserWindow({ width: size, height: size, show: false, transparent: true, frame: false, webPreferences: { offscreen: true } });
  try {
    await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`<html><body style="margin:0;background:transparent;overflow:hidden">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`));
    await new Promise(r => setTimeout(r, 300));
    return (await w.capturePage()).resize({ width: size, height: size, quality: 'best' });
  } finally { w.destroy(); }
}
// ملف ICO يحتوي صور PNG بعدة مقاسات
function toIco(pngs) {
  const head = Buffer.alloc(6); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(pngs.length, 4);
  let offset = 6 + 16 * pngs.length;
  const dir = [], data = [];
  for (const { size, png } of pngs) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0); e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(png.length, 8); e.writeUInt32LE(offset, 12);
    offset += png.length; dir.push(e); data.push(png);
  }
  return Buffer.concat([head, ...dir, ...data]);
}

module.exports = (ctx) => {
  try { require('./darkfix')(ctx); } catch (e) { ctx.logLine('darkfix failed', e); }
  try { require('./speedboost')(ctx); } catch (e) { ctx.logLine('speedboost failed', e); }
  try { require('./fbfix')(ctx); } catch (e) { ctx.logLine('fbfix failed', e); }
  try { require('./guestfix')(ctx); } catch (e) { ctx.logLine('guestfix failed', e); }
  try { require('./pipfix')(ctx); } catch (e) { ctx.logLine('pipfix failed', e); }
  try { require('./apps')(ctx); } catch (e) { ctx.logLine('apps failed', e); }
  try { require('./chooser')(ctx); } catch (e) { ctx.logLine('chooser failed', e); }
  try { require('./extras')(ctx); } catch (e) { ctx.logLine('extras failed', e); }
  try { require('./find')(ctx); } catch (e) { ctx.logLine('find failed', e); }
  try { require('./recent')(ctx); } catch (e) { ctx.logLine('recent failed', e); }
  try { require('./history')(ctx); } catch (e) { ctx.logLine('history failed', e); }
  try { require('./downloads')(ctx); } catch (e) { ctx.logLine('downloads failed', e); }
  try { require('./backup')(ctx); } catch (e) { ctx.logLine('backup failed', e); }
  try { require('./translate')(ctx); } catch (e) { ctx.logLine('translate failed', e); }
  try { require('./fblogin')(ctx); } catch (e) { ctx.logLine('fblogin failed', e); }
  try { require('./glogin')(ctx); } catch (e) { ctx.logLine('glogin failed', e); }
  try { require('./googleoauth')(ctx); } catch (e) { ctx.logLine('googleoauth failed', e); }
  try { require('./onboarding')(ctx); } catch (e) { ctx.logLine('onboarding failed', e); }
  try { require('./cleanlink')(ctx); } catch (e) { ctx.logLine('cleanlink failed', e); }
  try { require('./bosskey')(ctx); } catch (e) { ctx.logLine('bosskey failed', e); }
  try { require('./splitview')(ctx); } catch (e) { ctx.logLine('splitview failed', e); }
  try { require('./workspaces')(ctx); } catch (e) { ctx.logLine('workspaces failed', e); }
  try { require('./snapshots')(ctx); } catch (e) { ctx.logLine('snapshots failed', e); }
  try { require('./priceradar')(ctx); } catch (e) { ctx.logLine('priceradar failed', e); }
  try { require('./perfguard')(ctx); } catch (e) { ctx.logLine('perfguard failed', e); }
  try { require('./cookiekiller')(ctx); } catch (e) { ctx.logLine('cookiekiller failed', e); }
  try { require('./smartselect')(ctx); } catch (e) { ctx.logLine('smartselect failed', e); }
  try { require('./cmdpalette')(ctx); } catch (e) { ctx.logLine('cmdpalette failed', e); }
  try { require('./clipvault')(ctx); } catch (e) { ctx.logLine('clipvault failed', e); }
  try { require('./focusguard')(ctx); } catch (e) { ctx.logLine('focusguard failed', e); }
  try { require('./freellm')(ctx); } catch (e) { ctx.logLine('freellm failed', e); }
  try { require('./voicechat')(ctx); } catch (e) { ctx.logLine('voicechat failed', e); }
  try { require('./omnibox')(ctx); } catch (e) { ctx.logLine('omnibox failed', e); }
  try { require('./webshare')(ctx); } catch (e) { ctx.logLine('webshare failed', e); }
  try { require('./bilingual')(ctx); } catch (e) { ctx.logLine('bilingual failed', e); }
  try { require('./formrescue')(ctx); } catch (e) { ctx.logLine('formrescue failed', e); }
  try { require('./snapocr')(ctx); } catch (e) { ctx.logLine('snapocr failed', e); }
  try { require('./tableexport')(ctx); } catch (e) { ctx.logLine('tableexport failed', e); }
  try { require('./pagewatch')(ctx); } catch (e) { ctx.logLine('pagewatch failed', e); }
  try { require('./glassui')(ctx); } catch (e) { ctx.logLine('glassui failed', e); }
  try { require('./shotfx')(ctx); } catch (e) { ctx.logLine('shotfx failed', e); }
  try { require('./essentials')(ctx); } catch (e) { ctx.logLine('essentials failed', e); }
  try { require('./kovanodrop')(ctx); } catch (e) { ctx.logLine('kovanodrop failed', e); }
  try { require('./videopro')(ctx); } catch (e) { ctx.logLine('videopro failed', e); }
  try { require('./smartdark')(ctx); } catch (e) { ctx.logLine('smartdark failed', e); }
  try { require('./siteclean')(ctx); } catch (e) { ctx.logLine('siteclean failed', e); }
  try { require('./ytsummary')(ctx); } catch (e) { ctx.logLine('ytsummary failed', e); }
  try { require('./storemode')(ctx); } catch (e) { ctx.logLine('storemode failed', e); }
  let icon = null, icoReady = '';
  const icoPath = path.join(path.dirname(process.execPath), 'icon.ico');
  const apply = (w) => {
    try {
      if (!w.win || w.win.isDestroyed()) return;
      if (icon) w.win.setIcon(icon);
      // تثبيت اسم Kovano على عنوان النافذة حتى لو حاول main.js إعادة كتابة MyBrowser
      if (!w.win.__kovanoTitleHooked) {
        w.win.__kovanoTitleHooked = true;
        const origSetTitle = w.win.setTitle.bind(w.win);
        w.win.setTitle = (t) => origSetTitle(String(t || 'Kovano').replace(/MyBrowser|متصفحي/gi, 'Kovano'));
      }
      w.win.setTitle(w.guest ? 'Kovano — Incognito' : 'Kovano');
      // التثبيت على شريط المهام يأخذ الأيقونة من هنا (وإلا يأخذ أيقونة ملف البرنامج القديمة)
      if (icoReady && typeof w.win.setAppDetails === 'function') {
        w.win.setAppDetails({ appId: 'com.kovano.browser', appIconPath: icoReady, appIconIndex: 0,
          relaunchCommand: `"${process.execPath}"`, relaunchDisplayName: 'Kovano' });
      }
    } catch (e) {}
  };
  // إعادة تسمية اختصار سطح المكتب وقائمة ابدأ تلقائياً من MyBrowser إلى Kovano على ويندوز
  if (process.platform === 'win32') {
    app.whenReady().then(() => {
      try {
        const dirs = [
          app.getPath('desktop'),
          path.join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Start Menu', 'Programs')
        ];
        for (const d of dirs) {
          const oldLnk = path.join(d, 'MyBrowser.lnk');
          const newLnk = path.join(d, 'Kovano.lnk');
          if (fs.existsSync(oldLnk) && !fs.existsSync(newLnk)) {
            try { fs.renameSync(oldLnk, newLnk); } catch {}
          }
        }
      } catch {}
    });
  }
  ctx.hooks.windowReady.push(apply);
  app.whenReady().then(async () => {
    try {
      const svg = fs.readFileSync(SVG_FILE, 'utf8');
      const big = await render(svg, 256);
      icon = big;
      if (process.platform === 'win32' && app.isPackaged) {
        const stamp = require('crypto').createHash('sha256').update(svg).digest('hex').slice(0, 16);
        if (ctx.settings.iconStamp !== stamp || !fs.existsSync(icoPath)) {
          const pngs = [256, 64, 48, 32, 24, 16].map(s => ({ size: s, png: (s === 256 ? big : big.resize({ width: s, height: s, quality: 'best' })).toPNG() }));
          fs.writeFileSync(icoPath, toIco(pngs));
          // تحديث ذاكرة الأيقونات حتى يظهر الشكل الجديد على سطح المكتب بدون إعادة تشغيل الجهاز
          try { cp.spawn('ie4uinit.exe', ['-show'], { detached: true, stdio: 'ignore', windowsHide: true }).unref(); } catch (e) {}
          ctx.settings.iconStamp = stamp; ctx.saveSettings();
          ctx.logLine('ICON updated', stamp);
        }
        icoReady = icoPath;
      }
      for (const w of ctx.windows) apply(w);
    } catch (e) { ctx.logLine('ICON failed', e); }
  });
};
module.exports.render = render;
module.exports.toIco = toIco;
