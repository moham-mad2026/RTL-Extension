/**
 * detector.js — تشخیص متن فارسی/عربی و تعیین جهت پاراگراف
 *
 * منطق: مثل dir="auto" مرورگر، جهت هر بلاک بر اساس اولین کاراکترِ
 * «جهت‌دار قوی» (strong directional) تعیین می‌شه. متنی که با حرف فارسی
 * شروع بشه RTL می‌شه؛ متنی که با حرف لاتین شروع بشه LTR می‌مونه.
 *
 * هیچ وابستگی خارجی ندارد. فقط توابع خالص (pure).
 */

'use strict';

const AIRTL_DETECTOR = (() => {
  // بازه‌های یونیکد عربی/فارسی:
  //   0600–06FF  Arabic (شامل فارسی)
  //   0750–077F  Arabic Supplement
  //   08A0–08FF  Arabic Extended-A
  //   FB50–FDFF  Arabic Presentation Forms-A
  //   FE70–FEFF  Arabic Presentation Forms-B
  const RTL_CHAR = new RegExp(
    '[\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF]'
  );

  // اولین کاراکتر جهت‌دار قوی در رشته (RTL یا LTR)
  const FIRST_STRONG = new RegExp(
    '[' +
      'A-Za-z\\u00C0-\\u024F\\u0370-\\u03FF\\u0400-\\u04FF' + // LTR
      '\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF' + // RTL
    ']'
  );

  // عناصری که هرگز نباید RTL بشن (کد، فرمول ریاضی و ...)
  const SKIP_SELECTOR = 'pre, code, samp, kbd, .katex, .katex-display, .code, [class*="code-block"]';

  /** آیا رشته حداقل یک کاراکتر فارسی/عربی دارد؟ */
  function containsPersian(text) {
    return RTL_CHAR.test(text);
  }

  /**
   * جهت متن بر اساس اولین کاراکتر قوی.
   * @returns {'rtl'|'ltr'|null} null یعنی هیچ کاراکتر جهت‌داری پیدا نشد
   */
  function firstStrongDirection(text) {
    const m = text.match(FIRST_STRONG);
    if (!m) return null;
    return RTL_CHAR.test(m[0]) ? 'rtl' : 'ltr';
  }

  /**
   * متنِ قابل‌اتکا برای تشخیص: متن خود عنصر منهای بخش‌های کد/فرمول.
   * (متن داخل <code> یا .katex نباید در تصمیم‌گیری جهت دخالت کند)
   */
  function textForDetection(element) {
    // مسیر سریع: اگر اصلاً عنصر کد/فرمولی داخلش نیست، همان textContent
    if (!element.querySelector(SKIP_SELECTOR)) {
      return element.textContent || '';
    }
    let text = '';
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (parent && parent.closest(SKIP_SELECTOR)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    let node;
    while ((node = walker.nextNode())) text += node.nodeValue;
    return text;
  }

  /**
   * تصمیم نهایی: آیا این بلاک باید راست‌چین شود؟
   * شرط: فارسی داشته باشد و اولین کاراکتر قوی‌اش RTL باشد.
   */
  function shouldBeRtl(element) {
    // خود عنصر کد/فرمول است؟ هرگز.
    if (element.closest(SKIP_SELECTOR)) return false;
    const text = textForDetection(element);
    if (!text || !containsPersian(text)) return false;
    return firstStrongDirection(text) === 'rtl';
  }

  return { containsPersian, firstStrongDirection, textForDetection, shouldBeRtl, SKIP_SELECTOR };
})();
