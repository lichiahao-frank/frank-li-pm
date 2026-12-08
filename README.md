# Frank Li 個人官網

一頁式個人求職官網,取代 Notion 作品集,連結放置於 LinkedIn 與 104。
純靜態(HTML + CSS + 原生 JS),無框架、無建置工具鏈,以 GitHub Pages 部署。

定位:「能親手打造 AI 工作流的專案經理(AI-enabled PM)」。

---

## 三步驟更新流程(改數字 / 新增案例都用這個)

所有文案、數字、案例都在 **`data/content.json`**。版面程式碼不用碰。

1. **改 JSON** — 打開 `data/content.json`,修改要更新的欄位(每個文字欄位都是
   `{ "zh": "中文", "en": "English" }` 的雙語結構)。
2. **重建** — 在本資料夾執行:
   ```bash
   node build.js
   ```
   會把 `content.json` 注入 `src/template.html`,重新產出 `index.html`。
3. **部署** — 提交並推上 GitHub,GitHub Pages 會自動更新:
   ```bash
   git add .
   git commit -m "更新:調整某案例數字"
   git push
   ```

> 本機預覽:直接用瀏覽器打開 `index.html` 即可,或執行 `python3 -m http.server`
> 後開 `http://localhost:8000`。

---

## 新增一個案例

在 `data/content.json` 的 `cases` 陣列中,依現有案例的結構複製一段,填入:

| 欄位 | 說明 |
|---|---|
| `id` | 英數短代號(錨點用),例:`new-case` |
| `pillar` | 對應能力主張(四選一) |
| `title` / `context` / `role` | 標題、情境一句話、我的角色(動詞開頭) |
| `actions` | 作法陣列(zh 與 en 筆數需相同) |
| `results` | **量化成果陣列,不得留空**;無數字者不上架 |
| `links` | 選填,`[{ "label": "...", "url": "..." }]` |
| `images` | 選填,圖片路徑陣列 |

改完存檔 → `node build.js` → 推上 GitHub。

> 注意:`actions`、`results`、`intro.paragraphs` 這類陣列欄位,`zh` 與 `en` 的
> 項目數必須一致(build.js 依索引配對中英)。

---

## 檔案結構

```
frank-li-pm/
├── data/content.json     # ★ 全站文案與案例(中英雙語)— 平常只改這裡
├── src/
│   ├── template.html     # 版面模板(含 <!--MAIN--> 等注入點)
│   ├── style.css         # 樣式(設計代幣、RWD、簽名元素動畫)
│   ├── print.css         # 一頁履歷列印樣式
│   └── main.js           # 互動:語言切換、列印、平滑捲動
├── assets/img/
│   ├── portrait.webp     # 形象照(1000px)
│   ├── portrait-sm.webp  # 形象照(500px)
│   └── og-card.png       # 社群分享卡 1200×630
├── build.js              # 建置腳本:content.json → index.html
├── index.html            # ★ 建置產物(勿手改,由 build.js 產出)
└── README.md
```

---

## 待補 / 待確認(上線前請 Frank 逐項核對)

### 2026-12-08 改版
- 視覺改為 Storytelling 風格(Awesome Design Skills / storytelling):序章 → 第一～五章 → 終章,
  案例改以「起・承・轉・合」呈現;字體 Abril Fatface(中文 Noto Serif TC)+ Inter + JetBrains Mono。
- 已加入 iPAS AI 應用規劃師(初級)(2026):`hero.badges`、`credentials.certifications`、頁面標題與 JSON-LD。
- 聯絡方式:電話、Email、LINE、LinkedIn。電話與 Email 在 HTML 中是編碼過的,訪客點擊才顯示
  (擋一般爬蟲);按「下載一頁履歷」列印時會自動全部顯示。要改號碼請改 `content.json` 的
  `contact.phone`(`display` 是顯示格式、`tel` 是撥號格式 +886…)。
- 注意:原始資料 `data/content.json` 內是明碼,若 GitHub repo 是公開的,看得到原始碼的人仍讀得到。
- 主標題可用 `\n` 指定斷行(目前中文版為三行),避免「打造」這類詞被拆開。
- 改版前的檔案備份在 `_backup_20261208/`(不會推上 GitHub)。

