// محرّك التنزيل التوربو متعدد القنوات (Turbo Download Manager — 8 إلى 16 اتصالاً متوازياً)
// - يقسّم الملفات الكبيرة (مثل ISO ويندوز 11 والألعاب والملفات المضغوطة) إلى 16 جزءاً متوازياً مع كتابة مباشرة بالإزاحة (بدون دمج بطيء أو مضاعفة المساحة!)
// - يدعم «سرقة العمل الديناميكية» (Dynamic Work Stealing مثل IDM) لإبقاء كامل سرعة الإنترنت مستغلة حتى آخر ميغابايت
// - يدعم الإيقاف المؤقت والاستئناف الحقيقي (Pause/Resume) وإعادة المحاولة التلقائية للجزء المتعثر فقط
// - يعرض نافذة تقدّم عائمة أنيقة بأسلوب 3D زجاجي تشبه IDM مع شريط الأجزاء المتوازية والسرعة والوقت المتبقي
const { BrowserWindow, screen, ipcMain, shell } = require('electron');
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const MIN_TURBO_BYTES = 2 * 1024 * 1024; // 2 MB
const BIG_EXT_RE = /\.(iso|zip|rar|7z|exe|msi|dmg|pkg|tar|gz|xz|bin|img|mp4|mkv|mov|avi|apk|ipa|deb|rpm)$/i;

const httpAgent = new http.Agent({ keepAlive: true, maxSockets: 64 });
const httpsAgent = new https.Agent({ keepAlive: true, maxSockets: 64 });

function reqMod(u) { return u.startsWith('https:') ? https : http; }
function reqAgent(u) { return u.startsWith('https:') ? httpsAgent : httpAgent; }

