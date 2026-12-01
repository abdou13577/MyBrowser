// Kovano Drop Anywhere — نقل الصور والفيديوهات والملفات والنصوص بين الهاتف والكمبيوتر عبر رمز QR فقط!
// يعمل على أي شبكة (4G / 5G / أي Wi-Fi في العالم) عبر نفق HTTPS مشفّر مؤقت برمز جلسة آمن، مع احتياطي فوري على Wi-Fi المحلي
// يغلق الخادم والنفق تلقائياً فور إغلاق نافذة Kovano Drop (صفر استهلاك في الخلفية)
const { app, ipcMain, dialog, shell, clipboard, BrowserWindow } = require('electron');
const http = require('http');
const os = require('os');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const IMG_RE = /\.(png|jpe?g|webp|gif|bmp|avif)$/i;

function pickLanIp() {
  const ifaces = os.networkInterfaces();
  const candidates = [];
  for (const [name, list] of Object.entries(ifaces)) {
    if (!list) continue;
    const low = name.toLowerCase();
    const isVirtual = /(vethernet|wsl|hyper-v|virtual|vmware|vbox|docker|loopback|teredo|isatap)/i.test(low);
    for (const info of list) {
      if (info.family !== 'IPv4' || info.internal) continue;
      let score = isVirtual ? 1 : 10;
      if (/wi-?fi|wlan|wireless/i.test(low)) score += 20;
      else if (/ethernet|eth/i.test(low)) score += 15;
      if (info.address.startsWith('192.168.')) score += 10;
      else if (info.address.startsWith('10.')) score += 6;
      else if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(info.address)) score += 5;
      candidates.push({ ip: info.address, score });
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates.length ? candidates[0].ip : '127.0.0.1';
}

function safeName(name) {
  const base = path.basename(String(name || 'file')).replace(/[<>:"/\\|?*\x00-\x1F]+/g, '_').trim();
  return (base || 'file').slice(0, 120);
}

function uniquePath(dir, name) {
  const clean = safeName(name);
  const ext = path.extname(clean);
  const stem = ext ? clean.slice(0, -ext.length) : clean;
  let target = path.join(dir, clean);
  let n = 1;
  while (fs.existsSync(target)) target = path.join(dir, `${stem}_${n++}${ext}`);
  return target;
}

function makeThumb(fp) {
  try {
    if (!fp || !IMG_RE.test(fp) || !fs.existsSync(fp)) return '';
    const stat = fs.statSync(fp);
    if (stat.size > 4 * 1024 * 1024) return '';
    const ext = path.extname(fp).slice(1).toLowerCase().replace('jpg', 'jpeg');
    return `data:image/${ext};base64,${fs.readFileSync(fp).toString('base64')}`;
  } catch { return ''; }
}

function phoneHtml(token, lang) {
  const rtl = lang === 'ar';
  const T = {
    ar: { title: 'Kovano Drop', sub: 'متصل مباشرة بكمبيوترك (4G / 5G / Wi-Fi)', sendFiles: '📤 إرسال صور أو ملفات إلى الكمبيوتر', cam: '📷 التقط صورة / فيديو بالكاميرا', pick: '📁 اختر صوراً أو فيديوهات أو أي ملف', sendTxt: '💬 إرسال نص أو رابط إلى الكمبيوتر', ph: 'اكتب نصاً أو الصق رابطاً...', send: 'إرسال للكمبيوتر', fromPc: '📥 ملفات ونصوص من الكمبيوتر', empty: 'لا توجد ملفات من الكمبيوتر بعد', done: 'تم الإرسال بنجاح ✓', dl: 'تحميل', copy: 'نسخ' },
    en: { title: 'Kovano Drop', sub: 'Connected directly to your PC (4G / 5G / Wi-Fi)', sendFiles: '📤 Send Photos / Files to PC', cam: '📷 Take Photo / Video', pick: '📁 Choose Photos, Videos, or Any File', sendTxt: '💬 Send Text / Link to PC', ph: 'Type text or paste link...', send: 'Send to PC', fromPc: '📥 From PC', empty: 'Nothing shared from PC yet', done: 'Sent successfully ✓', dl: 'Download', copy: 'Copy' },
    de: { title: 'Kovano Drop', sub: 'Direkt mit deinem PC verbunden (4G / 5G / WLAN)', sendFiles: '📤 Fotos / Dateien an PC senden', cam: '📷 Foto / Video aufnehmen', pick: '📁 Fotos, Videos oder Dateien wählen', sendTxt: '💬 Text / Link an PC senden', ph: 'Text oder Link eingeben...', send: 'An PC senden', fromPc: '📥 Vom PC', empty: 'Noch nichts vom PC geteilt', done: 'Erfolgreich gesendet ✓', dl: 'Laden', copy: 'Kopieren' },
    fr: { title: 'Kovano Drop', sub: 'Connecté à votre PC (4G / 5G / Wi-Fi)', sendFiles: '📤 Envoyer fichiers vers PC', cam: '📷 Prendre photo / vidéo', pick: '📁 Choisir photos, vidéos ou fichiers', sendTxt: '💬 Envoyer texte / lien', ph: 'Texte ou lien...', send: 'Envoyer', fromPc: '📥 Depuis le PC', empty: 'Rien partagé depuis le PC', done: 'Envoyé ✓', dl: 'Télécharger', copy: 'Copier' },
    es: { title: 'Kovano Drop', sub: 'Conectado a tu PC (4G / 5G / Wi-Fi)', sendFiles: '📤 Enviar fotos / archivos al PC', cam: '📷 Tomar foto / vídeo', pick: '📁 Elegir fotos, vídeos o archivos', sendTxt: '💬 Enviar texto / enlace', ph: 'Escribe texto o pega un enlace...', send: 'Enviar al PC', fromPc: '📥 Desde el PC', empty: 'Nada compartido aún', done: 'Enviado ✓', dl: 'Descargar', copy: 'Copiar' },
    it: { title: 'Kovano Drop', sub: 'Collegato al tuo PC (4G / 5G / Wi-Fi)', sendFiles: '📤 Invia foto / file al PC', cam: '📷 Scatta foto / video', pick: '📁 Scegli foto, video o qualsiasi file', sendTxt: '💬 Invia testo / link al PC', ph: 'Scrivi testo o incolla link...', send: 'Invia al PC', fromPc: '📥 Dal PC', empty: 'Nessun file dal PC ancora', done: 'Inviato ✓', dl: 'Scarica', copy: 'Copia' },
    tr: { title: 'Kovano Drop', sub: 'PC’ye doğrudan bağlı (4G / 5G / Wi-Fi)', sendFiles: '📤 PC’ye Fotoğraf / Dosya Gönder', cam: '📷 Fotoğraf / Video Çek', pick: '📁 Fotoğraf, Video veya Dosya Seç', sendTxt: '💬 PC’ye Metin / Bağlantı Gönder', ph: 'Metin veya bağlantı...', send: 'PC’ye Gönder', fromPc: '📥 PC’den Gelenler', empty: 'Henüz paylaşılan yok', done: 'Gönderildi ✓', dl: 'İndir', copy: 'Kopyala' }
  }[lang] || { title: 'Kovano Drop', sub: 'Connected to PC', sendFiles: '📤 Send Files to PC', cam: '📷 Take Photo', pick: '📁 Choose Files', sendTxt: '💬 Send Text to PC', ph: 'Text or link...', send: 'Send', fromPc: '📥 From PC', empty: 'Nothing shared yet', done: 'Sent ✓', dl: 'Download', copy: 'Copy' };

  return `<!doctype html><html lang="${lang}" dir="${rtl ? 'rtl' : 'ltr'}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<title>${T.title}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans Arabic",sans-serif}
  body{min-height:100vh;background:radial-gradient(110% 55% at 50% 0%,rgba(139,124,255,.26),transparent 62%),#0B0E1D;color:#F3F5FF;padding:18px 14px 36px}
  .wrap{max-width:480px;margin:0 auto;display:flex;flex-direction:column;gap:14px}
  .top{display:flex;align-items:center;gap:12px;padding:6px 2px}
  .ic{width:42px;height:42px;border-radius:14px;background:linear-gradient(135deg,#8B7CFF,#4F8CFF,#2EE6D6);color:#070916;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;flex:none}
  h1{font-size:18px;font-weight:800}.sub{font-size:12px;color:#7CEEE4}
  .card{background:#12162C;border:1px solid rgba(255,255,255,.14);border-radius:18px;padding:15px;display:flex;flex-direction:column;gap:10px;box-shadow:0 14px 36px rgba(0,0,0,.45)}
  .card h2{font-size:14px;font-weight:700;color:#fff}
  .pickers{display:grid;grid-template-columns:1fr;gap:8px}
  .drop{display:flex;align-items:center;justify-content:center;gap:8px;padding:15px 14px;border-radius:14px;border:1.5px solid rgba(46,230,214,.45);background:rgba(46,230,214,.09);color:#E5FFF9;font-size:14px;font-weight:700;cursor:pointer;text-align:center}
  .drop.cam{border-color:rgba(139,124,255,.55);background:rgba(139,124,255,.14);color:#EFEAFF}
  input[type=file]{display:none}
  textarea{width:100%;min-height:72px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:#0B0E1F;color:#fff;padding:10px;font-size:14px;resize:vertical;outline:none}
  textarea:focus{border-color:#2EE6D6}
  button{height:42px;border-radius:12px;border:0;background:linear-gradient(135deg,#8B7CFF,#4F8CFF,#2EE6D6);color:#070916;font-size:14px;font-weight:800;cursor:pointer}
  .bar{height:6px;border-radius:99px;background:rgba(255,255,255,.1);overflow:hidden;display:none}
  .bar>i{display:block;height:100%;width:0;background:linear-gradient(90deg,#8B7CFF,#2EE6D6);transition:width .12s}
  .msg{font-size:12.5px;color:#6EE7B7;min-height:16px;text-align:center;font-weight:700}
  .item{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;border-radius:12px;background:#0C1023;border:1px solid rgba(255,255,255,.09)}
  .item img.th{width:44px;height:44px;border-radius:9px;object-fit:cover;flex:none;border:1px solid rgba(255,255,255,.16)}
  .item span{font-size:13px;word-break:break-word;flex:1}
  .item a,.item button.sm{height:34px;padding:0 12px;border-radius:9px;background:rgba(139,124,255,.24);color:#EEF0FF;text-decoration:none;font-size:12px;font-weight:700;display:inline-flex;align-items:center;border:1px solid rgba(139,124,255,.45);flex:none}
  .empty{font-size:12.5px;color:#8D96B8;text-align:center;padding:8px 0}
</style></head><body>
<div class="wrap">
  <div class="top"><div class="ic">⚡</div><div><h1>${T.title}</h1><div class="sub">${T.sub}</div></div></div>
  <div class="card">
    <h2>${T.sendFiles}</h2>
    <div class="pickers">
      <label class="drop cam" for="camIn"><span>${T.cam}</span><input id="camIn" type="file" accept="image/*,video/*" capture="environment"></label>
      <label class="drop" for="fIn"><span>${T.pick}</span><input id="fIn" type="file" multiple></label>
    </div>
    <div class="bar" id="bar"><i id="barFill"></i></div>
    <div class="msg" id="fMsg"></div>
  </div>
  <div class="card">
    <h2>${T.sendTxt}</h2>
    <textarea id="txtIn" placeholder="${T.ph}"></textarea>
    <button id="btnTxt">${T.send}</button>
    <div class="msg" id="tMsg"></div>
  </div>
  <div class="card">
    <h2>${T.fromPc}</h2>
    <div id="pcList"><div class="empty">${T.empty}</div></div>
  </div>
</div>
<script>
const TK = ${JSON.stringify(token)};
const T = ${JSON.stringify(T)};
const bar = document.getElementById('bar'), fill = document.getElementById('barFill'), fMsg = document.getElementById('fMsg');

async function uploadList(fileList, inputEl) {
  const files = [...(fileList || [])];
  if (!files.length) return;
  bar.style.display = 'block';
  let sent = 0;
  for (const file of files) {
    fill.style.width = Math.round((sent / files.length) * 100) + '%';
    fMsg.textContent = file.name + '...';
    await new Promise((res, rej) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/upload?t=' + encodeURIComponent(TK) + '&name=' + encodeURIComponent(file.name));
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) fill.style.width = Math.round(((sent + e.loaded / e.total) / files.length) * 100) + '%';
      };
      xhr.onload = () => res();
      xhr.onerror = () => rej();
      xhr.send(file);
    });
    sent++;
  }
  fill.style.width = '100%';
  fMsg.textContent = T.done + ' (' + sent + ')';
  if (inputEl) inputEl.value = '';
  setTimeout(() => { bar.style.display = 'none'; }, 1200);
}
document.getElementById('fIn').onchange = (e) => uploadList(e.target.files, e.target);
document.getElementById('camIn').onchange = (e) => uploadList(e.target.files, e.target);

document.getElementById('btnTxt').onclick = async () => {
  const v = document.getElementById('txtIn').value.trim();
  if (!v) return;
  await fetch('/text?t=' + encodeURIComponent(TK), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: v });
  document.getElementById('txtIn').value = '';
  document.getElementById('tMsg').textContent = T.done;
  setTimeout(() => { document.getElementById('tMsg').textContent = ''; }, 2000);
};

async function pollPc() {
  try {
    const r = await fetch('/pc-items?t=' + encodeURIComponent(TK));
    const items = await r.json();
    const box = document.getElementById('pcList');
    if (!items.length) { box.innerHTML = '<div class="empty">' + T.empty + '</div>'; return; }
    box.innerHTML = '';
    for (const it of items) {
      const row = document.createElement('div'); row.className = 'item';
      if (it.thumb) { const im = document.createElement('img'); im.className = 'th'; im.src = it.thumb; row.append(im); }
      const sp = document.createElement('span'); sp.textContent = it.type === 'file' ? it.name : ('💬 ' + it.text);
      row.append(sp);
      if (it.type === 'file') {
        const a = document.createElement('a'); a.href = '/download/' + encodeURIComponent(it.id) + '?t=' + encodeURIComponent(TK); a.textContent = T.dl;
        row.append(a);
      } else {
        const b = document.createElement('button'); b.className = 'sm'; b.textContent = T.copy;
        b.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(it.text); b.textContent = '✓'; };
        row.append(b);
      }
      box.append(row);
    }
  } catch {}
}
pollPc();
setInterval(pollPc, 2500);
</script></body></html>`;
}

module.exports = (ctx) => {
  let server = null;
  let tunnelProc = null;
  let dropWin = null;
  let token = '';
  let port = 0;
  let lanUrl = '';
  let publicUrl = '';
  const pcItems = [];
  const phoneItems = [];

  function saveDir() {
    const d = path.join(app.getPath('downloads'), 'KovanoDrop');
    try { fs.mkdirSync(d, { recursive: true }); } catch {}
    return d;
  }

  function currentState() {
    return {
      url: publicUrl || lanUrl,
      lanUrl,
      publicUrl,
      mode: publicUrl ? 'anywhere' : 'wifi',
      pcItems,
      phoneItems
    };
  }

  function pushUpdate() {
    try {
      if (dropWin && !dropWin.isDestroyed()) {
        dropWin.webContents.send('drop:update', currentState());
      }
    } catch {}
  }

  function stopTunnel() {
    if (tunnelProc) {
      try { tunnelProc.kill(); } catch {}
      tunnelProc = null;
    }
    publicUrl = '';
  }

  function stopServer() {
    stopTunnel();
    if (server) {
      try { server.close(); } catch {}
      server = null;
    }
    port = 0;
    lanUrl = '';
  }

  function startTunnel(localPort, tk) {
    stopTunnel();
    try {
      const nullDev = process.platform === 'win32' ? 'NUL' : '/dev/null';
      const p = cp.spawn('ssh', [
        '-T',
        '-o', 'StrictHostKeyChecking=no',
        '-o', `UserKnownHostsFile=${nullDev}`,
        '-o', 'ServerAliveInterval=25',
        '-o', 'ConnectTimeout=10',
        '-R', `80:127.0.0.1:${localPort}`,
        'nokey@localhost.run',
        '--', '--output', 'json'
      ], { windowsHide: true });
      tunnelProc = p;
      let buf = '';
      p.stdout.on('data', (d) => {
        buf += d.toString('utf8');
        const lines = buf.split(/\r?\n/);
        buf = lines.pop() || '';
        for (const line of lines) {
          try {
            const j = JSON.parse(line);
            const addr = (j && j.data && j.data.address) || (j && j.address);
            if (addr && !/admin\.localhost\.run/i.test(addr)) {
              publicUrl = `https://${addr}/?t=${tk}`;
              pushUpdate();
            }
          } catch {}
        }
      });
      p.on('exit', () => {
        if (tunnelProc === p) { tunnelProc = null; publicUrl = ''; pushUpdate(); }
      });
      p.on('error', () => {
        if (tunnelProc === p) { tunnelProc = null; publicUrl = ''; }
      });
    } catch {}
  }

  function ensureServer() {
    return new Promise((resolve, reject) => {
      if (server && port) return resolve(currentState());
      token = crypto.randomBytes(4).toString('hex');
      const lanIp = pickLanIp();
      server = http.createServer((req, res) => {
        try {
          const u = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
          if (u.searchParams.get('t') !== token) {
            res.writeHead(403, { 'Content-Type': 'text/plain' });
            return res.end('Forbidden');
          }
          if (req.method === 'GET' && u.pathname === '/') {
            const lang = (ctx.lang() || 'ar').slice(0, 2);
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
            return res.end(phoneHtml(token, lang));
          }
          if (req.method === 'GET' && u.pathname === '/pc-items') {
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
            return res.end(JSON.stringify(pcItems.map(({ id, type, name, text, thumb }) => ({ id, type, name, text, thumb }))));
          }
          if (req.method === 'GET' && u.pathname.startsWith('/download/')) {
            const id = decodeURIComponent(u.pathname.slice('/download/'.length));
            const item = pcItems.find(x => x.id === id && x.type === 'file');
            if (!item || !fs.existsSync(item.filePath)) { res.writeHead(404); return res.end('Not found'); }
            const stat = fs.statSync(item.filePath);
            res.writeHead(200, {
              'Content-Type': 'application/octet-stream',
              'Content-Length': stat.size,
              'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(item.name)}`
            });
            return fs.createReadStream(item.filePath).pipe(res);
          }
          if (req.method === 'POST' && u.pathname === '/upload') {
            const name = safeName(u.searchParams.get('name') || 'phone-file');
            const outPath = uniquePath(saveDir(), name);
            const ws = fs.createWriteStream(outPath);
            let bytes = 0;
            req.on('data', (chunk) => { bytes += chunk.length; });
            req.pipe(ws);
            ws.on('finish', () => {
              phoneItems.unshift({
                id: crypto.randomBytes(4).toString('hex'),
                type: 'file',
                name: path.basename(outPath),
                filePath: outPath,
                size: bytes,
                thumb: makeThumb(outPath),
                time: Date.now()
              });
              if (phoneItems.length > 40) phoneItems.pop();
              pushUpdate();
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ ok: true }));
            });
            ws.on('error', () => { res.writeHead(500); res.end('err'); });
            return;
          }
          if (req.method === 'POST' && u.pathname === '/text') {
            let body = '';
            req.on('data', (c) => { if (body.length < 200000) body += c.toString('utf8'); });
            req.on('end', () => {
              const txt = body.trim();
              if (txt) {
                phoneItems.unshift({ id: crypto.randomBytes(4).toString('hex'), type: 'text', text: txt, time: Date.now() });
                if (phoneItems.length > 40) phoneItems.pop();
                try { clipboard.writeText(txt); } catch {}
                pushUpdate();
              }
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ ok: true }));
            });
            return;
          }
          res.writeHead(404);
          res.end('Not found');
        } catch {
          try { res.writeHead(500); res.end('err'); } catch {}
        }
      });
      server.on('error', reject);
      server.listen(0, '0.0.0.0', () => {
        const addr = server.address();
        port = addr && addr.port ? addr.port : 0;
        lanUrl = `http://${lanIp}:${port}/?t=${token}`;
        startTunnel(port, token);
        resolve(currentState());
      });
    });
  }

  async function openDrop(w) {
    try {
      if (dropWin && !dropWin.isDestroyed()) { dropWin.focus(); return true; }
      const info = await ensureServer();
      const lang = (ctx.lang() || 'ar').slice(0, 2);
      const parent = w && w.win && !w.win.isDestroyed() ? w.win : undefined;
      dropWin = new BrowserWindow({
        width: 820,
        height: 580,
        minWidth: 680,
        minHeight: 480,
        parent,
        title: 'Kovano Drop — Phone ↔ PC',
        backgroundColor: '#0E1122',
        autoHideMenuBar: true,
        show: false,
        webPreferences: {
          contextIsolation: true,
          nodeIntegration: false,
          preload: path.join(__dirname, '..', 'preload.js')
        }
      });
      dropWin.setMenuBarVisibility(false);
      dropWin.loadFile(path.join(__dirname, '..', 'ui', 'drop.html'), { query: { url: info.url, lang } });
      const showNow = () => {
        try {
          if (!dropWin || dropWin.isDestroyed() || dropWin.isVisible()) return;
          if (parent && !parent.isDestroyed()) {
            const b = parent.getBounds();
            dropWin.setPosition(Math.round(b.x + (b.width - 820) / 2), Math.round(b.y + (b.height - 580) / 2));
          }
          dropWin.show();
        } catch {}
      };
      dropWin.once('ready-to-show', showNow);
      setTimeout(showNow, 300);
      dropWin.on('closed', () => { dropWin = null; stopServer(); });
      return true;
    } catch (e) {
      ctx.logLine('kovanodrop failed', e);
      return false;
    }
  }

  ctx.openDrop = openDrop;
  try { ipcMain.removeHandler('drop:open'); } catch {}
  ipcMain.handle('drop:open', (e) => openDrop(ctx.W(e)));
  try { ipcMain.removeHandler('drop:state'); } catch {}
  ipcMain.handle('drop:state', () => currentState());
  try { ipcMain.removeHandler('drop:pickFiles'); } catch {}
  ipcMain.handle('drop:pickFiles', async () => {
    const r = await dialog.showOpenDialog(dropWin || undefined, { properties: ['openFile', 'multiSelections'] });
    if (r.canceled || !r.filePaths) return { ok: false };
    for (const fp of r.filePaths) {
      let size = 0;
      try { size = fs.statSync(fp).size; } catch {}
      pcItems.unshift({
        id: crypto.randomBytes(4).toString('hex'),
        type: 'file',
        name: path.basename(fp),
        filePath: fp,
        size,
        thumb: makeThumb(fp),
        time: Date.now()
      });
    }
    pushUpdate();
    return { ok: true, count: r.filePaths.length };
  });
  try { ipcMain.removeHandler('drop:removePcItem'); } catch {}
  ipcMain.handle('drop:removePcItem', (_e, id) => {
    const i = pcItems.findIndex(x => x.id === id);
    if (i >= 0) { pcItems.splice(i, 1); pushUpdate(); }
    return true;
  });
  try { ipcMain.removeHandler('drop:shareText'); } catch {}
  ipcMain.handle('drop:shareText', (_e, text) => {
    const t = String(text || '').trim();
    if (!t) return { ok: false };
    pcItems.unshift({ id: crypto.randomBytes(4).toString('hex'), type: 'text', text: t, time: Date.now() });
    pushUpdate();
    return { ok: true };
  });
  try { ipcMain.removeHandler('drop:showFile'); } catch {}
  ipcMain.handle('drop:showFile', (_e, fp) => {
    if (fp && fs.existsSync(fp)) shell.showItemInFolder(fp);
    return true;
  });
  try { ipcMain.removeHandler('drop:copyText'); } catch {}
  ipcMain.handle('drop:copyText', (_e, t) => {
    try { clipboard.writeText(String(t || '')); } catch {}
    return true;
  });

  app.on('will-quit', stopServer);
};
