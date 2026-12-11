/* 蓮ノ空 聖地巡禮指南 — core/render.js
 * HTML 渲染：集數卡片、巡禮統計列、搜尋工具列、導覽列。
 */

/* ---------- 渲染 ---------- */
function renderEpisode(ep) {
  // 地點：新格式 locations: [...]，舊格式 location: {...} 仍相容
  const locs = ep.locations || (ep.location ? [ep.location] : []);
  const noVideo = !ep.videoId;
  const seekAttrs = sec => noVideo ? 'disabled' : `data-seek data-ep="${esc(ep.id)}" data-sec="${sec}"`;
  const hasEating = ep.timeline.some(t => t.isEating);
  const foods = ep.foods || [];
  const hasWish = locs.some(l => getStamp(locKeyOf(l)) === 'wish');
  const hasVisited = locs.some(l => getStamp(locKeyOf(l)) === 'visited');

  const locRows = locs.map(l => {
    const key = locKeyOf(l);
    const map = l.mapQuery
      ? `<a class="loc-link-btn" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.mapQuery)}" target="_blank" rel="noopener"><i class="fa-solid fa-map-location-dot"></i> Google Maps</a>
         <a class="loc-link-btn loc-map-btn" href="map.html?loc=${encodeURIComponent(key)}" title="在聖地巡禮地圖定位此地點"><i class="fa-solid fa-location-crosshairs"></i> 巡禮地圖定位</a>`
      : `<span class="loc-unconfirmed"><i class="fa-solid fa-circle-question"></i> 地點未公開，暫無地圖</span>`;
    const stamps = l.mapQuery ? renderStampButtonsHtml(key, l.name) : '';
    return `<div class="loc-row" data-loc-row="${esc(key)}">
      <span class="loc-name">${esc(l.name)}</span>
      <span class="loc-links">${map}${stamps}</span>
    </div>`;
  }).join('');

  const timeline = ep.timeline.map(t => {
    const sec = secOf(t);
    const btn = `<button type="button" class="tl-btn" ${seekAttrs(sec)} title="跳轉至 ${esc(t.time)}"><i class="fa-solid fa-play"></i> ${esc(t.time)}</button>`;
    const yt = noVideo ? '' : `<a class="tl-yt" href="https://www.youtube.com/watch?v=${esc(ep.videoId)}&t=${sec}s" target="_blank" rel="noopener" aria-label="在 YouTube 開啟 ${esc(t.time)}" title="在 YouTube 開啟"><i class="fa-brands fa-youtube"></i></a>`;
    const shareBtn = `<button type="button" class="tl-share" data-share-ep="${esc(ep.id)}" data-share-sec="${sec}" data-share-time="${esc(t.time)}" aria-label="複製 ${esc(t.time)} 分享連結" title="複製此時間點分享連結"><i class="fa-solid fa-link"></i></button>`;
    const low = t.confidence && t.confidence !== 'high'
      ? `<span class="tl-tag tl-low" title="可信度較低，建議對照影片確認">待確認</span>` : '';
    if (t.isEating) {
      return `<div class="timeline-item is-eating" data-tl-sec="${sec}"><div class="tl-left">${btn}${yt}${shareBtn}
        <span class="tl-tag"><i class="fa-solid fa-utensils"></i> 開吃前5秒</span>${low}
        <div class="tl-body"><span class="tl-eating-food">[${esc(t.foodTitle)}]</span> <span class="tl-text">${esc(t.text)}</span></div></div></div>`;
    }
    return `<div class="timeline-item" data-tl-sec="${sec}"><div class="tl-left">${btn}${yt}${shareBtn}${low}<span class="tl-text tl-body">${esc(t.text)}</span></div></div>`;
  }).join('');

  const watch = noVideo
    ? `<div class="no-video-note"><i class="fa-solid fa-triangle-exclamation"></i> ${ep.placeholder ? '這集的影片連結與時間軸整理中' : '這集尚未填入影片 ID，暫時無法播放（請填在資料檔的 videoId）'}</div>`
    : `<button type="button" class="watch-btn" ${seekAttrs(0)} aria-label="從頭播放：${esc(ep.title)}">
          <span class="watch-thumb">
            <img src="https://img.youtube.com/vi/${esc(ep.videoId)}/hqdefault.jpg" alt="" loading="lazy">
            <span class="watch-play"><i class="fa-solid fa-play"></i></span>
          </span>
          <span class="watch-text"><strong>從頭播放</strong><small>影片固定在畫面下方，邊滑邊看</small></span>
        </button>`;

  const foodBlock = foods.length ? `
        <div>
          <div class="section-title"><i class="fa-solid fa-utensils ic-orange"></i> ${ep.isRestaurant ? '同款外食美饌品項' : '現場料理與食材品項'}</div>
          <div class="food-chips">${foods.map(f => `<span class="food-chip"><i class="fa-solid fa-check"></i> ${esc(f)}</span>`).join('')}</div>
        </div>` : '';

  const seriesBadge = ep._seriesLabel
    ? `<a class="ep-series-badge" href="${esc(ep._seriesHref || '#')}" title="前往 ${esc(ep._seriesLabel)} 專頁">${esc(ep._seriesLabel)}</a>`
    : '';

  return `
  <article class="episode-card" id="${esc(ep.id)}" data-has-eating="${hasEating ? 1 : 0}" data-has-wish="${hasWish ? 1 : 0}" data-has-visited="${hasVisited ? 1 : 0}">
    <div class="card-header">
      <div class="ep-meta">
        ${seriesBadge}
        <span class="ep-number">${esc(ep.epNum)}</span>
        ${ep.placeholder ? '<span class="ph-badge">資料整理中</span>' : ''}
        <h2 class="ep-title">${esc(ep.title)}</h2>
      </div>
      <div class="card-header-right">
        <div class="cast-tag"><i class="fa-solid fa-user-group"></i> ${esc(ep.cast)}</div>
        <button type="button" class="ep-share-btn" data-share-ep="${esc(ep.id)}" title="複製本集分享連結" aria-label="複製 ${esc(ep.epNum)} 分享連結"><i class="fa-solid fa-share-nodes"></i> 分享</button>
      </div>
    </div>
    <div class="card-body">
      <div class="info-pane">
        ${watch}
        <div class="location-box">
          <div class="loc-label"><i class="fa-solid fa-location-dot"></i> 外景拍攝地點</div>
          ${locRows || '<div class="loc-row"><span class="loc-unconfirmed"><i class="fa-solid fa-circle-question"></i> 地點整理中</span></div>'}
        </div>${foodBlock}
        <div class="timeline-section">
          <div class="section-title"><i class="fa-regular fa-clock ic-pink"></i> 時間軸（點時間碼跳轉；<i class="fa-brands fa-youtube"></i> 在 YouTube 開啟；<i class="fa-solid fa-link"></i> 複製時間點連結）</div>
          <div class="timeline-list">${timeline || '<p class="timeline-empty">時間軸整理中…</p>'}</div>
        </div>
      </div>
    </div>
  </article>`;
}

