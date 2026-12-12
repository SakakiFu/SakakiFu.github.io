/* 蓮ノ空 聖地巡禮指南 — core/config.js
 * 全站設定：導覽列／系列清單、Unit 篩選、成員名單。
 * 新增系列時：在 NAV_ITEMS 加一筆（含 script 與 getData），再新增對應 HTML 頁面與 js/data/ 資料檔。
 */

const NAV_ITEMS = [
  { key: 'plus',      href: 'index.html',     icon: 'fa-compass',          label: 'せーはす Plus 外景篇', short: 'Plus',  series: 'せーはす Plus',  script: 'js/data/sehasu-plus.js',  getData: () => typeof sehasuPlusData !== 'undefined' ? sehasuPlusData : null },
  { key: 'prayer',    href: 'prayer.html',    icon: 'fa-cake-candles',     label: '劇場版祈願 蓮ノ三連華篇', short: '三連華', series: '劇場版大賣祈願', script: 'js/data/movie-prayer.js', getData: () => typeof moviePrayerData !== 'undefined' ? moviePrayerData : null },
  { key: 'sehasu103', href: 'sehasu103.html', icon: 'fa-torii-gate',       label: 'せーはす 103 外景聖地篇', short: '103',   series: 'せーはす 103',   script: 'js/data/sehasu-103.js',   getData: () => typeof sehasu103Data !== 'undefined' ? sehasu103Data : null },
  { key: 'sehasu104', href: 'sehasu104.html', icon: 'fa-torii-gate',       label: 'せーはす 104 外景聖地篇', short: '104',   series: 'せーはす 104',   script: 'js/data/sehasu-104.js',   getData: () => typeof sehasu104Data !== 'undefined' ? sehasu104Data : null },
  { key: 'sehasu105', href: 'sehasu105.html', icon: 'fa-map-location-dot', label: 'せーはす 105 外景聖地篇', short: '105',   series: 'せーはす 105',   script: 'js/data/sehasu-105.js',   getData: () => typeof sehasu105Data !== 'undefined' ? sehasu105Data : null },
  { key: 'map',       href: 'map.html',       icon: 'fa-map',              label: '聖地美食巡禮地圖',       short: '地圖' },
  // 姊妹站：聲優同款食物資料庫（hasunosora-food/ 也載入本檔來產生同一份導覽列）
  { key: 'food',      href: '../hasunosora-food/', icon: 'fa-utensils',     label: '聲優同款美食',           short: '美食' }
];

const SERIES_META = NAV_ITEMS.filter(item => item.script);

const UNIT_FILTERS = [
  { id: 'all',         label: '全部 Unit / 成員', short: '全部', keywords: [] },
  { id: 'cerise',      label: 'スリーズブーケ',   short: 'スリーズブーケ', keywords: ['スリーズブーケ', '花束組', '楡井希実', '花宮初奈', '櫻井陽菜'] },
  { id: 'dollchestra', label: 'DOLLCHESTRA',      short: 'DOLLCHESTRA',    keywords: ['DOLLCHESTRA', '手風琴組', '野中ここな', '佐佐木琴子', '佐々木琴子', '葉山風花'] },
  { id: 'miracra',     label: 'みらくらぱーく！', short: 'みらくらぱーく！', keywords: ['みらくらぱーく', 'Mira-Cra Park', '公園組', '菅叶和', '月音こな', '来栖りん'] },
  { id: 'edelnote',    label: 'Edel Note',        short: 'Edel Note',      keywords: ['Edel Note', '三宅美羽', '進藤天音', '進藤あまね'] },
  { id: 'sanrenka',    label: '蓮ノ三連華',       short: '蓮ノ三連華',     keywords: ['三連華', '2年生'] }
];

const CAST_MEMBERS = [
  '楡井希実', '野中ここな', '花宮初奈', '佐佐木琴子', '菅叶和', '月音こな',
  '櫻井陽菜', '葉山風花', '来栖りん', '三宅美羽', '進藤天音'
];
