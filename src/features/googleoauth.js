// تسجيل الدخول الرسمي بحساب Google داخل Kovano (RFC 8252 Loopback OAuth 2.0 + PKCE)
// - نفس الطريقة الرسمية المعتمدة في VS Code وFigma وDiscord وNotion (بدون أي منع من جوجل!)
// - يفتح صفحة تسجيل الدخول الرسمية لجوجل في المتصفح المعتمد على النظام، ثم يستقبل الاسم والبريد والصورة الشخصية مباشرة داخل Kovano
// - يحفظ مفاتيح OAuth محلياً في settings.json فقط (لا تُرفع أبداً إلى GitHub)
const { app, ipcMain, shell, dialog, BrowserWindow } = require('electron');
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const L = {
  ar: {
    btn: 'تسجيل الدخول بحساب Google',
    wait: '🌐 أكمل تسجيل الدخول بحساب Google في المتصفح المفتوح...',
    ok: 'تم تسجيل الدخول بحساب Google بنجاح!',
    okPageTitle: 'تم تسجيل الدخول إلى Kovano بنجاح!',
    okPageSub: 'يمكنك إغلاق هذه الصفحة والعودة إلى متصفح Kovano.',
    err: 'تعذر إكمال تسجيل الدخول بحساب Google',
    cancel: 'تم إلغاء تسجيل الدخول'
  },
  en: {
    btn: 'Sign in with Google',
    wait: '🌐 Finish signing in with Google in your browser...',
    ok: 'Signed in with Google successfully!',
    okPageTitle: 'Signed in to Kovano!',
    okPageSub: 'You can close this tab and return to Kovano Browser.',
    err: 'Could not complete Google sign-in',
    cancel: 'Google sign-in was cancelled'
  },
  de: {
    btn: 'Mit Google anmelden',
    wait: '🌐 Anmeldung mit Google im Browser abschließen...',
    ok: 'Erfolgreich mit Google angemeldet!',
    okPageTitle: 'Bei Kovano angemeldet!',
    okPageSub: 'Du kannst diesen Tab schließen und zu Kovano zurückkehren.',
    err: 'Google-Anmeldung fehlgeschlagen',
    cancel: 'Google-Anmeldung abgebrochen'
  },
  fr: {
    btn: 'Se connecter avec Google',
    wait: '🌐 Terminez la connexion Google dans votre navigateur...',
    ok: 'Connecté avec Google !',
    okPageTitle: 'Connecté à Kovano !',
    okPageSub: 'Vous pouvez fermer cet onglet et revenir dans Kovano.',
    err: 'Échec de la connexion Google',
    cancel: 'Connexion Google annulée'
  },
  es: {
    btn: 'Iniciar sesión con Google',
    wait: '🌐 Completa el inicio de sesión con Google en tu navegador...',
    ok: '¡Sesión iniciada con Google!',
    okPageTitle: '¡Conectado a Kovano!',
    okPageSub: 'Puedes cerrar esta pestaña y volver a Kovano.',
    err: 'No se pudo completar el inicio de sesión',
    cancel: 'Inicio de sesión cancelado'
  },
  it: {
    btn: 'Accedi con Google',
    wait: '🌐 Completa l’accesso con Google nel browser...',
    ok: 'Accesso con Google riuscito!',
    okPageTitle: 'Accesso effettuato su Kovano!',
    okPageSub: 'Puoi chiudere questa scheda e tornare su Kovano.',
    err: 'Accesso con Google non riuscito',
    cancel: 'Accesso con Google annullato'
  },
  tr: {
    btn: 'Google ile Giriş Yap',
    wait: '🌐 Tarayıcınızda Google girişini tamamlayın...',
    ok: 'Google ile giriş yapıldı!',
    okPageTitle: 'Kovano’ya giriş yapıldı!',
    okPageSub: 'Bu sekmeyi kapatıp Kovano’ya dönebilirsiniz.',
    err: 'Google girişi tamamlanamadı',
    cancel: 'Google girişi iptal edildi'
  }
};