function renderPilgrimageBarHtml() {
  const { wish, visited } = getStampCounts();
  return `
    <div class="pilgrimage-bar" id="pilgrimageBar">
      <div class="pilgrimage-stats" id="pilgrimageStats">
        <span class="pilgrimage-stat"><i class="fa-solid fa-route ic-pink"></i> 我的巡禮紀錄：</span>
        <span class="pilgrimage-badge pilgrimage-badge--wish"><i class="fa-solid fa-star"></i> 想去 <strong id="wishCount">${wish}</strong></span>
        <span class="pilgrimage-badge pilgrimage-badge--visited"><i class="fa-solid fa-check"></i> 已踩點 <strong id="visitedCount">${visited}</strong></span>
      </div>
      <div class="pilgrimage-actions">
        <button type="button" class="pilgrimage-export-btn" data-export-pilgrimage="kml" data-export-scope="saved" title="匯出已勾選的「想去 / 已踩點」地點為 KML（可直接匯入 Google 我的地圖）">
          <i class="fa-solid fa-file-arrow-down"></i> 匯出清單 KML (Google 地圖)
        </button>
        <button type="button" class="pilgrimage-export-btn is-secondary" data-export-pilgrimage="geojson" data-export-scope="saved" title="匯出為 GeoJSON 格式">
          <i class="fa-solid fa-code"></i> 匯出 GeoJSON
        </button>
        <button type="button" class="pilgrimage-export-btn is-ghost" data-export-pilgrimage="kml" data-export-scope="all" title="匯出全站所有聖地 KML">
          <i class="fa-solid fa-earth-asia"></i> 全站 KML
        </button>
      </div>
    </div>`;
}

