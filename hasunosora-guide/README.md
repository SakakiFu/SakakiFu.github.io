# 蓮ノ空聖地巡禮與外景美食指南

以《蓮ノ空女学院スクールアイドルクラブ》節目外景為主題的靜態網站，整理拍攝地點、同款美食與影片時間軸。點選時間碼即可在頁面底部的播放器跳到對應場景。

## 頁面導覽

| 頁面 | 內容 |
| --- | --- |
| [`index.html`](./index.html) | せーはす Plus 外景與美食 |
| [`prayer.html`](./prayer.html) | 劇場版大賣祈願「蓮ノ三連華」甜點咖啡廳對談 |
| [`sehasu103.html`](./sehasu103.html) | せーはす 103 房總夏日 BBQ、金澤大外景與燒肉派對 |
| [`sehasu104.html`](./sehasu104.html) | せーはす 104 金澤外景與美食 |
| [`sehasu105.html`](./sehasu105.html) | せーはす 105 Unit 旅與金澤能登外景 |
| [`map.html`](./map.html) | 整合各系列景點、餐廳與影片的巡禮地圖 |

各頁面共用導覽列，可在六個主題之間切換，最後一項連到姊妹站「[聲優同款食物資料庫](../hasunosora-food/)」。導覽項目只在 `js/core/config.js` 的 `NAV_ITEMS` 維護，`hasunosora-food/` 也讀同一份。

## 使用方式

網站為純 HTML、CSS、JavaScript 靜態網站，無需建置或安裝相依套件。部署至靜態網站主機後，從 `index.html` 開始瀏覽；在本機也可使用任何靜態檔案伺服器預覽。

- 點選時間碼播放對應片段；點選縮圖可從影片開頭播放。
- 播放器固定在畫面下方，可縮小、關閉、分享目前時間點連結，或定位回目前播放的時間軸。
- 點選 YouTube 圖示可在 YouTube 開啟影片；已知拍攝地點提供 Google Maps 連結與「巡禮地圖定位」跳轉。
- **跨集數全文搜尋 ＆ Unit / 成員篩選**：支援關鍵字即時過濾（店名、同款料理、聲優、時間軸），並可切換「跨全站 5 系列搜尋」或依 Unit（スリーズブーケ、DOLLCHESTRA、みらくらぱーく！、Edel Note、蓮ノ三連華）與「只看美食片段」篩選。
- **我的巡禮清單 / 打卡紀錄（`localStorage` ＋ 匯出 KML / GeoJSON）**：每個地點可標記「⭐ 想去」或「✅ 已踩點」，自動儲存於瀏覽器 `localStorage`，並可一鍵匯出 `.kml`（直接匯入 Google My Maps「我的地圖」）或 `.geojson`。
- **URL Deep Linking（深度連結分享）**：支援分享特定集數與時間碼（如 `sehasu103.html?ep=ep27&t=1077`）或特定地圖點位（如 `map.html?loc=グリルオーツカ`），點開網址即自動定位並跳轉。
- 巡禮地圖以粉紅標記表示一般外景，以金色 🍴 標記表示同款美食餐廳，並顯示打卡徽章（★ 想去／✓ 已踩點）；區域按鈕可快速切換金澤、能登、加賀、關東與全日本視角。
- 鄰近標記會群集以避免重疊；點擊群集可放大，選擇地點後會顯示相關集數並在共用播放器播放影片。
- 未公開或只有概略描述的地點會標示為約略位置。

## 專案結構

```text
hasunosora-guide/
├── index.html                 # せーはす Plus
├── prayer.html                # 劇場版大賣祈願
├── sehasu103.html             # せーはす 103
├── sehasu104.html             # せーはす 104
├── sehasu105.html             # せーはす 105
├── map.html                   # 聖地美食巡禮地圖
├── css/
│   └── style.css              # 全站共用 RWD 樣式
├── js/
│   ├── data/                  # 資料層：只放資料，不含邏輯
│   │   ├── sehasu-plus.js     #   sehasuPlusData
│   │   ├── movie-prayer.js    #   moviePrayerData
│   │   ├── sehasu-103.js      #   sehasu103Data
│   │   ├── sehasu-104.js      #   sehasu104Data
│   │   ├── sehasu-105.js      #   sehasu105Data
│   │   └── map-coordinates.js #   mapLocationCoordinates（地圖座標與區域）
│   ├── core/                  # 共用引擎：依下列順序載入
│   │   ├── config.js          #   NAV_ITEMS／SERIES_META（系列清單唯一來源）、Unit、成員
│   │   ├── utils.js           #   esc、地點 key、時間碼換算、Toast、分享網址、剪貼簿
│   │   ├── pilgrimage.js      #   想去／已踩點 localStorage 與打卡按鈕
│   │   ├── data-loader.js     #   動態載入其他系列資料、彙整有座標的地點
│   │   ├── export.js          #   KML／GeoJSON 匯出
│   │   ├── filters.js         #   搜尋與 Unit／打卡篩選比對（純函式）
│   │   ├── player.js          #   底部常駐 YouTube 播放器（dock）
│   │   ├── events.js          #   全域點擊事件委派
│   │   ├── render.js          #   集數卡片、工具列、導覽列 HTML
│   │   └── page.js            #   initPage／initMapPage、篩選狀態、Deep Link、window.HasuApp
│   └── pages/
│       └── map.js             # 地圖頁：Leaflet 標記、區域切換、篩選
├── scripts/
│   └── validate_data.py       # 資料檢查
└── README.md                  # 專案說明
```

