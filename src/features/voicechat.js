// الأوامر الصوتية الفورية والإملاء الصوتي فائق الدقة في MyBrowser
// - يلتقط الصوت بنقاء عالٍ (توجيه صامت عبر GainNode=0 لمنع كتم الصدى + تضخيم ذكي تلقائي للأصوات المنخفضة + مؤشر إشارة حي)
// - يتوقف تلقائياً بعد انتهاء الكلام بـ 1.45 ثانية (أو بالضغط يدوياً) لتنفيذ الأوامر بدون لمس!
// - يستخدم faster-whisper (large-v3-turbo على RTX GPU) عبر عامل سريع يبقى دافئاً لدقيقتين فقط ثم يغلق تلقائياً (صفر رام/VRAM في الخمول)
// - ينفّذ الأوامر فوراً (افتح اليوتيوب، افتح فيسبوك، افتح أي موقع، ابحث، اقسم الشاشة، الوضع الداكن...) من الشريط العلوي (🎤 أو Ctrl+Shift+M) أو من المساعد الذكي
const { app, ipcMain } = require('electron');
const cp = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { tryExecuteCommand } = require('./voicecmd');

const PYTHON_CANDIDATES = [
  'C:\\AI_Tools\\python\\python.exe',
  'python.exe',
  'python'
];

const L = {
  ar: {
    mic: 'أوامر صوتية فورية (Ctrl+Shift+M) — قل مثلاً: افتح اليوتيوب',
    stop: 'يستمع الآن… تكلّم وسينفّذ تلقائياً (أو اضغط للإيقاف)',
    busy: 'جارٍ الفهم والتنفيذ…',
    err: 'تعذّر الوصول للميكروفون أو التحويل',
    empty: 'لم يُسمع صوت واضح — قرّب الميكروفون وحاول مرة أخرى',
    listening: '🎤 تكلّم الآن… (مثلاً: افتح اليوتيوب، افتح فيسبوك)'
  },
  en: {
    mic: 'Instant Voice Commands (Ctrl+Shift+M) — e.g. "Open YouTube"',
    stop: 'Listening… speak and it runs automatically (or click to stop)',
    busy: 'Understanding & executing…',
    err: 'Could not access microphone or transcribe',
    empty: 'No clear speech detected — try speaking closer to the mic',
    listening: '🎤 Speak now… (e.g. Open YouTube, Open Facebook)'
  },
  de: {
    mic: 'Sofort-Sprachbefehle (Ctrl+Shift+M) — z. B. "Öffne YouTube"',
    stop: 'Hört zu… sprich einfach (oder klicken zum Stoppen)',
    busy: 'Verstehe & führe aus…',
    err: 'Mikrofon oder Erkennung fehlgeschlagen',
    empty: 'Keine klare Sprache erkannt — bitte lauter sprechen',
    listening: '🎤 Jetzt sprechen… (z. B. Öffne YouTube)'
  },
  fr: {
    mic: 'Commandes vocales instantanées (Ctrl+Shift+M)',
    stop: 'Écoute en cours… parlez maintenant',
    busy: 'Compréhension et exécution…',
    err: 'Erreur micro ou transcription',
    empty: 'Aucune voix claire détectée',
    listening: '🎤 Parlez maintenant…'
  },
  es: {
    mic: 'Comandos de voz instantáneos (Ctrl+Shift+M)',
    stop: 'Escuchando… habla ahora',
    busy: 'Entendiendo y ejecutando…',
    err: 'Error de micrófono o transcripción',
    empty: 'No se detectó voz clara',
    listening: '🎤 Habla ahora…'
  },
  it: {
    mic: 'Comandi vocali istantanei (Ctrl+Shift+M)',
    stop: 'In ascolto… parla ora',
    busy: 'Comprensione ed esecuzione…',
    err: 'Errore microfono o trascrizione',
    empty: 'Nessuna voce chiara rilevata',
    listening: '🎤 Parla ora…'
  },
  tr: {
    mic: 'Anlık Sesli Komutlar (Ctrl+Shift+M)',
    stop: 'Dinleniyor… şimdi konuşun',
    busy: 'Anlaşılıyor ve çalıştırılıyor…',
    err: 'Mikrofon veya çeviri hatası',
    empty: 'Net ses algılanmadı',
    listening: '🎤 Şimdi konuşun…'
  }
};

