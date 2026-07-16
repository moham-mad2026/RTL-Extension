/**
 * content.js — نقطه‌ی ورود: تشخیص فارسی + اعمال/برداشتن RTL
 *
 * جریان کار:
 *   ۱. تنظیمات از chrome.storage.local خوانده می‌شود (روشن/خاموش کلی و per-site)
 *   ۲. بلاک‌های متنی داخل کانتینر پیام‌ها بررسی می‌شوند؛ هر بلاکی که فارسی
 *      باشد کلاس .ai-rtl-persian می‌گیرد (استایل واقعی در styles/rtl.css است)
 *   ۳. MutationObserver پیام‌های جدید/در حال streaming را پوشش می‌دهد
 *   ۴. با تغییر تنظیمات از popup، بدون رفرش فعال/غیرفعال می‌شود
 *
 * هیچ درخواست شبکه‌ای وجود ندارد؛ همه‌چیز local است.
 */

'use strict';

(() => {
  const RTL_CLASS = 'ai-rtl-persian';
  const LIST_CLASS = 'ai-rtl-persian-list';
  const INPUT_CLASS = 'ai-rtl-persian-input';
  const UI_CLASS = 'ai-rtl-persian-ui';

  // بلاک‌های متنی که جداگانه بررسی می‌شوند
  const BLOCK_SELECTOR =
    'p, li, h1, h2, h3, h4, h5, h6, blockquote, dd, dt, figcaption, td, th';

  const hostname = location.hostname.replace(/^www\./, '');
  const site = airtlGetSiteConfig(hostname);
  if (!site) return; // این سایت در sites.js تعریف نشده

  let active = false;
  let observer = null;

  /* ------------------------------------------------------------------ */
  /* تنظیمات                                                             */
  /* ------------------------------------------------------------------ */

  /** خواندن تنظیمات؛ پیش‌فرض: همه‌چیز روشن */
  function loadSettings() {
    return chrome.storage.local
      .get({ enabled: true, sites: {} })
      .then(({ enabled, sites }) => enabled && sites[hostname] !== false);
  }

  // واکنش زنده به تغییر تنظیمات از popup (بدون نیاز به رفرش صفحه)
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    loadSettings().then((shouldRun) => (shouldRun ? enable() : disable()));
  });

  /* ------------------------------------------------------------------ */
  /* پردازش                                                              */
  /* ------------------------------------------------------------------ */

  /** کانتینرهای پیام در صفحه؛ اگر selectorهای سایت جواب ندادند، fallback */
  function findRoots() {
    const roots = [];
    for (const sel of site.roots) {
      roots.push(...document.querySelectorAll(sel));
    }
    if (roots.length > 0) return roots;
    return [...document.querySelectorAll(AIRTL_FALLBACK_ROOT)];
  }

  /** بررسی و علامت‌گذاری یک بلاک متنی */
  function processBlock(block) {
    if (AIRTL_DETECTOR.shouldBeRtl(block)) {
      block.classList.add(RTL_CLASS);
    } else {
      // متن ممکن است حین streaming عوض شده باشد → کلاس اشتباه را بردار
      block.classList.remove(RTL_CLASS);
    }
  }

  /**
   * راست‌چین کردن خود لیست‌ها (ul/ol):
   * اگر اکثر آیتم‌های یک لیست RTL شدند، bullet/شماره هم باید راست باشد.
   */
  function processLists(root) {
    for (const list of root.querySelectorAll('ul, ol')) {
      const items = list.querySelectorAll(':scope > li');
      if (items.length === 0) continue;
      let rtlCount = 0;
      for (const li of items) if (li.classList.contains(RTL_CLASS)) rtlCount++;
      list.classList.toggle(LIST_CLASS, rtlCount * 2 >= items.length);
    }
  }

  /** اسکن کامل یک کانتینر پیام */
  function processRoot(root) {
    // اگر خود root مستقیماً متن دارد (بدون <p>)، خودش را هم بررسی کن
    if (!root.querySelector(BLOCK_SELECTOR)) {
      processBlock(root);
      return;
    }
    for (const block of root.querySelectorAll(BLOCK_SELECTOR)) {
      processBlock(block);
    }
    processLists(root);
  }

  /**
   * pass دوم — متن‌های UI خارج از پیام‌ها:
   * عنوان چت‌ها در سایدبار، عنوان چت در هدر، chipهای ابزار و ...
   * این‌ها ساختار پاراگرافی ندارند (span هستند)، پس هر عنصری که خودش
   * مستقیماً text node فارسی دارد جداگانه علامت می‌خورد. کلاس سبک‌تری
   * می‌گیرد (فقط direction، بدون text-align تحمیلی) تا layout سایت نشکند.
   */
  function processUiText(scope = document.body) {
    const rootSelectors = site.roots.join(', ');
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    const candidates = new Set();
    let node;
    while ((node = walker.nextNode())) {
      const el = node.parentElement;
      if (!el) continue;
      // کاندید: یا الان فارسی دارد، یا قبلاً علامت خورده (برای برداشتن کلاس کهنه)
      if (AIRTL_DETECTOR.containsPersian(node.nodeValue) || el.classList.contains(UI_CLASS)) {
        candidates.add(el);
      }
    }
    for (const el of candidates) {
      if (el.closest(AIRTL_DETECTOR.SKIP_SELECTOR)) continue;
      // داخل بلاکی که قبلاً RTL شده، لازم نیست
      if (el.closest('.' + RTL_CLASS)) {
        el.classList.remove(UI_CLASS);
        continue;
      }
      // بلاک‌های داخل پیام‌ها مالِ pass بلاک‌محورند؛ بقیه (مثل chipها و
      // spanهای UI حتی داخل پیام‌ها) با همین pass پوشش داده می‌شوند
      if (el.matches(BLOCK_SELECTOR) && el.closest(rootSelectors)) continue;
      // فقط متنِ مستقیم خود عنصر (نه زیردرخت) ملاک است
      let ownText = '';
      for (const child of el.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) ownText += child.nodeValue;
      }
      el.classList.toggle(UI_CLASS, AIRTL_DETECTOR.isRtlText(ownText));
    }
  }

  /** فیلد تایپ: unicode-bidi: plaintext تا تایپ فارسی خودکار راست‌چین شود */
  function markInputs() {
    for (const sel of site.inputs) {
      for (const el of document.querySelectorAll(sel)) {
        el.classList.add(INPUT_CLASS);
      }
    }
  }

  /** اسکن کامل صفحه */
  function processAll() {
    for (const root of findRoots()) processRoot(root);
    processUiText();
    markInputs();
  }

  /** پردازش فقط عناصر تغییرکرده (از MutationObserver) */
  function processDirty(dirtyElements) {
    if (!active) return;
    const rootSelectors = site.roots.join(', ');
    let fallbackScanned = false;

    for (const el of dirtyElements) {
      if (!el.isConnected) continue;
      // نزدیک‌ترین کانتینر پیام به عنصر تغییرکرده را پیدا و همان را اسکن کن
      const root = el.closest(rootSelectors);
      if (root) {
        processRoot(root);
        processUiText(root); // chipها و spanهای غیربلاکی داخل همین پیام
      } else if (!fallbackScanned) {
        // تغییر خارج از کانتینرهای شناخته‌شده (مثلاً پیام جدید یا DOM جدید سایت)
        fallbackScanned = true;
        processAll();
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* روشن/خاموش                                                          */
  /* ------------------------------------------------------------------ */

  function enable() {
    if (active) return;
    active = true;
    processAll();
    observer = AIRTL_OBSERVER.create(processDirty, 200);
    observer.start(document.body);
  }

  function disable() {
    if (!active) return;
    active = false;
    if (observer) {
      observer.stop();
      observer = null;
    }
    // پاک‌سازی کامل: چون همه‌چیز با کلاس اعمال شده، برداشتنش کافی است
    for (const cls of [RTL_CLASS, LIST_CLASS, INPUT_CLASS, UI_CLASS]) {
      for (const el of document.querySelectorAll('.' + cls)) {
        el.classList.remove(cls);
      }
    }
  }

  /* ------------------------------------------------------------------ */

  loadSettings().then((shouldRun) => {
    if (shouldRun) enable();
  });
})();