### 分層與載入順序

所有 JS 都是一般 `<script>`（非 ES module），共用同一個全域範圍，所以**載入順序就是相依關係**：

```text
js/data/*.js  →  js/core/config.js → utils → pilgrimage → data-loader → export
              →  filters → player → events → render → page
              →  （系列頁）inline initPage(...)／（地圖頁）js/pages/map.js
              →  YouTube iframe_api（必須最後，player.js 先定義回呼）
```

- **data**：只有 `const xxxData = [...]`，不依賴任何程式。
- **core**：只依賴前面載入的 core 檔與 `config.js` 裡的 `SERIES_META`；跨頁共用。
- **pages**：頁面專屬邏輯，可使用全部 core 函式。
- 系列清單只在 `core/config.js` 的 `NAV_ITEMS` 維護一次，導覽列、跨系列搜尋、地圖頁、匯出都從這裡讀。

### 新增一個系列

1. 新增 `js/data/<系列>.js`，內容為 `const xxxData = [...]`。
2. 在 `js/core/config.js` 的 `NAV_ITEMS` 加一筆（`key`、`href`、`series`、`script`、`getData`）。
3. 複製任一系列頁 HTML，改標題、資料檔 `<script>` 與 `initPage({ active: '<key>', data: xxxData })`。
4. 在 `map.html` 加上資料檔 `<script>`，並把檔名加進 `scripts/validate_data.py` 的 `SERIES_FILES`。

### 頁面與共用程式的關係

```mermaid
flowchart TD
    subgraph Pages[頁面]
        Series[index / prayer / sehasu103-105.html]
        Map[map.html]
    end
    subgraph Data[js/data]
        SeriesData[各系列集數資料]
        Coords[map-coordinates.js]
    end
    subgraph Core[js/core]
        Config[config.js] --> Utils[utils.js]
        Utils --> Pilgrimage[pilgrimage.js]
        Pilgrimage --> Loader[data-loader.js] --> Export[export.js]
        Filters[filters.js]
        Player[player.js]
        Events[events.js]
        Render[render.js]
        PageJS[page.js]
    end
    Series --> SeriesData
    Series --> PageJS
    Map --> SeriesData
    Map --> Coords
    Map --> MapJS[js/pages/map.js] --> PageJS
    PageJS --> Render --> Filters
    Events --> Player
    Events --> Export
    Loader -. 跨系列搜尋時動態載入 .-> SeriesData
    Player --> YouTube[YouTube IFrame API／iframe 後備]
    Pilgrimage --> Storage[localStorage]
    MapJS --> Tiles[Leaflet + 地理院タイル]
```

系列頁載入自己的資料檔與 core 模組；開啟「跨全站搜尋」或匯出時，`data-loader.js` 才動態載入其餘系列與座標。地圖頁一次載入全部資料，並沿用 core 的播放器、打卡與篩選。若 YouTube IFrame Player API 無法及時載入，播放器會改用一般 iframe。地圖底圖為國土地理院「淡色地圖」，需連線載入並標示來源（「地理院タイル」）。

## 集數資料維護

請編輯對應的 `js/data/*.js` 資料檔。地點可使用 `locations` 陣列列出多個拍攝地點；有可用的 Google Maps 搜尋關鍵字時填入 `mapQuery`，地點尚未公開時填 `null`。既有的單數 `location` 格式仍相容。

```js
locations: [
  { name: "拍攝地點 A", mapQuery: "拍攝地點 A" },
  { name: "拍攝地點 B", mapQuery: null }
]
```

集數資料亦可包含 `videoId`、`foods` 與 `timeline`。時間軸項目的 `time` 為顯示時間；可選填 `sec` 作為影片跳轉秒數，未填時會由 `time` 換算。美食片段可用 `isEating: true` 標記，並以 `foodTitle` 提供品項名稱。

地圖座標以 `mapQuery` 為索引；`mapQuery` 為 `null` 時則以地點 `name` 為索引。座標資料（`js/data/map-coordinates.js`）的 `region` 可設為 `kanazawa`、`noto`、`kaga`、`kanto` 或 `other`；未公開或不精確的位置請設 `approximate: true`。