const CSS = `
  #mbxMicBtn, #mbxTopMicBtn {
    border: 1px solid rgba(139,124,255,.38);
    background: rgba(139,124,255,.15); color: #EEF0FF; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center; gap: 5px;
    flex-shrink: 0; font: 600 12px/1 inherit; transition: background .15s, border-color .15s, transform .12s, box-shadow .12s;
  }
  #mbxMicBtn { min-width: 38px; height: 38px; padding: 0 8px; border-radius: 11px; }
  #mbxTopMicBtn { height: 30px; min-width: 32px; padding: 0 8px; border-radius: 9px; margin-inline: 2px; }
  #mbxMicBtn:hover, #mbxTopMicBtn:hover { background: rgba(139,124,255,.3); border-color: #8B7CFF; }
  #mbxMicBtn.rec, #mbxTopMicBtn.rec { background: #E0466A; border-color: #ff9ab1; color: #fff; }
  #mbxMicBtn.busy, #mbxTopMicBtn.busy { background: rgba(79,140,255,.28); border-color: #4F8CFF; color: #EEF0FF; cursor: wait; }
  #mbxMicBtn svg, #mbxTopMicBtn svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.95; stroke-linecap: round; stroke-linejoin: round; flex: none; }
  .mbx-vu { width: 4px; height: 14px; border-radius: 3px; background: rgba(255,255,255,.32); overflow: hidden; display: inline-flex; align-items: flex-end; }
  .mbx-vu > i { display: block; width: 100%; height: 20%; background: #fff; border-radius: 3px; transition: height 75ms linear; }
  #chat .msg a.ext {
    display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; margin: 2px 0;
    border-radius: 8px; background: rgba(79,140,255,.16); border: 1px solid rgba(79,140,255,.38);
    color: #9BC2FF; text-decoration: none; font-weight: 600; cursor: pointer; transition: background .12s;
  }
  #chat .msg a.ext:hover { background: rgba(79,140,255,.3); color: #fff; }
`;

