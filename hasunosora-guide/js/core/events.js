/* 蓮ノ空 聖地巡禮指南 — core/events.js
 * 全域點擊事件委派：時間碼播放、打卡、分享連結、匯出按鈕。
 */

// 全域事件委派：時間碼播放、打卡按鈕、分享連結按鈕、匯出按鈕
if (typeof document !== 'undefined') {
  document.addEventListener('click', e => {
    const seekEl = e.target.closest('[data-seek]');
    if (seekEl) {
      seekTo(seekEl.dataset.ep, Number(seekEl.dataset.sec));
      return;
    }

    const stampEl = e.target.closest('[data-stamp-toggle]');
    if (stampEl) {
      setStamp(stampEl.dataset.locKey, stampEl.dataset.stampToggle, stampEl.dataset.locName);
      return;
    }

    const shareEl = e.target.closest('[data-share-ep]');
    if (shareEl) {
      const ep = EPISODES[shareEl.dataset.shareEp];
      if (!ep) return;
      const hasSec = shareEl.dataset.shareSec !== undefined && shareEl.dataset.shareSec !== '';
      const sec = hasSec ? Number(shareEl.dataset.shareSec) : null;
      const url = buildEpisodeShareUrl(ep, sec);
      const timeLabel = shareEl.dataset.shareTime ? ` (${shareEl.dataset.shareTime})` : '';
      copyTextToClipboard(url, `🔗 已複製 ${ep.epNum}${timeLabel} 分享連結！`);
      return;
    }

    const shareLocEl = e.target.closest('[data-share-loc]');
    if (shareLocEl) {
      const locKey = shareLocEl.dataset.shareLoc;
      const locName = shareLocEl.dataset.shareLocName || locKey;
      const url = buildMapShareUrl(locKey);
      copyTextToClipboard(url, `🔗 已複製「${locName}」地圖點位分享連結！`);
      return;
    }

    const exportEl = e.target.closest('[data-export-pilgrimage]');
    if (exportEl) {
      const fmt = exportEl.dataset.exportPilgrimage;
      const scope = exportEl.dataset.exportScope || 'saved';
      exportPilgrimageData(fmt, scope);
    }
  });
}
