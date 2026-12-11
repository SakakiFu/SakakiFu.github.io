/* 蓮ノ空 聖地巡禮指南 — core/utils.js
 * 共用小工具：HTML 跳脫、地點 key 正規化、時間碼換算、Toast、Deep Link 網址與剪貼簿。
 */

const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const normalizeLocKey = value => String(value ?? '').trim().replace(/\s+/g, ' ');
const locKeyOf = loc => normalizeLocKey(loc?.mapQuery || loc?.name || '');

// "12:25" 或 "1:02:03" → 秒數（資料沒寫 sec 時自動換算）
const toSec = t => {
  if (typeof t === 'number' && !Number.isNaN(t)) return Math.max(0, Math.floor(t));
  const raw = String(t ?? '').trim().replace(/s$/i, '');
  if (!raw) return 0;
  if (/^\d+$/.test(raw)) return Number(raw);
  return raw.split(':').map(Number).reduce((a, n) => a * 60 + (Number.isNaN(n) ? 0 : n), 0);
};
const secOf = t => t.sec ?? toSec(t.time);

/* ---------- Toast 通知 ---------- */
let toastEl = null, toastTimer = null;
function showToast(message) {
  if (typeof document === 'undefined') return;
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'toast-notice';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2600);
}

/* ---------- 剪貼簿與 Deep Link 分享 ---------- */
function buildEpisodeShareUrl(ep, sec = null) {
  if (typeof location === 'undefined') return '';
  const seriesKey = ep?._seriesKey || currentPageKey || 'plus';
  const navItem = NAV_ITEMS.find(n => n.key === seriesKey);
  const targetPage = navItem && navItem.href !== 'map.html' ? navItem.href : location.pathname.split('/').pop() || 'index.html';
  const rawEpId = ep?._rawId || ep?.id || '';
  const url = new URL(targetPage, location.href);
  url.search = '';
  url.hash = '';
  if (rawEpId) url.searchParams.set('ep', rawEpId);
  if (sec !== null && sec !== undefined && Number(sec) > 0) {
    url.searchParams.set('t', String(Math.floor(Number(sec))));
  }
  return url.toString();
}

function buildMapShareUrl(locKey) {
  if (typeof location === 'undefined') return '';
  const url = new URL('map.html', location.href);
  url.search = '';
  url.hash = '';
  if (locKey) url.searchParams.set('loc', normalizeLocKey(locKey));
  return url.toString();
}

async function copyTextToClipboard(text, successMsg = '已複製連結！') {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(successMsg);
  } catch {
    showToast('複製失敗，請手動複製網址列');
  }
}
