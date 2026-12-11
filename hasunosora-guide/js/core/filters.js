/* 蓮ノ空 聖地巡禮指南 — core/filters.js
 * 搜尋與 Unit／成員／打卡狀態篩選的比對邏輯（純函式，不碰 DOM）。
 */

/* ---------- 跨集數搜尋與 Unit / 成員篩選邏輯 ---------- */
function episodeSearchText(ep) {
  const locs = ep.locations || (ep.location ? [ep.location] : []);
  const locText = locs.map(l => `${l.name || ''} ${l.mapQuery || ''}`).join(' ');
  const foodText = (ep.foods || []).join(' ');
  const tlText = (ep.timeline || []).map(t => `${t.time || ''} ${t.foodTitle || ''} ${t.text || ''}`).join(' ');
  return `${ep.series || ''} ${ep._seriesLabel || ''} ${ep.epNum || ''} ${ep.title || ''} ${ep.cast || ''} ${locText} ${foodText} ${tlText}`;
}

function episodeMatchesUnit(ep, unitId) {
  if (!unitId || unitId === 'all') return true;
  const unit = UNIT_FILTERS.find(u => u.id === unitId);
  if (!unit) return true;
  const hay = episodeSearchText(ep);
  if (unitId === 'sanrenka') {
    if (hay.includes('三連華') || hay.includes('2年生')) return true;
    const cast = String(ep.cast || '');
    return cast.includes('楡井希実') && cast.includes('野中ここな') && cast.includes('菅叶和') && !cast.includes('全員');
  }
  return unit.keywords.some(kw => hay.includes(kw));
}

function episodeMatchesQuery(ep, query) {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return true;
  const hay = episodeSearchText(ep).toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every(token => hay.includes(token));
}

function episodeMatchesStamp(ep, stampFilter) {
  if (!stampFilter || stampFilter === 'all') return true;
  const locs = ep.locations || (ep.location ? [ep.location] : []);
  return locs.some(l => getStamp(locKeyOf(l)) === stampFilter);
}