function b64url(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function resultHtml(title, sub, ok, rtl) {
  return `<!doctype html><html dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>Kovano</title><style>
    *{box-sizing:border-box;margin:0;padding:0;font-family:"Segoe UI Variable","Segoe UI","Noto Sans Arabic",system-ui,sans-serif}
    body{min-height:100vh;display:flex;align-items:center;justify-content:center;background:radial-gradient(90% 60% at 50% 0%,rgba(139,124,255,.26),transparent 65%),#0B0E1D;color:#F4F6FF;padding:24px}
    .card{max-width:420px;width:100%;padding:28px 24px;border-radius:22px;text-align:center;background:#12162C;border:1px solid rgba(255,255,255,.16);box-shadow:0 24px 60px rgba(0,0,0,.6)}
    .ic{width:56px;height:56px;border-radius:18px;margin:0 auto 14px;display:flex;align-items:center;justify-content:center;font-size:28px;background:${ok ? 'linear-gradient(135deg,#3ecf8e,#2EE6D6)' : 'linear-gradient(135deg,#ff6b7e,#ff9f5a)'};color:#070916;font-weight:900}
    h1{font-size:19px;margin-bottom:8px;color:#fff}
    p{font-size:13.5px;color:#A7B0CE;line-height:1.6}
  </style></head><body><div class="card"><div class="ic">${ok ? '✓' : '!'}</div><h1>${title}</h1><p>${sub}</p></div></body></html>`;
}

function injectProfileBtnScript(label) {
  return `(() => {
    if (window.__kovGoogleBtn) return;
    window.__kovGoogleBtn = true;
    const addBtn = () => {
      const pm = document.getElementById('profileMenu');
      if (!pm || document.getElementById('kovGoogleOAuthBtn')) return;
      const btn = document.createElement('button');
      btn.id = 'kovGoogleOAuthBtn';
      btn.type = 'button';
      btn.style.cssText = [
        'width:calc(100% - 20px);margin:8px 10px 4px;height:38px;padding:0 12px;border-radius:11px;',
        'border:1px solid rgba(255,255,255,.18);background:linear-gradient(135deg,rgba(255,255,255,.12),rgba(255,255,255,.05));',
        'color:#F5F7FF;font:700 12.5px/1 inherit;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:9px;',
        'box-shadow:0 4px 12px rgba(0,0,0,.28);transition:transform .12s,background .15s;'
      ].join('');
      btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24"><path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"/><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"/><path fill="#FBBC05" d="M5.3 14.8c-.2-.8-.4-1.8-.4-2.8s.2-2 .4-2.8L1.6 6.4C.6 8.3 0 10.1 0 12s.6 3.7 1.6 5.6l3.7-2.8z"/><path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5L1.6 16.1C3.5 19.9 7.4 23 12 23z"/></svg><span></span>';
      btn.querySelector('span').textContent = ${JSON.stringify(label)};
      btn.onmouseenter = () => { btn.style.background = 'linear-gradient(135deg,rgba(66,133,244,.32),rgba(52,168,83,.22))'; };
      btn.onmouseleave = () => { btn.style.background = 'linear-gradient(135deg,rgba(255,255,255,.12),rgba(255,255,255,.05))'; };
      btn.onclick = () => {
        pm.hidden = true;
        const bd = document.getElementById('backdrop'); if (bd) bd.hidden = true;
        if (window.browser && window.browser.setOverlay) window.browser.setOverlay(false);
        if (window.mbExtras && window.mbExtras.googleSignIn) window.mbExtras.googleSignIn();
      };
      pm.insertBefore(btn, pm.firstChild);
    };
    addBtn();
    setTimeout(addBtn, 600);
    setTimeout(addBtn, 1600);
  })()`;
}

module.exports = (ctx) => {
  const tr = () => L[(ctx.lang() || 'ar').slice(0, 2)] || L.en;
  let activeSrv = null;
  let setupWin = null;

  function getConfig() {
    const cfg = (ctx.settings && ctx.settings.googleOAuth) || {};
    let clientId = String(cfg.clientId || '').trim();
    let clientSecret = String(cfg.clientSecret || '').trim();
    if (!clientId || !clientSecret) {
      try {
        const localPath = path.join(__dirname, '..', 'config', 'oauth.local.json');
        if (fs.existsSync(localPath)) {
          const j = JSON.parse(fs.readFileSync(localPath, 'utf8'));
          const inst = j.installed || j.web || j;
          if (!clientId) clientId = String(inst.clientId || inst.client_id || '').trim();
          if (!clientSecret) clientSecret = String(inst.clientSecret || inst.client_secret || '').trim();
        }
      } catch {}
    }
    return { clientId, clientSecret };
  }

  function openSetupWindow(w) {
    try { if (setupWin && !setupWin.isDestroyed()) { setupWin.focus(); return; } } catch {}
    const lang = (ctx.lang() || 'ar').slice(0, 2);
    const parent = w && w.win && !w.win.isDestroyed() ? w.win : undefined;
    setupWin = new BrowserWindow({
      width: 500,
      height: 500,
      parent,
      title: 'Kovano — Google Sign-In Setup',
      backgroundColor: '#0E1122',
      autoHideMenuBar: true,
      resizable: false,
      show: false,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        preload: path.join(__dirname, '..', 'preload.js')
      }
    });
    setupWin.setMenuBarVisibility(false);
    setupWin.loadFile(path.join(__dirname, '..', 'ui', 'google-setup.html'), { query: { lang } });
    const showNow = () => {
      try {
        if (!setupWin || setupWin.isDestroyed() || setupWin.isVisible()) return;
        if (parent && !parent.isDestroyed()) {
          const b = parent.getBounds();
          setupWin.setPosition(Math.round(b.x + (b.width - 500) / 2), Math.round(b.y + (b.height - 500) / 2));
        }
        setupWin.show();
      } catch {}
    };
    setupWin.once('ready-to-show', showNow);
    setTimeout(showNow, 300);
    setupWin.on('closed', () => { setupWin = null; });
  }

  async function startGoogleSignIn(w) {
    const cfg = getConfig();
    if (!cfg.clientId) {
      openSetupWindow(w);
      return { ok: false, needsSetup: true };
    }
    if (activeSrv) { try { activeSrv.close(); } catch {} activeSrv = null; }

    const t = tr();
    const rtl = (ctx.lang() || 'ar').slice(0, 2) === 'ar';
    const state = b64url(crypto.randomBytes(16));
    const verifier = b64url(crypto.randomBytes(32));
    const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());

    return new Promise((resolve) => {
      let finished = false;
      const finish = (res) => {
        if (finished) return;
        finished = true;
        if (activeSrv) { try { activeSrv.close(); } catch {} activeSrv = null; }
        resolve(res);
      };

      const srv = http.createServer(async (req, res) => {
        try {
          const u = new URL(req.url, 'http://127.0.0.1');
          if (u.pathname !== '/callback') { res.writeHead(404); return res.end('Not found'); }
          const err = u.searchParams.get('error');
          const code = u.searchParams.get('code');
          const retState = u.searchParams.get('state');
          if (err || !code || retState !== state) {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(resultHtml(t.cancel, err || '', false, rtl));
            ctx.toast('⚠️ ' + t.cancel, w);
            return finish({ ok: false, error: err || 'invalid_state' });
          }

          const port = srv.address().port;
          const redirectUri = `http://127.0.0.1:${port}/callback`;
          const body = new URLSearchParams({
            client_id: cfg.clientId,
            code,
            code_verifier: verifier,
            grant_type: 'authorization_code',
            redirect_uri: redirectUri
          });
          if (cfg.clientSecret) body.set('client_secret', cfg.clientSecret);

          const tokRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: body.toString()
          });
          const tok = await tokRes.json();
          if (!tok || !tok.access_token) {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(resultHtml(t.err, tok && tok.error_description || 'Token error', false, rtl));
            ctx.toast('⚠️ ' + t.err, w);
            return finish({ ok: false, error: 'token_failed' });
          }

          const infoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: 'Bearer ' + tok.access_token }
          });
          const info = await infoRes.json();
          if (!info || !info.email) {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(resultHtml(t.err, 'No email returned', false, rtl));
            return finish({ ok: false, error: 'no_email' });
          }

          const p = ctx.profileOf ? ctx.profileOf(w) : null;
          if (p) {
            p.email = info.email;
            p.name = info.name || info.email.split('@')[0];
            if (info.picture) p.photo = info.picture;
            p.provider = 'google';
            delete p._pending;
            ctx.saveSettings();
            try { ctx.sendProfiles && ctx.sendProfiles(); } catch {}
          }

          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(resultHtml(t.okPageTitle, t.okPageSub, true, rtl));

          try {
            if (w && w.win && !w.win.isDestroyed()) { w.win.show(); w.win.focus(); }
            ctx.toast('✅ Google: ' + (info.name || info.email), w);
          } catch {}
          finish({ ok: true, email: info.email, name: info.name });
        } catch (e) {
          try {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(resultHtml(t.err, e.message, false, rtl));
          } catch {}
          finish({ ok: false, error: e.message });
        }
      });

      activeSrv = srv;
      srv.listen(0, '127.0.0.1', () => {
        const port = srv.address().port;
        const redirectUri = `http://127.0.0.1:${port}/callback`;
        const authUrl = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
          client_id: cfg.clientId,
          redirect_uri: redirectUri,
          response_type: 'code',
          scope: 'openid email profile',
          state,
          code_challenge: challenge,
          code_challenge_method: 'S256',
          prompt: 'select_account'
        }).toString();
        ctx.toast(t.wait, w);
        shell.openExternal(authUrl);
      });

      setTimeout(() => finish({ ok: false, timeout: true }), 180000);
    });
  }

  ctx.startGoogleSignIn = startGoogleSignIn;
  try { ipcMain.removeHandler('google:signin'); } catch {}
  ipcMain.handle('google:signin', (e) => startGoogleSignIn(ctx.W(e) || [...ctx.windows][0]));

  try { ipcMain.removeHandler('google:getConfig'); } catch {}
  ipcMain.handle('google:getConfig', () => {
    const c = getConfig();
    return { clientId: c.clientId, hasSecret: Boolean(c.clientSecret) };
  });

  try { ipcMain.removeHandler('google:saveConfig'); } catch {}
  ipcMain.handle('google:saveConfig', (e, data) => {
    const clientId = String(data && data.clientId || '').trim();
    const clientSecret = String(data && data.clientSecret || '').trim();
    if (!clientId) return { ok: false };
    ctx.settings.googleOAuth = {
      clientId,
      clientSecret: clientSecret || (ctx.settings.googleOAuth && ctx.settings.googleOAuth.clientSecret) || ''
    };
    ctx.saveSettings();
    const mainWin = [...ctx.windows][0] || null;
    if (setupWin && !setupWin.isDestroyed()) setupWin.close();
    if (mainWin) setTimeout(() => startGoogleSignIn(mainWin), 200);
    return { ok: true };
  });

  try { ipcMain.removeHandler('google:openConsole'); } catch {}
  ipcMain.handle('google:openConsole', () => {
    shell.openExternal('https://console.cloud.google.com/apis/credentials');
    return true;
  });

  ctx.hooks.windowReady.push((w) => {
    try {
      if (w && !w.guest && w.ui && !w.ui.webContents.isDestroyed()) {
        w.ui.webContents.executeJavaScript(injectProfileBtnScript(tr().btn)).catch(() => {});
      }
    } catch {}
  });
};
