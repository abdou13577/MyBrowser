// صفحة البداية: الساعة + البحث + اختصارات المواقع (تُضاف وتُحذف وتُحفظ)
const code = I18N.pick(new URLSearchParams(location.search).get('lang') || navigator.language);
const L = I18N.dict(code);
document.documentElement.lang = code;
document.documentElement.dir = I18N.LANGS[code].dir;
document.title = L.newTab;
document.getElementById('q').placeholder = L.searchGoogle;
document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = L[el.dataset.i18n] || el.textContent; });

document.getElementById('appsLbl').textContent = ({ ar: 'التطبيقات', en: 'Apps', de: 'Apps', it: 'App', fr: 'Applications', es: 'Apps', tr: 'Uygulamalar' })[code] || 'Apps';
document.getElementById('historyLbl').textContent = ({ ar: 'السجل', en: 'History', de: 'Verlauf', it: 'Cronologia', fr: 'Historique', es: 'Historial', tr: 'Geçmiş' })[code] || 'History';
document.getElementById('downloadsLbl').textContent = ({ ar: 'التنزيلات', en: 'Downloads', de: 'Downloads', it: 'Download', fr: 'Téléchargements', es: 'Descargas', tr: 'İndirilenler' })[code] || 'Downloads';
document.getElementById('backupLbl').textContent = ({ ar: 'نسخة احتياطية', en: 'Backup', de: 'Sicherung', it: 'Backup', fr: 'Sauvegarde', es: 'Copia', tr: 'Yedek' })[code] || 'Backup';
document.getElementById('wsLbl').textContent = ({ ar: 'مساحات العمل', en: 'Workspaces', de: 'Bereiche', it: 'Spazi', fr: 'Espaces', es: 'Espacios', tr: 'Alanlar' })[code] || 'Workspaces';
document.getElementById('snapsLbl').textContent = ({ ar: 'الذاكرة بدون إنترنت', en: 'Offline Memory', de: 'Offline', it: 'Offline', fr: 'Hors ligne', es: 'Sin conexión', tr: 'Çevrimdışı' })[code] || 'Offline';
document.getElementById('radarLbl').textContent = ({ ar: 'مراقب الأسعار', en: 'Price Radar', de: 'Preis-Radar', it: 'Radar prezzi', fr: 'Radar prix', es: 'Radar precios', tr: 'Fiyat Radarı' })[code] || 'Price Radar';
document.getElementById('focusLbl').textContent = ({ ar: 'مؤقّت الانضباط', en: 'Focus Guard', de: 'Zeitlimit', it: 'Focus', fr: 'Focus', es: 'Enfoque', tr: 'Odak' })[code] || 'Focus';
document.getElementById('watchLbl').textContent = ({ ar: 'رادار الصفحات', en: 'Page Watcher', de: 'Seiten-Wächter', it: 'Monitor pagine', fr: 'Radar pages', es: 'Vigía páginas', tr: 'Sayfa Radarı' })[code] || 'Watcher';

const tick = () => {
  const d = new Date();
  document.getElementById('clock').textContent = d.toLocaleTimeString(code, { hour: '2-digit', minute: '2-digit', hour12: false });
  const h = d.getHours();
  document.getElementById('greet').textContent = h < 5 ? L.greetNight : h < 12 ? L.greetMorning : h < 18 ? L.greetDay : L.greetEvening;
};
tick(); setInterval(tick, 10000);

