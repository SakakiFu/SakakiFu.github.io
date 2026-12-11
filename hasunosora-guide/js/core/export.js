/* 蓮ノ空 聖地巡禮指南 — core/export.js
 * 巡禮清單匯出：KML（Google 我的地圖）與 GeoJSON。
 */

function downloadBlob(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function exportPilgrimageData(format = 'kml', scope = 'saved') {
  try {
    const seriesSets = await ensureAllDataLoaded();
    const allLocations = collectAllGeocodedLocations(seriesSets);
    let targetLocations = scope === 'saved'
      ? allLocations.filter(loc => loc.stamp === 'wish' || loc.stamp === 'visited')
      : allLocations;

    let fallbackUsed = false;
    if (!targetLocations.length) {
      targetLocations = allLocations;
      fallbackUsed = true;
    }

    if (format === 'geojson') {
      const geojson = {
        type: 'FeatureCollection',
        name: '蓮ノ空聖地巡禮與外景美食清單',
        features: targetLocations.map(loc => ({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [loc.lng, loc.lat]
          },
          properties: {
            key: loc.key,
            name: loc.name,
            status: loc.stamp || 'unmarked',
            statusLabel: loc.stamp === 'visited' ? '已踩點' : loc.stamp === 'wish' ? '想去' : '未標記',
            category: loc.isRestaurant ? 'food' : 'spot',
            region: loc.region,
            approximate: loc.approximate,
            googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.mapQuery || loc.name)}`,
            episodes: loc.episodes.map(({ series, ep }) => ({
              series,
              epNum: ep.epNum,
              title: ep.title,
              cast: ep.cast || '',
              foods: ep.foods || [],
              youtubeUrl: ep.videoId ? `https://www.youtube.com/watch?v=${ep.videoId}` : null
            }))
          }
        }))
      };
      const suffix = fallbackUsed || scope === 'all' ? 'all' : 'mylist';
      downloadBlob(JSON.stringify(geojson, null, 2), `hasunosora-pilgrimage-${suffix}.geojson`, 'application/geo+json;charset=utf-8');
      showToast(fallbackUsed ? '尚未勾選地點，已為您匯出全部聖地 GeoJSON！' : `已匯出 ${targetLocations.length} 個聖地 GeoJSON！`);
      return;
    }

    // KML 2.2（可直接匯入 Google My Maps「我的地圖」）
    const buildPlacemark = loc => {
      const statusBadge = loc.stamp === 'visited' ? '✅ 已踩點' : loc.stamp === 'wish' ? '⭐ 想去清單' : '🌸 聖地巡禮點';
      const typeBadge = loc.isRestaurant ? '🍴 同款美食餐廳' : '📍 外景拍攝地';
      const styleId = loc.stamp === 'visited' ? 'styleVisited' : loc.stamp === 'wish' ? 'styleWish' : loc.isRestaurant ? 'styleFood' : 'styleSpot';
      const epLines = loc.episodes.map(({ series, ep }) => {
        const foods = (ep.foods || []).length ? `<br/>🍴 品項：${esc(ep.foods.join('、'))}` : '';
        const yt = ep.videoId ? ` (<a href="https://www.youtube.com/watch?v=${esc(ep.videoId)}">YouTube</a>)` : '';
        return `• <b>[${esc(series)} ${esc(ep.epNum)}]</b> ${esc(ep.title)}${yt}<br/>👥 出演：${esc(ep.cast || '')}${foods}`;
      }).join('<br/><br/>');
      const gmap = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.mapQuery || loc.name)}`;
      const desc = `<![CDATA[
        <div><b>${statusBadge} ｜ ${typeBadge}</b>${loc.approximate ? '（約略位置）' : ''}</div>
        <div style="margin:6px 0;"><a href="${gmap}">在 Google Maps 搜尋此地點</a></div>
        <hr/>
        <div>${epLines}</div>
      ]]>`;
      return `
      <Placemark>
        <name>${esc(loc.name)}</name>
        <styleUrl>#${styleId}</styleUrl>
        <description>${desc}</description>
        <Point><coordinates>${loc.lng},${loc.lat},0</coordinates></Point>
      </Placemark>`;
    };

    const visitedLocs = targetLocations.filter(l => l.stamp === 'visited');
    const wishLocs = targetLocations.filter(l => l.stamp === 'wish');
    const otherLocs = targetLocations.filter(l => !l.stamp);

    const folders = [
      visitedLocs.length ? `<Folder><name>✅ 已踩點聖地 (${visitedLocs.length})</name>${visitedLocs.map(buildPlacemark).join('')}</Folder>` : '',
      wishLocs.length ? `<Folder><name>⭐ 想去清單 (${wishLocs.length})</name>${wishLocs.map(buildPlacemark).join('')}</Folder>` : '',
      otherLocs.length ? `<Folder><name>🌸 外景與美食聖地 (${otherLocs.length})</name>${otherLocs.map(buildPlacemark).join('')}</Folder>` : ''
    ].filter(Boolean).join('\n');

    const kml = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>蓮ノ空聖地巡禮與外景美食指南</name>
    <description>由「蓮ノ空聖地巡禮與外景美食指南」匯出，可直接匯入 Google My Maps（我的地圖）。</description>
    <Style id="styleVisited">
      <IconStyle><color>ff34c759</color><scale>1.1</scale><Icon><href>https://maps.google.com/mapfiles/kml/paddle/grn-stars.png</href></Icon></IconStyle>
    </Style>
    <Style id="styleWish">
      <IconStyle><color>ff00b4ff</color><scale>1.1</scale><Icon><href>https://maps.google.com/mapfiles/kml/paddle/ylw-stars.png</href></Icon></IconStyle>
    </Style>
    <Style id="styleFood">
      <IconStyle><color>ff0098ff</color><scale>1.05</scale><Icon><href>https://maps.google.com/mapfiles/kml/paddle/orange-circle.png</href></Icon></IconStyle>
    </Style>
    <Style id="styleSpot">
      <IconStyle><color>ff8140ff</color><scale>1.05</scale><Icon><href>https://maps.google.com/mapfiles/kml/paddle/pink-circle.png</href></Icon></IconStyle>
    </Style>
    ${folders}
  </Document>
</kml>`;

    const suffix = fallbackUsed || scope === 'all' ? 'all' : 'mylist';
    downloadBlob(kml, `hasunosora-pilgrimage-${suffix}.kml`, 'application/vnd.google-earth.kml+xml;charset=utf-8');
    showToast(fallbackUsed ? '尚未勾選地點，已為您匯出全部聖地 KML（可匯入 Google 我的地圖）！' : `已匯出 ${targetLocations.length} 個聖地 KML（可匯入 Google 我的地圖）！`);
  } catch (err) {
    console.error(err);
    showToast('匯出失敗，請確認網路連線後重試');
  }
}
