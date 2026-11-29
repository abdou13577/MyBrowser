// مُنقذ الكتابة التلقائي (Form Crash Rescue)
// يحفظ مؤقتاً ما تكتبه في الحقول الطويلة (رسائل، نماذج، وصف منتجات) دون لمس كلمات السر أو المواقع الحساسة
// إذا أُعيد تحميل الصفحة أو أُغلق التبويب بالخطأ، يعرض شريطاً لطيفاً لاستعادة كل ما كتبته بنقرة واحدة!
const L = {
  ar: { found: (n) => `🛟 تم العثور على نص محفوظ (${n} حرف)`, restore: 'استعادة', dismiss: 'تجاهل' },
  en: { found: (n) => `🛟 Saved draft found (${n} chars)`, restore: 'Restore', dismiss: 'Dismiss' },
  de: { found: (n) => `🛟 Gespeicherter Text (${n} Zeichen)`, restore: 'Wiederherstellen', dismiss: 'Verwerfen' },
  fr: { found: (n) => `🛟 Brouillon trouvé (${n} car.)`, restore: 'Restaurer', dismiss: 'Ignorer' },
  es: { found: (n) => `🛟 Borrador guardado (${n} car.)`, restore: 'Restaurar', dismiss: 'Descartar' },
  it: { found: (n) => `🛟 Bozza salvata (${n} car.)`, restore: 'Ripristina', dismiss: 'Ignora' },
  tr: { found: (n) => `🛟 Kayıtlı taslak (${n} karakter)`, restore: 'Geri yükle', dismiss: 'Kapat' }
};

function rescueScript(lbl, rtl) {
  return `(() => {
    if (window.__mbFormRescue) return;
    window.__mbFormRescue = true;
    const T = ${JSON.stringify(lbl)}, RTL = ${JSON.stringify(rtl)};
    const KEY = '__mb_rescue:' + location.origin + location.pathname;
    const SENSITIVE = /pass|pwd|secret|token|otp|pin|cvv|cvc|card|iban|ssn|credit/i;

    const isSafeField = (el) => {
      if (!el) return false;
      const tag = el.tagName;
      if (tag === 'TEXTAREA') {
        const id = (el.name || '') + ' ' + (el.id || '') + ' ' + (el.autocomplete || '');
        return !SENSITIVE.test(id);
      }
      if (tag === 'INPUT') {
        const tp = (el.type || 'text').toLowerCase();
        if (tp !== 'text' && tp !== 'search') return false;
        const id = (el.name || '') + ' ' + (el.id || '') + ' ' + (el.autocomplete || '');
        return !SENSITIVE.test(id);
      }
      if (el.isContentEditable) return true;
      return false;
    };

    const keyOf = (el, idx) => (el.id ? '#' + el.id : el.name ? '@' + el.name : el.tagName + ':' + idx);
    const valOf = (el) => el.isContentEditable ? (el.innerText || '') : (el.value || '');
    const setVal = (el, val) => {
      if (el.isContentEditable) { el.innerText = val; }
      else {
        const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        const desc = Object.getOwnPropertyDescriptor(proto, 'value');
        if (desc && desc.set) desc.set.call(el, val); else el.value = val;
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };

    let deb = null;
    document.addEventListener('input', (e) => {
      const el = e.target;
      if (!isSafeField(el)) return;
      clearTimeout(deb);
      deb = setTimeout(() => {
        try {
          const all = [...document.querySelectorAll('textarea, input[type="text"], [contenteditable="true"]')].filter(isSafeField);
          const data = {};
          let chars = 0;
          all.forEach((f, i) => {
            const v = valOf(f);
            if (v && v.trim().length >= 25) { data[keyOf(f, i)] = v.slice(0, 15000); chars += v.length; }
          });
          if (chars >= 25) localStorage.setItem(KEY, JSON.stringify({ ts: Date.now(), chars, data }));
        } catch {}
      }, 1200);
    }, { passive: true, capture: true });

    // مسح المسودة تلقائياً عند إرسال النموذج بنجاح
    document.addEventListener('submit', () => { try { localStorage.removeItem(KEY); } catch {} }, true);

    // فحص عند فتح الصفحة: هل توجد مسودة محفوظة غير فارغة؟
    setTimeout(() => {
      try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return;
        const saved = JSON.parse(raw);
        if (!saved || !saved.data || (Date.now() - (saved.ts || 0)) > 48 * 3600e3) { localStorage.removeItem(KEY); return; }
        const all = [...document.querySelectorAll('textarea, input[type="text"], [contenteditable="true"]')].filter(isSafeField);
        const targets = [];
        all.forEach((f, i) => {
          const k = keyOf(f, i);
          if (saved.data[k] && valOf(f).trim().length < 5) targets.push({ el: f, val: saved.data[k] });
        });
        if (!targets.length) return;
        const bar = document.createElement('div');
        bar.id = '__mbRescueBar';
        bar.style.cssText = 'position:fixed;bottom:18px;inset-inline-end:18px;z-index:2147483646;display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:14px;background:#11132A;color:#EEF0FF;border:1px solid rgba(139,124,255,.5);box-shadow:0 14px 36px rgba(0,0,0,.6);font:600 13px/1.3 "Segoe UI","Noto Sans Arabic",system-ui,sans-serif;direction:' + (RTL ? 'rtl' : 'ltr') + ';';
        const sp = document.createElement('span'); sp.textContent = T.found.replace('{n}', String(saved.chars || 0));
        const bOk = document.createElement('button'); bOk.type = 'button'; bOk.textContent = T.restore;
        bOk.style.cssText = 'height:30px;padding:0 12px;border:0;border-radius:8px;background:linear-gradient(120deg,#8B7CFF,#4F8CFF 55%,#2EE6D6);color:#090A16;font:700 12.5px/1 inherit;cursor:pointer;';
        bOk.onclick = () => { targets.forEach(t => setVal(t.el, t.val)); bar.remove(); };
        const bNo = document.createElement('button'); bNo.type = 'button'; bNo.textContent = T.dismiss;
        bNo.style.cssText = 'height:30px;padding:0 10px;border:1px solid rgba(255,255,255,.16);border-radius:8px;background:rgba(255,255,255,.06);color:#A3A8C8;font:600 12px/1 inherit;cursor:pointer;';
        bNo.onclick = () => { try { localStorage.removeItem(KEY); } catch {} bar.remove(); };
        bar.append(sp, bOk, bNo);
        document.documentElement.append(bar);
      } catch {}
    }, 900);
  })()`;
}

module.exports = (ctx) => {
  ctx.hooks.navigated.push((w, _id, wc, url) => {
    try {
      if (!w || w.guest || !wc || wc.isDestroyed()) return;
      if (!/^https?:\/\//i.test(url || '') || /\.mybrowser\.invalid\b/i.test(url)) return;
      if (ctx.isSensitive && ctx.isSensitive(url)) return;
      const code = (ctx.lang() || 'en').slice(0, 2);
      const raw = L[code] || L.en;
      const lbl = { found: raw.found('{n}'), restore: raw.restore, dismiss: raw.dismiss };
      wc.executeJavaScript(rescueScript(lbl, ctx.isRTL())).catch(() => {});
    } catch {}
  });
};
