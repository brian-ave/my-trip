/**
 * ============================================================
 *  家族日本旅遊 Web App — 設定檔 (Firebase 與基本設定)
 * ============================================================
 *
 * 【本機預覽模式說明】
 * 目前 firebaseConfig 裡的數值仍是預設範例文字（YOUR_...）。
 * 在您尚未填入真實的 Firebase 金鑰之前，系統會自動啟用「本機預覽模式」，
 * 並載入內建的 3 天東京家族旅遊範例資料，所有修改都會儲存在您的瀏覽器 LocalStorage 中。
 *
 * 【如何開啟 15～18 人即時同步？】
 * 請依照 README.md 的步驟申請免費的 Firebase Firestore，
 * 將 Firebase 提供的設定值貼到下方的 firebaseConfig 中即可自動啟用雲端同步！
 */

export const APP_CONFIG = {
  // 網站顯示的旅遊名稱
  tripTitle: "2026 東京家族旅行",
  // 副標題（顯示在登入畫面與頂部）
  tripSubtitle: "15～18 人家族旅遊隨身手冊",
  // 家族通關密碼（首次打開網頁時需輸入）
  familyPasscode: "2026",
};

export const firebaseConfig = {
  apiKey: "AIzaSyAlmlOaZxg0eEKYlJFe50laF9cYgHT5Bak",
  authDomain: "my-trip-1df3a.firebaseapp.com",
  projectId: "my-trip-1df3a",
  storageBucket: "my-trip-1df3a.firebasestorage.app",
  messagingSenderId: "880890186062",
  appId: "1:880890186062:web:b86fcc54effaf9a832b61f",
  measurementId: "G-K4B264YGYN"
};

/**
 * 判斷是否已填入真實的 Firebase 設定
 * 若為 false，app.js 會自動切換成 LocalStorage 模擬模式
 */
export function isFirebaseConfigured() {
  const { apiKey, projectId } = firebaseConfig;
  if (!apiKey || !projectId) return false;
  if (apiKey.includes("YOUR_") || projectId.includes("YOUR_")) return false;
  if (apiKey.trim() === "" || projectId.trim() === "") return false;
  return true;
}
