// إصلاح وضع التصفح الخفي / نافذة الضيف (True Incognito / Guest Mode) + اختصار Ctrl+Shift+N
// - جلسة معزولة 100% في الذاكرة بدون أي حسابات أو سجل أو كوكيز، مع بقاء حجب الإعلانات مفعّلاً
// - يمنع تجمّد واجهة التصفح الخفي (إصلاح حلقة MutationObserver اللانهائية) ويضبط عرض الشريط العلوي عند التكبير والتصغير
// - يعرض أيقونة تصفح خفي SVG واضحة وعالية التباين (قبعة ونظارة المتخفي) بدلاً من الإيموجي الداكن
const { app, ipcMain } = require('electron');

const L = {
  ar: { badge: 'تصفح خفي', title: 'وضع التصفح الخفي — جلسة فارغة بدون حسابات أو سجل أو كوكيز' },
  en: { badge: 'Incognito', title: 'Incognito Mode — clean session, no accounts, history, or cookies' },
  de: { badge: 'Inkognito', title: 'Inkognito-Modus — leere Sitzung, kein Konto, kein Verlauf' },
  fr: { badge: 'Privé', title: 'Navigation privée — session vierge, aucun compte ni historique' },
  es: { badge: 'Incógnito', title: 'Modo incógnito — sesión limpia sin cuentas ni historial' },
  it: { badge: 'Incognito', title: 'Modalità incognito — sessione pulita senza account né cronologia' },
  tr: { badge: 'Gizli', title: 'Gizli Mod — temiz oturum, hesap ve geçmiş kaydedilmez' }
};

// أيقونة تصفح خفي SVG واضحة وعالية التباين (قبعة ونظارة المتخفي باللون الأبيض المضيء)
const INCOGNITO_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11h18"/><path d="M6 11l1.6-5.2A2 2 0 0 1 9.5 4.5h5a2 2 0 0 1 1.9 1.3L18 11"/><circle cx="8" cy="16.5" r="2.7"/><circle cx="16" cy="16.5" r="2.7"/><path d="M10.7 16.5h2.6"/></svg>';

function guestUiScript(lbl) {
  return `(() => {
    const T = ${JSON.stringify(lbl)};
    const ICON = ${JSON.stringify(INCOGNITO_SVG)};
    document.documentElement.style.setProperty('--mbx', '#64748b');

    let painting = false;
    let obs = null;

    const paint = () => {
      if (painting) return;
      painting = true;
      try {
        if (obs) obs.disconnect();

        const av = document.getElementById('avatar');
        if (av && av.dataset.mbGuestIcon !== '1') {
          av.dataset.mbGuestIcon = '1';
          av.innerHTML = ICON;
          av.style.background = '#334155';
          av.style.color = '#F8FAFC';
          av.style.display = 'inline-flex';
          av.style.alignItems = 'center';
          av.style.justifyContent = 'center';
        }

        const pb = document.getElementById('profileBtn');
        if (pb) {
          if (pb.title !== T.title) pb.title = T.title;
          if (!document.getElementById('mbxGuestBadge')) {
            const b = document.createElement('span');
            b.id = 'mbxGuestBadge';
            b.innerHTML = ICON + '<span>' + T.badge + '</span>';
            b.title = T.title;
            b.style.cssText = 'display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 11px;border-radius:999px;background:rgba(51,65,85,.88);border:1px solid rgba(148,163,184,.55);color:#F8FAFC;font-size:12px;font-weight:700;white-space:nowrap;flex-shrink:0;box-shadow:0 2px 8px rgba(0,0,0,.25);';
            pb.parentNode.insertBefore(b, pb);
          }
        }

        const pmName = document.getElementById('pmName');
        const pmEmail = document.getElementById('pmEmail');
        const pmAv = document.getElementById('pmAvatar');
        if (pmName && pmName.textContent !== T.badge) pmName.textContent = T.badge;
        if (pmEmail && pmEmail.textContent !== T.title) pmEmail.textContent = T.title;
        if (pmAv && pmAv.dataset.mbGuestIcon !== '1') {
          pmAv.dataset.mbGuestIcon = '1';
          pmAv.innerHTML = ICON;
          pmAv.style.background = '#334155';
          pmAv.style.color = '#F8FAFC';
          pmAv.style.display = 'inline-flex';
          pmAv.style.alignItems = 'center';
          pmAv.style.justifyContent = 'center';
        }

        for (const id of ['pmSignin', 'pmAccountsWrap', 'pmSignout', 'pmRemove', 'pmLock']) {
          const el = document.getElementById(id);
          if (el && !el.hidden) el.hidden = true;
        }
      } finally {
        if (obs) {
          const av = document.getElementById('avatar');
          const pm = document.getElementById('profileMenu');
          if (av) obs.observe(av, { childList: true });
          if (pm) obs.observe(pm, { attributes: true, attributeFilter: ['hidden'] });
        }
        painting = false;
      }
    };

    if (!window.__mbGuestObs) {
      window.__mbGuestObs = true;
      obs = new MutationObserver(() => {
        const av = document.getElementById('avatar');
        if (av && !av.querySelector('svg')) av.dataset.mbGuestIcon = '';
        const pmAv = document.getElementById('pmAvatar');
        if (pmAv && !pmAv.querySelector('svg')) pmAv.dataset.mbGuestIcon = '';
        paint();
      });
    }
    paint();
  })()`;
}

module.exports = (ctx) => {
  const lbl = () => L[(ctx.lang() || 'en').slice(0, 2)] || L.en;

  function openCleanGuest() {
    // createWindow ينشئ partition جديداً في الذاكرة ('guest-' + Date.now()) فارغاً 100% ومفعّلاً عليه مانع الإعلانات
    const w = ctx.createWindow('__guest__', { guest: true });
    if (!w) return;
    w.guest = true;
    w.profileId = '__guest__';
    try {
      if (w.win && !w.win.isDestroyed()) {
        w.win.on('maximize', () => { try { ctx.layout(w); } catch {} });
        w.win.on('unmaximize', () => { try { ctx.layout(w); } catch {} });
        w.win.on('show', () => { try { ctx.layout(w); } catch {} });
        w.win.show();
        w.win.focus();
        setTimeout(() => { try { ctx.layout(w); } catch {} }, 120);
      }
    } catch {}
  }

  ctx.openGuestWindow = openCleanGuest;

  ipcMain.removeAllListeners('profiles:guest');
  ipcMain.on('profiles:guest', () => { openCleanGuest(); });

  ctx.hooks.windowReady.push((w) => {
    if (!w || !w.guest || !w.ui || w.ui.webContents.isDestroyed()) return;
    w.profileId = '__guest__';
    try {
      ctx.layout(w);
      setTimeout(() => { try { ctx.layout(w); } catch {} }, 150);
      w.ui.webContents.executeJavaScript(guestUiScript(lbl())).catch(() => {});
    } catch {}
  });

  // اختصار Ctrl+Shift+N لفتح نافذة تصفح خفي جديدة في أي وقت
  app.on('web-contents-created', (_e, wc) => {
    wc.on('before-input-event', (ev, input) => {
      if (input.type === 'keyDown' && (input.control || input.meta) && input.shift && !input.alt && input.key && input.key.toLowerCase() === 'n') {
        ev.preventDefault();
        openCleanGuest();
      }
    });
  });
};
