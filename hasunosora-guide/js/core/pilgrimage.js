/* 蓮ノ空 聖地巡禮指南 — core/pilgrimage.js
 * 巡禮清單／打卡紀錄：localStorage 讀寫與打卡按鈕。
 */

/* ---------- 巡禮清單 / 打卡紀錄 (localStorage + KML/GeoJSON 匯出) ---------- */
const PILGRIMAGE_STORAGE_KEY = 'hasunosora_pilgrimage_v1';

function readPilgrimageStamps() {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(PILGRIMAGE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writePilgrimageStamps(stamps) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PILGRIMAGE_STORAGE_KEY, JSON.stringify(stamps));
    }
  } catch {
    /* ignore storage quota / private mode errors */
  }
}

function getStamp(locKey) {
  const key = normalizeLocKey(locKey);
  if (!key) return null;
  const stamps = readPilgrimageStamps();
  return stamps[key] || null;
}

function getStampCounts(locationKeys = null) {
  const stamps = readPilgrimageStamps();
  const keys = locationKeys ? [...new Set(locationKeys.map(normalizeLocKey).filter(Boolean))] : Object.keys(stamps);
  let wish = 0, visited = 0;
  keys.forEach(k => {
    if (stamps[k] === 'wish') wish++;
    else if (stamps[k] === 'visited') visited++;
  });
  return { wish, visited, totalMarked: wish + visited };
}

function setStamp(locKey, targetStatus, locName = '') {
  const key = normalizeLocKey(locKey);
  if (!key) return null;
  const stamps = readPilgrimageStamps();
  const prev = stamps[key] || null;
  const next = prev === targetStatus ? null : targetStatus;
  if (next) stamps[key] = next;
  else delete stamps[key];
  writePilgrimageStamps(stamps);

  syncStampButtonsInDom(key, next);
  updatePilgrimageSummaryUI();
  if (typeof applyPageFilters === 'function' && currentPageData.length) {
    applyPageFilters({ updateUrl: false });
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('pilgrimage:change', { detail: { key, status: next, name: locName } }));
  }

  const label = locName || key;
  if (next === 'wish') showToast(`⭐ 已加入「想去清單」：${label}`);
  else if (next === 'visited') showToast(`✅ 已打卡「已踩點」：${label}`);
  else showToast(`已取消標記：${label}`);
  return next;
}

function syncStampButtonsInDom(locKey, status) {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('[data-stamp-toggle]').forEach(btn => {
    if (normalizeLocKey(btn.dataset.locKey) !== locKey) return;
    const type = btn.dataset.stampToggle;
    const active = status === type;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  // 同步更新卡片上的 data-has-wish / data-has-visited
  document.querySelectorAll('.episode-card').forEach(card => {
    const ep = EPISODES[card.id];
    if (!ep) return;
    const locs = ep.locations || (ep.location ? [ep.location] : []);
    const hasWish = locs.some(l => getStamp(locKeyOf(l)) === 'wish');
    const hasVisited = locs.some(l => getStamp(locKeyOf(l)) === 'visited');
    card.dataset.hasWish = hasWish ? '1' : '0';
    card.dataset.hasVisited = hasVisited ? '1' : '0';
  });
}

function renderStampButtonsHtml(locKey, locName) {
  const key = normalizeLocKey(locKey);
  if (!key) return '';
  const currentStamp = getStamp(key);
  const wishActive = currentStamp === 'wish';
  const visitedActive = currentStamp === 'visited';
  return `
    <span class="stamp-group" role="group" aria-label="巡禮打卡標記">
      <button type="button" class="stamp-btn stamp-btn--wish${wishActive ? ' is-active' : ''}" data-stamp-toggle="wish" data-loc-key="${esc(key)}" data-loc-name="${esc(locName || key)}" aria-pressed="${wishActive}" title="標記為想去">
        <i class="fa-solid fa-star"></i> 想去
      </button>
      <button type="button" class="stamp-btn stamp-btn--visited${visitedActive ? ' is-active' : ''}" data-stamp-toggle="visited" data-loc-key="${esc(key)}" data-loc-name="${esc(locName || key)}" aria-pressed="${visitedActive}" title="標記為已踩點">
        <i class="fa-solid fa-check"></i> 已踩點
      </button>
    </span>`;
}
