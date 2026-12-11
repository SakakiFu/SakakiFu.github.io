/* 蓮ノ空 聖地巡禮指南 — core/page.js
 * 頁面入口：篩選狀態、initPage（系列頁）、initMapPage（地圖頁）、Deep Link 解析，
 * 以及對外公開的 window.HasuApp。
 */

/* ---------- 頁面狀態與篩選控制 ---------- */
let currentPageKey = '';
let currentPageData = [];
let globalSeriesData = null;
const filterState = {
  query: '',
  unit: 'all',
  stamp: 'all',
  foodOnly: false,
  global: false
};

async function enableGlobalDataset() {
  if (globalSeriesData) return globalSeriesData;
  const sets = await ensureAllDataLoaded();
  const merged = [];
  sets.forEach(({ key, series, href, data }) => {
    sortByEpisode(data).forEach(ep => {
      const id = key === currentPageKey ? ep.id : `${key}-${ep.id}`;
      const enriched = {
        ...ep,
        id,
        _rawId: ep.id,
        _seriesKey: key,
        _seriesLabel: series,
        _seriesHref: `${href}?ep=${encodeURIComponent(ep.id)}`
      };
      EPISODES[id] = enriched;
      merged.push(enriched);
    });
  });
  globalSeriesData = merged;
  return globalSeriesData;
}

async function applyPageFilters({ updateUrl = true } = {}) {
  const container = document.getElementById('episodesContainer');
  const statusEl = document.getElementById('filterStatus');
  const tocEl = document.getElementById('epToc');
  if (!container) return;

  let dataset = currentPageData;
  if (filterState.global) {
    dataset = await enableGlobalDataset();
  }

  // 當切換本頁 / 跨全站資料集時重新渲染容器
  const modeKey = filterState.global ? 'global' : 'local';
  if (container.dataset.renderMode !== modeKey) {
    container.dataset.renderMode = modeKey;
    container.innerHTML = dataset.map(renderEpisode).join('');
  }

  document.body.classList.toggle('foods-only', filterState.foodOnly);

  let visibleCount = 0;
  const visibleIds = new Set();

  dataset.forEach(ep => {
    const card = document.getElementById(ep.id);
    if (!card) return;
    const matchQuery = episodeMatchesQuery(ep, filterState.query);
    const matchUnit = episodeMatchesUnit(ep, filterState.unit);
    const matchStamp = episodeMatchesStamp(ep, filterState.stamp);
    const matchFood = !filterState.foodOnly || ep.timeline.some(t => t.isEating) || (ep.foods && ep.foods.length > 0);
    const show = matchQuery && matchUnit && matchStamp && matchFood;
    card.hidden = !show;
    if (show) {
      visibleCount++;
      visibleIds.add(ep.id);
    }
  });

  if (tocEl) {
    tocEl.hidden = filterState.global;
    tocEl.querySelectorAll('[data-toc-ep]').forEach(chip => {
      chip.classList.toggle('is-filtered-out', !visibleIds.has(chip.dataset.tocEp));
    });
  }

  const isFiltering = !!(filterState.query || filterState.unit !== 'all' || filterState.stamp !== 'all' || filterState.foodOnly || filterState.global);
  if (statusEl) {
    if (!isFiltering) {
      statusEl.hidden = true;
    } else {
      statusEl.hidden = false;
      const scopeLabel = filterState.global ? '全站 5 系列' : '本頁';
      const emptyAction = (visibleCount === 0 && !filterState.global)
        ? ` <button type="button" class="inline-action-btn" id="tryGlobalSearchBtn"><i class="fa-solid fa-globe"></i> 改用跨全站 5 系列搜尋</button>`
        : '';
      statusEl.innerHTML = `
        <span><i class="fa-solid fa-filter ic-pink"></i> ${scopeLabel}篩選結果：共顯示 <strong>${visibleCount}</strong> / ${dataset.length} 集${emptyAction}</span>
        <button type="button" class="inline-reset-btn" id="resetFiltersBtn"><i class="fa-solid fa-rotate-left"></i> 重設篩選</button>`;
      const tryGlobalBtn = document.getElementById('tryGlobalSearchBtn');
      if (tryGlobalBtn) {
        tryGlobalBtn.addEventListener('click', () => {
          const globalCheckbox = document.getElementById('globalSearch');
          if (globalCheckbox) globalCheckbox.checked = true;
          filterState.global = true;
          applyPageFilters();
        });
      }
      const resetBtn = document.getElementById('resetFiltersBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          filterState.query = '';
          filterState.unit = 'all';
          filterState.stamp = 'all';
          filterState.foodOnly = false;
          filterState.global = false;
          syncFilterControlsFromState();
          applyPageFilters();
        });
      }
    }
  }

  if (updateUrl && typeof history !== 'undefined' && history.replaceState) {
    const url = new URL(location.href);
    if (filterState.query) url.searchParams.set('q', filterState.query);
    else url.searchParams.delete('q');
    if (filterState.unit !== 'all') url.searchParams.set('unit', filterState.unit);
    else url.searchParams.delete('unit');
    if (filterState.stamp !== 'all') url.searchParams.set('stamp', filterState.stamp);
    else url.searchParams.delete('stamp');
    if (filterState.foodOnly) url.searchParams.set('food', '1');
    else url.searchParams.delete('food');
    if (filterState.global) url.searchParams.set('global', '1');
    else url.searchParams.delete('global');
    history.replaceState(null, '', url.toString());
  }
}

