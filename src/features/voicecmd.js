// محرّك تنفيذ الأوامر الصوتية والنصية الفوري للمساعد الذكي في MyBrowser
// ينفّذ أوامر فتح المواقع (يوتيوب، فيسبوك، أي موقع بالاسم أو الرابط)، البحث المباشر، وإجراءات المتصفح فوراً بدقة عالية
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
  // مطابقة مرنة إذا كان الهدف يحتوي الاسم بالكامل ككلمة
  for (const s of SITES) {
    for (const a of s.aliases) {
      const na = normText(a);
      if (na.length >= 3 && (clean.startsWith(na + ' ') || clean.endsWith(' ' + na))) return s;
    }
  }
  return null;
}

function parseCommand(rawText, opts = {}) {
  const source = opts.source || 'voice';
  const orig = String(rawText || '').trim();
  if (!orig || orig.length > 220) return null;
  let n = stripFillers(normText(orig));
  n = stripFillers(n); // جولة ثانية لإزالة مقدمات مركبة مثل "ممكن لو سمحت افتح..."
  if (!n) return null;

  // 1) إجراءات المتصفح المباشرة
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

  // 2) بحث مباشر داخل موقع محدد: "ابحث في يوتيوب عن ..." أو "شغل في يوتيوب ..." أو "search youtube for ..."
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
  const ytPlayAr = n.match(/^(?:شغل|افتح\s+فيديو|شغل\s+فيديو)\s+(.+?)(?:\s+(?:في|علي)\s+(?:ال)?يوتيوب)?$/);
  if (ytPlayAr && /يوتيوب|فيديو|قران|اغنيه|موسيقي|انشوده|سوره/.test(n)) {
    const q = ytPlayAr[1].replace(/\s+(?:في|علي)\s+(?:ال)?يوتيوب$/, '').trim();
    if (q) return { kind: 'openUrl', name: `YouTube: ${q}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}` };
  }
  const siteSearchEn = n.match(/^(?:search|find|play|suche)\s+(?:on\s+|in\s+|auf\s+)?(youtube|google|amazon|ebay|kleinanzeigen|autoscout24|autoscout|wikipedia|tiktok|facebook|maps)\s+(?:for\s+|nach\s+)?(.+)$/);
  if (siteSearchEn) {
    const site = findSiteByTarget(siteSearchEn[1]);
    const q = siteSearchEn[2].trim();
    if (site && site.search && q) {
      return { kind: 'openUrl', name: `${site.name}: ${q}`, url: site.search(q) };
    }
  }

  // 3) فتح موقع مباشر: "افتح اليوتيوب" / "افتح فيسبوك" / "افتح موقع example.com" / "open youtube" / "öffne facebook"
  const openMatch = n.match(/^(?:افتح\s+لي|افتح|فتح|ادخل\s+علي|ادخل\s+الي|ادخل|اذهب\s+الي|اذهب\s+علي|روح\s+علي|روح\s+الي|روح|ودني\s+علي|شغل|open|go\s+to|launch|visit|offne|öffne|geh\s+zu|gehe\s+zu|ouvre|apri)\s+(.+)$/);
  if (openMatch) {
    let target = openMatch[1].trim();
    // إذا قال: "افتح اليوتيوب وابحث عن ..."
    const andSearch = target.match(/^(.+?)\s+(?:وابحث|وابحث\s+عن|وشغل|بحث\s+عن|and\s+search(?:\s+for)?)\s+(.+)$/);
    if (andSearch) {
      const site = findSiteByTarget(andSearch[1]);
      const q = andSearch[2].trim();
      if (site && site.search && q) {
        return { kind: 'openUrl', name: `${site.name}: ${q}`, url: site.search(q) };
      }
    }

    // أ) رابط أو دومين صريح داخل النص الأصلي (مثل bbc.com أو example.de/path) — له الأولوية القصوى
    const strippedOrig = orig.replace(/^(?:.*?)(?:افتح\s+لي|افتح|فتح|ادخل\s+على|ادخل|اذهب\s+إلى|اذهب|شغل|open|go\s+to|visit|öffne|offne|ouvre|apri)\s+(?:موقع|صفحة|تطبيق|website|site|webseite)?\s*/i, '').trim();
    const domainMatch = strippedOrig.match(/\b((?:https?:\/\/)?(?:www\.)?[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z]{2,})(?:\/[^\s]*)?)\b/i);
    if (domainMatch) {
      const rawUrl = domainMatch[1];
      const finalUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : 'https://' + rawUrl;
      return { kind: 'openUrl', name: rawUrl.replace(/^https?:\/\/(www\.)?/i, ''), url: finalUrl };
    }

    // ب) موقع معروف من القاموس
    const known = findSiteByTarget(target);
    if (known) return { kind: 'openUrl', name: known.name, url: known.url };

    // ج) كلمة لاتينية واحدة مثل "افتح spotify" أو "افتح موقع udemy"
    const cleanTarget = target.replace(/^(موقع|صفحه|تطبيق|برنامج|منصه|website|site|webseite)\s+/i, '').trim();
    if (/^[a-z0-9-]{2,28}$/i.test(cleanTarget)) {
      return { kind: 'openUrl', name: cleanTarget, url: `https://www.${cleanTarget.toLowerCase()}.com` };
    }

    // د) "افتح موقع <اسم عربي أو غير معروف>" -> نبحث بسرعة عن الموقع الرسمي الأول ونفتحه مباشرة!
    if (/^(موقع|صفحه|تطبيق|منصه|website|site|webseite)\s+/i.test(target) || cleanTarget.split(/\s+/).length <= 3) {
      return { kind: 'resolveSite', query: cleanTarget };
    }
  }

  // 4) في الوضع الصوتي فقط: لو قال المستخدم اسم موقع فقط مثل "يوتيوب" أو "فيسبوك" أو "ابحث عن ..."
  if (source === 'voice') {
    const bareSite = findSiteByTarget(n);
    if (bareSite) return { kind: 'openUrl', name: bareSite.name, url: bareSite.url };

    const voiceGoogle = n.match(/^(?:ابحث\s+لي\s+عن|ابحث\s+عن|دور\s+علي|دور\s+عن|search\s+for|google|suche\s+nach)\s+(.+)$/);
    if (voiceGoogle && voiceGoogle[1].trim().length >= 2) {
      const q = voiceGoogle[1].trim();
      return { kind: 'openUrl', name: `Google: ${q}`, url: `https://www.google.com/search?q=${encodeURIComponent(q)}` };
    }
  }

  return null;
}

