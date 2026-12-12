/**
 * ============================================================
 *  My Trip 隨身旅冊 — 設定檔（多旅程 × 三層權限 × Firebase Auth）
 * ============================================================
 *
 * 【本機預覽模式說明】
 * 在您尚未填入真實的 Firebase 金鑰前，系統會自動啟用「本機預覽模式」，
 * 並內建多趟範例旅程（2026日本家族旅遊、2027大阪自由行）。
 * 本機預覽預設測試密碼：
 *   - 第一層（旅伴 member）：2026
 *   - 第二層（領隊 leader）：leader2026
 *   - 第三層（總管理員 owner）：owner2026
 *
 * 【正式上線（方案 A：Firebase Auth 真後端驗證）】
 * 填入下方真實 firebaseConfig 後，登入會改由 Google Firebase Auth 驗證，
 * 真實密碼只存在您的 Firebase 後台，不會寫在程式碼裡！
 */

export const APP_CONFIG = {
  // App 大廳顯示名稱
  appName: "My Trip 隨身旅冊",
  appSubtitle: "多旅程即時同步・手機隨身手冊",

  // 方案 A：Firebase Authentication 預先建立的三層角色信箱
  // （請照 README.md 在 Firebase Authentication -> Users 建立這三個帳號與各自密碼）
  roleEmails: {
    member: "member@my-trip.local",
    leader: "leader@my-trip.local",
    owner: "owner@my-trip.local",
  },

  // 僅供「本機預覽模式（未接 Firebase）」測試使用的密碼，上線接 Firebase 後會自動忽略
  localPreviewPasscodes: {
    member: "2026",
    leader: "leader2026",
    owner: "owner2026",
  },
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