// ===== بطاقة الطقس الحية 3D ولوحة طقس العالم التفاعلية (بحث عن أي مدينة + توقعات 5 أيام + مدن محفوظة) =====
(() => {
  const WX_LOC_KEY = 'kovano.weather.loc.v2';
  const WX_SAVED_KEY = 'kovano.weather.saved.v2';
  const WX_CACHE_KEY = 'kovano.weather.cache.v2';

  const card = document.getElementById('wxCard');
  const panel = document.getElementById('wxPanel');
  const backdrop = document.getElementById('wxBackdrop');
  if (!card || !panel) return;

  const UI = {
    ar: { title: '🌍 طقس العالم', ph: 'ابحث عن أي مدينة أو قرية في العالم...', feel: 'الإحساس', hum: 'الرطوبة', wind: 'الرياح', pin: '★ حفظ المدينة', pinned: '✓ محفوظة', auto: 'تحديد موقعي تلقائياً', clear: 'صافٍ', partly: 'غائم جزئياً', cloudy: 'غائم', fog: 'ضباب', rain: 'ممطر', snow: 'ثلوج', storm: 'عاصفة' },
    en: { title: '🌍 World Weather', ph: 'Search any city in the world...', feel: 'Feels like', hum: 'Humidity', wind: 'Wind', pin: '★ Pin city', pinned: '✓ Pinned', auto: 'Auto-detect location', clear: 'Clear', partly: 'Partly cloudy', cloudy: 'Cloudy', fog: 'Fog', rain: 'Rain', snow: 'Snow', storm: 'Storm' },
    de: { title: '🌍 Weltwetter', ph: 'Beliebige Stadt weltweit suchen...', feel: 'Gefühlt', hum: 'Feuchte', wind: 'Wind', pin: '★ Merken', pinned: '✓ Gemerkt', auto: 'Standort erkennen', clear: 'Klar', partly: 'Teils bewölkt', cloudy: 'Bewölkt', fog: 'Nebel', rain: 'Regen', snow: 'Schnee', storm: 'Gewitter' },
    fr: { title: '🌍 Météo mondiale', ph: 'Rechercher n’importe quelle ville...', feel: 'Ressenti', hum: 'Humidité', wind: 'Vent', pin: '★ Épingler', pinned: '✓ Épinglée', auto: 'Ma position', clear: 'Clair', partly: 'Peu nuageux', cloudy: 'Nuageux', fog: 'Brouillard', rain: 'Pluie', snow: 'Neige', storm: 'Orage' },
    es: { title: '🌍 Clima mundial', ph: 'Buscar cualquier ciudad del mundo...', feel: 'Sensación', hum: 'Humedad', wind: 'Viento', pin: '★ Guardar', pinned: '✓ Guardada', auto: 'Detectar ubicación', clear: 'Despejado', partly: 'Parcialmente nublado', cloudy: 'Nublado', fog: 'Niebla', rain: 'Lluvia', snow: 'Nieve', storm: 'Tormenta' },
    it: { title: '🌍 Meteo nel mondo', ph: 'Cerca qualsiasi città nel mondo...', feel: 'Percepita', hum: 'Umidità', wind: 'Vento', pin: '★ Salva città', pinned: '✓ Salvata', auto: 'Rileva posizione', clear: 'Sereno', partly: 'Poco nuvoloso', cloudy: 'Nuvoloso', fog: 'Nebbia', rain: 'Pioggia', snow: 'Neve', storm: 'Temporale' },
    tr: { title: '🌍 Dünya Hava Durumu', ph: 'Dünyada herhangi bir şehir ara...', feel: 'Hissedilen', hum: 'Nem', wind: 'Rüzgar', pin: '★ Kaydet', pinned: '✓ Kayıtlı', auto: 'Konumumu bul', clear: 'Açık', partly: 'Parçalı bulutlu', cloudy: 'Bulutlu', fog: 'Sisli', rain: 'Yağmurlu', snow: 'Karlı', storm: 'Fırtına' }
  }[code] || { title: '🌍 World Weather', ph: 'Search any city...', feel: 'Feels like', hum: 'Humidity', wind: 'Wind', pin: '★ Pin', pinned: '✓ Pinned', auto: 'Auto-detect', clear: 'Clear', partly: 'Partly cloudy', cloudy: 'Cloudy', fog: 'Fog', rain: 'Rain', snow: 'Snow', storm: 'Storm' };

  document.getElementById('wxPanelTitle').textContent = UI.title;
  document.getElementById('wxSearchIn').placeholder = UI.ph;
  document.getElementById('wxLblFeel').textContent = UI.feel;
  document.getElementById('wxLblHum').textContent = UI.hum;
  document.getElementById('wxLblWind').textContent = UI.wind;
  document.getElementById('wxAutoBtn').title = UI.auto;

  function mapWmo(wmo, isDay) {
    if (wmo === 0) return [isDay ? '☀️' : '🌙', UI.clear];
    if (wmo <= 2) return [isDay ? '⛅' : '☁️', UI.partly];
    if (wmo === 3) return ['☁️', UI.cloudy];
    if (wmo === 45 || wmo === 48) return ['🌫️', UI.fog];
    if ((wmo >= 51 && wmo <= 67) || (wmo >= 80 && wmo <= 82)) return ['🌧️', UI.rain];
    if ((wmo >= 71 && wmo <= 77) || (wmo >= 85 && wmo <= 86)) return ['❄️', UI.snow];
    if (wmo >= 95) return ['⛈️', UI.storm];
    return ['⛅', UI.partly];
  }

  let curLoc = null;
  const loadSaved = () => { try { const a = JSON.parse(localStorage.getItem(WX_SAVED_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
  const saveSaved = (a) => { try { localStorage.setItem(WX_SAVED_KEY, JSON.stringify(a.slice(0, 8))); } catch {} };

  function renderSaved() {
    const box = document.getElementById('wxSaved');
    const list = loadSaved();
    box.innerHTML = '';
    const isPinned = curLoc && list.some(x => x.name === curLoc.name && Math.abs(x.lat - curLoc.lat) < 0.05);
    document.getElementById('wxPinBtn').textContent = isPinned ? UI.pinned : UI.pin;
    for (const c of list) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'wx-chip' + (curLoc && c.name === curLoc.name ? ' on' : '');
      const sp = document.createElement('span'); sp.textContent = c.name;
      const x = document.createElement('b'); x.textContent = '×';
      x.onclick = (e) => {
        e.stopPropagation();
        saveSaved(loadSaved().filter(it => !(it.name === c.name && Math.abs(it.lat - c.lat) < 0.05)));
        renderSaved();
      };
      chip.append(sp, x);
      chip.onclick = () => selectCity(c);
      box.append(chip);
    }
  }

  function renderWeather(d) {
    if (!d || typeof d.temp !== 'number') return;
    const [ic, label] = mapWmo(d.wmo || 0, d.isDay !== 0);
    const hiLo = (d.days && d.days[0]) ? ` · ${Math.round(d.days[0].max)}°/${Math.round(d.days[0].min)}°` : '';
    document.getElementById('wxIc').textContent = ic;
    document.getElementById('wxTemp').textContent = Math.round(d.temp) + '°';
    document.getElementById('wxCity').textContent = d.city || '';
    document.getElementById('wxDesc').textContent = label;
    document.getElementById('wxHiLo').textContent = hiLo;
    card.hidden = false;

    document.getElementById('wxHeroIc').textContent = ic;
    document.getElementById('wxHeroTemp').textContent = Math.round(d.temp) + '°C';
    document.getElementById('wxHeroCity').textContent = d.city + (d.country ? ', ' + d.country : '');
    document.getElementById('wxHeroDesc').textContent = label;
    document.getElementById('wxFeel').textContent = (typeof d.feel === 'number' ? Math.round(d.feel) : Math.round(d.temp)) + '°C';
    document.getElementById('wxHum').textContent = (d.hum != null ? Math.round(d.hum) : '--') + '%';
    document.getElementById('wxWind').textContent = (d.wind != null ? Math.round(d.wind) + ' km/h' : '--');

    const daysBox = document.getElementById('wxDays');
    daysBox.innerHTML = '';
    for (const day of (d.days || []).slice(0, 5)) {
      const el = document.createElement('div'); el.className = 'wx-day';
      const dt = new Date(day.date + 'T12:00:00');
      const dn = dt.toLocaleDateString(code, { weekday: 'short' });
      const [dic] = mapWmo(day.wmo || 0, true);
      el.innerHTML = `<span>${dn}</span><i>${dic}</i><b>${Math.round(day.max)}°</b><small>${Math.round(day.min)}°</small>`;
      daysBox.append(el);
    }
    renderSaved();
  }

  async function loadForecast(loc, force) {
    if (!loc || loc.lat == null || loc.lon == null) return;
    curLoc = loc;
    try { localStorage.setItem(WX_LOC_KEY, JSON.stringify(loc)); } catch {}
    if (!force) {
      try {
        const c = JSON.parse(localStorage.getItem(WX_CACHE_KEY) || 'null');
        if (c && c.city === loc.name && Date.now() - c.ts < 15 * 60 * 1000) { renderWeather(c); return; }
      } catch {}
    }
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
      const j = await fetch(url, { cache: 'no-store' }).then(r => r.json());
      const cur = j && j.current;
      if (!cur || typeof cur.temperature_2m !== 'number') return;
      const days = [];
      if (j.daily && Array.isArray(j.daily.time)) {
        for (let i = 0; i < j.daily.time.length; i++) {
          days.push({ date: j.daily.time[i], wmo: j.daily.weather_code[i], max: j.daily.temperature_2m_max[i], min: j.daily.temperature_2m_min[i] });
        }
      }
      const data = {
        city: loc.name || '', country: loc.country || '',
        temp: cur.temperature_2m, feel: cur.apparent_temperature,
        hum: cur.relative_humidity_2m, wind: cur.wind_speed_10m,
        wmo: cur.weather_code, isDay: cur.is_day, days, ts: Date.now()
      };
      try { localStorage.setItem(WX_CACHE_KEY, JSON.stringify(data)); } catch {}
      renderWeather(data);
    } catch {}
  }

  function selectCity(loc) {
    document.getElementById('wxResults').hidden = true;
    document.getElementById('wxSearchIn').value = '';
    loadForecast(loc, true);
  }

  async function detectLocation() {
    try {
      const g1 = await fetch('https://ipwho.is/?fields=latitude,longitude,city,country', { cache: 'no-store' }).then(r => r.json());
      if (g1 && g1.latitude != null) return { lat: g1.latitude, lon: g1.longitude, name: g1.city || '', country: g1.country || '' };
    } catch {}
    try {
      const g2 = await fetch('https://ipapi.co/json/', { cache: 'no-store' }).then(r => r.json());
      if (g2 && g2.latitude != null) return { lat: g2.latitude, lon: g2.longitude, name: g2.city || '', country: g2.country_name || '' };
    } catch {}
    return null;
  }

  // البحث المباشر عن أي مدينة أو قرية في العالم (يدعم العربية وكل اللغات)
  let sTimer = null;
  const searchIn = document.getElementById('wxSearchIn');
  const resBox = document.getElementById('wxResults');
  searchIn.addEventListener('input', () => {
    clearTimeout(sTimer);
    const q = searchIn.value.trim();
    if (q.length < 2) { resBox.hidden = true; return; }
    sTimer = setTimeout(async () => {
      try {
        const j = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=${encodeURIComponent(code)}&format=json`).then(r => r.json());
        const list = (j && j.results) || [];
        resBox.innerHTML = '';
        if (!list.length) { resBox.hidden = true; return; }
        for (const r of list) {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'wx-rit';
          const sub = [r.admin1, r.country].filter(Boolean).join(', ');
          b.innerHTML = `<span>${r.name}</span><small>${sub}</small>`;
          b.onclick = () => selectCity({ lat: r.latitude, lon: r.longitude, name: r.name, country: r.country || '' });
          resBox.append(b);
        }
        resBox.hidden = false;
      } catch {}
    }, 260);
  });

  document.getElementById('wxPinBtn').onclick = () => {
    if (!curLoc) return;
    const list = loadSaved();
    const exists = list.findIndex(x => x.name === curLoc.name && Math.abs(x.lat - curLoc.lat) < 0.05);
    if (exists >= 0) list.splice(exists, 1);
    else list.unshift({ lat: curLoc.lat, lon: curLoc.lon, name: curLoc.name, country: curLoc.country || '' });
    saveSaved(list);
    renderSaved();
  };

  document.getElementById('wxAutoBtn').onclick = async () => {
    const loc = await detectLocation();
    if (loc) selectCity(loc);
  };

  const openPanel = () => { panel.hidden = false; backdrop.hidden = false; renderSaved(); searchIn.focus(); };
  const closePanel = () => { panel.hidden = true; backdrop.hidden = true; resBox.hidden = true; };
  card.onclick = openPanel;
  backdrop.onclick = closePanel;
  document.getElementById('wxCloseBtn').onclick = closePanel;
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) closePanel(); });

  (async () => {
    try {
      const savedLoc = JSON.parse(localStorage.getItem(WX_LOC_KEY) || 'null');
      if (savedLoc && savedLoc.lat != null) { loadForecast(savedLoc, false); return; }
    } catch {}
    const loc = await detectLocation();
    if (loc) loadForecast(loc, false);
  })();
})();

const KEY = 'zaki.tiles.v1';
const DEFAULTS = [
  { name: 'YouTube', url: 'https://www.youtube.com' },
  { name: L.mySubs, url: 'https://www.youtube.com/feed/subscriptions', icon: 'youtube.com' },
  { name: 'Facebook', url: 'https://www.facebook.com' },
  { name: 'Instagram', url: 'https://www.instagram.com' },
  { name: 'WhatsApp', url: 'https://web.whatsapp.com' },
  { name: 'Gmail', url: 'https://mail.google.com' },
  { name: 'TikTok', url: 'https://www.tiktok.com' }
];
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v)) return v; } catch (e) {} return DEFAULTS.slice(); };
const store = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
const hostOf = (u) => { try { return new URL(u).hostname; } catch (e) { return ''; } };

function render() {
  const box = document.getElementById('tiles');
  box.innerHTML = '';
  const list = load();
  list.forEach((s, i) => {
    const a = document.createElement('a');
    a.className = 'tile'; a.href = s.url; a.title = s.url;
    const logo = document.createElement('div'); logo.className = 'logo';
    const img = new Image();
    img.alt = '';
    // نجرّب أكثر من مصدر للأيقونة، ونرفض الأيقونة الافتراضية الصغيرة (الكرة الرمادية)
    let host = s.icon || hostOf(s.url);
    if (/(^|\.)whatsapp\.com$/.test(host)) host = 'whatsapp.com';
    const sources = [
      'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(host) + '&sz=128',
      'https://icons.duckduckgo.com/ip3/' + encodeURIComponent(host) + '.ico',
      'https://' + host + '/favicon.ico'
    ];
    let k = 0;
    const next = () => { if (k < sources.length) img.src = sources[k++]; else { img.remove(); logo.textContent = (s.name || '?').trim()[0].toUpperCase(); } };
    img.onerror = next;
    img.onload = () => { if (img.naturalWidth < 32 && k < sources.length) next(); };
    next();
    logo.append(img);
    const name = document.createElement('span'); name.className = 'name'; name.textContent = s.name;
    const del = document.createElement('button'); del.className = 'del'; del.textContent = '✕'; del.title = L.removeSite;
    del.onclick = (e) => { e.preventDefault(); e.stopPropagation(); const v = load(); v.splice(i, 1); store(v); render(); };
    a.append(logo, name, del);
    box.append(a);
  });
  // زر «+» لإضافة موقع خاص بك
  const add = document.createElement('button');
  add.className = 'tile add'; add.type = 'button'; add.title = L.addSite;
  add.innerHTML = '<div class="logo">+</div>';
  const n = document.createElement('span'); n.className = 'name'; n.textContent = L.addSite;
  add.append(n);
  add.onclick = () => { document.getElementById('siteName').value = ''; document.getElementById('siteUrl').value = ''; document.getElementById('dlg').showModal(); };
  box.append(add);
}
document.getElementById('cancelAdd').onclick = () => document.getElementById('dlg').close();
document.getElementById('addForm').addEventListener('submit', (e) => {
  let url = document.getElementById('siteUrl').value.trim();
  if (!url) { e.preventDefault(); return; }
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  let name = document.getElementById('siteName').value.trim();
  if (!name) { const h = hostOf(url).replace(/^www\./, ''); name = h.split('.')[0]; name = name.charAt(0).toUpperCase() + name.slice(1); }
  const v = load(); v.push({ name, url }); store(v); render();
});
render();

// ---------- استوديو الخلفيات المتجددة وأشكال 3D الزجاجية ----------
(() => {
  const WP_KEY = 'zaki.wallpaper.v1';
  const WPL = ({
    ar: { open: 'الخلفيات', title: 'استوديو الخلفيات والأشكال', daily: '✨ متجددة يومياً', curated: '🌍 معرض 4K', themes: '🎨 أشكال 3D', refresh: '🔄 خلفيات جديدة الآن', auto: 'تغيير تلقائي كل يوم', upload: '📁 اختيار صورة من جهازك', dim: 'التعتيم', blur: 'الضبابية', dayLbl: 'خلفية اليوم' },
    en: { open: 'Wallpapers', title: 'Wallpaper & Theme Studio', daily: '✨ Fresh Daily', curated: '🌍 4K Gallery', themes: '🎨 3D Themes', refresh: '🔄 Load fresh wallpapers', auto: 'Auto-refresh daily', upload: '📁 Upload from PC', dim: 'Dimming', blur: 'Blur', dayLbl: 'Daily Scene' },
    de: { open: 'Hintergründe', title: 'Hintergrund- & Design-Studio', daily: '✨ Täglich neu', curated: '🌍 4K Galerie', themes: '🎨 3D Designs', refresh: '🔄 Neue Hintergründe', auto: 'Täglich wechseln', upload: '📁 Bild vom PC wählen', dim: 'Abdunkeln', blur: 'Unschärfe', dayLbl: 'Tagesbild' },
    fr: { open: 'Fonds', title: 'Studio Fonds & Thèmes', daily: '✨ Quotidien', curated: '🌍 Galerie 4K', themes: '🎨 Thèmes 3D', refresh: '🔄 Nouveaux fonds', auto: 'Auto chaque jour', upload: '📁 Choisir sur le PC', dim: 'Obscurcir', blur: 'Flou', dayLbl: 'Image du jour' },
    es: { open: 'Fondos', title: 'Estudio de Fondos y Temas', daily: '✨ Diarios', curated: '🌍 Galería 4K', themes: '🎨 Temas 3D', refresh: '🔄 Nuevos fondos', auto: 'Cambiar cada día', upload: '📁 Subir desde PC', dim: 'Oscurecer', blur: 'Desenfoque', dayLbl: 'Fondo diario' },
    it: { open: 'Sfondi', title: 'Studio Sfondi e Temi', daily: '✨ Ogni giorno', curated: '🌍 Galleria 4K', themes: '🎨 Temi 3D', refresh: '🔄 Nuovi sfondi ora', auto: 'Cambia ogni giorno', upload: '📁 Carica dal PC', dim: 'Oscuramento', blur: 'Sfocatura', dayLbl: 'Sfondo del giorno' },
    tr: { open: 'Duvar Kağıdı', title: 'Duvar Kağıdı ve Tema Stüdyosu', daily: '✨ Günlük Yeni', curated: '🌍 4K Galeri', themes: '🎨 3D Temalar', refresh: '🔄 Yeni duvar kağıtları', auto: 'Her gün yenile', upload: '📁 PC\'den yükle', dim: 'Karartma', blur: 'Bulanıklık', dayLbl: 'Günün karesi' }
  })[code] || { open: 'Wallpapers', title: 'Wallpaper Studio', daily: '✨ Daily', curated: '🌍 4K Gallery', themes: '🎨 3D Themes', refresh: '🔄 Fresh', auto: 'Auto daily', upload: '📁 Upload', dim: 'Dim', blur: 'Blur', dayLbl: 'Daily' };

  document.getElementById('wpOpenLbl').textContent = WPL.open;
  document.getElementById('wpTitle').textContent = WPL.title;
  document.getElementById('wpTabDaily').textContent = WPL.daily;
  document.getElementById('wpTabCurated').textContent = WPL.curated;
  document.getElementById('wpTabThemes').textContent = WPL.themes;
  document.getElementById('wpRefreshBtn').textContent = WPL.refresh;
  document.getElementById('wpAutoLbl').textContent = WPL.auto;
  document.getElementById('wpUploadBtn').textContent = WPL.upload;
  document.getElementById('wpDimLbl').textContent = WPL.dim;
  document.getElementById('wpBlurLbl').textContent = WPL.blur;

  const CURATED = [
    { id: 'c1', name: 'Aurora Night', url: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1920&q=85', thumb: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=420&q=70' },
    { id: 'c2', name: 'Cosmic Nebula', url: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1920&q=85', thumb: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=420&q=70' },
    { id: 'c3', name: 'Alpine Peaks', url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=85', thumb: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=420&q=70' },
    { id: 'c4', name: 'Luxury Supercar', url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1920&q=85', thumb: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=420&q=70' },
    { id: 'c5', name: 'Tokyo Neon', url: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1920&q=85', thumb: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=420&q=70' },
    { id: 'c6', name: 'Deep Ocean', url: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1920&q=85', thumb: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=420&q=70' },
    { id: 'c7', name: 'Milky Way', url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1920&q=85', thumb: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=420&q=70' },
    { id: 'c8', name: 'Misty Forest', url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1920&q=85', thumb: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=420&q=70' },
    { id: 'c9', name: 'Golden Dunes', url: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1920&q=85', thumb: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=420&q=70' },
    { id: 'c10', name: 'Crystal Lake', url: 'https://images.unsplash.com/photo-1439066615861-d1af74d74000?auto=format&fit=crop&w=1920&q=85', thumb: 'https://images.unsplash.com/photo-1439066615861-d1af74d74000?auto=format&fit=crop&w=420&q=70' },
    { id: 'c11', name: 'Dark Architecture', url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1920&q=85', thumb: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=420&q=70' },
    { id: 'c12', name: '3D Liquid Abstract', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1920&q=85', thumb: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=420&q=70' },
    { id: 'c13', name: 'Sunset Horizon', url: 'https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?auto=format&fit=crop&w=1920&q=85', thumb: 'https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?auto=format&fit=crop&w=420&q=70' },
    { id: 'c14', name: 'Cyber City', url: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1920&q=85', thumb: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=420&q=70' },
    { id: 'c15', name: 'Nordic Fjord', url: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1920&q=85', thumb: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=420&q=70' },
    { id: 'c16', name: 'Midnight Porsche', url: 'https://images.unsplash.com/photo-1544636331-e26879cd4d9b?auto=format&fit=crop&w=1920&q=85', thumb: 'https://images.unsplash.com/photo-1544636331-e26879cd4d9b?auto=format&fit=crop&w=420&q=70' }
  ];

  const THEMES = [
    { id: 't-default', name: 'Obsidian Aura', bg: 'radial-gradient(45% 40% at 20% 18%, rgba(139,124,255,.38), transparent 72%), radial-gradient(40% 36% at 82% 24%, rgba(46,230,214,.24), transparent 72%), linear-gradient(160deg, #070813, #0E1128)' },
    { id: 't-aurora', name: 'Northern Aurora', bg: 'radial-gradient(60% 45% at 15% 15%, rgba(46,230,214,.42), transparent 68%), radial-gradient(50% 45% at 85% 25%, rgba(139,124,255,.45), transparent 68%), linear-gradient(170deg, #05131E, #0B0F26)' },
    { id: 't-ocean', name: 'Deep Ocean 3D', bg: 'radial-gradient(55% 45% at 70% 15%, rgba(56,189,248,.38), transparent 70%), radial-gradient(45% 40% at 20% 85%, rgba(37,99,235,.40), transparent 70%), linear-gradient(165deg, #040B1A, #091B36)' },
    { id: 't-cyber', name: 'Cyber Neon', bg: 'radial-gradient(50% 42% at 22% 20%, rgba(255,79,180,.36), transparent 68%), radial-gradient(50% 42% at 80% 75%, rgba(0,229,255,.34), transparent 68%), linear-gradient(155deg, #090516, #140A29)' },
    { id: 't-gold', name: 'Royal Gold', bg: 'radial-gradient(52% 40% at 50% 10%, rgba(245,193,92,.32), transparent 68%), radial-gradient(45% 40% at 80% 90%, rgba(180,115,40,.24), transparent 70%), linear-gradient(165deg, #0A0908, #1A1510)' },
    { id: 't-sunset', name: 'Sunset Mirage', bg: 'radial-gradient(55% 45% at 25% 20%, rgba(255,126,95,.42), transparent 70%), radial-gradient(50% 45% at 80% 80%, rgba(180,75,255,.36), transparent 70%), linear-gradient(160deg, #160A1D, #241029)' },
    { id: 't-emerald', name: 'Emerald Pulse', bg: 'radial-gradient(52% 42% at 30% 18%, rgba(16,185,129,.38), transparent 70%), radial-gradient(48% 42% at 78% 82%, rgba(6,182,212,.30), transparent 70%), linear-gradient(165deg, #041210, #08201E)' },
    { id: 't-sakura', name: 'Sakura Dusk', bg: 'radial-gradient(50% 42% at 72% 22%, rgba(244,114,182,.38), transparent 70%), radial-gradient(48% 42% at 22% 78%, rgba(129,140,248,.34), transparent 70%), linear-gradient(165deg, #13091A, #1E112B)' },
    { id: 't-carbon', name: 'Midnight Carbon', bg: 'radial-gradient(60% 50% at 50% 0%, rgba(148,163,184,.18), transparent 70%), linear-gradient(180deg, #0B0D14, #050609)' },
    { id: 't-nebula', name: 'Cosmic Nebula', bg: 'radial-gradient(50% 42% at 20% 75%, rgba(168,85,247,.44), transparent 68%), radial-gradient(48% 42% at 80% 20%, rgba(59,130,246,.42), transparent 68%), linear-gradient(155deg, #070617, #110E2E)' }
  ];

  const todayKey = () => new Date().toISOString().slice(0, 10);
  const loadWp = () => {
    try { const v = JSON.parse(localStorage.getItem(WP_KEY)); if (v && typeof v === 'object') return v; } catch {}
    return { mode: 'theme', value: THEMES[0].bg, id: 't-default', dim: 34, blur: 0, autoDaily: false, seed: 0 };
  };
  const saveWp = (v) => { try { localStorage.setItem(WP_KEY, JSON.stringify(v)); } catch {} };

  let cfg = loadWp();
  if (cfg.autoDaily && cfg.lastDay !== todayKey()) {
    const daySeed = `mb-${todayKey()}-1`;
    cfg.mode = 'image';
    cfg.id = 'daily-' + daySeed;
    cfg.value = `https://picsum.photos/seed/${daySeed}/1920/1080`;
    cfg.lastDay = todayKey();
    saveWp(cfg);
  }

  const wpBg = document.getElementById('wpBg');
  const dimRange = document.getElementById('wpDimRange');
  const blurRange = document.getElementById('wpBlurRange');
  const dimVal = document.getElementById('wpDimVal');
  const blurVal = document.getElementById('wpBlurVal');
  const autoBox = document.getElementById('wpAutoDaily');

  function applyWp() {
    if (cfg.mode === 'image' && cfg.value) {
      wpBg.style.background = '';
      wpBg.style.backgroundImage = `url("${cfg.value}")`;
      wpBg.style.backgroundSize = 'cover';
      wpBg.style.backgroundPosition = 'center';
    } else {
      wpBg.style.backgroundImage = '';
      wpBg.style.background = cfg.value || THEMES[0].bg;
    }
    const dim = Number(cfg.dim ?? 34);
    const blur = Number(cfg.blur ?? 0);
    document.documentElement.style.setProperty('--wp-dim', (dim / 100).toFixed(2));
    document.documentElement.style.setProperty('--wp-blur', blur + 'px');
    dimRange.value = String(dim); dimVal.textContent = dim + '%';
    blurRange.value = String(blur); blurVal.textContent = blur + 'px';
    autoBox.checked = !!cfg.autoDaily;
  }

  let curTab = 'daily';
  const grid = document.getElementById('wpGrid');
  const dailyBar = document.getElementById('wpDailyBar');

  function makeDailyList() {
    const base = todayKey() + (cfg.seed ? '-r' + cfg.seed : '');
    const out = [];
    for (let i = 1; i <= 8; i++) {
      const seed = `mb-${base}-${i}`;
      out.push({
        id: 'daily-' + seed,
        name: `${WPL.dayLbl} #${i}`,
        url: `https://picsum.photos/seed/${seed}/1920/1080`,
        thumb: `https://picsum.photos/seed/${seed}/420/260`
      });
    }
    return out;
  }

  function renderGrid() {
    grid.innerHTML = '';
    dailyBar.style.display = curTab === 'daily' ? 'flex' : 'none';
    if (curTab === 'themes') {
      for (const t of THEMES) {
        const card = document.createElement('div');
        card.className = 'wp-card' + (cfg.id === t.id ? ' on' : '');
        card.style.background = t.bg;
        card.innerHTML = `<div class="wp-lbl">${t.name}</div>`;
        card.onclick = () => { cfg.mode = 'theme'; cfg.value = t.bg; cfg.id = t.id; cfg.autoDaily = false; saveWp(cfg); applyWp(); renderGrid(); };
        grid.append(card);
      }
      return;
    }
    const items = curTab === 'daily' ? makeDailyList() : CURATED;
    for (const it of items) {
      const card = document.createElement('div');
      card.className = 'wp-card' + (cfg.id === it.id ? ' on' : '');
      const img = document.createElement('img');
      img.loading = 'lazy'; img.src = it.thumb; img.alt = it.name;
      const lbl = document.createElement('div'); lbl.className = 'wp-lbl'; lbl.textContent = it.name;
      card.append(img, lbl);
      card.onclick = () => { cfg.mode = 'image'; cfg.value = it.url; cfg.id = it.id; cfg.lastDay = todayKey(); saveWp(cfg); applyWp(); renderGrid(); };
      grid.append(card);
    }
  }

  const drawer = document.getElementById('wpDrawer');
  const backdrop = document.getElementById('wpBackdrop');
  const openDrawer = () => { drawer.hidden = false; backdrop.hidden = false; renderGrid(); };
  const closeDrawer = () => { drawer.hidden = true; backdrop.hidden = true; };

  document.getElementById('wpOpenBtn').onclick = openDrawer;
  document.getElementById('wpCloseBtn').onclick = closeDrawer;
  backdrop.onclick = closeDrawer;
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drawer.hidden) closeDrawer(); });

  document.querySelectorAll('.wp-tab').forEach(btn => {
    btn.onclick = () => {
      curTab = btn.dataset.tab;
      document.querySelectorAll('.wp-tab').forEach(b => b.classList.toggle('on', b === btn));
      renderGrid();
    };
  });

  document.getElementById('wpRefreshBtn').onclick = () => {
    cfg.seed = (cfg.seed || 0) + 1;
    saveWp(cfg);
    renderGrid();
  };

  autoBox.onchange = () => {
    cfg.autoDaily = autoBox.checked;
    if (cfg.autoDaily) {
      const daySeed = `mb-${todayKey()}-1`;
      cfg.mode = 'image'; cfg.id = 'daily-' + daySeed;
      cfg.value = `https://picsum.photos/seed/${daySeed}/1920/1080`;
      cfg.lastDay = todayKey();
    }
    saveWp(cfg); applyWp(); renderGrid();
  };

  dimRange.oninput = () => { cfg.dim = Number(dimRange.value); saveWp(cfg); applyWp(); };
  blurRange.oninput = () => { cfg.blur = Number(blurRange.value); saveWp(cfg); applyWp(); };

  const fileInput = document.getElementById('wpFileInput');
  document.getElementById('wpUploadBtn').onclick = () => fileInput.click();
  fileInput.onchange = () => {
    const f = fileInput.files && fileInput.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1920, maxH = 1080;
        const scale = Math.min(1, maxW / img.width, maxH / img.height);
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        cfg.mode = 'image'; cfg.id = 'custom'; cfg.autoDaily = false;
        cfg.value = cv.toDataURL('image/jpeg', 0.84);
        saveWp(cfg); applyWp(); renderGrid();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(f);
    fileInput.value = '';
  };

  applyWp();
})();
