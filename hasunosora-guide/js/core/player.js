/* 蓮ノ空 聖地巡禮指南 — core/player.js
 * 底部常駐播放器（dock）：YouTube IFrame API、iframe 後備、播放位置同步。
 * 必須在 YouTube iframe_api 之前載入（此檔定義 onYouTubeIframeAPIReady）。
 */

/* ---------- 固定播放器（dock） ---------- */
const EPISODES = {};                 // id -> 集數資料
let dock = null;
let current = null;                  // { ep }：目前載入的集數
let ytPlayer = null, ytReady = false, pending = null, initial = null;
let fallbackIframe = null, pollTimer = null, lastMark = null;
let apiReady = !!(typeof window !== 'undefined' && window.YT && window.YT.Player);
const apiQueue = [];

if (typeof window !== 'undefined') {
  // 只定義一次：API 載入完成時，建立排隊中的播放器
  window.onYouTubeIframeAPIReady = () => {
    apiReady = true;
    apiQueue.splice(0).forEach(fn => fn());
  };
}

const embedSrc = (videoId, sec) =>
  `https://www.youtube.com/embed/${videoId}?start=${Math.floor(sec)}&autoplay=1&rel=0&playsinline=1`;

function buildDock() {
  if (dock) return dock;
  dock = document.createElement('section');
  dock.className = 'dock';
  dock.setAttribute('aria-label', '影片播放器');
  dock.innerHTML = `
    <div class="dock-video"><div id="dock-player"></div></div>
    <div class="dock-bar">
      <div class="dock-title" id="dockTitle"></div>
      <div class="dock-actions">
        <button type="button" class="dock-btn" id="dockShare" aria-label="複製目前播放時間點連結" title="分享目前播放時間點"><i class="fa-solid fa-share-nodes"></i></button>
        <button type="button" class="dock-btn" id="dockLocate" aria-label="定位到目前播放的時間軸" title="定位目前播放位置"><i class="fa-solid fa-location-crosshairs"></i></button>
        <button type="button" class="dock-btn" id="dockToggle" aria-label="縮小播放器" title="縮小 / 放大"><i class="fa-solid fa-compress"></i></button>
        <button type="button" class="dock-btn" id="dockClose" aria-label="關閉播放器" title="關閉"><i class="fa-solid fa-xmark"></i></button>
      </div>
    </div>`;
  document.body.appendChild(dock);

  dock.querySelector('#dockToggle').addEventListener('click', e => {
    const mini = dock.classList.toggle('is-mini');
    const btn = e.currentTarget;
    btn.setAttribute('aria-label', mini ? '放大播放器' : '縮小播放器');
    btn.innerHTML = `<i class="fa-solid ${mini ? 'fa-expand' : 'fa-compress'}"></i>`;
  });
  dock.querySelector('#dockClose').addEventListener('click', closeDock);
  dock.querySelector('#dockLocate').addEventListener('click', () => {
    const el = document.querySelector('.timeline-item.is-playing') ||
               (current && document.getElementById(current.ep.id));
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  dock.querySelector('#dockShare').addEventListener('click', () => {
    if (!current || !current.ep) return;
    const nowSec = (ytReady && ytPlayer && typeof ytPlayer.getCurrentTime === 'function')
      ? Math.floor(ytPlayer.getCurrentTime())
      : (pending?.sec || 0);
    const shareUrl = buildEpisodeShareUrl(current.ep, nowSec);
    copyTextToClipboard(shareUrl, `🔗 已複製 ${current.ep.epNum} (${formatSec(nowSec)}) 分享連結！`);
  });

  // 依播放器實際高度替頁面底部留白，避免內容被遮住
  if (window.ResizeObserver) {
    new ResizeObserver(() => {
      const h = dock.classList.contains('is-open') ? dock.offsetHeight : 0;
      document.documentElement.style.setProperty('--dock-h', h + 'px');
    }).observe(dock);
  }
  return dock;
}

function formatSec(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = String(s % 60).padStart(2, '0');
  return `${String(m).padStart(2, '0')}:${r}`;
}

function closeDock() {
  if (ytPlayer && ytReady) ytPlayer.pauseVideo();
  if (fallbackIframe) fallbackIframe.src = 'about:blank';
  dock.classList.remove('is-open');
  document.documentElement.style.setProperty('--dock-h', '0px');
  clearInterval(pollTimer); pollTimer = null;
  setPlaying(null, -1);
  current = null;
}

function seekTo(epId, sec, { updateUrl = true } = {}) {
  const ep = EPISODES[epId];
  if (!ep) return;
  buildDock();
  dock.classList.add('is-open');
  const seriesPrefix = ep._seriesLabel ? `[${ep._seriesLabel}] ` : '';
  document.getElementById('dockTitle').textContent = `${seriesPrefix}${ep.epNum}｜${ep.title}`;

  if (updateUrl && typeof history !== 'undefined' && history.replaceState) {
    const url = new URL(location.href);
    url.searchParams.set('ep', ep._rawId || ep.id);
    if (sec > 0) url.searchParams.set('t', String(Math.floor(sec)));
    else url.searchParams.delete('t');
    history.replaceState(null, '', url.toString());
  }

  const sameVideo = !!current && current.ep.videoId === ep.videoId;
  current = { ep };
  setPlaying(ep.id, idxAt(ep, sec));
  if (!pollTimer) pollTimer = setInterval(updatePlaying, 1000);

  if (fallbackIframe) { fallbackIframe.src = embedSrc(ep.videoId, sec); return; }

  if (ytPlayer && ytReady) {
    if (sameVideo) { ytPlayer.seekTo(sec, true); ytPlayer.playVideo(); }
    else ytPlayer.loadVideoById({ videoId: ep.videoId, startSeconds: sec });
    return;
  }

  pending = { videoId: ep.videoId, sec };
  if (ytPlayer) return;              // 已建立、尚未 ready：onReady 會處理 pending

  let created = false;
  const create = () => {
    if (created) return;
    created = true;
    initial = { ...pending };
    ytPlayer = new YT.Player('dock-player', {
      videoId: initial.videoId,
      playerVars: { start: Math.floor(initial.sec), autoplay: 1, playsinline: 1, rel: 0 },
      events: {
        onReady: e => {
          ytReady = true;
          // 載入期間若又點了別處，補跳過去
          if (pending && (pending.videoId !== initial.videoId || pending.sec !== initial.sec)) {
            e.target.loadVideoById({ videoId: pending.videoId, startSeconds: pending.sec });
          }
          pending = null;
        }
      }
    });
  };

  if (apiReady) {
    create();                        // 在點擊事件內同步建立，行動裝置才允許自動播放
  } else {
    apiQueue.push(create);
    // 5 秒後 API 仍未載入（被擋或網路問題）：改用一般嵌入
    setTimeout(() => {
      if (created) return;
      created = true;
      const holder = dock.querySelector('.dock-video');
      holder.innerHTML = `<iframe src="${embedSrc(pending.videoId, pending.sec)}" title="YouTube 影片" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
      fallbackIframe = holder.querySelector('iframe');
    }, 5000);
  }
}

// 目前播放位置 → 對應的時間軸項目（取「開始時間 ≤ 現在」中最後一筆）
function idxAt(ep, t) {
  let idx = -1, best = -1;
  ep.timeline.forEach((x, i) => { const s = secOf(x); if (s <= t + 0.5 && s >= best) { best = s; idx = i; } });
  return idx;
}

function updatePlaying() {
  if (!current || !ytReady || !ytPlayer || typeof ytPlayer.getCurrentTime !== 'function') return;
  setPlaying(current.ep.id, idxAt(current.ep, ytPlayer.getCurrentTime()));
}

function setPlaying(epId, idx) {
  const key = `${epId}:${idx}`;
  if (key === lastMark) return;
  lastMark = key;
  document.querySelectorAll('.timeline-item.is-playing').forEach(el => el.classList.remove('is-playing'));
  if (idx < 0 || !epId) return;
  const items = document.querySelectorAll(`#${CSS.escape(epId)} .timeline-item`);
  if (items[idx]) items[idx].classList.add('is-playing');
}
