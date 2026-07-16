/**
 * popup.js — منطق popup: toggle کلی + toggle سایت فعلی
 *
 * تنظیمات در chrome.storage.local:
 *   { enabled: boolean, sites: { [hostname]: boolean } }
 * فقط همین. هیچ داده‌ی دیگری از کاربر ذخیره نمی‌شود.
 */

'use strict';

const $global = document.getElementById('toggle-global');
const $site = document.getElementById('toggle-site');
const $siteRow = document.getElementById('site-row');
const $siteName = document.getElementById('site-name');
const $hint = document.getElementById('hint');

let currentHostname = null;

/** hostname تب فعال (فقط برای سایت‌هایی که host permission داریم در دسترس است) */
async function getActiveHostname() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url) return null;
  try {
    return new URL(tab.url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

async function init() {
  const { enabled, sites } = await chrome.storage.local.get({
    enabled: true,
    sites: {},
  });

  $global.checked = enabled;

  currentHostname = await getActiveHostname();
  const config = currentHostname ? airtlGetSiteConfig(currentHostname) : null;

  if (config) {
    // تب فعلی یکی از سایت‌های پشتیبانی‌شده است
    $siteRow.hidden = false;
    $siteName.textContent = config.name;
    $site.checked = sites[currentHostname] !== false;
    $site.disabled = !enabled;
  } else {
    $hint.textContent =
      'این صفحه جزو سایت‌های پشتیبانی‌شده نیست. افزونه فقط روی چت‌بات‌های AI تعریف‌شده فعال می‌شود.';
  }
}

$global.addEventListener('change', async () => {
  await chrome.storage.local.set({ enabled: $global.checked });
  $site.disabled = !$global.checked;
});

$site.addEventListener('change', async () => {
  if (!currentHostname) return;
  const { sites } = await chrome.storage.local.get({ sites: {} });
  sites[currentHostname] = $site.checked;
  await chrome.storage.local.set({ sites });
});

init();