function syncFilterControlsFromState() {
  const searchInput = document.getElementById('searchInput');
  const searchClear = document.getElementById('searchClear');
  const foodOnly = document.getElementById('foodOnly');
  const globalSearch = document.getElementById('globalSearch');
  if (searchInput) searchInput.value = filterState.query;
  if (searchClear) searchClear.hidden = !filterState.query;
  if (foodOnly) foodOnly.checked = filterState.foodOnly;
  if (globalSearch) globalSearch.checked = filterState.global;

  document.querySelectorAll('[data-unit-filter]').forEach(btn => {
    const active = btn.dataset.unitFilter === filterState.unit;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('[data-stamp-filter]').forEach(btn => {
    const active = btn.dataset.stampFilter === filterState.stamp;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function initPage({ active, data }) {
  currentPageKey = active;
  renderSiteNav(active);
  if (Array.isArray(data)) data = sortByEpisode(data);

  // 回顧速覽：手機預設折疊，桌面預設展開
  const wide = window.matchMedia('(min-width: 901px)').matches;
  document.querySelectorAll('details.summary-box').forEach(d => { d.open = wide; });

  const container = document.getElementById('episodesContainer');
  if (!container || !Array.isArray(data)) return;

  currentPageData = data.map(ep => ({ ...ep, _rawId: ep.id, _seriesKey: active }));
  currentPageData.forEach(ep => { EPISODES[ep.id] = ep; });
  container.dataset.renderMode = 'local';
  container.innerHTML = currentPageData.map(renderEpisode).join('');

  const toolbar = document.getElementById('toolbar');
  if (toolbar) {
    toolbar.innerHTML = renderToolbar(currentPageData);
    const searchInput = document.getElementById('searchInput');
    const searchClear = document.getElementById('searchClear');
    const foodOnly = document.getElementById('foodOnly');
    const globalSearch = document.getElementById('globalSearch');

    searchInput.addEventListener('input', e => {
      filterState.query = e.target.value;
      searchClear.hidden = !filterState.query;
      applyPageFilters();
    });
    searchClear.addEventListener('click', () => {
      filterState.query = '';
      searchInput.value = '';
      searchClear.hidden = true;
      searchInput.focus();
      applyPageFilters();
    });
    foodOnly.addEventListener('change', e => {
      filterState.foodOnly = e.target.checked;
      applyPageFilters();
    });
    globalSearch.addEventListener('change', e => {
      filterState.global = e.target.checked;
      applyPageFilters();
    });

    document.getElementById('unitFilterGroup').addEventListener('click', e => {
      const btn = e.target.closest('[data-unit-filter]');
      if (!btn) return;
      filterState.unit = btn.dataset.unitFilter;
      syncFilterControlsFromState();
      applyPageFilters();
    });

    document.getElementById('stampFilterGroup').addEventListener('click', e => {
      const btn = e.target.closest('[data-stamp-filter]');
      if (!btn) return;
      filterState.stamp = btn.dataset.stampFilter;
      syncFilterControlsFromState();
      applyPageFilters();
    });
  }

  // 解析網址 Deep Link (?ep=ep27&t=1077、?loc=...、?q=...、?unit=...、#ep27)
  handlePageDeepLink();
}

async function handlePageDeepLink() {
  if (typeof location === 'undefined') return;
  const params = new URLSearchParams(location.search);
  const hashRaw = decodeURIComponent(location.hash.slice(1));
  const hashParams = new URLSearchParams(hashRaw.includes('=') ? hashRaw : '');

  const q = params.get('q');
  const unit = params.get('unit');
  const stamp = params.get('stamp');
  const food = params.get('food');
  const global = params.get('global');
  const locParam = params.get('loc');

  if (q) filterState.query = q;
  if (unit && UNIT_FILTERS.some(u => u.id === unit)) filterState.unit = unit;
  if (stamp && ['all', 'wish', 'visited'].includes(stamp)) filterState.stamp = stamp;
  if (food === '1' || food === 'true') filterState.foodOnly = true;
  if (global === '1' || global === 'true') filterState.global = true;

  if (q || unit || stamp || food || global) {
    syncFilterControlsFromState();
    await applyPageFilters({ updateUrl: false });
  }

  if (locParam) {
    const normLoc = normalizeLocKey(locParam);
    const row = [...document.querySelectorAll('[data-loc-row]')].find(el => normalizeLocKey(el.dataset.locRow) === normLoc);
    if (row) {
      row.classList.add('is-highlighted');
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
  }

  const epParam = params.get('ep') || hashParams.get('ep') || (!hashRaw.includes('=') ? hashRaw : '');
  const tParam = params.get('t') ?? hashParams.get('t');

  if (epParam) {
    const targetCard = document.getElementById(epParam);
    if (targetCard) {
      targetCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (tParam !== null && tParam !== undefined && tParam !== '') {
      const sec = toSec(tParam);
      const ep = EPISODES[epParam];
      if (ep) {
        const idx = idxAt(ep, sec);
        setPlaying(ep.id, idx);
        const items = document.querySelectorAll(`#${CSS.escape(ep.id)} .timeline-item`);
        if (items[idx]) {
          items[idx].scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        if (ep.videoId) {
          seekTo(ep.id, sec, { updateUrl: false });
        }
      }
    }
  }
}

function initMapPage(dataSets) {
  currentPageKey = 'map';
  renderSiteNav('map');
  return dataSets.map(({ key, series, data }) => {
    const navMeta = NAV_ITEMS.find(n => n.key === key);
    const href = navMeta ? navMeta.href : 'index.html';
    return {
      key,
      series,
      href,
      data: data.map(ep => {
        const mapEpisode = {
          ...ep,
          id: `${key}-${ep.id}`,
          _rawId: ep.id,
          _seriesKey: key,
          _seriesLabel: series,
          _seriesHref: `${href}?ep=${encodeURIComponent(ep.id)}`,
          series
        };
        EPISODES[mapEpisode.id] = mapEpisode;
        return mapEpisode;
      })
    };
  });
}

if (typeof window !== 'undefined') {
  window.initMapPage = initMapPage;
  window.playMapEpisode = (epId, sec = 0) => {
    const ep = EPISODES[epId];
    if (ep && ep.videoId) seekTo(epId, sec, { updateUrl: false });
  };
  window.HasuApp = {
    UNIT_FILTERS,
    CAST_MEMBERS,
    normalizeLocKey,
    locKeyOf,
    toSec,
    getStamp,
    setStamp,
    getStampCounts,
    renderStampButtonsHtml,
    renderPilgrimageBarHtml,
    updatePilgrimageSummaryUI,
    exportPilgrimageData,
    episodeMatchesUnit,
    episodeMatchesQuery,
    episodeMatchesStamp,
    buildEpisodeShareUrl,
    buildMapShareUrl,
    copyTextToClipboard,
    showToast
  };
}