function updatePilgrimageSummaryUI() {
  if (typeof document === 'undefined') return;
  const { wish, visited } = getStampCounts();
  const wishEl = document.getElementById('wishCount');
  const visitedEl = document.getElementById('visitedCount');
  if (wishEl) wishEl.textContent = String(wish);
  if (visitedEl) visitedEl.textContent = String(visited);
}

function renderToolbar(data) {
  const unitButtons = UNIT_FILTERS.map((u, idx) =>
    `<button type="button" class="filter-chip${idx === 0 ? ' is-active' : ''}" data-unit-filter="${u.id}" aria-pressed="${idx === 0}">${esc(u.short)}</button>`
  ).join('');

  return `
    ${renderPilgrimageBarHtml()}
    <div class="filter-panel">
      <div class="search-row">
        <div class="search-input-wrap">
          <i class="fa-solid fa-magnifying-glass search-icon"></i>
          <input type="search" id="searchInput" class="search-input" placeholder="搜尋店名、同款美食、景點、聲優、時間軸關鍵字…" aria-label="搜尋集數與聖地內容" autocomplete="off">
          <button type="button" id="searchClear" class="search-clear" hidden aria-label="清除搜尋"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <label class="global-search-toggle" title="勾選後可一次搜尋 Plus、三連華、103、104、105 全部 5 個系列">
          <input type="checkbox" id="globalSearch">
          <i class="fa-solid fa-globe ic-pink"></i> 跨全站 5 系列搜尋
        </label>
        <label class="food-toggle">
          <input type="checkbox" id="foodOnly">
          <i class="fa-solid fa-utensils ic-orange"></i> 只看美食片段
        </label>
      </div>
      <div class="filter-row">
        <div class="unit-filter-group" id="unitFilterGroup" role="group" aria-label="Unit 與成員篩選">
          ${unitButtons}
        </div>
        <div class="stamp-filter-group" id="stampFilterGroup" role="group" aria-label="巡禮打卡狀態篩選">
          <button type="button" class="filter-chip is-active" data-stamp-filter="all" aria-pressed="true">全部地點</button>
          <button type="button" class="filter-chip filter-chip--wish" data-stamp-filter="wish" aria-pressed="false"><i class="fa-solid fa-star"></i> 只看想去</button>
          <button type="button" class="filter-chip filter-chip--visited" data-stamp-filter="visited" aria-pressed="false"><i class="fa-solid fa-check"></i> 只看已踩點</button>
        </div>
      </div>
      <div class="filter-status" id="filterStatus" role="status" aria-live="polite" hidden></div>
    </div>
    <nav class="ep-toc" id="epToc" aria-label="集數目錄">
      ${data.map(ep => `<a class="toc-chip" data-toc-ep="${esc(ep.id)}" href="#${esc(ep.id)}">${esc(ep.epNum)}</a>`).join('')}
    </nav>`;
}

// 依 EP 編號排序；「SP 4DX」這類特別編沒有數字，排在最後並維持資料檔裡的原順序
function sortByEpisode(data) {
  const order = ep => { const m = String(ep.epNum).match(/^EP\s*(\d+)/i); return m ? Number(m[1]) : Number.MAX_SAFE_INTEGER; };
  return [...data].sort((a, b) => order(a) - order(b));
}

function renderSiteNav(active) {
  const nav = document.getElementById('siteNav');
  if (nav) {
    nav.innerHTML = NAV_ITEMS.map(n =>
      `<a class="nav-btn" href="${n.href}"${n.key === active ? ' aria-current="page"' : ''}><i class="fa-solid ${n.icon}"></i> <span class="nav-full">${n.label}</span><span class="nav-short">${n.short}</span></a>`
    ).join('');
  }
}