function injectScript(lbl) {
  return `(() => {
    const T = ${JSON.stringify(lbl)};
    if (!document.getElementById('mbxVoiceCss')) {
      const s = document.createElement('style'); s.id = 'mbxVoiceCss'; s.textContent = ${JSON.stringify(CSS)}; document.head.append(s);
    }
    if (window.__mbxVoiceReady) return;
    window.__mbxVoiceReady = true;

    const MIC_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3.5M8.5 21.5h7"/></svg>';
    const STOP_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor" stroke="none"/></svg>';

    const form = document.getElementById('askForm');
    const ta = document.getElementById('question');
    const btns = [];

    if (form && ta && !document.getElementById('mbxMicBtn')) {
      const b = document.createElement('button');
      b.id = 'mbxMicBtn'; b.type = 'button'; b.title = T.mic; b.setAttribute('aria-label', T.mic);
      b.innerHTML = MIC_SVG;
      const sub = form.querySelector('button[type="submit"]');
      form.insertBefore(b, sub || null);
      btns.push(b);
    }

    // زر أوامر صوتية سريع على الشريط العلوي لتنفيذ الأوامر فوراً بدون حتى فتح القائمة الجانبية
    const aiBtn = document.getElementById('btnAi') || document.getElementById('aiBtn') || document.querySelector('#bar .right, #bar .actions, #toolbar');
    if (aiBtn && !document.getElementById('mbxTopMicBtn')) {
      const tb = document.createElement('button');
      tb.id = 'mbxTopMicBtn'; tb.type = 'button'; tb.title = T.mic; tb.setAttribute('aria-label', T.mic);
      tb.innerHTML = MIC_SVG;
      if (aiBtn.id === 'btnAi' || aiBtn.id === 'aiBtn') {
        aiBtn.parentNode.insertBefore(tb, aiBtn);
      } else {
        aiBtn.insertBefore(tb, aiBtn.firstChild);
      }
      btns.push(tb);
    }

    let state = 'idle'; // idle | rec | busy
    let stream = null, actx = null, srcNode = null, proc = null, silentGain = null;
    let chunks = [], inRate = 48000, timer = null, sec = 0;
    let heardSpeech = false, speechFrames = 0, lastSpeechTs = 0, startedTs = 0;

    function encodeWav16k(buffers, srcRate) {
      let total = 0;
      for (const b of buffers) total += b.length;
      const merged = new Float32Array(total);
      let off = 0;
      for (const b of buffers) { merged.set(b, off); off += b.length; }

      // 1) إزالة إزاحة DC وحساب أعلى قمة صوتية
      let mean = 0;
      for (let i = 0; i < merged.length; i++) mean += merged[i];
      mean /= Math.max(1, merged.length);
      let peak = 0;
      for (let i = 0; i < merged.length; i++) {
        const v = merged[i] - mean;
        merged[i] = v;
        const av = Math.abs(v);
        if (av > peak) peak = av;
      }

      // 2) إذا كان التسجيل صمتاً تاماً لا نرسله أصلاً لمنع أي هلوسة نصية
      if (peak <= 0.0022) return '';

      // 3) تضخيم ذكي تلقائي (Auto-Normalize) للأصوات المنخفضة في ميكروفونات ويندوز
      const gain = (peak < 0.85) ? Math.min(18, 0.88 / peak) : 1;

      const targetRate = 16000;
      const ratio = srcRate / targetRate;
      const outLen = Math.max(1, Math.floor(merged.length / ratio));
      const samples = new Int16Array(outLen);
      for (let i = 0; i < outLen; i++) {
        const start = Math.floor(i * ratio);
        const end = Math.min(merged.length, Math.max(start + 1, Math.floor((i + 1) * ratio)));
        let sum = 0;
        for (let j = start; j < end; j++) sum += merged[j];
        const s = Math.max(-1, Math.min(1, (sum / (end - start)) * gain));
        samples[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
      }
      const buf = new ArrayBuffer(44 + samples.length * 2);
      const v = new DataView(buf);
      const ws = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
      ws(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); ws(8, 'WAVE');
      ws(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, targetRate, true); v.setUint32(28, targetRate * 2, true);
      v.setUint16(32, 2, true); v.setUint16(34, 16, true);
      ws(36, 'data'); v.setUint32(40, samples.length * 2, true);
      let p = 44;
      for (let i = 0; i < samples.length; i++, p += 2) v.setInt16(p, samples[i], true);
      const bytes = new Uint8Array(buf);
      let bin = '';
      for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
      return btoa(bin);
    }

    function cleanupAudio() {
      clearInterval(timer); timer = null;
      try { if (proc) { proc.disconnect(); proc.onaudioprocess = null; } } catch {}
      try { if (silentGain) silentGain.disconnect(); } catch {}
      try { if (srcNode) srcNode.disconnect(); } catch {}
      try { if (actx) actx.close(); } catch {}
      try { if (stream) stream.getTracks().forEach(t => t.stop()); } catch {}
      proc = silentGain = srcNode = actx = stream = null;
    }

    function setBtnsIdle() {
      state = 'idle';
      for (const b of btns) {
        b.classList.remove('rec', 'busy');
        b.style.boxShadow = '';
        b.innerHTML = MIC_SVG;
        b.title = T.mic;
      }
    }

    function setBtnsRec() {
      for (const b of btns) {
        b.classList.remove('busy');
        b.classList.add('rec');
        b.title = T.stop;
        b.innerHTML = STOP_SVG + '<span class="mbx-vu"><i></i></span><span class="mbx-t">0:00</span>';
      }
    }

    function setBtnsBusy() {
      for (const b of btns) {
        b.classList.remove('rec');
        b.classList.add('busy');
        b.style.boxShadow = '';
        b.innerHTML = '<span>⏳</span>';
        b.title = T.busy;
      }
    }

    function updateMeter(rms) {
      const pct = Math.min(100, Math.max(15, Math.round(rms * 1600)));
      const glow = Math.min(14, Math.round(rms * 240));
      for (const b of btns) {
        const bar = b.querySelector('.mbx-vu > i');
        if (bar) bar.style.height = pct + '%';
        b.style.boxShadow = glow > 2 ? ('0 0 0 ' + glow + 'px rgba(224,70,106,.38)') : '';
      }
    }

    async function startRecording() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 }
        });
        actx = new (window.AudioContext || window.webkitAudioContext)();
        inRate = actx.sampleRate || 48000;
        srcNode = actx.createMediaStreamSource(stream);
        proc = actx.createScriptProcessor(4096, 1, 1);
        silentGain = actx.createGain();
        silentGain.gain.value = 0; // توجيه صامت تماماً لمنع الصدى وكتم الصوت!
        chunks = [];
        heardSpeech = false;
        speechFrames = 0;
        startedTs = Date.now();
        lastSpeechTs = startedTs;

        proc.onaudioprocess = (ev) => {
          if (state !== 'rec') return;
          const ch = ev.inputBuffer.getChannelData(0);
          chunks.push(new Float32Array(ch));
          let sumSq = 0;
          for (let i = 0; i < ch.length; i++) sumSq += ch[i] * ch[i];
          const rms = Math.sqrt(sumSq / ch.length);
          updateMeter(rms);
          const now = Date.now();
          if (rms > 0.0085) {
            speechFrames++;
            lastSpeechTs = now;
            if (speechFrames >= 2) heardSpeech = true;
          } else if (heardSpeech && (now - lastSpeechTs) >= 1450 && (now - startedTs) >= 1200) {
            // توقف تلقائي ذكي بعد انتهاء الكلام لتنفيذ الأمر فوراً بدون لمس!
            stopAndTranscribe();
          }
        };

        srcNode.connect(proc);
        proc.connect(silentGain);
        silentGain.connect(actx.destination);

        state = 'rec';
        sec = 0;
        setBtnsRec();
        if (ta) ta.placeholder = T.listening;
        timer = setInterval(() => {
          sec++;
          const m = Math.floor(sec / 60), s = String(sec % 60).padStart(2, '0');
          for (const b of btns) {
            const sp = b.querySelector('.mbx-t');
            if (sp) sp.textContent = m + ':' + s;
          }
          if (sec >= 30) stopAndTranscribe();
        }, 1000);
      } catch {
        cleanupAudio();
        setBtnsIdle();
        if (ta) ta.placeholder = T.err;
      }
    }

    async function stopAndTranscribe() {
      if (state !== 'rec') return;
      const recorded = chunks;
      const rate = inRate;
      chunks = [];
      cleanupAudio();
      if (!recorded.length) { setBtnsIdle(); return; }
      state = 'busy';
      setBtnsBusy();
      try {
        const b64 = encodeWav16k(recorded, rate);
        if (!b64) {
          if (ta) {
            const oldPh = ta.placeholder;
            ta.placeholder = T.empty;
            setTimeout(() => { ta.placeholder = oldPh; }, 3500);
          }
          return;
        }
        const res = await (window.mbExtras && window.mbExtras.transcribeVoice ? window.mbExtras.transcribeVoice(b64) : null);
        if (res && res.ok) {
          if (res.executed) {
            // تم تنفيذ الأمر الصوتي فوراً! لا حاجة للكتابة أو الضغط على إرسال
            if (ta) {
              const oldPh = ta.placeholder;
              ta.placeholder = res.label || ('⚡ ' + (res.text || ''));
              setTimeout(() => { ta.placeholder = oldPh; }, 3000);
            }
          } else if (res.text && ta) {
            ta.value = res.text.trim();
            if (window.browser && window.browser.setSidebar) window.browser.setSidebar(true);
            if (form) {
              const submitBtn = form.querySelector('button[type="submit"]');
              if (submitBtn) setTimeout(() => submitBtn.click(), 60);
              else if (form.requestSubmit) setTimeout(() => form.requestSubmit(), 60);
            }
          }
        } else if (ta) {
          const oldPh = ta.placeholder;
          ta.placeholder = (res && res.error) || T.empty;
          setTimeout(() => { ta.placeholder = oldPh; }, 3500);
        }
      } catch {
        if (ta) {
          const oldPh = ta.placeholder;
          ta.placeholder = T.err;
          setTimeout(() => { ta.placeholder = oldPh; }, 3500);
        }
      } finally {
        setBtnsIdle();
      }
    }

    function toggleVoice() {
      if (state === 'busy') return;
      if (state === 'rec') stopAndTranscribe();
      else startRecording();
    }

    for (const b of btns) b.onclick = toggleVoice;
    window.__mbxToggleVoice = toggleVoice;

    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'M' || e.key === 'm' || e.code === 'KeyM')) {
        e.preventDefault();
        toggleVoice();
      }
    });
  })()`;
}

