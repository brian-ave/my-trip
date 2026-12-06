# 🇯🇵 2026 家族日本旅遊隨身手冊（行動版 Web App / PWA）

專為 **15～18 人家族日本旅遊** 設計的輕量級網頁應用程式。介面採日式簡約明亮風格、大字體且長輩友善（支援一鍵切換「特大字體」），家人直接從 **LINE 群組點開連結**即可查看行程、開啟 Google Maps 導航、看景點地圖、張貼集合筆記，以及一鍵放大「飯店日文地址給計程車司機看」！

---

## 📁 檔案結構（純靜態、零框架、免安裝套件）

整個網站只有 6 個檔案，不需要安裝 Node.js、React 或任何編譯工具：

| 檔案名稱 | 用途說明 |
| :--- | :--- |
| `index.html` | 網頁主畫面與彈出表單（透過 CDN 載入 Tailwind、Lucide 圖示、Leaflet 地圖） |
| `style.css` | 日式簡約風格、底部導覽列、特大字體模式與地圖標記樣式 |
| `app.js` | 核心互動邏輯、內建 3 天範例資料，以及「Firebase／本機預覽」雙模式自動切換 |
| `firebase-config.js` | **唯一需要您手動設定的檔案**：放置家族通關密碼、旅遊名稱與 Firebase 金鑰 |
| `manifest.json` | PWA 設定檔，讓 iPhone / Android 家人可「加入主畫面」當成 App 使用 |
| `README.md` | 您正在閱讀的操作與免費上線教學 |

---

## 💻 第一步：在本機預覽測試（免申請帳號，馬上可用）

在您還沒填入真實的 Firebase 金鑰前，系統會自動啟動 **「本機預覽模式」**，並載入內建的 **3 天東京家族旅遊範例資料**（所有新增、編輯、刪除都會暫存在瀏覽器的 LocalStorage 中）。

> **小提醒**：因為程式使用標準 ES Modules (`<script type="module">`)，請透過本機小伺服器開啟（不要直接滑鼠點兩下開 `file://`，瀏覽器會擋跨檔載入）。

### 方法 A：使用 VS Code Live Server（最簡單）
1. 用 VS Code 打開本專案資料夾。
2. 若還沒安裝，請在左側「擴充功能」搜尋並安裝 **Live Server**。
3. 在 `index.html` 上按右鍵 → 點選 **Open with Live Server**。
4. 瀏覽器會自動開啟畫面！
   - **預設通關密碼**：`2026`
   - **稱呼**：隨意輸入（例如 `爸爸`、`小美`）或直接點下方快捷按鈕即可進入。

### 方法 B：使用電腦內建終端機（Mac / Windows 皆適用）
在專案資料夾內打開終端機，執行以下任一行指令：

```bash
# Mac / Linux（內建 Python 3）
python3 -m http.server 8080

# Windows（若有安裝 Python）
python -m http.server 8080
```

接著用瀏覽器打開 `http://localhost:8080` 即可開始操作所有功能！（建議按 `F12` 並點擊「手機圖示」切換成手機寬度預覽，效果最接近真實手機。）

---

## ☁️ 第二步：申請免費 Firebase Firestore（開啟 15～18 人即時同步）

想讓全家族手機上看到的行程、筆記、飯店資訊 **即時同步**（領隊一改集合時間，所有人畫面 1 秒內同步更新），只要照以下 5 分鐘步驟申請 Google 免費的 Firebase（Spark 免費方案每天提供 50,000 次讀取、20,000 次寫入，家族旅遊 18 人完全綽綽有餘，**不需要綁定信用卡**）：

