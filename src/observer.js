/**
 * observer.js — رصد پیام‌های جدید با MutationObserver + debounce
 *
 * چت‌بات‌ها (مخصوصاً Claude و ChatGPT) موقع streaming ده‌ها mutation در ثانیه
 * تولید می‌کنند. برای این‌که performance خراب نشود:
 *   ۱. mutationها جمع می‌شوند و پردازش با debounce انجام می‌شود
 *   ۲. به‌جای اسکن کل صفحه، فقط عناصرِ تغییرکرده به callback داده می‌شوند
 */

'use strict';

const AIRTL_OBSERVER = (() => {
  /**
   * یک MutationObserver با debounce می‌سازد.
   *
   * @param {(dirtyElements: Set<Element>) => void} callback
   *        بعد از آرام شدن mutationها، با مجموعه‌ی عناصر تغییرکرده صدا زده می‌شود.
   * @param {number} delay  فاصله‌ی debounce به میلی‌ثانیه
   */
  function create(callback, delay = 200) {
    let timer = null;
    let dirty = new Set();

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        // characterData: خود text node عوض شده (streaming) → والدش را علامت بزن
        const el =
          m.type === 'characterData' ? m.target.parentElement : m.target;
        if (el instanceof Element) dirty.add(el);
      }
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, delay);
    });

    function flush() {
      timer = null;
      if (dirty.size === 0) return;
      const batch = dirty;
      dirty = new Set();
      callback(batch);
    }

    return {
      /** شروع رصد روی یک عنصر (معمولاً document.body) */
      start(target) {
        observer.observe(target, {
          childList: true,
          subtree: true,
          characterData: true,
        });
      },
      /** توقف کامل رصد */
      stop() {
        observer.disconnect();
        if (timer) clearTimeout(timer);
        timer = null;
        dirty = new Set();
      },
    };
  }

  return { create };
})();
