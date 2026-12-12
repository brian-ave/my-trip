# ✈️ My Trip 隨身旅冊（多旅程 × 三層權限 × 手機優先 PWA）

輕量級純靜態行動版旅遊應用程式（HTML5 + Vanilla JS ES Modules + CSS，零框架免編譯）。支援 **多趟旅程切換**、**Firebase Auth 後端三層權限防護**、**LINE 專屬直達連結**、**多語系計程車司機卡**，以及 **最高管理員專屬即時互動彩蛋**！

---

## 🔐 三層權限設計總覽

| 層級 | 角色 | 開放功能 |
| :--- | :--- | :--- |
| **第 1 層** | **一般旅伴 (`member`)** | 旅程大廳、直達連結、看行程與 Google Maps 導航、看地圖、新增一般筆記與編輯刪除**自己**的筆記、看飯店（多語系司機卡）／航班／分組名單／直撥緊急電話、字體放大與改稱呼 |
| **第 2 層** | **協辦領隊 (`leader`)** | 第 1 層全部 ＋ **建立／編輯／複製旅程**、複製專屬分享連結、完整增修刪每日行程與天數、置頂與管理所有筆記、編輯飯店／航班／小組名單／聯絡人、**一鍵鎖定旅程唯讀模式** |
| **第 3 層** | **最高管理員 (`owner`，限本人)** | **全部功能**（含刪除整趟旅程、JSON 備份匯出與還原）＋ **👑 老闆秘密控制台**：`G1` 全員即時廣播彈窗、`G2` 全站特效雨（櫻花／日幣／彩帶）、`G3` 筆記御批紅印章 |

---

## 💻 一、本機預覽測試（免設定 Firebase，三層皆可立即體驗）

在 `firebase-config.js` 尚未填入真實金鑰時，系統自動啟用 **本機預覽模式**，內建 2 趟範例旅程（`2026日本家族旅遊`、`2027大阪關西旅行`）：

```bash
python3 -m http.server 8080
```

打開 `http://localhost:8080` 後，可使用以下測試密碼體驗三種身分：
- **旅伴**：`2026`
- **協辦領隊**：`leader2026`
- **管理員（含 👑 老闆秘密控制台）**：`owner2026`

---

## ☁️ 二、正式上線：啟用 Firebase Auth 三層真驗證（3 分鐘完成）

採用「**方案 A：Firebase Authentication 後端驗證**」後，**3 組密碼完全不會出現在 GitHub 程式碼中**，未登入的陌生人完全無法讀取或竄改您的任何旅遊資料！

### 步驟 1：開啟 Firebase Authentication 並建立 3 個角色帳號
1. 進入 [Firebase 控制台](https://console.firebase.google.com/) 打開您的專案（如 `my-trip`）。
2. 左側選單點開 **「產品類別 → 安全性 → Authentication」**，點 **「開始使用」**。
3. 在「登入方式 (Sign-in method)」點選 **「電子郵件／密碼 (Email/Password)」** → 啟用第一個開關 → **儲存**。
4. 切到上方 **「Users（使用者）」** 分頁，點 **「新增使用者 (Add user)」**，依序建立以下 **3 個固定帳號**（密碼由您自訂，**至少需 6 個字元**）：
   - `member@my-trip.local` → 設定第 1 層「旅伴」共用密碼（例如 `202604`）
   - `leader@my-trip.local` → 設定第 2 層「協辦領隊」密碼
   - `owner@my-trip.local` → 設定第 3 層「您本人專屬」強密碼

*(旅伴登入時完全不用記信箱！網頁會依選擇的身分自動配對上述信箱並向 Google 驗證)*

### 步驟 2：更新 Firestore 安全規則（真正後端鎖權限！）
進入左側 **「資料庫和儲存空間 → Firestore Database → 規則 (Rules)」**，把內容完整替換為以下規則後按 **「發佈 (Publish)」**：

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() {
      return request.auth != null;
    }
    function email() {
      return request.auth.token.email;
    }
    function isOwner() {
      return isSignedIn() && email() == 'owner@my-trip.local';
    }
    function isLeader() {
      return isSignedIn() && (email() == 'leader@my-trip.local' || isOwner());
    }
    function isMember() {
      return isSignedIn() && (email() == 'member@my-trip.local' || isLeader());
    }
    function isTripUnlocked(tripId) {
      return !get(/databases/$(database)/documents/trips/$(tripId)).data.locked;
    }

    // G1 即時廣播 & G2 全站特效雨：登入皆可讀，僅 Owner 可寫
    match /app_global/{docId} {
      allow read: if isMember();
      allow write: if isOwner();
    }

    // 多旅程大廳：登入皆可讀；Leader/Owner 可建/改/鎖定；僅 Owner 可刪除整趟旅程
    match /trips/{tripId} {
      allow read: if isMember();
      allow create, update: if isLeader();
      allow delete: if isOwner();

      // 天數、行程、重要資訊（飯店/航班/小組/聯絡人）
      match /days/{dayId} {
        allow read: if isMember();
        allow write: if isOwner() || (isLeader() && isTripUnlocked(tripId));
      }
      match /itinerary/{itemId} {
        allow read: if isMember();
        allow write: if isOwner() || (isLeader() && isTripUnlocked(tripId));
      }
      match /info/{infoId} {
        allow read: if isMember();
        allow write: if isOwner() || (isLeader() && isTripUnlocked(tripId));
      }

      // 旅伴筆記（Owner 可蓋紅印章；Leader 可置頂與管理；Member 僅可新增與管理自己未置頂筆記）
      match /notes/{noteId} {
        allow read: if isMember();
        allow write: if isOwner();

        allow create: if isLeader() && isTripUnlocked(tripId)
                      && request.resource.data.get('stamp', '') == '';
        allow update: if isLeader() && isTripUnlocked(tripId)
                      && request.resource.data.get('stamp', '') == resource.data.get('stamp', '');
        allow delete: if isLeader() && isTripUnlocked(tripId);

        allow create: if isMember() && isTripUnlocked(tripId)
                      && request.resource.data.pinned == false
                      && request.resource.data.get('stamp', '') == '';
        allow update: if isMember() && isTripUnlocked(tripId)
                      && resource.data.pinned == false
                      && request.resource.data.pinned == false
                      && request.resource.data.authorId == resource.data.authorId
                      && request.resource.data.get('stamp', '') == resource.data.get('stamp', '');
        allow delete: if isMember() && isTripUnlocked(tripId)
                      && resource.data.pinned == false;
      }
    }
  }
}
```

### 步驟 3：更新 GitHub 上的檔案
1. 確認 GitHub 上的 `firebase-config.js` 已包含新版 `APP_CONFIG.roleEmails`（以及您原本填好的真實 6 行 `firebaseConfig`）。
2. 將更新後的 `index.html`、`style.css`、`app.js`、`manifest.json`、`README.md` 上傳至 GitHub Pages。
3. 用「管理員 (`owner`)」身分首次登入正式網址，系統會自動幫您建立範例旅程並同步到所有裝置！

---

## 📱 給 LINE 群組的直達連結小技巧
- 在旅程大廳或該趟旅程的「資訊 → 旅程管理」點 **「分享連結」**，會產生如 `https://您的帳號.github.io/my-trip/?trip=2026-japan` 的專屬網址。
- 貼到該團 LINE 群組，長輩點開並輸入一次旅伴密碼後，就會**直接進到該趟旅程**，下次點開也不必重複登入！