// عامل Python دافئ وسريع: يحمّل faster-whisper مرة واحدة ويخدم الطلبات خلال ~0.25 ثانية، ثم يغلق تلقائياً بعد دقيقتين من الخمول لتصفير استهلاك الذاكرة وبطاقة الرسوميات!
const PY_WORKER = `
import os, sys, glob, json, site, wave, array, math
for sp in site.getsitepackages():
    for d in glob.glob(os.path.join(sp, "nvidia", "*", "bin")):
        if os.path.isdir(d):
            try: os.add_dll_directory(d)
            except Exception: pass
            os.environ["PATH"] = d + os.pathsep + os.environ.get("PATH", "")

from faster_whisper import WhisperModel

PROMPT = "افتح اليوتيوب، افتح فيسبوك، افتح انستغرام، افتح تيك توك، افتح واتساب، افتح جوجل، افتح جيميل، افتح كلاين انزايجن، افتح أمازون، افتح إيباي، افتح موقع، ابحث عن، أغلق التبويب، الوضع الداكن، اقسم الشاشة. YouTube, Facebook, Instagram, TikTok, WhatsApp, Google, Gmail, Kleinanzeigen, AutoScout24, Amazon, eBay, Netflix, ChatGPT."
HALLUCINATIONS = {"اشتركوا في القناة", "شكراً للمشاهدة", "شكرا للمشاهدة", "ترجمة نانسي قنقر", "Thank you for watching.", "Thanks for watching."}

def wav_rms(p):
    try:
        with wave.open(p, "rb") as wf:
            raw = wf.readframes(wf.getnframes())
        arr = array.array("h", raw)
        if not arr: return 0.0
        return math.sqrt(sum(x * x for x in arr) / len(arr)) / 32768.0
    except Exception:
        return 0.0

model = None
for cfg in [("large-v3-turbo", "cuda", "int8_float16"), ("large-v3-turbo", "cpu", "int8"), ("base", "cpu", "int8")]:
    try:
        model = WhisperModel(cfg[0], device=cfg[1], compute_type=cfg[2])
        break
    except Exception:
        continue

def emit(obj):
    sys.stdout.buffer.write((json.dumps(obj, ensure_ascii=False) + "\\n").encode("utf-8"))
    sys.stdout.buffer.flush()

if model is None:
    emit({"ready": False, "error": "whisper init failed"})
    sys.exit(1)

emit({"ready": True})

for line in sys.stdin:
    wav_path = line.strip()
    if not wav_path or wav_path == "__EXIT__":
        break
    try:
        rms = wav_rms(wav_path)
        if rms < 0.0025:
            emit({"ok": True, "text": "", "lang": ""})
            continue
        segs, info = model.transcribe(
            wav_path,
            vad_filter=True,
            vad_parameters={"threshold": 0.22, "min_speech_duration_ms": 120, "min_silence_duration_ms": 350},
            beam_size=5,
            no_speech_threshold=0.6,
            condition_on_previous_text=False,
            initial_prompt=PROMPT
        )
        text = " ".join(s.text.strip() for s in segs if s.text and getattr(s, "no_speech_prob", 0.0) < 0.72).strip()
        if not text and rms >= 0.01:
            segs2, info = model.transcribe(
                wav_path,
                vad_filter=False,
                beam_size=5,
                no_speech_threshold=0.6,
                condition_on_previous_text=False,
                initial_prompt=PROMPT
            )
            text = " ".join(s.text.strip() for s in segs2 if s.text and getattr(s, "no_speech_prob", 0.0) < 0.72).strip()
        if text in HALLUCINATIONS:
            text = ""
        emit({"ok": True, "text": text, "lang": info.language})
    except Exception as e:
        emit({"ok": False, "error": str(e)[:140]})
`;

