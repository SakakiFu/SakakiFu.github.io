/* 蓮ノ空 聖地巡禮指南 — core/data-loader.js
 * 動態載入全部系列資料與座標，並彙整成「有座標的地點」清單（跨系列搜尋與匯出用）。
 */

/* ---------- 動態載入全部系列與座標（供跨全系列搜尋與 KML/GeoJSON 匯出使用） ---------- */
const scriptPromises = {};
function loadScriptOnce(src) {
  if (scriptPromises[src]) return scriptPromises[src];
  scriptPromises[src] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
  return scriptPromises[src];
}

async function ensureAllDataLoaded() {
  const tasks = [];
  if (typeof mapLocationCoordinates === 'undefined') {
    tasks.push(loadScriptOnce('js/data/map-coordinates.js'));
  }
  SERIES_META.forEach(meta => {
    if (!meta.getData()) tasks.push(loadScriptOnce(meta.script));
  });
  if (tasks.length) await Promise.all(tasks);
  return SERIES_META.map(meta => ({
    key: meta.key,
    series: meta.series,
    href: meta.href,
    data: meta.getData() || []
  }));
}

function collectAllGeocodedLocations(seriesSets) {
  const coordList = typeof mapLocationCoordinates !== 'undefined' ? mapLocationCoordinates : [];
  const coordinates = new Map(coordList.map(entry => [normalizeLocKey(entry.key), entry]));
  const locations = new Map();

  seriesSets.forEach(({ key: seriesKey, series, href, data }) => {
    data.forEach(ep => {
      const epLocs = ep.locations || (ep.location ? [ep.location] : []);
      epLocs.forEach(location => {
        const key = locKeyOf(location);
        if (!key) return;
        const meta = coordinates.get(key);
        if (!meta) return;
        let entry = locations.get(key);
        if (!entry) {
          entry = {
            key,
            name: location.name,
            lat: meta.lat,
            lng: meta.lng,
            region: meta.region || 'other',
            approximate: !!meta.approximate,
            mapQuery: location.mapQuery || key,
            isRestaurant: !!meta.food,
            stamp: getStamp(key),
            episodes: []
          };
          locations.set(key, entry);
        } else {
          entry.stamp = getStamp(key);
        }
        if (ep.isRestaurant) entry.isRestaurant = true;
        if (!entry.episodes.some(item => item.seriesKey === seriesKey && item.ep.id === ep.id)) {
          entry.episodes.push({ ep, series, seriesKey, href, isRestaurant: !!ep.isRestaurant });
        }
      });
    });
  });

  return [...locations.values()];
}
