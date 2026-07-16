# AI RTL Persian

افزونه‌ی متن‌باز Chrome برای **راست‌چین‌سازی خودکار متن فارسی** در چت‌بات‌های AI — با فونت خوانای [Vazirmatn](https://github.com/rastikerdar/vazirmatn).

An open-source Chrome extension (Manifest V3) that auto-detects Persian text on AI chatbot sites and renders it right-to-left with the Vazirmatn font.

## چرا این افزونه؟

افزونه‌های موجود مثل «AI RTL» سیگنال‌های امنیتی نگران‌کننده‌ای دارند (host permission به دامنه‌های شخصی developer، هشدار malware). این افزونه با اصول زیر ساخته شده تا کاملاً قابل audit باشد:

- **بدون هیچ درخواست شبکه** — نه API، نه analytics، نه فونت از CDN
- **بدون background service worker** — فقط content script و CSS
- **حداقل permission** — فقط `storage` (برای on/off) و `host_permissions` سایت‌های مشخص
- **بدون `<all_urls>`** و بدون دسترسی به داده‌های کاربر
- **Vanilla JS خالص** — بدون framework، بدون build step، بدون dependency مینیفای‌شده
- فونت Vazirmatn به‌صورت **local داخل افزونه** bundle شده (لایسنس OFL)

## قابلیت‌ها

- تشخیص خودکار فارسی به ازای هر پاراگراف/بلاک (بر اساس اولین کاراکترِ جهت‌دارِ قوی، مثل `dir="auto"`)
- اعمال `direction: rtl` و فونت Vazirmatn فقط روی بلاک‌های فارسی
- بلاک‌های کد (`pre`, `code`) و فرمول‌های LaTeX/KaTeX/MathJax کاملاً LTR و دست‌نخورده می‌مانند
- راست‌چین شدن bullet و شماره‌ی لیست‌های فارسی، و نقل‌قول‌ها
- فیلد تایپ: با `unicode-bidi: plaintext` تایپ فارسی خودکار راست‌چین می‌شود
- پشتیبانی از پیام‌های streaming با MutationObserver دیبانس‌شده
- Popup با toggle کلی + toggle جداگانه برای هر سایت (ذخیره در `chrome.storage.local`)

## سایت‌های پشتیبانی‌شده

| سایت | وضعیت |
|---|---|
| claude.ai | ✅ |
| chatgpt.com | 🔜 |
| gemini.google.com | 🔜 |
| chat.deepseek.com | 🔜 |
| copilot.microsoft.com | 🔜 |
| grok.com | 🔜 |
| perplexity.ai | 🔜 |
| poe.com | 🔜 |
| you.com | 🔜 |
| chat.mistral.ai | 🔜 |

## نصب (حالت Developer)

1. این مخزن را clone یا دانلود کنید
2. در Chrome به `chrome://extensions` بروید
3. **Developer mode** را روشن کنید
4. **Load unpacked** را بزنید و پوشه‌ی پروژه را انتخاب کنید

## اضافه کردن سایت جدید

1. یک entry به [`src/sites.js`](src/sites.js) اضافه کنید (hostname + selectorهای کانتینر پیام و فیلد تایپ)
2. `matches` و `host_permissions` را در [`manifest.json`](manifest.json) اضافه کنید
3. در صورت نیاز، استایل اختصاصی سایت را به [`styles/rtl.css`](styles/rtl.css) اضافه کنید

## ساختار پروژه

```
├── manifest.json          Manifest V3
├── src/
│   ├── detector.js        تشخیص فارسی (توابع خالص، بدون DOM state)
│   ├── sites.js           پیکربندی selector هر سایت
│   ├── observer.js        MutationObserver دیبانس‌شده
│   └── content.js         نقطه‌ی ورود: اعمال/برداشتن RTL
├── styles/rtl.css         استایل‌های RTL + @font-face
├── fonts/                 Vazirmatn (woff2, local, لایسنس OFL)
├── popup/                 toggle کلی و per-site
└── icons/
```

## لایسنس

کد تحت لایسنس [MIT](LICENSE). فونت Vazirmatn ساخته‌ی [صابر راستی‌کردار](https://github.com/rastikerdar/vazirmatn) تحت لایسنس [SIL OFL 1.1](fonts/OFL.txt).