let worker = null;
let workerReady = null;
let idleTimer = null;
let pendingResolve = null;
let lineBuf = '';
let queue = Promise.resolve();

function killWorker() {
  clearTimeout(idleTimer); idleTimer = null;
  if (worker) {
    try { worker.stdin.write('__EXIT__\n'); } catch {}
    try { worker.kill(); } catch {}
  }
  worker = null;
  workerReady = null;
  lineBuf = '';
  if (pendingResolve) {
    const r = pendingResolve;
    pendingResolve = null;
    r({ ok: false, error: 'worker closed' });
  }
}

function resetIdleTimer() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(killWorker, 120000); // إغلاق تلقائي بعد دقيقتين من عدم الاستخدام لصفر استهلاك رام/VRAM
}

function ensureWorker() {
  if (worker && workerReady) return workerReady;
  const py = PYTHON_CANDIDATES.find(p => p.includes('\\') ? fs.existsSync(p) : true) || 'python';
  worker = cp.spawn(py, ['-u', '-c', PY_WORKER], {
    windowsHide: true,
    env: { ...process.env, PYTHONIOENCODING: 'utf-8', HF_HUB_DISABLE_TELEMETRY: '1', HF_HUB_DISABLE_SYMLINKS_WARNING: '1' }
  });
  lineBuf = '';

  workerReady = new Promise((resolve) => {
    let settled = false;
    const done = (ok) => { if (!settled) { settled = true; resolve(ok); } };
    const bootTimer = setTimeout(() => { killWorker(); done(false); }, 35000);

    worker.stdout.on('data', (chunk) => {
      lineBuf += chunk.toString('utf8');
      let nl;
      while ((nl = lineBuf.indexOf('\n')) !== -1) {
        const line = lineBuf.slice(0, nl).trim();
        lineBuf = lineBuf.slice(nl + 1);
        if (!line) continue;
        let obj = null;
        try { obj = JSON.parse(line); } catch { continue; }
        if (!settled && Object.prototype.hasOwnProperty.call(obj, 'ready')) {
          clearTimeout(bootTimer);
          done(!!obj.ready);
        } else if (pendingResolve) {
          const r = pendingResolve;
          pendingResolve = null;
          r(obj);
        }
      }
    });

    worker.on('error', () => { clearTimeout(bootTimer); killWorker(); done(false); });
    worker.on('close', () => { clearTimeout(bootTimer); killWorker(); done(false); });
  });

  return workerReady;
}