### 1. 建立 Firebase 專案
1. 前往 [Firebase 控制台](https://console.firebase.google.com/) 並使用 Google 帳號登入。
2. 點選 **「建立專案 (Create a project)」**，專案名稱可填 `family-japan-2026`。
3. Google Analytics 可直接關閉（不需要），按下建立專案並等待約 20 秒完成。

### 2. 建立 Firestore 資料庫
1. 進入專案後，在左側選單點選 **「建構 (Build)」→「Firestore Database」**。
2. 點選 **「建立資料庫 (Create database)」**。
3. 位置（Location）建議選離台灣與日本最近的 **`asia-east1` (Taiwan)** 或 **`asia-northeast1` (Tokyo)**。
4. 安全性規則先選 **「以測試模式啟動 (Start in test mode)」**，按下啟用。

> **⚠️ 重要提醒（避免 30 天後過期失效）**：
> 測試模式預設 30 天後會自動禁止讀寫！若您是在出發前一個多月就開始規劃，請點進 Firestore 上方的 **「規則 (Rules)」** 分頁，把規則改成以下內容並按 **「發佈 (Publish)」**（僅允許這 5 個旅遊專用集合讀寫，期限可調成您回國後的日期，例如 `2026, 12, 31`）：
>
> ```javascript
> rules_version = '2';
> service cloud.firestore {
>   match /databases/{database}/documents {
>     match /{col}/{docId} {
>       allow read, write: if col in ['days', 'itinerary', 'notes', 'trip_info', 'trip_meta']
>                          && request.time < timestamp.date(2026, 12, 31);
>     }
>   }
> }
> ```

### 3. 取得網頁金鑰並貼進 `firebase-config.js`
1. 點選左上角齒輪圖示 ⚙️ → **「專案設定 (Project settings)」**。
2. 往下滑到「您的應用程式 (Your apps)」，點擊 **`</>`（網頁圖示）**。
3. 應用程式暱稱填 `japan-trip-web`，直接按 **「註冊應用程式」**（不用勾選 Hosting）。
4. 畫面上會出現一段 `const firebaseConfig = { ... };`，複製大括號裡面的 6 行設定值。
5. 打開本專案的 **`firebase-config.js`**，把那 6 行貼進去取代原本的 `YOUR_...`：

```javascript
export const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXX",
  authDomain: "family-japan-2026.firebaseapp.com",
  projectId: "family-japan-2026",
  storageBucket: "family-japan-2026.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef123456",
};
```

6. 存檔後重新整理網頁！
   - 頂部狀態會自動從黃點「本機預覽模式」變成綠點 **「雲端即時同步中」**。
   - 第一次連線到空資料庫時，系統會自動幫您匯入一份 3 天範例資料，之後就可以直接在網頁上修改成您家族的真實行程！

---

## 🌐 第三步：免費部署到 GitHub Pages（上傳後筆電即可關機）

部署完成後會得到一個永久免費的專屬網址，直接貼到家族 LINE 群組並設為「公告」，**您的筆電關機也完全不影響家人使用**！

### 步驟（完全免指令，用網頁拖拉就能完成）
1. 註冊或登入 [GitHub](https://github.com/)（免費）。
2. 點選右上角 **`+`** → **「New repository」**：
   - Repository name 填入：`japan-family-trip`（英文小寫與連字號即可）。
   - 權限選擇 **Public**（GitHub Pages 免費方案需設為公開，所以才會在網頁入口加上「家族通關密碼」）。
   - 點選 **「Create repository」**。
3. 在新專案頁面中，點選藍色小字 **「uploading an existing file」**。
4. 把這個資料夾裡的 6 個檔案（`index.html`、`style.css`、`app.js`、`firebase-config.js`、`manifest.json`、`README.md`）**全部拖拉進網頁框框裡**。
5. 拉到最下面點選綠色的 **「Commit changes」**。
6. 點選上方分頁的 **「Settings」** → 左側選單找到 **「Pages」**。
7. 在 **Build and deployment → Branch** 欄位，把 `None` 改成 **`main`**（資料夾維持 `/ (root)`），點選 **「Save」**。
8. 等待約 1～2 分鐘後重新整理該頁面，確認下方 **「Enforce HTTPS」** 已打勾（GitHub Pages 會自動配發免費 SSL 憑證），上方就會出現您的正式 HTTPS 網址，格式為：
   ```text
   https://您的GitHub帳號.github.io/japan-family-trip/
   ```
9. 直接把這個 `https://` 網址貼到家族 LINE 群組，附上通關密碼（例如 `2026`），大功告成！

---

## 🔒 HTTPS 與資安防護說明

本專案已全面考量傳輸安全：
1. **外部資源 100% HTTPS**：Tailwind CSS、Lucide 圖示、Leaflet 地圖、OpenStreetMap 圖資、Firebase Firestore SDK、Google Fonts 與 Google Maps 導航連結皆已強制使用 `https://`。
2. **自動強制導向 HTTPS**：`index.html` 內建防護腳本，部署上線後若有人不小心點到 `http://` 網址，會自動重新導向至加密的 `https://` 網址。
3. **導航連結強制 HTTPS**：`app.js` 內建檢查，若家人手動貼入 `http://` 的地圖分享連結，系統會自動升級成 `https://`（並封鎖非法協議）。
4. **為什麼本機預覽會看到 `http://localhost:8080`？**
   - `localhost` 只存在您自己的電腦內部，資料不會經過網際網路，因此本機預覽無外洩風險；一旦部署到 GitHub Pages 就會全程走加密的 `https://`。
   - 若您連本機預覽也希望使用 HTTPS，可在專案資料夾使用 `openssl` 建立暫時自簽憑證並以 Python SSL 啟動（瀏覽器會提示自簽憑證需手動信任），但一般直接部署到 GitHub Pages 即可自動享有正式憑證的 HTTPS。
5. **關於程式碼內的 `xmlns='http://www.w3.org/2000/svg'`**：
   - 這是 W3C 規定的 **SVG 圖示格式固定識別字串（XML Namespace）**，並非任何網路連線請求，請勿改成 `https://`（改了會導致瀏覽器無法顯示 App 圖示）。

> **日後想改密碼或標題怎麼辦？**
> 直接在 GitHub 網頁點開 `firebase-config.js` → 右上角鉛筆圖示編輯 → 按 Commit changes，約 1 分鐘後網站就會自動更新。

---

## 📱 教長輩把網頁「加入主畫面」（像 App 一樣點開）

建議在 LINE 群組貼網址時順便提醒家人：

- **iPhone (Safari)**：在 LINE 點開連結 → 按右下角「用預設瀏覽器開啟（Safari）」→ 點下方中間的「分享」圖示 → 往下滑選 **「加入主畫面」** → 完成！
- **Android (Chrome)**：在 LINE 點開連結 → 按右上角「⋮」選擇「以預設瀏覽器開啟」→ 再按右上角「⋮」→ 點選 **「加到主畫面 / 安裝應用程式」** → 完成！

---

## 💡 實用小技巧

1. **如何查景點的經緯度（填進「地圖總覽」用）？**
   打開電腦或手機版 Google Maps，在景點位置上 **按右鍵（手機為長按）**，最上方出現的那兩串數字（例如 `35.7148, 139.7967`）就是「緯度」和「經度」，複製貼進新增行程的表單即可在地圖總覽出現數字標記。不填經緯度也可以正常使用 Google Maps 導航按鈕。
2. **計程車司機卡超好用**：
   長輩逛累了想先搭計程車回飯店，只要點底部 **「重要資訊」** → 按紅色大按鈕 **「給司機看（放大日文地址）」**，螢幕會立刻變成超高對比大字體日文地址與電話，直接遞給日本司機看就好，完全不用比手畫腳！
