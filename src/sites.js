/**
 * sites.js — پیکربندی selector برای هر سایت
 *
 * برای اضافه کردن سایت جدید:
 *   ۱. یک entry با کلیدِ hostname به AIRTL_SITES اضافه کن
 *   ۲. matches و host_permissions مربوطه را به manifest.json اضافه کن
 *   ۳. (در صورت نیاز) selector اختصاصی سایت را به styles/rtl.css اضافه کن
 *
 * ساختار هر entry:
 *   name    نام نمایشی سایت (در popup استفاده می‌شود)
 *   roots   selectorهای کانتینر پیام‌ها — تشخیص فارسی فقط داخل این‌ها انجام می‌شود.
 *           اگر هیچ‌کدام پیدا نشد، به fallbackRoot برمی‌گردیم.
 *   inputs  selectorهای فیلد تایپ کاربر — این‌ها unicode-bidi: plaintext می‌گیرند
 *           تا موقع تایپ فارسی، متن خودکار راست‌چین شود (بدون تشخیص دستی).
 */

'use strict';

const AIRTL_SITES = {
  'claude.ai': {
    name: 'Claude',
    roots: [
      '[data-testid="user-message"]',   // پیام کاربر
      '.font-claude-message',           // پاسخ Claude (کلاس فعلی)
      '.font-claude-response',          // پاسخ Claude (نسخه‌های جدیدتر)
      '[data-is-streaming]',            // کانتینر پیام در حال streaming
    ],
    inputs: [
      'div[contenteditable="true"].ProseMirror', // کامپوزر اصلی
      'textarea',                                // fallback
    ],
  },
};

// اگر selectorهای اختصاصی سایت پیدا نشدند (مثلاً بعد از تغییر DOM سایت)،
// کل <main> بررسی می‌شود. بی‌خطر است چون فقط بلاک‌های حاویِ فارسی تغییر می‌کنند.
const AIRTL_FALLBACK_ROOT = 'main';

/** پیکربندی سایت فعلی بر اساس hostname (پشتیبانی از www.) */
function airtlGetSiteConfig(hostname) {
  return AIRTL_SITES[hostname] || AIRTL_SITES[hostname.replace(/^www\./, '')] || null;
}