function transcribeWavFile(wavPath) {
  const run = async () => {
    const ok = await ensureWorker();
    if (!ok || !worker || !worker.stdin.writable) {
      return { ok: false, error: 'whisper unavailable' };
    }
    resetIdleTimer();
    return await new Promise((resolve) => {
      const t = setTimeout(() => {
        if (pendingResolve) { pendingResolve = null; killWorker(); resolve({ ok: false, error: 'timeout' }); }
      }, 30000);
      pendingResolve = (res) => { clearTimeout(t); resetIdleTimer(); resolve(res); };
      try {
        worker.stdin.write(wavPath + '\n');
      } catch (e) {
        clearTimeout(t); pendingResolve = null; killWorker();
        resolve({ ok: false, error: e.message });
      }
    });
  };
  queue = queue.then(run, run);
  return queue;
}

module.exports = (ctx) => {
  const code = () => (ctx.lang() || 'ar').slice(0, 2);
  try { app.on('will-quit', killWorker); } catch {}

  try { ipcMain.removeHandler('voice:transcribe'); } catch {}
  ipcMain.handle('voice:transcribe', async (e, b64) => {
    if (!b64 || typeof b64 !== 'string') return { ok: false, error: 'empty' };
    const w = ctx.W ? ctx.W(e) : null;
    const tmp = path.join(os.tmpdir(), `mb_voice_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.wav`);
    try {
      fs.writeFileSync(tmp, Buffer.from(b64, 'base64'));
      const res = await transcribeWavFile(tmp);
      if (res && res.ok && res.text) {
        const exec = await tryExecuteCommand(ctx, w, res.text, { source: 'voice' });
        if (exec && exec.executed) {
          return { ok: true, text: res.text, lang: res.lang, executed: true, label: exec.label, url: exec.url };
        }
      }
      return res;
    } catch (err) {
      return { ok: false, error: err.message };
    } finally {
      try { fs.unlinkSync(tmp); } catch {}
    }
  });

  ctx.toggleVoice = (w) => {
    try {
      if (w && w.ui && !w.ui.webContents.isDestroyed()) {
        w.ui.webContents.executeJavaScript('window.__mbxToggleVoice && window.__mbxToggleVoice()').catch(() => {});
      }
    } catch {}
  };

  ctx.hooks.windowReady.push((w) => {
    try {
      if (!w || !w.ui || w.ui.webContents.isDestroyed()) return;
      const lbl = L[code()] || L.en;
      w.ui.webContents.executeJavaScript(injectScript(lbl)).catch(() => {});
    } catch {}
  });
};
