// محرّك تنفيذ الأوامر الذكي الشامل (الصوتي والنصي) في MyBrowser
// طبقتان متكاملتان:
// 1) طبقة فورية (0ms) للمواقع الشائعة وإجراءات المتصفح المباشرة
// 2) طبقة ذكاء اصطناعي شاملة (AI Action Router) تفهم أي طلب بأي صيغة ولغة (فتح أي موقع في العالم، تشغيل فيديو/قرآن/موسيقى، الطقس، الخرائط، التسوق، مقارنة الأسعار، تلخيص الصفحة، أو أي أداة في المتصفح) وتنفّذه فوراً!

const SITES = [
  { name: 'YouTube', url: 'https://www.youtube.com', search: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, aliases: ['يوتيوب', 'اليوتيوب', 'يوتوب', 'اليوتوب', 'youtube', 'you tube', 'yt'] },
  { name: 'Facebook', url: 'https://www.facebook.com', search: (q) => `https://www.facebook.com/search/top/?q=${encodeURIComponent(q)}`, aliases: ['فيسبوك', 'الفيسبوك', 'فيس بوك', 'الفيس بوك', 'الفيس', 'فيس', 'facebook', 'face book', 'fb'] },
  { name: 'Instagram', url: 'https://www.instagram.com', aliases: ['انستغرام', 'الانستغرام', 'انستقرام', 'الانستقرام', 'انستجرام', 'انستا', 'الانستا', 'instagram', 'insta'] },
  { name: 'TikTok', url: 'https://www.tiktok.com', search: (q) => `https://www.tiktok.com/search?q=${encodeURIComponent(q)}`, aliases: ['تيك توك', 'التيك توك', 'تيكتوك', 'تكتوك', 'tiktok', 'tik tok'] },
  { name: 'WhatsApp', url: 'https://web.whatsapp.com', aliases: ['واتساب', 'الواتساب', 'واتس اب', 'الواتس اب', 'واتس', 'الواتس', 'whatsapp', 'whats app'] },
  { name: 'Telegram', url: 'https://web.telegram.org', aliases: ['تليجرام', 'التليجرام', 'تيليجرام', 'تلجرام', 'تليغرام', 'telegram'] },
  { name: 'X (Twitter)', url: 'https://x.com', search: (q) => `https://x.com/search?q=${encodeURIComponent(q)}`, aliases: ['تويتر', 'التويتر', 'منصه اكس', 'اكس', 'twitter', 'x.com'] },
  { name: 'Snapchat', url: 'https://web.snapchat.com', aliases: ['سناب شات', 'السناب شات', 'سناب', 'السناب', 'snapchat'] },
  { name: 'Gmail', url: 'https://mail.google.com', aliases: ['جيميل', 'الجيميل', 'جي ميل', 'البريد الالكتروني', 'البريد', 'الايميل', 'ايميل', 'gmail', 'google mail'] },
  { name: 'Google', url: 'https://www.google.com', search: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`, aliases: ['جوجل', 'غوغل', 'قوقل', 'كوكل', 'جوجول', 'google'] },
  { name: 'Google Maps', url: 'https://maps.google.com', search: (q) => `https://www.google.com/maps/search/${encodeURIComponent(q)}`, aliases: ['خرائط جوجل', 'خرايط جوجل', 'خرائط', 'مابس', 'google maps', 'maps'] },
  { name: 'Google Translate', url: 'https://translate.google.com', aliases: ['ترجمه جوجل', 'مترجم جوجل', 'جوجل ترجمه', 'google translate'] },
  { name: 'Google Drive', url: 'https://drive.google.com', aliases: ['جوجل درايف', 'درايف', 'google drive', 'drive'] },
  { name: 'Kleinanzeigen', url: 'https://www.kleinanzeigen.de', search: (q) => `https://www.kleinanzeigen.de/s-${encodeURIComponent(q.toLowerCase().replace(/[^a-z0-9äöüß]+/gi, '-').replace(/^-|-$/g, '') || q)}/k0`, aliases: ['كلاين انزايجن', 'كلاين انزايغن', 'كلاين انسايغن', 'كلاين', 'كلاينانزايجن', 'kleinanzeigen', 'kleine anzeigen'] },
  { name: 'AutoScout24', url: 'https://www.autoscout24.de', search: (q) => `https://www.autoscout24.de/lst?atype=C&cy=D&sort=price&desc=0&q=${encodeURIComponent(q)}`, aliases: ['اوتو سكاوت', 'اوتوسكاوت', 'اوتو سكوت', 'autoscout24', 'autoscout'] },
  { name: 'Mobile.de', url: 'https://www.mobile.de', aliases: ['موبايل دي اي', 'موبايل دوت دي اي', 'mobile.de'] },
  { name: 'Amazon', url: 'https://www.amazon.de', search: (q) => `https://www.amazon.de/s?k=${encodeURIComponent(q)}`, aliases: ['امازون', 'الامازون', 'amazon'] },
  { name: 'eBay', url: 'https://www.ebay.de', search: (q) => `https://www.ebay.de/sch/i.html?_nkw=${encodeURIComponent(q)}`, aliases: ['ايباي', 'اي باي', 'الايباي', 'ebay'] },
  { name: 'idealo', url: 'https://www.idealo.de', search: (q) => `https://www.idealo.de/preisvergleich/MainSearchProductCategory.html?q=${encodeURIComponent(q)}`, aliases: ['ايديالو', 'idealo'] },
  { name: 'Zalando', url: 'https://www.zalando.de', search: (q) => `https://www.zalando.de/katalog/?q=${encodeURIComponent(q)}`, aliases: ['زالاندو', 'zalando'] },
  { name: 'Otto', url: 'https://www.otto.de', aliases: ['اوتو', 'otto'] },
  { name: 'AliExpress', url: 'https://www.aliexpress.com', aliases: ['علي اكسبريس', 'على اكسبريس', 'aliexpress'] },
  { name: 'Temu', url: 'https://www.temu.com', aliases: ['تيمو', 'temu'] },
  { name: 'Shein', url: 'https://www.shein.com', aliases: ['شي ان', 'شين', 'shein'] },
  { name: 'Netflix', url: 'https://www.netflix.com', aliases: ['نتفلكس', 'نتفليكس', 'نيتفلكس', 'netflix'] },
  { name: 'Shahid', url: 'https://shahid.mbc.net', aliases: ['شاهد', 'shahid'] },
  { name: 'Spotify', url: 'https://open.spotify.com', aliases: ['سبوتيفاي', 'سبوتفاي', 'spotify'] },
  { name: 'ChatGPT', url: 'https://chatgpt.com', aliases: ['شات جي بي تي', 'تشات جي بي تي', 'شات جبت', 'chatgpt', 'chat gpt'] },
  { name: 'Gemini', url: 'https://gemini.google.com', aliases: ['جيميني', 'جيميناي', 'جيمناي', 'gemini'] },
  { name: 'Claude', url: 'https://claude.ai', aliases: ['كلود', 'claude'] },
  { name: 'GitHub', url: 'https://github.com', aliases: ['جيت هاب', 'جيتهاب', 'غيت هاب', 'جيثب', 'github'] },
  { name: 'LinkedIn', url: 'https://www.linkedin.com', aliases: ['لينكد ان', 'لينكدان', 'لينكدين', 'linkedin'] },
  { name: 'Reddit', url: 'https://www.reddit.com', aliases: ['ريديت', 'ريدت', 'reddit'] },
  { name: 'Wikipedia', url: 'https://www.wikipedia.org', search: (q) => `https://ar.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`, aliases: ['ويكيبيديا', 'وكيبيديا', 'wikipedia', 'wiki'] },
  { name: 'Al Jazeera', url: 'https://www.aljazeera.net', aliases: ['الجزيره', 'جزيره', 'aljazeera', 'al jazeera'] },
  { name: 'Al Arabiya', url: 'https://www.alarabiya.net', aliases: ['العربيه', 'alarabiya'] },
  { name: 'Kooora', url: 'https://www.kooora.com', aliases: ['كوره', 'كوووره', 'kooora'] },
  { name: 'Yalla Kora', url: 'https://www.yallakora.com', aliases: ['يلا كوره', 'يلاكوره', 'yallakora'] },
  { name: 'BBC', url: 'https://www.bbc.com/arabic', aliases: ['بي بي سي', 'bbc'] },
  { name: 'Booking.com', url: 'https://www.booking.com', aliases: ['بوكينج', 'بوكينق', 'بوكينغ', 'booking'] },
  { name: 'Airbnb', url: 'https://www.airbnb.com', aliases: ['اير بي ان بي', 'airbnb'] },
  { name: 'PayPal', url: 'https://www.paypal.com', aliases: ['بايبال', 'باي بال', 'paypal'] },
  { name: 'Canva', url: 'https://www.canva.com', aliases: ['كانفا', 'canva'] },
  { name: 'Figma', url: 'https://www.figma.com', aliases: ['فيجما', 'figma'] },
  { name: 'Notion', url: 'https://www.notion.so', aliases: ['نوشن', 'notion'] },
  { name: 'Discord', url: 'https://discord.com/app', aliases: ['ديسكورد', 'discord'] },
  { name: 'Twitch', url: 'https://www.twitch.tv', aliases: ['تويتش', 'twitch'] },
  { name: 'Pinterest', url: 'https://www.pinterest.com', aliases: ['بنترست', 'بينترست', 'pinterest'] },
  { name: 'Outlook', url: 'https://outlook.live.com', aliases: ['اوتلوك', 'هوتميل', 'outlook', 'hotmail'] }
];

const CHAT_ACTION_HINT = /(افتح|فتح|شغل|ادخل|اذهب|روح|ودني|ارني|وريني|شاهد|اسمع|اعرض|اقسم|اغلق|سكر|اقفل|تحديث|حدث|ارجع|تقدم|الوضع الداكن|الوضع الليلي|الوضع الفاتح|تصفح خفي|لقطه شاشه|صور الشاشه|ترجم الصفحه|ترجمه مزدوجه|صدر الجدول|شارك الصفحه|انسخ الرابط|اكتم|كبر|صغر|التنزيلات|السجل|الطقس|خريطه|طريق|مسار|open|go to|visit|launch|play|watch|show me|close tab|reload|dark mode|light mode|split|incognito|screenshot|translate page|export|share|mute|zoom|downloads|history|weather|directions|öffne|offne|zeige|spiele|schließe|dunkelmodus)/i;

function normText(raw) {
  return String(raw || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[؟?!،,.;:"'«»()\[\]{}]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function stripFillers(n) {
  return n
    .replace(/^(يا\s+مساعد|يا\s+متصفح|مرحبا|اهلا|لو\s+سمحت|من\s+فضلك|فضلا|رجاء|ممكن|اريدك\s+ان\s+تقوم\s+ب|اريدك\s+ان|اريد\s+ان|اريد|ابي|ابغي|بدي|عايز|عاوز|قوم\s+ب|قم\s+ب|رجاءا|please|hey|hi|could you|can you|bitte|kannst du)\s+/gi, '')
    .replace(/\s+(من\s+فضلك|لو\s+سمحت|الان|فورا|مباشره|بسرعه|please|now|bitte|sofort)$/gi, '')
    .trim();
}

function findSiteByTarget(target) {
  const clean = normText(target).replace(/^(موقع|صفحه|تطبيق|برنامج|منصه|website|site|page|webseite|seite)\s+/i, '').trim();
  if (!clean) return null;
  for (const s of SITES) {
    for (const a of s.aliases) {
      const na = normText(a);
      if (clean === na || clean === 'ال' + na || na === 'ال' + clean) return s;
    }
  }
  for (const s of SITES) {
    for (const a of s.aliases) {
      const na = normText(a);
      if (na.length >= 3 && (clean.startsWith(na + ' ') || clean.endsWith(' ' + na))) return s;
    }
  }
  return null;
}

function sanitizeActionUrl(url) {
  let u = String(url || '').trim();
  if (!/^https?:\/\//i.test(u)) return '';
  u = u.replace(/https?:\/\/(?:www\.)?ebay-kleinanzeigen\.de/gi, 'https://www.kleinanzeigen.de');
  if (/^https?:\/\/suchen\.mobile\.de/i.test(u)) {
    u = 'https://www.autoscout24.de/lst?atype=C&cy=D&sort=price&desc=0';
  }
  return u;
}

function parseCommand(rawText, opts = {}) {
  const source = opts.source || 'voice';
  const orig = String(rawText || '').trim();
  if (!orig || orig.length > 260) return null;
  let n = stripFillers(normText(orig));
  n = stripFillers(n);
  if (!n) return null;

  // 1) إجراءات المتصفح المباشرة (0ms)
  if (/^(افتح\s+)?(تبويب\s+جديد|صفحه\s+جديده|لسان\s+جديد|new\s+tab|neuer\s+tab|open\s+new\s+tab)$/.test(n)) {
    return { kind: 'action', action: 'newTab', label: 'تبويب جديد' };
  }
  if (/^(اغلق|سكر|اقفل|غلق|close|schlie(?:ss|ß)e?)\s+(هذا\s+)?(التبويب|الصفحه|اللسان|tab|this\s+tab|aktuelle[rn]?\s+tab)$/.test(n)) {
    return { kind: 'action', action: 'closeTab', label: 'إغلاق التبويب' };
  }
  if (/^(حدث|اعاده\s+تحميل|اعد\s+تحميل|تحديث|reload|refresh|neu\s+laden)(\s+(الصفحه|التبويب|page|seite))?$/.test(n)) {
    return { kind: 'action', action: 'reload', label: 'تحديث الصفحة' };
  }
  if (/^(ارجع|للخلف|الرجوع|الصفحه\s+السابقه|عوده|go\s+back|back|zuruck|zurück)$/.test(n)) {
    return { kind: 'action', action: 'back', label: 'الرجوع للخلف' };
  }
  if (/^(تقدم|للامام|الصفحه\s+التاليه|go\s+forward|forward|vorwarts|vorwärts)$/.test(n)) {
    return { kind: 'action', action: 'forward', label: 'التقدم للأمام' };
  }
  if (/^(فعل\s+|شغل\s+|افتح\s+)?(الوضع\s+(الداكن|الليلي|المظلم)|dark\s+mode|dunkelmodus)(\s+on)?$/.test(n)) {
    return { kind: 'action', action: 'darkOn', label: 'الوضع الداكن' };
  }
  if (/^(اطفئ\s+|اوقف\s+|الغ\s+|الغي\s+)?(الوضع\s+(النهاري|الفاتح|المضيء)|ايقاف\s+الوضع\s+الداكن|light\s+mode|dark\s+mode\s+off|hellmodus)$/.test(n)) {
    return { kind: 'action', action: 'darkOff', label: 'الوضع الفاتح' };
  }
  if (/^(اقسم|تقسيم|شاشه\s+مقسومه|افتح\s+تقسيم|split\s+view|split\s+screen|bildschirm\s+teilen)(\s+الشاشه)?$/.test(n)) {
    return { kind: 'action', action: 'split', label: 'تقسيم الشاشة' };
  }
  if (/^(افتح\s+)?(تصفح\s+خفي|نافذه\s+خفيه|الوضع\s+الخفي|وضع\s+الضيف|incognito|guest\s+window|inkognito)$/.test(n)) {
    return { kind: 'action', action: 'guest', label: 'نافذة التصفح الخفي' };
  }
  if (/^(تبديل\s+الحساب|تغيير\s+الحساب|افتح\s+الحسابات|الحسابات|switch\s+account|accounts)$/.test(n)) {
    return { kind: 'action', action: 'accounts', label: 'تبديل الحساب' };
  }
  if (/^(اخفاء\s+الشاشه|اخف\s+الشاشه|وضع\s+الخصوصيه|boss\s+key|hide\s+screen)$/.test(n)) {
    return { kind: 'action', action: 'bossKey', label: 'وضع الخصوصية السريع' };
  }
  if (/^(خذ\s+|التقط\s+)?(لقطه\s+شاشه|صور\s+الشاشه|سكرين\s+شوت|screenshot|take\s+screenshot)$/.test(n)) {
    return { kind: 'action', action: 'screenshot', label: 'لقطة شاشة' };
  }
  if (/^(ترجم\s+الصفحه|ترجمه\s+مزدوجه|الترجمه\s+المزدوجه|bilingual|translate\s+page|seite\s+ubersetzen|seite\s+übersetzen)$/.test(n)) {
    return { kind: 'action', action: 'bilingual', label: 'الترجمة المزدوجة' };
  }
  if (/^(انسخ\s+النص\s+من\s+الصوره|استخرج\s+النص|قراءه\s+النص|snap\s+ocr|ocr)$/.test(n)) {
    return { kind: 'action', action: 'ocr', label: 'نسخ النص من الشاشة' };
  }
  if (/^(صدر\s+الجدول|تصدير\s+الجدول|تصدير\s+اكسل|اكسل|export\s+table|export\s+excel)$/.test(n)) {
    return { kind: 'action', action: 'exportTable', label: 'تصدير الجدول إلى Excel' };
  }
  if (/^(شارك\s+الصفحه|مشاركه\s+الصفحه|مشاركه|share\s+page|share|teilen)$/.test(n)) {
    return { kind: 'action', action: 'share', label: 'مشاركة الصفحة' };
  }
  if (/^(انسخ\s+الرابط|نسخ\s+الرابط|copy\s+link|link\s+kopieren)$/.test(n)) {
    return { kind: 'action', action: 'copyLink', label: 'نسخ الرابط النظيف' };
  }
  if (/^(افتح\s+)?(السجل|سجل\s+التصفح|التاريخ|history|verlauf)$/.test(n)) {
    return { kind: 'action', action: 'history', label: 'سجل التصفح' };
  }
  if (/^(افتح\s+)?(التنزيلات|التحميلات|downloads)$/.test(n)) {
    return { kind: 'action', action: 'downloads', label: 'التنزيلات' };
  }
  if (/^(افتح\s+)?(مساحات\s+العمل|workspaces)$/.test(n)) {
    return { kind: 'action', action: 'workspaces', label: 'مساحات العمل' };
  }
  if (/^(راقب\s+السعر|مراقبه\s+السعر|watch\s+price)$/.test(n)) {
    return { kind: 'action', action: 'watchPrice', label: 'مراقبة السعر' };
  }
  if (/^(افتح\s+)?(رادار\s+الاسعار|price\s+radar)$/.test(n)) {
    return { kind: 'action', action: 'priceRadar', label: 'رادار الأسعار' };
  }
  if (/^(احفظ\s+الصفحه|حفظ\s+الصفحه|save\s+snapshot|capture\s+snapshot)$/.test(n)) {
    return { kind: 'action', action: 'captureSnap', label: 'حفظ الصفحة بدون إنترنت' };
  }
  if (/^(افتح\s+)?(اللقطات\s+المحفوظه|الصفحات\s+المحفوظه|snapshots)$/.test(n)) {
    return { kind: 'action', action: 'snapshots', label: 'الصفحات المحفوظة' };
  }
  if (/^(افتح\s+)?(مراقب\s+الصفحات|رادار\s+الصفحات|page\s+watcher)$/.test(n)) {
    return { kind: 'action', action: 'pageWatcher', label: 'رادار تغيّر الصفحات' };
  }
  if (/^(افتح\s+)?(وضع\s+التركيز|مؤقت\s+التركيز|focus\s+guard)$/.test(n)) {
    return { kind: 'action', action: 'focusGuard', label: 'وضع التركيز' };
  }
  if (/^(اكتم\s+الصوت|كتم\s+الصوت|كتم|mute|mute\s+tab)$/.test(n)) {
    return { kind: 'action', action: 'muteOn', label: 'كتم الصوت' };
  }
  if (/^(شغل\s+الصوت|الغ\s+كتم\s+الصوت|الغي\s+الكتم|unmute|unmute\s+tab)$/.test(n)) {
    return { kind: 'action', action: 'muteOff', label: 'تشغيل الصوت' };
  }
  if (/^(كبر\s+الصفحه|تكبير|zoom\s+in)$/.test(n)) {
    return { kind: 'action', action: 'zoomIn', label: 'تكبير الصفحة' };
  }
  if (/^(صغر\s+الصفحه|تصغير|zoom\s+out)$/.test(n)) {
    return { kind: 'action', action: 'zoomOut', label: 'تصغير الصفحة' };
  }
  if (/^(حجم\s+طبيعي|اعاده\s+التكبير|reset\s+zoom)$/.test(n)) {
    return { kind: 'action', action: 'zoomReset', label: 'الحجم الطبيعي' };
  }

  // 2) بحث مباشر داخل موقع محدد
  const siteSearchAr1 = n.match(/^(?:ابحث|بحث|دور|شغل|افتح\s+في)\s+(?:لي\s+)?(?:في|علي|ب)\s+(.+?)\s+(?:عن|على|علي)\s+(.+)$/);
  if (siteSearchAr1) {
    const site = findSiteByTarget(siteSearchAr1[1]);
    const q = siteSearchAr1[2].trim();
    if (site && site.search && q) {
      return { kind: 'openUrl', name: `${site.name}: ${q}`, url: site.search(q) };
    }
  }
  const siteSearchAr2 = n.match(/^(?:ابحث|بحث|دور)\s+(?:لي\s+)?عن\s+(.+?)\s+(?:في|علي)\s+(.+)$/);
  if (siteSearchAr2) {
    const q = siteSearchAr2[1].trim();
    const site = findSiteByTarget(siteSearchAr2[2]);
    if (site && site.search && q) {
      return { kind: 'openUrl', name: `${site.name}: ${q}`, url: site.search(q) };
    }
  }
  const siteSearchEn = n.match(/^(?:search|find|play|suche)\s+(?:on\s+|in\s+|auf\s+)?(youtube|google|amazon|ebay|kleinanzeigen|autoscout24|autoscout|wikipedia|tiktok|facebook|maps)\s+(?:for\s+|nach\s+)?(.+)$/);
  if (siteSearchEn) {
    const site = findSiteByTarget(siteSearchEn[1]);
    const q = siteSearchEn[2].trim();
    if (site && site.search && q) {
      return { kind: 'openUrl', name: `${site.name}: ${q}`, url: site.search(q) };
    }
  }

  // 3) فتح موقع مباشر
  const openMatch = n.match(/^(?:افتح\s+لي|افتح|فتح|ادخل\s+علي|ادخل\s+الي|ادخل|اذهب\s+الي|اذهب\s+علي|روح\s+علي|روح\s+الي|روح|ودني\s+علي|شغل|open|go\s+to|launch|visit|offne|öffne|geh\s+zu|gehe\s+zu|ouvre|apri)\s+(.+)$/);
  if (openMatch) {
    const target = openMatch[1].trim();
    const andSearch = target.match(/^(.+?)\s+(?:وابحث|وابحث\s+عن|وشغل|بحث\s+عن|and\s+search(?:\s+for)?)\s+(.+)$/);
    if (andSearch) {
      const site = findSiteByTarget(andSearch[1]);
      const q = andSearch[2].trim();
      if (site && site.search && q) {
        return { kind: 'openUrl', name: `${site.name}: ${q}`, url: site.search(q) };
      }
    }

    // أ) رابط أو دومين صريح له الأولوية القصوى
    const strippedOrig = orig.replace(/^(?:.*?)(?:افتح\s+لي|افتح|فتح|ادخل\s+على|ادخل|اذهب\s+إلى|اذهب|شغل|open|go\s+to|visit|öffne|offne|ouvre|apri)\s+(?:موقع|صفحة|تطبيق|website|site|webseite)?\s*/i, '').trim();
    const domainMatch = strippedOrig.match(/\b((?:https?:\/\/)?(?:www\.)?[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z]{2,})(?:\/[^\s]*)?)\b/i);
    if (domainMatch) {
      const rawUrl = domainMatch[1];
      const finalUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : 'https://' + rawUrl;
      return { kind: 'openUrl', name: rawUrl.replace(/^https?:\/\/(www\.)?/i, ''), url: finalUrl };
    }

    // ب) موقع معروف من القاموس السريع
    const known = findSiteByTarget(target);
    if (known) return { kind: 'openUrl', name: known.name, url: known.url };

    // ج) كلمة لاتينية واحدة مثل "افتح udemy"
    const cleanTarget = target.replace(/^(موقع|صفحه|تطبيق|برنامج|منصه|website|site|webseite)\s+/i, '').trim();
    if (/^[a-z0-9-]{2,28}$/i.test(cleanTarget)) {
      return { kind: 'openUrl', name: cleanTarget, url: `https://www.${cleanTarget.toLowerCase()}.com` };
    }

    // د) إذا كان الفعل "شغل" ولم يكن موقعاً معروفاً (مثل "شغل سورة البقرة" أو "شغل أغنية...") -> نفتحها مباشرة على يوتيوب!
    if (/^شغل\b/.test(n)) {
      const mediaQ = n.replace(/^شغل\s+(?:لي\s+)?/, '').trim();
      if (mediaQ) return { kind: 'openUrl', name: `YouTube: ${mediaQ}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(mediaQ)}` };
    }

    // هـ) أي موقع آخر في العالم بالاسم (مثل "افتح موقع بي إن سبورت" أو "افتح موقع الخطوط الجوية الألمانية") -> نبحث عن موقعه الرسمي الأول ونفتحه فوراً!
    if (cleanTarget.length >= 2) {
      return { kind: 'resolveSite', query: cleanTarget, label: cleanTarget };
    }
  }

  // 4) أنماط شاملة سريعة (0ms) للطقس، الخرائط/الطريق، التشغيل/المشاهدة، والشراء
  const dirMatch = n.match(/(?:الطريق|طريق|مسار|المسار|المسافه|directions|route)\s+(?:من|from|von)\s+(.+?)\s+(?:الي|إلى|ل|to|nach)\s+(.+)$/);
  if (dirMatch) {
    const from = dirMatch[1].trim(), to = dirMatch[2].trim();
    if (from && to) return { kind: 'openUrl', name: `Maps: ${from} → ${to}`, url: `https://www.google.com/maps/dir/${encodeURIComponent(from)}/${encodeURIComponent(to)}` };
  }
  const mapMatch = n.match(/^(?:ارني\s+|وريني\s+|اعرض\s+|افتح\s+)?(?:خريطه|خرائط|موقع\s+مدينه|اين\s+تقع|map\s+of|karte\s+von)\s+(.+)$/);
  if (mapMatch && mapMatch[1].trim().length >= 2) {
    const place = mapMatch[1].trim();
    return { kind: 'openUrl', name: `Maps: ${place}`, url: `https://www.google.com/maps/search/${encodeURIComponent(place)}` };
  }
  const weatherMatch = n.match(/(?:الطقس|حاله\s+الطقس|درجه\s+الحراره|الجو|weather|wetter)\s+(?:في|ب|in)\s+(.+)$/);
  if (weatherMatch && weatherMatch[1].trim().length >= 2) {
    const city = weatherMatch[1].trim();
    return { kind: 'openUrl', name: `الطقس: ${city}`, url: `https://www.google.com/search?q=${encodeURIComponent('weather ' + city)}` };
  }
  const playMatch = n.match(/^(?:شغل\s+لي|شغل|اسمعني|اريد\s+مشاهده|اريد\s+سماع|شاهد|فيديو|play|watch)\s+(.+)$/);
  if (playMatch && playMatch[1].trim().length >= 2) {
    const q = playMatch[1].trim();
    return { kind: 'openUrl', name: `YouTube: ${q}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}` };
  }
  const buyMatch = n.match(/^(?:اريد\s+شراء|اشتري|شراء|تسوق|buy|shop\s+for)\s+(.+)$/);
  if (buyMatch && buyMatch[1].trim().length >= 2) {
    const q = buyMatch[1].trim();
    return { kind: 'openUrl', name: `تسوق: ${q}`, url: `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(q)}` };
  }

  // 5) في الوضع الصوتي: اسم موقع فقط أو بحث عام مباشر
  if (source === 'voice') {
    const bareSite = findSiteByTarget(n);
    if (bareSite) return { kind: 'openUrl', name: bareSite.name, url: bareSite.url };

    const voiceSearch = n.match(/^(?:ابحث\s+لي\s+عن|ابحث\s+عن|دور\s+علي|دور\s+عن|اعرض\s+لي|ارني|وريني|search\s+for|find|google|suche\s+nach)\s+(.+)$/);
    if (voiceSearch && voiceSearch[1].trim().length >= 2) {
      const q = voiceSearch[1].trim();
      return { kind: 'openUrl', name: `Google: ${q}`, url: `https://www.google.com/search?q=${encodeURIComponent(q)}` };
    }
  }

  return null;
}

const AI_ROUTER_SYSTEM = `You are the universal instant action router for MyBrowser.
Understand the user's request in ANY language or dialect (Arabic, English, German, French, Italian, Turkish) and decide whether to execute an immediate browser action or open ANY website/search/media/map/weather/shopping page, OR answer in text chat.
Output ONLY a single minified JSON object (no markdown fences, no extra words):
- Open any website, video search, map, weather, shopping, news, or web search directly:
  {"type":"open_url","url":"https://...","label":"Short clear label"}
- If you are not 100% certain of the exact domain of a named organization/site/company/store, resolve its official homepage automatically:
  {"type":"resolve_site","query":"official site name","label":"Short clear label"}
- Execute a browser control action:
  {"type":"action","action":"<newTab|closeTab|reload|back|forward|darkOn|darkOff|split|guest|accounts|bossKey|screenshot|bilingual|ocr|exportTable|share|copyLink|history|downloads|workspaces|watchPrice|priceRadar|captureSnap|snapshots|pageWatcher|focusGuard|muteOn|muteOff|zoomIn|zoomOut|zoomReset|sleepOthers|summarize|highlights|shopCompare>","label":"Short clear label"}
- Only if the user is asking an analytical/explanatory/advice question that truly requires a written AI reply:
  {"type":"chat"}

Rules:
1) Be proactive and universal: handle ANY website in the world (airlines, banks, ministries, news, sports, stores, universities, tools, games, streaming, etc.), YouTube video/song/Quran playback (use https://www.youtube.com/results?search_query=...), Google Maps / directions (https://www.google.com/maps/dir/...), weather (https://www.google.com/search?q=weather+...), shopping (Amazon/eBay/Kleinanzeigen/AutoScout24/Google Shopping), or general Google search.
2) NEVER output ebay-kleinanzeigen.de or suchen.mobile.de (use kleinanzeigen.de or autoscout24.de instead).
3) For voice requests, prefer executing directly (open_url / resolve_site / action) whenever the user wants to open, go to, watch, listen, find, buy, check, or control anything.`;

async function aiResolveCommand(ctx, rawText, source) {
  if (!ctx || typeof ctx.askClaude !== 'function') return null;
  if (source === 'chat' && !CHAT_ACTION_HINT.test(rawText)) return null;
  try {
    const prompt = `Input source: ${source}\nUser said: "${String(rawText || '').trim()}"`;
    const raw = await Promise.race([
      ctx.askClaude(AI_ROUTER_SYSTEM, [{ role: 'user', content: prompt }], 220),
      new Promise((r) => setTimeout(() => r(null), 5500))
    ]);
    if (!raw || typeof raw !== 'string') return null;
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const obj = JSON.parse(match[0]);
    if (!obj || typeof obj !== 'object' || obj.type === 'chat') return null;
    if (obj.type === 'open_url' && obj.url) {
      const safe = sanitizeActionUrl(obj.url);
      if (safe) return { kind: 'openUrl', name: obj.label || safe.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 42), url: safe };
    }
    if (obj.type === 'resolve_site' && obj.query) {
      return { kind: 'resolveSite', query: String(obj.query).trim(), label: obj.label || String(obj.query).trim() };
    }
    if (obj.type === 'action' && obj.action) {
      return { kind: 'action', action: String(obj.action).trim(), label: obj.label || String(obj.action).trim() };
    }
  } catch {}
  return null;
}

async function resolveFirstSiteUrl(query) {
  try {
    const r = await fetch('https://www.bing.com/search?format=rss&q=' + encodeURIComponent(query), {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' },
      signal: AbortSignal.timeout(2500)
    });
    if (r.ok) {
      const xml = await r.text();
      const m = xml.match(/<item>[\s\S]*?<link>([\s\S]*?)<\/link>/i);
      if (m) {
        const u = sanitizeActionUrl(m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').trim());
        if (u) return u;
      }
    }
  } catch {}
  return 'https://www.google.com/search?q=' + encodeURIComponent(query);
}

async function executeParsed(ctx, targetWin, cmd) {
  if (cmd.kind === 'resolveSite') {
    const url = await resolveFirstSiteUrl(cmd.query);
    ctx.createTab(targetWin, url, true);
    const title = cmd.label || cmd.query;
    const toastMsg = `⚡ تم فتح: ${title}`;
    try { ctx.toast(toastMsg, targetWin); } catch {}
    return { executed: true, label: toastMsg, url, reply: `✅ **تم فتح الموقع مباشرة:** [${title}](${url})` };
  }

  if (cmd.kind === 'openUrl') {
    ctx.createTab(targetWin, cmd.url, true);
    const toastMsg = `⚡ تم فتح ${cmd.name}`;
    try { ctx.toast(toastMsg, targetWin); } catch {}
    return { executed: true, label: toastMsg, url: cmd.url, reply: `✅ **تم فتح [${cmd.name}](${cmd.url}) مباشرة!**` };
  }

  if (cmd.kind === 'action') {
    const wc = ctx.activeWc ? ctx.activeWc(targetWin) : null;
    const active = ctx.activeTab ? ctx.activeTab(targetWin) : null;
    try {
      switch (cmd.action) {
        case 'newTab': ctx.createTab(targetWin, ctx.startPage(), true); break;
        case 'closeTab': if (active) ctx.closeTab(targetWin, active.id); break;
        case 'reload': if (wc && !wc.isDestroyed()) wc.reload(); break;
        case 'back': if (wc && !wc.isDestroyed() && wc.navigationHistory && wc.navigationHistory.canGoBack()) wc.navigationHistory.goBack(); else if (wc && wc.canGoBack && wc.canGoBack()) wc.goBack(); break;
        case 'forward': if (wc && !wc.isDestroyed() && wc.navigationHistory && wc.navigationHistory.canGoForward()) wc.navigationHistory.goForward(); else if (wc && wc.canGoForward && wc.canGoForward()) wc.goForward(); break;
        case 'darkOn': if (ctx.setDarkMode) ctx.setDarkMode(true); break;
        case 'darkOff': if (ctx.setDarkMode) ctx.setDarkMode(false); break;
        case 'split': if (ctx.toggleSplit) ctx.toggleSplit(targetWin); break;
        case 'guest': if (ctx.openGuestWindow) ctx.openGuestWindow(); break;
        case 'accounts': if (ctx.showAccountChooser) ctx.showAccountChooser(); break;
        case 'bossKey': if (ctx.toggleBossKey) ctx.toggleBossKey(); break;
        case 'screenshot': if (ctx.screenshot) await ctx.screenshot(targetWin); break;
        case 'bilingual': if (ctx.toggleBilingual) ctx.toggleBilingual(targetWin); break;
        case 'ocr': if (ctx.runSnapOcr) ctx.runSnapOcr(targetWin); break;
        case 'exportTable': if (ctx.exportPageTable) ctx.exportPageTable(targetWin); break;
        case 'share': if (ctx.shareCurrentPage) ctx.shareCurrentPage(targetWin); break;
        case 'copyLink': if (ctx.copyCleanLink) ctx.copyCleanLink(targetWin); break;
        case 'history': if (ctx.openHistory) ctx.openHistory(targetWin); break;
        case 'downloads': if (ctx.openDownloads) ctx.openDownloads(targetWin); break;
        case 'workspaces': if (ctx.openWorkspaces) ctx.openWorkspaces(targetWin); break;
        case 'watchPrice': if (ctx.watchPriceActive) ctx.watchPriceActive(targetWin); break;
        case 'priceRadar': if (ctx.openPriceRadar) ctx.openPriceRadar(targetWin); break;
        case 'captureSnap': if (ctx.captureSnapshot) ctx.captureSnapshot(targetWin); break;
        case 'snapshots': if (ctx.openSnapshots) ctx.openSnapshots(targetWin); break;
        case 'pageWatcher': if (ctx.openPageWatcher) ctx.openPageWatcher(targetWin); break;
        case 'focusGuard': if (ctx.openFocusGuard) ctx.openFocusGuard(); break;
        case 'sleepOthers': if (ctx.sleepIdleNow) ctx.sleepIdleNow(targetWin); break;
        case 'summarize': if (ctx.send) { ctx.toggleSidebar && ctx.toggleSidebar(targetWin, true); ctx.send(targetWin, 'ai-action', { action: 'summarize' }); } break;
        case 'highlights': if (ctx.send) { ctx.toggleSidebar && ctx.toggleSidebar(targetWin, true); ctx.send(targetWin, 'ai-action', { action: 'highlights' }); } break;
        case 'shopCompare': if (ctx.send) { ctx.toggleSidebar && ctx.toggleSidebar(targetWin, true); ctx.send(targetWin, 'run', 'shopCompare'); } break;
        case 'muteOn': if (wc && !wc.isDestroyed()) wc.setAudioMuted(true); break;
        case 'muteOff': if (wc && !wc.isDestroyed()) wc.setAudioMuted(false); break;
        case 'zoomIn': if (wc && !wc.isDestroyed()) wc.setZoomLevel(Math.min(5, (wc.getZoomLevel() || 0) + 0.5)); break;
        case 'zoomOut': if (wc && !wc.isDestroyed()) wc.setZoomLevel(Math.max(-3, (wc.getZoomLevel() || 0) - 0.5)); break;
        case 'zoomReset': if (wc && !wc.isDestroyed()) wc.setZoomLevel(0); break;
        default: return { executed: false };
      }
      const toastMsg = `⚡ تم تنفيذ: ${cmd.label}`;
      try { ctx.toast(toastMsg, targetWin); } catch {}
      return { executed: true, label: toastMsg, reply: `✅ **تم تنفيذ الأمر فوراً:** ${cmd.label}` };
    } catch {
      return { executed: false };
    }
  }

  return { executed: false };
}

async function tryExecuteCommand(ctx, w, rawText, opts = {}) {
  const source = opts.source || 'voice';
  const targetWin = w || (ctx && ctx.windows && ctx.windows[0]) || null;
  if (!targetWin || !rawText || !String(rawText).trim()) return { executed: false };

  // 1) طبقة التنفيذ الفوري (0ms)
  const fastCmd = parseCommand(rawText, { source });
  if (fastCmd) return await executeParsed(ctx, targetWin, fastCmd);

  // 2) طبقة الذكاء الاصطناعي الشاملة: تفهم أي موقع أو أمر في العالم وتنفّذه فوراً
  const aiCmd = await aiResolveCommand(ctx, rawText, source);
  if (aiCmd) return await executeParsed(ctx, targetWin, aiCmd);

  return { executed: false };
}

module.exports = { parseCommand, aiResolveCommand, tryExecuteCommand, SITES };
