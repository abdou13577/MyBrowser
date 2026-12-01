// شريط التحكم الذكي للفيديو في Kovano (VideoPro)
// يعمل على YouTube وFacebook وInstagram وTikTok وأي فيديو HTML5:
// - التحكم بسرعة الفيديو حتى 4× (حتى في المواقع التي لا تدعم تغيير السرعة)
// - مضخّم الصوت حتى 400% (Volume Booster)
// - تكرار مقطع محدد (A-B Loop) للتعلم أو الموسيقى
// - التقاط صورة صافية بدقة الفيديو الأصلية (Video Frame Snapshot) بضغطة واحدة
const { app } = require('electron');

const VIDEOPRO_JS = `(() => {
  if (window.__kovVideoPro) return;
  window.__kovVideoPro = true;

  const SPEEDS = [1, 1.25, 1.5, 2, 3, 4, 0.5];
  const GAINS = [1, 1.5, 2, 3, 4];
  const audioMap = new WeakMap();
  const loopMap = new WeakMap();
  let curVideo = null;
  let hideTimer = null;
  let pill = null;
  let overPill = false;

  function ensurePill() {
    if (pill && pill.isConnected) return pill;
    pill = document.createElement('div');
    pill.id = '__kovVidPro';
    pill.style.cssText = [
      'position:fixed;z-index:2147483645;display:none;align-items:center;gap:4px;padding:4px 7px;',
      'border-radius:999px;background:rgba(14,17,34,.92);border:1px solid rgba(155,142,255,.45);',
      'box-shadow:0 10px 28px rgba(0,0,0,.55);color:#F3F5FF;font:700 11.5px/1 "Segoe UI",system-ui,sans-serif;',
      'user-select:none;transition:opacity .15s;backdrop-filter:blur(10px);direction:ltr;'
    ].join('');

    const mkBtn = (txt, title) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = txt;
      b.title = title;
      b.style.cssText = 'height:24px;padding:0 8px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.08);color:#F4F6FF;font:700 11px/1 inherit;cursor:pointer;white-space:nowrap;';
      b.onmouseenter = () => { b.style.background = 'rgba(139,124,255,.35)'; };
      b.onmouseleave = () => { b.style.background = b.dataset.act ? 'rgba(46,230,214,.32)' : 'rgba(255,255,255,.08)'; };
      return b;
    };

    const bSpeed = mkBtn('1×', 'Playback Speed (Right-click: 1×)');
    const bVol = mkBtn('🔊 100%', 'Volume Booster (up to 400%)');
    const bLoop = mkBtn('🔁 A-B', 'A-B Loop');
    const bSnap = mkBtn('📸', 'Capture HD Video Frame');

    bSpeed.onclick = (e) => {
      e.stopPropagation();
      if (!curVideo) return;
      const cur = curVideo.playbackRate || 1;
      const idx = SPEEDS.findIndex(s => Math.abs(s - cur) < 0.05);
      const next = SPEEDS[(idx + 1) % SPEEDS.length];
      curVideo.playbackRate = next;
      syncLabels();
    };
    bSpeed.oncontextmenu = (e) => {
      e.preventDefault(); e.stopPropagation();
      if (!curVideo) return;
      curVideo.playbackRate = 1;
      syncLabels();
    };

    bVol.onclick = (e) => {
      e.stopPropagation();
      if (!curVideo) return;
      try {
        let rec = audioMap.get(curVideo);
        if (!rec) {
          const AC = window.AudioContext || window.webkitAudioContext;
          const ac = new AC();
          const src = ac.createMediaElementSource(curVideo);
          const gain = ac.createGain();
          src.connect(gain);
          gain.connect(ac.destination);
          rec = { ac, gain, idx: 0 };
          audioMap.set(curVideo, rec);
        }
        if (rec.ac.state === 'suspended') rec.ac.resume().catch(() => {});
        rec.idx = (rec.idx + 1) % GAINS.length;
        rec.gain.gain.value = GAINS[rec.idx];
        syncLabels();
      } catch {
        bVol.textContent = '🔊 N/A';
      }
    };

    bLoop.onclick = (e) => {
      e.stopPropagation();
      if (!curVideo) return;
      let st = loopMap.get(curVideo);
      if (!st) {
        st = { a: curVideo.currentTime, b: null, fn: null };
        loopMap.set(curVideo, st);
      } else if (st.b === null) {
        const now = curVideo.currentTime;
        if (now <= st.a + 0.3) { loopMap.delete(curVideo); }
        else {
          st.b = now;
          st.fn = () => {
            if (!curVideo || !loopMap.has(curVideo)) return;
            const l = loopMap.get(curVideo);
            if (l && l.b !== null && curVideo.currentTime >= l.b) curVideo.currentTime = l.a;
          };
          curVideo.addEventListener('timeupdate', st.fn);
          curVideo.currentTime = st.a;
        }
      } else {
        if (st.fn) curVideo.removeEventListener('timeupdate', st.fn);
        loopMap.delete(curVideo);
      }
      syncLabels();
    };

    bSnap.onclick = (e) => {
      e.stopPropagation();
      if (!curVideo || !curVideo.videoWidth) return;
      try {
        const cv = document.createElement('canvas');
        cv.width = curVideo.videoWidth;
        cv.height = curVideo.videoHeight;
        cv.getContext('2d').drawImage(curVideo, 0, 0, cv.width, cv.height);
        const url = cv.toDataURL('image/png');
        const a = document.createElement('a');
        a.download = 'kovano-frame-' + Date.now() + '.png';
        a.href = url;
        a.click();
        bSnap.textContent = '✓';
        setTimeout(() => { bSnap.textContent = '📸'; }, 1000);
      } catch {
        bSnap.textContent = '⚠️';
        setTimeout(() => { bSnap.textContent = '📸'; }, 1000);
      }
    };

    pill._btns = { bSpeed, bVol, bLoop, bSnap };
    pill.append(bSpeed, bVol, bLoop, bSnap);
    pill.onmouseenter = () => { overPill = true; clearTimeout(hideTimer); };
    pill.onmouseleave = () => { overPill = false; scheduleHide(); };
    document.documentElement.append(pill);
    return pill;
  }

  function syncLabels() {
    if (!pill || !curVideo) return;
    const { bSpeed, bVol, bLoop } = pill._btns;
    const sp = Number((curVideo.playbackRate || 1).toFixed(2));
    bSpeed.textContent = sp + '×';
    bSpeed.dataset.act = sp !== 1 ? '1' : '';
    bSpeed.style.background = sp !== 1 ? 'rgba(46,230,214,.32)' : 'rgba(255,255,255,.08)';

    const rec = audioMap.get(curVideo);
    const g = rec ? GAINS[rec.idx] : 1;
    bVol.textContent = '🔊 ' + Math.round(g * 100) + '%';
    bVol.dataset.act = g > 1 ? '1' : '';
    bVol.style.background = g > 1 ? 'rgba(46,230,214,.32)' : 'rgba(255,255,255,.08)';

    const lp = loopMap.get(curVideo);
    if (!lp) { bLoop.textContent = '🔁 A-B'; bLoop.dataset.act = ''; bLoop.style.background = 'rgba(255,255,255,.08)'; }
    else if (lp.b === null) { bLoop.textContent = '🔁 A✓→B?'; bLoop.dataset.act = '1'; bLoop.style.background = 'rgba(255,193,7,.32)'; }
    else { bLoop.textContent = '🔁 A↔B'; bLoop.dataset.act = '1'; bLoop.style.background = 'rgba(46,230,214,.32)'; }
  }

  function positionFor(v) {
    const r = v.getBoundingClientRect();
    if (r.width < 200 || r.height < 120 || r.bottom < 0 || r.top > window.innerHeight) {
      if (pill) pill.style.display = 'none';
      return;
    }
    const p = ensurePill();
    p.style.display = 'flex';
    const top = Math.max(8, Math.min(window.innerHeight - 44, r.top + 10));
    const left = Math.max(8, Math.min(window.innerWidth - 260, r.left + r.width / 2 - 120));
    p.style.top = Math.round(top) + 'px';
    p.style.left = Math.round(left) + 'px';
    syncLabels();
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!overPill && pill) pill.style.display = 'none';
    }, 1800);
  }

  let lastMove = 0;
  document.addEventListener('pointermove', (e) => {
    const now = Date.now();
    if (now - lastMove < 120) return;
    lastMove = now;
    if (overPill) return;
    const vids = document.querySelectorAll('video');
    if (!vids.length) return;
    let hit = null;
    for (const v of vids) {
      const r = v.getBoundingClientRect();
      if (r.width >= 200 && r.height >= 120 && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
        hit = v; break;
      }
    }
    if (hit) {
      curVideo = hit;
      positionFor(hit);
      scheduleHide();
    }
  }, { passive: true });
})()`;

module.exports = (ctx) => {
  app.on('web-contents-created', (_e, wc) => {
    wc.on('dom-ready', () => {
      try {
        if (wc.isDestroyed()) return;
        const u = wc.getURL() || '';
        if (!/^https?:\/\//i.test(u)) return;
        wc.executeJavaScript(VIDEOPRO_JS).catch(() => {});
      } catch {}
    });
  });
  ctx.logLine('videopro: smart speed (4x), 400% volume boost, A-B loop & HD frame snap active');
};