// فحص سريع لدعم Range ومعرفة الرابط النهائي بعد التحويلات والحجم الدقيق
function probeUrl(startUrl, headers, maxHops = 6) {
  return new Promise((resolve) => {
    let hops = 0;
    const go = (url) => {
      if (hops++ > maxHops || !/^https?:\/\//i.test(url)) return resolve({ ok: false });
      try {
        const req = reqMod(url).request(url, {
          method: 'GET',
          agent: reqAgent(url),
          headers: { ...headers, Range: 'bytes=0-0', 'Accept-Encoding': 'identity' },
          timeout: 4000
        }, (res) => {
          res.resume();
          const code = res.statusCode || 0;
          if ([301, 302, 303, 307, 308].includes(code) && res.headers.location) {
            try { return go(new URL(res.headers.location, url).href); } catch { return resolve({ ok: false }); }
          }
          if (code === 206) {
            const cr = String(res.headers['content-range'] || '');
            const m = cr.match(/\/(\d+)$/);
            const total = m ? Number(m[1]) : 0;
            if (total >= MIN_TURBO_BYTES) {
              return resolve({ ok: true, finalUrl: url, total });
            }
          }
          resolve({ ok: false });
        });
        req.on('timeout', () => { try { req.destroy(); } catch {} resolve({ ok: false }); });
        req.on('error', () => resolve({ ok: false }));
        req.end();
      } catch {
        resolve({ ok: false });
      }
    };
    go(startUrl);
  });
}

class TurboTask {
  constructor({ id, url, finalUrl, name, savePath, total, headers, onUpdate, onDone }) {
    this.id = id;
    this.url = url;
    this.finalUrl = finalUrl || url;
    this.name = name;
    this.savePath = savePath;
    this.partPath = savePath + '.mbpart';
    this.total = total;
    this.headers = headers || {};
    this.onUpdate = onUpdate;
    this.onDone = onDone;

    this.conns = total >= 64 * 1024 * 1024 ? 16 : (total >= 16 * 1024 * 1024 ? 12 : 8);
    this.state = 'running'; // running | paused | done | canceled | error
    this.got = 0;
    this.speed = 0;
    this.eta = 0;
    this.error = '';

    // تقسيم الملف إلى أجزاء متساوية
    const chunk = Math.ceil(total / this.conns);
    this.segments = [];
    for (let i = 0; i < this.conns; i++) {
      const start = i * chunk;
      if (start >= total) break;
      const end = Math.min(total - 1, start + chunk - 1);
      this.segments.push({ idx: i, start, end, pos: start, active: false, retries: 0, req: null });
    }

    this.fd = null;
    this._lastBytes = 0;
    this._lastTs = Date.now();
    this._speedSamples = [];
    this._ticker = null;
    this._finished = false;
  }

  start() {
    try {
      fs.mkdirSync(path.dirname(this.savePath), { recursive: true });
      this.fd = fs.openSync(this.partPath, 'w+');
    } catch (e) {
      this._fail('Disk error: ' + e.message);
      return;
    }
    this.state = 'running';
    this._lastTs = Date.now();
    this._lastBytes = this.got;
    this._startTicker();
    for (const seg of this.segments) {
      if (seg.pos <= seg.end) this._runSegment(seg);
    }
    this._emit();
  }

  pause() {
    if (this.state !== 'running') return;
    this.state = 'paused';
    this.speed = 0;
    this.eta = 0;
    this._stopTicker();
    for (const seg of this.segments) {
      if (seg.req) { try { seg.req.destroy(); } catch {} seg.req = null; }
      seg.active = false;
    }
    this._emit();
  }

  resume() {
    if (this.state !== 'paused') return;
    if (this.fd == null) {
      try { this.fd = fs.openSync(this.partPath, 'r+'); } catch (e) { this._fail(e.message); return; }
    }
    this.state = 'running';
    this._lastTs = Date.now();
    this._lastBytes = this.got;
    this._speedSamples = [];
    this._startTicker();
    for (const seg of this.segments) {
      if (seg.pos <= seg.end && !seg.active) this._runSegment(seg);
    }
    this._emit();
  }

  cancel() {
    if (this._finished) return;
    this._finished = true;
    this.state = 'canceled';
    this.speed = 0;
    this.eta = 0;
    this._stopTicker();
    for (const seg of this.segments) {
      if (seg.req) { try { seg.req.destroy(); } catch {} seg.req = null; }
      seg.active = false;
    }
    this._closeFd();
    try { if (fs.existsSync(this.partPath)) fs.unlinkSync(this.partPath); } catch {}
    this._emit();
    if (this.onDone) this.onDone(this);
  }

  _closeFd() {
    if (this.fd != null) {
      try { fs.closeSync(this.fd); } catch {}
      this.fd = null;
    }
  }

  _startTicker() {
    this._stopTicker();
    this._ticker = setInterval(() => {
      if (this.state !== 'running') return;
      const now = Date.now();
      const dt = Math.max(0.15, (now - this._lastTs) / 1000);
      const delta = Math.max(0, this.got - this._lastBytes);
      this._lastBytes = this.got;
      this._lastTs = now;
      const inst = delta / dt;
      this._speedSamples.push(inst);
      if (this._speedSamples.length > 6) this._speedSamples.shift();
      this.speed = this._speedSamples.reduce((a, b) => a + b, 0) / this._speedSamples.length;
      const rem = Math.max(0, this.total - this.got);
      this.eta = this.speed > 1024 ? Math.ceil(rem / this.speed) : 0;
      this._emit();
    }, 350);
  }

  _stopTicker() {
    if (this._ticker) { clearInterval(this._ticker); this._ticker = null; }
  }

  _tryStealWork() {
    if (this.state !== 'running' || this.segments.length >= 24) return;
    // نبحث عن أكبر جزء متبقٍ لم ينتهِ بعد (> 1 MB) ونقسمه لنصفين لتسريع النهاية مثل IDM!
    let best = null, bestRem = 1024 * 1024;
    for (const s of this.segments) {
      const rem = s.end - s.pos;
      if (s.active && rem > bestRem) { bestRem = rem; best = s; }
    }
    if (!best) return;
    const mid = best.pos + Math.floor(bestRem / 2);
    const oldEnd = best.end;
    best.end = mid - 1;
    const newSeg = { idx: this.segments.length, start: mid, end: oldEnd, pos: mid, active: false, retries: 0, req: null };
    this.segments.push(newSeg);
    this._runSegment(newSeg);
  }

  _checkComplete() {
    if (this._finished || this.state !== 'running') return;
    const allDone = this.segments.every(s => s.pos > s.end);
    if (!allDone) return;
    this._finished = true;
    this._stopTicker();
    this._closeFd();
    try {
      if (fs.existsSync(this.savePath)) fs.unlinkSync(this.savePath);
      fs.renameSync(this.partPath, this.savePath);
      this.got = this.total;
      this.state = 'done';
      this.speed = 0;
      this.eta = 0;
      this._emit();
      if (this.onDone) this.onDone(this);
    } catch (e) {
      this._fail('Rename failed: ' + e.message);
    }
  }

  _fail(msg) {
    if (this._finished) return;
    this._finished = true;
    this.state = 'error';
    this.error = String(msg || 'Download failed');
    this.speed = 0;
    this.eta = 0;
    this._stopTicker();
    for (const seg of this.segments) {
      if (seg.req) { try { seg.req.destroy(); } catch {} seg.req = null; }
      seg.active = false;
    }
    this._closeFd();
    this._emit();
    if (this.onDone) this.onDone(this);
  }

  _runSegment(seg) {
    if (this.state !== 'running' || this._finished || seg.pos > seg.end) return;
    seg.active = true;
    const reqUrl = this.finalUrl;
    const req = reqMod(reqUrl).request(reqUrl, {
      method: 'GET',
      agent: reqAgent(reqUrl),
      headers: {
        ...this.headers,
        Range: `bytes=${seg.pos}-${seg.end}`,
        'Accept-Encoding': 'identity'
      },
      timeout: 25000
    }, (res) => {
      const code = res.statusCode || 0;
      if (code !== 206 && code !== 200) {
        res.resume();
        return this._retrySegment(seg, 'HTTP ' + code);
      }
      res.on('data', (chunk) => {
        if (this.state !== 'running' || this._finished || this.fd == null) {
          try { req.destroy(); } catch {}
          return;
        }
        const allowed = seg.end - seg.pos + 1;
        if (allowed <= 0) {
          try { req.destroy(); } catch {}
          return;
        }
        const writeLen = Math.min(chunk.length, allowed);
        try {
          fs.writeSync(this.fd, chunk, 0, writeLen, seg.pos);
          seg.pos += writeLen;
          this.got += writeLen;
          if (seg.pos > seg.end) {
            try { req.destroy(); } catch {}
          }
        } catch (e) {
          this._fail('Write error: ' + e.message);
        }
      });
      res.on('end', () => {
        seg.active = false;
        seg.req = null;
        if (this.state !== 'running' || this._finished) return;
        if (seg.pos > seg.end) {
          this._tryStealWork();
          this._checkComplete();
        } else {
          this._retrySegment(seg, 'stream ended early');
        }
      });
      res.on('error', (e) => {
        seg.active = false;
        seg.req = null;
        if (this.state === 'running' && !this._finished) {
          if (seg.pos > seg.end) { this._tryStealWork(); this._checkComplete(); }
          else this._retrySegment(seg, e.message);
        }
      });
    });

    seg.req = req;
    req.on('timeout', () => { try { req.destroy(); } catch {} });
    req.on('error', (e) => {
      seg.active = false;
      seg.req = null;
      if (this.state !== 'running' || this._finished) return;
      if (seg.pos > seg.end) { this._tryStealWork(); this._checkComplete(); }
      else this._retrySegment(seg, e.message);
    });
    req.end();
  }

  _retrySegment(seg, reason) {
    seg.active = false;
    seg.req = null;
    if (this.state !== 'running' || this._finished) return;
    seg.retries++;
    if (seg.retries > 6) {
      this._fail(reason || 'Connection lost');
      return;
    }
    setTimeout(() => {
      if (this.state === 'running' && !this._finished && seg.pos <= seg.end) this._runSegment(seg);
    }, Math.min(4000, seg.retries * 650));
  }

  snapshot() {
    const segs = this.segments.slice(0, 16).map(s => {
      const len = Math.max(1, s.end - s.start + 1);
      const done = Math.min(len, Math.max(0, s.pos - s.start));
      return Math.round((done / len) * 100);
    });
    return {
      id: this.id,
      name: this.name,
      url: this.url,
      path: this.savePath,
      total: this.total,
      got: Math.min(this.total, this.got),
      state: this.state,
      speed: Math.round(this.speed),
      eta: this.eta,
      turbo: true,
      conns: this.conns,
      segs,
      error: this.error
    };
  }

  _emit() {
    if (this.onUpdate) this.onUpdate(this.snapshot());
  }
}

// ---------- نافذة التقدّم العائمة ثلاثية الأبعاد (أسلوب IDM زجاجي 3D) ----------
const POP_L = {
  ar: { title: 'مدير التنزيل التوربو', pause: 'إيقاف مؤقت', resume: 'استئناف', cancel: 'إلغاء', open: 'فتح الملف', folder: 'فتح المجلد', done: 'اكتمل التنزيل بنجاح!', paused: 'متوقف مؤقتاً', error: 'فشل التنزيل', canceled: 'تم الإلغاء', speed: 'السرعة', eta: 'المتبقي', streams: 'قنوات متوازية' },
  en: { title: 'Turbo Download Manager', pause: 'Pause', resume: 'Resume', cancel: 'Cancel', open: 'Open file', folder: 'Show folder', done: 'Download complete!', paused: 'Paused', error: 'Download failed', canceled: 'Canceled', speed: 'Speed', eta: 'Remaining', streams: 'Parallel streams' },
  de: { title: 'Turbo Download-Manager', pause: 'Pause', resume: 'Fortsetzen', cancel: 'Abbrechen', open: 'Öffnen', folder: 'Ordner öffnen', done: 'Download abgeschlossen!', paused: 'Pausiert', error: 'Fehlgeschlagen', canceled: 'Abgebrochen', speed: 'Geschwindigkeit', eta: 'Verbleibend', streams: 'Parallele Kanäle' },
  fr: { title: 'Turbo Download Manager', pause: 'Pause', resume: 'Reprendre', cancel: 'Annuler', open: 'Ouvrir', folder: 'Dossier', done: 'Téléchargement terminé !', paused: 'En pause', error: 'Échec', canceled: 'Annulé', speed: 'Vitesse', eta: 'Restant', streams: 'Flux parallèles' },
  es: { title: 'Turbo Download Manager', pause: 'Pausar', resume: 'Reanudar', cancel: 'Cancelar', open: 'Abrir', folder: 'Carpeta', done: '¡Descarga completa!', paused: 'En pausa', error: 'Error', canceled: 'Cancelado', speed: 'Velocidad', eta: 'Restante', streams: 'Hilos paralelos' },
  it: { title: 'Turbo Download Manager', pause: 'Pausa', resume: 'Riprendi', cancel: 'Annulla', open: 'Apri file', folder: 'Mostra cartella', done: 'Download completato!', paused: 'In pausa', error: 'Errore', canceled: 'Annullato', speed: 'Velocità', eta: 'Rimanente', streams: 'Canali paralleli' },
  tr: { title: 'Turbo İndirme Yöneticisi', pause: 'Duraklat', resume: 'Devam et', cancel: 'İptal', open: 'Dosyayı aç', folder: 'Klasörde göster', done: 'İndirme tamamlandı!', paused: 'Duraklatıldı', error: 'Başarısız', canceled: 'İptal edildi', speed: 'Hız', eta: 'Kalan', streams: 'Paralel kanal' }
};

function buildPopupHtml(lang) {
  const L = POP_L[lang] || POP_L.en;
  const rtl = lang === 'ar';
  return `<!doctype html><html lang="${lang}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><style>
    *{box-sizing:border-box;margin:0;padding:0;font-family:"Segoe UI Variable","Segoe UI","Noto Sans Arabic",system-ui,sans-serif}
    html,body{width:100%;height:100%;background:transparent;overflow:hidden;user-select:none}
    .card{
      width:452px;margin:8px auto;padding:16px 18px 15px;border-radius:20px;color:#F2F4FF;
      background:radial-gradient(120% 90% at 50% 0%, rgba(139,124,255,.24) 0%, rgba(13,16,34,.96) 62%);
      border:1px solid rgba(255,255,255,.18);
      box-shadow:0 22px 52px rgba(0,0,0,.68), inset 0 1.5px 0 rgba(255,255,255,.26), inset 0 -2px 5px rgba(0,0,0,.45);
      -webkit-app-region:drag;
    }
    button{-webkit-app-region:no-drag}
    .top{display:flex;align-items:center;gap:11px;margin-bottom:12px}
    .ico{
      width:40px;height:40px;border-radius:13px;flex:none;display:grid;place-items:center;
      background:linear-gradient(145deg,#8B7CFF,#4F8CFF 58%,#2EE6D6);
      box-shadow:inset 0 1.5px 1px rgba(255,255,255,.6),0 8px 18px rgba(79,140,255,.45);
    }
    .ico svg{width:21px;height:21px;fill:none;stroke:#080A18;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}
    .ico.spin svg{animation:bob 1.1s ease-in-out infinite}
    @keyframes bob{0%,100%{transform:translateY(-2px)}50%{transform:translateY(2px)}}
    .head{flex:1;min-width:0}
    .title-row{display:flex;align-items:center;gap:6px}
    .fname{font-size:13.5px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .pill{
      flex:none;padding:2px 7px;border-radius:999px;font-size:10.5px;font-weight:800;letter-spacing:.3px;
      background:linear-gradient(135deg,rgba(46,230,214,.25),rgba(139,124,255,.25));
      border:1px solid rgba(46,230,214,.55);color:#7BF7EC;direction:ltr
    }
    .sub{font-size:11.5px;color:#A1A8CC;margin-top:2px}
    .winbtns{display:flex;gap:5px;flex:none}
    .wb{
      width:26px;height:26px;border-radius:8px;border:1px solid rgba(255,255,255,.12);
      background:rgba(255,255,255,.06);color:#C4CAE8;cursor:pointer;font-size:13px;display:grid;place-items:center
    }
    .wb:hover{background:rgba(255,255,255,.16);color:#fff}
    .stats{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:7px;font-variant-numeric:tabular-nums}
    .pct{font-size:22px;font-weight:800;background:linear-gradient(90deg,#fff,#9CC4FF,#6CF2E6);-webkit-background-clip:text;background-clip:text;color:transparent}
    .meta{font-size:12px;color:#C4CAE8;display:flex;gap:12px}
    .meta b{color:#7BF7EC;font-weight:700}
    .bar{
      height:10px;border-radius:999px;background:rgba(255,255,255,.08);overflow:hidden;
      box-shadow:inset 0 2px 4px rgba(0,0,0,.45);margin-bottom:8px
    }
    .bar>i{
      display:block;height:100%;width:0%;border-radius:999px;
      background:linear-gradient(90deg,#8B7CFF,#4F8CFF,#2EE6D6);
      box-shadow:0 0 14px rgba(46,230,214,.55);transition:width .22s ease
    }
    .segs{display:flex;gap:3px;height:6px;margin-bottom:13px}
    .segs>span{flex:1;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden;position:relative}
    .segs>span>i{display:block;height:100%;width:0%;background:linear-gradient(90deg,#7C6CFF,#2EE6D6);transition:width .25s}
    .acts{display:flex;gap:8px}
    .btn{
      flex:1;height:34px;border-radius:11px;border:1px solid rgba(255,255,255,.14);cursor:pointer;
      font:700 12.5px/1 inherit;color:#EEF0FF;
      background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(255,255,255,.04));
      box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 4px 10px rgba(0,0,0,.3);
      transition:transform .12s,border-color .15s,background .15s
    }
    .btn:hover{transform:translateY(-1px);border-color:rgba(139,124,255,.6)}
    .btn:active{transform:translateY(1px) scale(.97)}
    .btn.pri{background:linear-gradient(135deg,#8B7CFF,#4F8CFF);border-color:rgba(255,255,255,.32);color:#fff}
    .btn.bad:hover{border-color:#ff6b8b;background:rgba(224,70,106,.24)}
  </style></head><body>
    <div class="card">
      <div class="top">
        <div class="ico spin" id="ico"><svg viewBox="0 0 24 24"><path d="M12 3v12m0 0l-5-5m5 5l5-5"/><path d="M4 20h16"/></svg></div>
        <div class="head">
          <div class="title-row"><div class="fname" id="fname">—</div><span class="pill" id="pill" hidden>⚡ 16×</span></div>
          <div class="sub" id="sub">${L.title}</div>
        </div>
        <div class="winbtns">
          <button class="wb" id="minBtn" title="—">−</button>
          <button class="wb" id="clsBtn" title="×">×</button>
        </div>
      </div>
      <div class="stats">
        <div class="pct" id="pct">0%</div>
        <div class="meta"><span id="size">0 MB</span><b id="spd">0 MB/s</b><span id="eta"></span></div>
      </div>
      <div class="bar"><i id="bar"></i></div>
      <div class="segs" id="segs"></div>
      <div class="acts" id="acts">
        <button class="btn pri" id="pauseBtn">${L.pause}</button>
        <button class="btn bad" id="cancelBtn">${L.cancel}</button>
      </div>
    </div>
    <script>
      const L = ${JSON.stringify(L)};
      let cur = null;
      const fmt = (b) => { if (!b || b < 0) return '0 B'; const u=['B','KB','MB','GB']; let i=0; while(b>=1024&&i<3){b/=1024;i++;} return b.toFixed(i?1:0)+' '+u[i]; };
      const fmtT = (s) => { if (!s || s<=0) return ''; const h=Math.floor(s/3600), m=Math.floor((s%3600)/60), sc=s%60; return (h?h+':':'')+String(m).padStart(2,'0')+':'+String(sc).padStart(2,'0'); };
      window.__renderTurbo = (d) => {
        cur = d;
        document.getElementById('fname').textContent = d.name || 'Download';
        const pill = document.getElementById('pill');
        if (d.turbo) { pill.hidden = false; pill.textContent = '⚡ ' + (d.conns || 16) + '× TURBO'; } else { pill.hidden = true; }
        const pct = d.total ? Math.min(100, (d.got / d.total) * 100) : 0;
        document.getElementById('pct').textContent = (d.state === 'done' ? '100' : pct.toFixed(1)) + '%';
        document.getElementById('bar').style.width = (d.state === 'done' ? 100 : pct) + '%';
        document.getElementById('size').textContent = fmt(d.got) + (d.total ? ' / ' + fmt(d.total) : '');
        document.getElementById('spd').textContent = d.state === 'running' ? (fmt(d.speed) + '/s') : '';
        document.getElementById('eta').textContent = (d.state === 'running' && d.eta) ? ('⏱ ' + fmtT(d.eta)) : '';

        const ico = document.getElementById('ico');
        ico.classList.toggle('spin', d.state === 'running');

        const segBox = document.getElementById('segs');
        if (d.segs && d.segs.length) {
          segBox.style.display = 'flex';
          if (segBox.children.length !== d.segs.length) {
            segBox.innerHTML = d.segs.map(() => '<span><i></i></span>').join('');
          }
          d.segs.forEach((p, idx) => {
            const el = segBox.children[idx] && segBox.children[idx].firstChild;
            if (el) el.style.width = p + '%';
          });
        } else {
          segBox.style.display = 'none';
        }

        const sub = document.getElementById('sub');
        const pBtn = document.getElementById('pauseBtn');
        const cBtn = document.getElementById('cancelBtn');
        if (d.state === 'running') {
          sub.textContent = d.turbo ? ('⚡ ' + (d.conns || 16) + ' ' + L.streams) : L.title;
          pBtn.textContent = L.pause; pBtn.hidden = !d.canPause;
          cBtn.textContent = L.cancel; cBtn.className = 'btn bad';
          pBtn.onclick = () => window.turboAct && window.turboAct('pause', d.id);
          cBtn.onclick = () => window.turboAct && window.turboAct('cancel', d.id);
        } else if (d.state === 'paused') {
          sub.textContent = '⏸ ' + L.paused;
          pBtn.textContent = '▶ ' + L.resume; pBtn.hidden = false;
          cBtn.textContent = L.cancel; cBtn.className = 'btn bad';
          pBtn.onclick = () => window.turboAct && window.turboAct('resume', d.id);
          cBtn.onclick = () => window.turboAct && window.turboAct('cancel', d.id);
        } else if (d.state === 'done') {
          sub.textContent = '✅ ' + L.done;
          pBtn.textContent = '📂 ' + L.open; pBtn.hidden = false;
          cBtn.textContent = '📁 ' + L.folder; cBtn.className = 'btn';
          pBtn.onclick = () => window.turboAct && window.turboAct('open', d.path);
          cBtn.onclick = () => window.turboAct && window.turboAct('folder', d.path);
        } else {
          sub.textContent = d.state === 'canceled' ? L.canceled : (L.error + (d.error ? ': ' + d.error : ''));
          pBtn.hidden = true;
          cBtn.textContent = '×'; cBtn.className = 'btn';
          cBtn.onclick = () => window.close();
        }
      };
      document.getElementById('minBtn').onclick = () => window.turboAct && window.turboAct('min');
      document.getElementById('clsBtn').onclick = () => window.close();
    </script>
  </body></html>`;
}

function createPopupManager(ctx, handlers) {
  let popWin = null;
  let ready = false;
  let lastData = null;

  function ensurePopup() {
    if (popWin && !popWin.isDestroyed()) {
      try { if (!popWin.isVisible()) popWin.showInactive(); } catch {}
      return popWin;
    }
    ready = false;
    const lang = (ctx.lang() || 'ar').slice(0, 2);
    const wa = screen.getPrimaryDisplay().workArea;
    popWin = new BrowserWindow({
      width: 472,
      height: 256,
      x: Math.max(12, wa.x + wa.width - 486),
      y: Math.max(12, wa.y + wa.height - 270),
      frame: false,
      transparent: true,
      resizable: false,
      alwaysOnTop: true,
      skipTaskbar: false,
      show: false,
      webPreferences: {
        contextIsolation: false,
        nodeIntegration: false,
        sandbox: false
      }
    });
    popWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(buildPopupHtml(lang)));
    popWin.webContents.on('did-finish-load', () => {
      ready = true;
      popWin.webContents.executeJavaScript(`
        window.turboAct = (act, arg) => {
          document.title = '__TURBO_ACT__:' + JSON.stringify({ act, arg });
        };
      `).catch(() => {});
      if (lastData) push(lastData);
      try { popWin.showInactive(); } catch {}
    });
    popWin.on('page-title-updated', (_e, title) => {
      if (!String(title).startsWith('__TURBO_ACT__:')) return;
      try {
        const { act, arg } = JSON.parse(title.slice('__TURBO_ACT__:'.length));
        if (act === 'min') { try { popWin.minimize(); } catch {} return; }
        if (act === 'open' && arg) { shell.openPath(arg).catch(() => {}); return; }
        if (act === 'folder' && arg) { shell.showItemInFolder(arg); return; }
        if (handlers && handlers[act]) handlers[act](arg);
      } catch {}
    });
    popWin.on('closed', () => { popWin = null; ready = false; });
    return popWin;
  }

  function push(data) {
    lastData = data;
    if (!popWin || popWin.isDestroyed()) ensurePopup();
    if (ready && popWin && !popWin.isDestroyed()) {
      popWin.webContents.executeJavaScript(`window.__renderTurbo && window.__renderTurbo(${JSON.stringify(data)})`).catch(() => {});
    }
  }

  return { push, ensurePopup };
}

module.exports = { probeUrl, TurboTask, createPopupManager, MIN_TURBO_BYTES, BIG_EXT_RE };