### 2026-12-08 第二次調整
- 主軸改為「高齡 × 教育 × 專案管理 × AI」(Hero 副標、meta、JSON-LD),拿掉非營利、ESG。
- 案例 05 由「引導員四階段培訓」改為「通識議題策展:台灣故事便當屋・媒體素養・ETC」(依 104 履歷)。
  原「通識課群推廣」案例拿掉便當屋相關內容,避免兩案重複。
- 履歷列印分兩種按鈕:「一頁式履歷 PDF」(只留定位、聯絡、案例成果、證照與經歷,一張 A4)
  與「完整履歷 PDF」(全部章節,約 4 頁)。直接按 Cmd+P 預設印完整版。
  網址加 `?print=one` 或 `?print=full` 可預先指定版型。
- 檢查列印頁數的方法(本機):
  ```bash
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer --virtual-time-budget=8000 --print-to-pdf=one.pdf "http://localhost:8765/?print=one"
  ```

### 網站與 104 履歷數字不一致(待 Frank 確認口徑)
- 問卷數量:網站「約 1,200 筆問卷資料」(案例 03),104 寫「約 200 份手寫問卷」、「系統化管理 1200 份資料」。
- 媒合系統講師數:網站「89 位引導員」,104 寫「60+ 講師」。
- 「台灣故事便當屋」場次:已統一用 104 的 5 場。

### 已確認(2026-07-12)
- 引導員人數全站統一為 **89 位**(2026-12-08 Frank 確認;104 履歷的 120 位需另行修正)。
- 星展銀行 550 萬新幣 / 全亞洲 7 地:Frank 確認該數字已見於新加坡媒體報導,可公開。

### 仍待補
- **案例 2「利害關係人媒合管理系統」** 的成果目前為質性描述
  (`note_pending` 有註記)。若有可對外的具體數字(例:媒合改版時間),請補上。
- **所有量化數字** 需與 LinkedIn、104 三處一致(BRIEF 第 6.1 節口徑對照表)。
- **合規檢核**(BRIEF 第 7 節):現有內容僅描述方法與流程規模,未放未發表研究的
  成效統計,亦無參與者個資,符合此原則;上線前請再確認一次。
- **多益 735**:依規則暫不上架,待重考達標後再於 `credentials` 補上。
- **形象照**:目前使用 `0-專業形象照.png` 轉出的 WebP;若要換半身素背景照,
  覆蓋 `assets/img/portrait.webp`(寬 ≤ 1600px)即可。
- **標點一致性**:目前中文逗號沿用原稿的半形「,」;若要全站改為全形「,」,
  告訴我可一次處理。

---

## 部署到 GitHub Pages(首次)

1. 在 GitHub 建立 repo,建議名稱 `frank-li-pm`。
2. 把本資料夾內容推上去。
3. Repo → Settings → Pages → Source 選 `main` 分支、根目錄 `/`。
4. 幾分鐘後網址為 `https://<你的帳號>.github.io/frank-li-pm/`。
5. 若最終網址不同,記得同步更新 `data/content.json` 的 `site.url`
   (影響 canonical、OG 分享卡連結、JSON-LD)後重新 `node build.js`。

---

## 設計備忘

- 配色(Storytelling 版):primary `#3B82F6`、secondary `#8B5CF6`、文字 `#111827`、底 `#FFFFFF`。
- 對比度:原色對白底不足 4.5:1,小字一律改用加深版 `#2563EB`(5.17:1)與 `#7C3AED`(5.70:1),通過 WCAG AA。
- 字體:標題 Abril Fatface(中文退回 Noto Serif TC 900),內文 Inter + Noto Sans TC,標籤 JetBrains Mono。
- 沿用 typeUI(Vibrant)的 type scale(14/16/18/24/32/40)與 spacing scale(2/4/8/12/16/24/32/48);
  未採其陶土輔色與 Fascinate 展示字體(牴觸 BRIEF 4.1 節禁令)。
- Hero 記憶點:右側四項能力主張卡(依序淡入,尊重 `prefers-reduced-motion`)。
- 刻意避開三種 AI 樣板:米白+襯線+陶土、近黑+螢光綠、報紙式細線多欄。
- 中英切換於瀏覽器端進行(中英文皆寫入 HTML),無 JS 時預設顯示完整中文,SEO 友善。
