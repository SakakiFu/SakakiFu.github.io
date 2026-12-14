# 資料更新流程

有新集數、新外景地點、聲優發了新的食物貼文時，照這份做。所有資料都是 `js/data/` 底下的 `.js` 檔，**只改資料、不用碰程式**。

## 先決定要改哪個檔

| 我看到的新東西 | 要改的檔案 | 跳到 |
| --- | --- | --- |
| せーはす 已有系列出了新一集 | `hasunosora-guide/js/data/sehasu-10x.js` 等 | [A. 新增一集](#a-新增一集) |
| 新一集有新的外景地點／餐廳 | 上面那個檔 ＋ `hasunosora-guide/js/data/map-coordinates.js` | [B. 新增地圖座標](#b-新增地圖座標) |
| 舊集數的時間軸還沒補 | 對應系列的資料檔 | [C. 補時間軸](#c-補時間軸) |
| 開了全新系列（例如 せーはす 106） | 新資料檔 ＋ 新頁面 ＋ 設定 | [D. 新增系列](#d-新增系列) |
| 聲優在 IG／X 發了吃東西的貼文 | `hasunosora-food/js/data/seiyuu-food-data.js` | [E. 聲優同款食物](#e-聲優同款食物) |

來不及整理時，先到 GitHub 開一個 Issue（選「新集數待整理」或「聲優食物貼文待收錄」範本）把連結記下來，之後再照這份補。

## 最短流程

1. 看 YouTube 影片／貼文，記下 **影片 ID**、**地點**、**吃了什麼**、**時間碼**。
2. 照下方範本改資料檔。
3. 跑檢查：`python hasunosora-guide/scripts/validate_data.py`
4. 本機預覽確認畫面（`python -m http.server 8000` 後開 `http://localhost:8000/hasunosora-guide/`）。
5. Commit、push 到 `main`。GitHub 會自動再跑一次檢查，幾分鐘後網站更新。

> 沒有在電腦上裝環境也可以：直接在 GitHub 網頁上打開資料檔按 ✏️ 編輯、Commit。存檔後到 repo 的 **Actions** 分頁看「資料檢查」有沒有打勾，有紅叉就點進去看哪裡寫錯。

---

## A. 新增一集

打開對應系列的資料檔（例如 `hasunosora-guide/js/data/sehasu-105.js`），依集數順序在陣列中加一筆：

```js
{
  id: "ep23",                    // 頁面錨點與分享連結用，同一檔不可重複
  epNum: "EP 23",                // 顯示用
  title: "小組旅 ○○篇 ……",
  cast: "野中ここな ＆ 葉山風花",  // 出演者，Unit／成員篩選會用到這欄
  videoId: "0SRaBjNwpgA",        // YouTube 網址 watch?v= 後面那串（或 youtu.be/ 後面）
  isRestaurant: true,            // 這集主要在餐廳吃東西 → true；一般外景 → false
  locations: [
    { name: "店名或地點（顯示用）", mapQuery: "Google Maps 搜得到的關鍵字" }
  ],
  foods: ["吃到的料理 1", "吃到的料理 2"],
  timeline: [
    { time: "00:00", sec: 0, text: "開場：……" },
    { time: "04:15", sec: 255, isEating: true, foodTitle: "料理名稱", text: "開吃：……" },
    { time: "17:15", sec: 1035, text: "收尾" }
  ]
}
```

欄位重點：

- **`videoId`**：一定要填，不然無法播放。影片還沒公開可以先填 `""` 並加 `placeholder: true`，頁面會顯示「資料整理中」。
- **`locations`**：可以有多個地點。地點沒公開就填 `mapQuery: null`（不會出現在地圖上）。
- **`mapQuery`** 有填的話，**一定要**在 `map-coordinates.js` 加座標，否則檢查會報錯 → 見 [B](#b-新增地圖座標)。
- **`timeline`**：
  - `time` 是顯示的時間碼，`sec` 是跳轉秒數（可省略，會自動由 `time` 換算；超過一小時寫 `"1:02:03"`）。
  - 吃東西的片段加 `isEating: true` 和 `foodTitle`，會出現美食標記、能被「只看美食片段」篩到。
  - 還沒空整理就先填 `timeline: []`，之後用 [C](#c-補時間軸) 找出來補。
- 文字裡如果要用雙引號 `"`，改用「」或『』，避免弄壞格式。

## B. 新增地圖座標

打開 `hasunosora-guide/js/data/map-coordinates.js`，加一行：

```js
{ key: "ビッグエコー カラオケ", lat: 36.5662, lng: 136.6563, region: "kanazawa", approximate: false, food: true },
```

- **`key`**：要和集數資料裡的 `mapQuery` **一字不差**（`mapQuery` 是 `null` 時改用地點的 `name`）。
- **`lat`／`lng`**：在 Google Maps 對地點按右鍵（手機長按），最上面那串數字就是「緯度, 經度」，點一下即可複製。
- **`region`**：`kanazawa`（金澤）、`noto`（能登）、`kaga`（加賀）、`kanto`（關東）、`other`（其他）。
- **`approximate`**：只知道大概區域、找不到確切店家時填 `true`，地圖會標「約略位置」。
- **`food`**：餐廳／吃東西的地方填 `true`（金色 🍴 標記），一般景點填 `false`（粉紅標記）。
- 同一個 `key` 只能有一筆。好幾集去同一個地方，各集的 `mapQuery` 寫一樣就好，地圖會自動合併。

## C. 補時間軸

列出所有還沒補時間軸（或缺影片 ID）的集數：

```bash
python hasunosora-guide/scripts/validate_data.py --todo
```

挑一集，把 `timeline: []` 換成內容（格式見 [A](#a-新增一集)）。小技巧：在網站上播放影片時，播放器的「分享目前時間點」會複製帶 `t=秒數` 的連結，秒數可以直接拿來填 `sec`。

## D. 新增系列

1. 新增 `hasunosora-guide/js/data/<系列>.js`，內容為 `const xxxData = [ ... ];`（每集格式同 [A](#a-新增一集)）。
2. 在 `hasunosora-guide/js/core/config.js` 的 `NAV_ITEMS` 加一筆（照抄上一筆改 `key`、`href`、`label`、`series`、`script`、`getData`）。
3. 複製一個現有系列頁（例如 `sehasu105.html`），改 `<title>`、說明文字、資料檔 `<script>` 與 `initPage({ active: '<key>', data: xxxData })`。
4. 在 `map.html` 加上新資料檔的 `<script>`。
5. 把新檔名加進 `hasunosora-guide/scripts/validate_data.py` 的 `SERIES_FILES`。
6. 更新根目錄 `README.md` 和 `hasunosora-guide/README.md` 的頁面表格與收錄進度。

## E. 聲優同款食物

詳細格式見 [hasunosora-food/README.md](./hasunosora-food/README.md)，流程摘要：

1. 打開貼文，記下發文日期與貼文網址。
2. 對照文字與照片（杯身、包裝、店招）確認食物和店名；**不確定就加 `"待確認"` 標籤，不要猜**。
3. 在 `seiyuu-food-data.js` 的 `FOODS` 加一筆，`id` 用「聲優前綴-流水號」（例如 `nonaka-019`，接續該聲優最後一號）。
4. 新店家才需要在 `SHOPS` 加一筆；已有的店直接用它的 key 當 `shopId`。
5. X 貼文有照片 → 在 `seiyuu-food-photos.js` 的 `PHOTOS` 加照片網址。
6. 本機開 `http://localhost:8000/hasunosora-food/` 確認卡片顯示正常。

---

## 送出前檢查清單

- [ ] `validate_data.py` 跑完是 🎉，沒有 ❌
- [ ] 新集數的縮圖有出現、點時間碼能跳到正確位置
- [ ] 新地點在巡禮地圖上的位置正確，顏色（景點／餐廳）對
- [ ] 跨系列搜尋打店名或料理名找得到
- [ ] 有新增集數時，README 的「收錄進度」表格數字更新（數字可直接抄 `validate_data.py` 的輸出）