async function resolveFirstSiteUrl(query) {
  try {
    const r = await fetch('https://www.bing.com/search?format=rss&q=' + encodeURIComponent(query + ' official site'), {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' },
      signal: AbortSignal.timeout(2500)
    });
    if (r.ok) {
      const xml = await r.text();
      const m = xml.match(/<item>[\s\S]*?<link>([\s\S]*?)<\/link>/i);
      if (m) {
        const u = m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').trim();
        if (/^https?:\/\//i.test(u)) return u;
      }
    }
  } catch {}
  return 'https://www.google.com/search?q=' + encodeURIComponent(query);
}

async function tryExecuteCommand(ctx, w, rawText, opts = {}) {
  const cmd = parseCommand(rawText, opts);
  if (!cmd) return { executed: false };
  const targetWin = w || (ctx.windows && ctx.windows[0]) || null;
  if (!targetWin) return { executed: false };

  if (cmd.kind === 'resolveSite') {
    const url = await resolveFirstSiteUrl(cmd.query);
    ctx.createTab(targetWin, url, true);
    const toastMsg = `⚡ تم فتح: ${cmd.query}`;
    try { ctx.toast(toastMsg, targetWin); } catch {}
    return {
      executed: true,
      label: toastMsg,
      url,
      reply: `✅ **تم فتح الموقع مباشرة:** [${cmd.query}](${url})`
    };
  }

  if (cmd.kind === 'openUrl') {
    ctx.createTab(targetWin, cmd.url, true);
    const toastMsg = `⚡ تم فتح ${cmd.name}`;
    try { ctx.toast(toastMsg, targetWin); } catch {}
    return {
      executed: true,
      label: toastMsg,
      url: cmd.url,
      reply: `✅ **تم فتح [${cmd.name}](${cmd.url}) مباشرة!**`
    };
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
        case 'workspaces': if (ctx.openWorkspaces) ctx.openWorkspaces(targetWin); break;
        case 'watchPrice': if (ctx.watchPriceActive) ctx.watchPriceActive(targetWin); break;
        case 'priceRadar': if (ctx.openPriceRadar) ctx.openPriceRadar(targetWin); break;
        case 'captureSnap': if (ctx.captureSnapshot) ctx.captureSnapshot(targetWin); break;
        case 'snapshots': if (ctx.openSnapshots) ctx.openSnapshots(targetWin); break;
        case 'pageWatcher': if (ctx.openPageWatcher) ctx.openPageWatcher(targetWin); break;
        case 'focusGuard': if (ctx.openFocusGuard) ctx.openFocusGuard(); break;
        case 'muteOn': if (wc && !wc.isDestroyed()) wc.setAudioMuted(true); break;
        case 'muteOff': if (wc && !wc.isDestroyed()) wc.setAudioMuted(false); break;
        case 'zoomIn': if (wc && !wc.isDestroyed()) wc.setZoomLevel(Math.min(5, (wc.getZoomLevel() || 0) + 0.5)); break;
        case 'zoomOut': if (wc && !wc.isDestroyed()) wc.setZoomLevel(Math.max(-3, (wc.getZoomLevel() || 0) - 0.5)); break;
        case 'zoomReset': if (wc && !wc.isDestroyed()) wc.setZoomLevel(0); break;
        default: return { executed: false };
      }
      const toastMsg = `⚡ تم تنفيذ: ${cmd.label}`;
      try { ctx.toast(toastMsg, targetWin); } catch {}
      return {
        executed: true,
        label: toastMsg,
        reply: `✅ **تم تنفيذ الأمر فوراً:** ${cmd.label}`
      };
    } catch {
      return { executed: false };
    }
  }

  return { executed: false };
}

module.exports = { parseCommand, tryExecuteCommand, SITES };
