# 蓮之空聲優同款食物資料庫

**▶ 線上瀏覽：https://sakakifu.github.io/hasunosora-food/**

整理蓮之空 11 位聲優在 Instagram、X 分享過的食物。每筆紀錄都是「人 + 食物 + 店家 + 來源」，逐則開啟原始貼文查證後收錄；貼文沒寫店名就留空，不猜地點。

## 功能

- 依聲優、分類、來源平台、「只有真實照片」篩選，關鍵字可搜食物、店名（含中文／英文別名）、標籤，空白分隔多個關鍵字。
- 「去過的店家」表格依紀錄數排序，按「只看這間」直接篩出該店紀錄。
- 卡片上的「☆ 想去」存在瀏覽器 `localStorage`（`hasunosora_food_want_v1`），可用「只看想去」篩選。
- 篩選狀態同步到網址，可直接分享，例如：
  - `?seiyuu=佐々木琴子&cat=甜點`
  - `?q=スタバ`
  - `?shop=マクドナルド`
  - 參數：`q`、`seiyuu`、`cat`、`src`（`IG`／`X`）、`shop`、`photo=1`、`want=1`、`sort`（`old`／`shop`）

## 檔案結構

```text
hasunosora-food/
├── index.html                    # 頁面、本頁專用樣式與篩選邏輯（純靜態，不需建置）
├── update.html                   # 補資料工作台：找新貼文、檢查是否收錄過、產生 FOODS 草稿
├── js/data/
│   ├── seiyuu-food-data.js       # SEIYUU、SHOPS、FOODS、CATEGORIES、示意圖（artSVG / thumbSVG / THUMB_ALT）
│   ├── seiyuu-food-photos.js     # PHOTOS：X 原貼文照片連結（pbs.twimg.com）
│   └── check-log.js              # CHECK_LOG：每位聲優 X／IG 已查到哪一天；X_ALT_ACCOUNTS：其他 X 帳號
├── scripts/food_check.py         # 資料檢查（validate）與待查清單（report）
└── README.md
```

頁面上的人數、筆數、店家數、每位聲優的筆數都由資料自動計算，新增資料後不用改 HTML。

### 與巡禮指南共用的部分

外觀以 [hasunosora-guide](../hasunosora-guide/) 為標準：

- 樣式：載入 `../hasunosora-guide/css/style.css`（導覽列、粉紅 header、`notice-bar`、`summary-box`、`filter-panel`、`filter-chip`、footer），`index.html` 裡的 `<style>` 只放本頁專用元件（食物卡片、店家表、詳情視窗）。
- 導覽列：載入 `../hasunosora-guide/js/core/config.js`，用同一份 `NAV_ITEMS` 產生，改導覽項目只要改那裡。
- 字型與圖示：Noto Sans TC、M PLUS Rounded 1c、Font Awesome 6.4.0，和巡禮指南相同。

因此修改 `hasunosora-guide/css/style.css` 或 `NAV_ITEMS` 時，記得也打開這頁確認。

## 資料格式

### 聲優（`SEIYUU`）

```js
{ name: "野中ここな", ig: "cocona_nnk", x: "cocona_nonaka", role: "村野さやか 聲優", color: "#c07f1f" }
```

`ig` 沒有帳號時填 `null`。`name` 就是每筆食物 `seiyuu` 欄位要填的值。

### 店家（`SHOPS`）

```js
"shop-sb": { name: "スタバ（Starbucks）", area: "", mapQuery: "", aliases: "星巴克 Starbucks スターバックス" }
```

- `area`：貼文有寫分店或地區才填，否則留空（顯示「未提及分店」）。
- `mapQuery`：有填時詳情會出現「在地圖找這間店」（Google Maps 搜尋）。
- `aliases`：只給搜尋用的別名，空白分隔；別放「甜點」「漢堡」這類泛用詞，會誤配到其他紀錄。

### 食物紀錄（`FOODS`）

```js
{
  id: "nonaka-018",          // 聲優前綴 + 流水號，不可重複
  seiyuu: "野中ここな",       // 必須是 SEIYUU 裡的 name
  foodNameJa: "",
  foodNameZh: "",
  category: "甜點",           // 拉麵／甜點／咖啡・茶／和食／西式／速食／飲品（見 CATEGORIES）
  shopId: null,              // 對應 SHOPS 的 key；貼文沒寫店名填 null，不猜
  date: "YYYY-MM-DD",        // 發文日期
  source: { platform: "X", url: "" },
  tags: ["貼文提及"],         // 常用：貼文提及／照片所見／待確認
  note: ""                   // 原文摘錄與查證說明，顯示在詳情
}
```

`id` 前綴：`nonaka`、`sasaki`、`nirei`、`suga`、`tsukine`、`hayama`、`kurusu`、`miyake`、`shindo`、`hanamiya`、`sakurai`。

### 圖片

- **X 有照片**：在 `seiyuu-food-photos.js` 的 `PHOTOS` 加 `"id": ["照片網址", ...]`，卡片會顯示原貼文照片；照片載入失敗時自動退回示意圖。
- **IG 有照片**：不下載原圖，在 `THUMB_ALT` 加描述、在 `thumbSVG()` 加一段依描述重畫的 SVG，卡片標為「依描述重畫的示意圖」。
- **沒有確認的照片**：什麼都不用加，會顯示分類示意圖並標「無確認照片・分類示意圖」。

## 定期補新貼文

X 和 IG 都沒有免費、穩定的方式讓程式自動抓別人的貼文（X 官方 API 要付費，IG 只開放帳號本人），所以流程是「自動提醒＋半自動整理」，最後仍由人開原貼文核對：

1. **每週一提醒**：GitHub Actions（`.github/workflows/food-weekly-check.yml`）每週一台灣時間 09:00 開一則標籤為 `food-check` 的 Issue，列出每位聲優「上次查到哪天」以及只顯示那天之後貼文的 X 搜尋連結，上週的提醒會自動關閉。也可以在 Actions 頁面手動執行。
2. **找貼文**：打開 [補資料工作台](https://sakakifu.github.io/hasunosora-food/update.html)，點「X 新貼文（全部／有圖）」直接看新貼文，或按「問 Grok」複製提問範本貼給 Grok。IG 沒有日期搜尋，直接看帳號最新貼文。
3. **檢查網址**：把貼文網址（或整段 Grok 回答）貼進工作台，已收錄的會標出 id，新的會產生 `FOODS` 草稿（X 的發文日期由網址自動算出、id 自動接續流水號）。
4. **核對與收錄**：照下面「新增一筆的流程」開原貼文確認後，把草稿補完貼進 `FOODS`。
5. **更新進度**：在工作台把查完的聲優按「標記今天查完」，複製產生的內容覆蓋 `js/data/check-log.js`。下週提醒就會從新日期開始。
6. **檢查後推上**：

```bash
python hasunosora-food/scripts/food_check.py validate   # 重複 id／重複貼文／分類／店家／日期與貼文不符
python hasunosora-food/scripts/food_check.py report     # 在終端機看每位聲優該從哪天查
```

推上 `main` 或開 PR 時，同一個 workflow 也會自動跑 `validate`。

## 新增一筆的流程

1. 看到貼文，記下發文日期與貼文連結。
2. 對照貼文文字、照片（杯身、包裝、店招）確認食物與店名；不確定就在 `tags` 加「待確認」。
3. 在 `FOODS` 新增一筆；新店家才需要在 `SHOPS` 加一筆。
4. 本機預覽確認後再推上 GitHub：

```bash
python -m http.server 8000
# 開 http://localhost:8000/hasunosora-food/
```
