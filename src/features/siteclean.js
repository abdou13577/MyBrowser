// التنظيف الجراحي للموقع الحالي (1-Click Site Nuclear Clean)
// يمسح الكوكيز وبيانات التخزين والكاش للموقع المفتوح فقط دون المساس بأي موقع آخر ثم يعيد تحميل الصفحة
const { ipcMain } = require('electron');

const L = {
  ar: { done: '🧹 تم مسح كوكيز وبيانات هذا الموقع فقط وإعادة تحميله!', na: 'افتح موقعاً أولاً لتنظيف بياناته' },
  en: { done: '🧹 Cleared cookies & data for this site only!', na: 'Open a website first to clean its data' },
  de: { done: '🧹 Cookies & Daten nur für diese Seite gelöscht!', na: 'Öffne zuerst eine Website' },
  fr: { done: '🧹 Cookies et données supprimés pour ce site uniquement !', na: 'Ouvrez d’abord un site web' },
  es: { done: '🧹 ¡Cookies y datos borrados solo para este sitio!', na: 'Abre primero un sitio web' },
  it: { done: '🧹 Cookie e dati cancellati solo per questo sito!', na: 'Apri prima un sito web' },
  tr: { done: '🧹 Yalnızca bu sitenin çerez ve verileri temizlendi!', na: 'Önce bir web sitesi açın' }
};

module.exports = (ctx) => {
  const tr = () => L[(ctx.lang() || 'ar').slice(0, 2)] || L.en;

  async function cleanCurrentSite(w) {
    const wc = w && ctx.activeWc(w);
    if (!wc || wc.isDestroyed()) return { ok: false };
    const u = wc.getURL() || '';
    if (!/^https?:\/\//i.test(u)) {
      ctx.toast(tr().na, w);
      return { ok: false };
    }
    try {
      const origin = new URL(u).origin;
      const ses = wc.session;
      await ses.clearStorageData({
        origin,
        storages: ['cookies', 'filesystem', 'indexdb', 'localstorage', 'shadercache', 'websql', 'serviceworkers', 'cachestorage']
      });
      ctx.toast(tr().done, w);
      try { wc.reloadIgnoringCache(); } catch {}
      return { ok: true, origin };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }

  ctx.cleanCurrentSite = cleanCurrentSite;
  try { ipcMain.removeHandler('site:clean'); } catch {}
  ipcMain.handle('site:clean', (e) => cleanCurrentSite(ctx.W(e)));
};
