/**
 * ============================================================
 *  My Trip 隨身旅冊 — 主程式 (Vanilla JS ES Module)
 *  架構：多旅程大廳 × 三層權限（旅伴 / 協辦領隊 / 管理員）× 老闆彩蛋 (G1-G3)
 *  雙模式自動切換：Firebase Auth + Firestore 即時同步 / LocalStorage 本機預覽
 * ============================================================
 */

import { APP_CONFIG, firebaseConfig, isFirebaseConfigured } from './firebase-config.js';

// ==================== 常數與設定 ====================
const STORAGE_KEYS = {
  clientId: 'mytrip_client_id_v2',
  userProfile: 'mytrip_user_profile_v2',
  localDb: 'mytrip_local_db_v2',
  fontLarge: 'jp_family_trip_font_large_v1',
  lastBroadcastId: 'mytrip_last_broadcast_id_v2',
};

const ROLE_META = {
  member: { label: '旅伴', badge: '一般旅伴（第 1 層）' },
  leader: { label: '協辦領隊', badge: '協辦領隊（第 2 層）' },
  owner: { label: '管理員', badge: '👑 最高管理員（第 3 層）' },
};

const COUNTRY_META = {
  JP: {
    flag: '🇯🇵',
    name: '日本',
    taxiGreeting: '運転手様、こちらのホテルまでお願いします。',
    addrLabel: '住所（日文地址）',
    taxiBtn: '給司機看日文地址',
  },
  KR: {
    flag: '🇰🇷',
    name: '韓國',
    taxiGreeting: '기사님, 이 호텔로 가주세요.',
    addrLabel: '주소（韓文地址）',
    taxiBtn: '給司機看韓文地址',
  },
  EN: {
    flag: '🌍',
    name: '歐美澳',
    taxiGreeting: 'Hi driver, please take me to this hotel. Thank you!',
    addrLabel: 'ADDRESS',
    taxiBtn: '給司機看英文地址',
  },
  TH: {
    flag: '🇹🇭',
    name: '泰國',
    taxiGreeting: 'คนขับครับ/ค่ะ ช่วยไปส่งที่โรงแรมนี้หน่อยครับ/ค่ะ',
    addrLabel: 'ที่อยู่（泰文地址）',
    taxiBtn: '給司機看泰文地址',
  },
  TW: {
    flag: '🇹🇼',
    name: '台灣',
    taxiGreeting: '司機大哥您好，麻煩載我們到這間飯店，謝謝！',
    addrLabel: '飯店地址',
    taxiBtn: '給司機看放大地址',
  },
};

const STATUS_META = {
  planning: { label: '規劃中', cls: 'bg-sky-50 text-sky-700' },
  upcoming: { label: '即將出發', cls: 'bg-torii/10 text-torii' },
  ongoing: { label: '旅程中', cls: 'bg-emerald-50 text-emerald-700' },
  archived: { label: '已結束', cls: 'bg-stone-100 text-stone-500' },
};

const GROUP_COLOR_META = {
  matcha: { dot: 'bg-matcha', text: 'text-matcha font-bold' },
  torii: { dot: 'bg-torii', text: 'text-torii font-bold' },
  indigo: { dot: 'bg-indigoJp', text: 'text-indigoJp font-bold' },
  amber: { dot: 'bg-amber-600', text: 'text-amber-700 font-bold' },
  slate: { dot: 'bg-slate-600', text: 'text-slate-700 font-bold' },
};

const RAIN_LABELS = {
  none: '關閉',
  sakura: '🌸 櫻花雨',
  money: '💴 日幣雨',
  confetti: '🎉 慶祝彩帶',
};

const STAMP_LABELS = {
  准奏: '💮 准奏',
  預算駁回: '❌ 預算駁回',
  必吃認證: '🔥 必吃認證',
  剁手警告: '💸 剁手警告',
  團長推推: '👑 團長推推',
};

// ==================== 內建預設多旅程範例資料 ====================
function createDefaultGroups() {
  return [
    {
      id: 'grp-a',
      name: 'A組',
      subtitle: '長輩悠閒步調',
      color: 'matcha',
      members: ['阿公', '阿嬤', '爸爸', '媽媽', '大姑', '大姑丈'],
    },
    {
      id: 'grp-b',
      name: 'B組',
      subtitle: '年輕逛街活力',
      color: 'torii',
      members: ['大哥', '大嫂', '小美', '阿明', '小華', '弟弟'],
    },
  ];
}

function createEmptyTripPayload() {
  return {
    days: [{ id: 'day-1', dayNumber: 1, date: '', title: '第 1 天行程' }],
    itinerary: [],
    notes: [],
    info: {
      flights: {
        outbound: { airline: '', date: '', dep: '', arr: '', note: '' },
        returnFlight: { airline: '', date: '', dep: '', arr: '', note: '' },
      },
      hotels: [],
      groups: [],
      contacts: [],
    },
  };
}

function createSampleDatabase() {
  const now = Date.now();
  const japanTripId = '2026-japan';
  const osakaTripId = '2027-osaka';

  return {
    trips: [
      {
        id: japanTripId,
        title: '2026日本家族旅遊',
        subtitle: '東京 3 天 2 夜・15～18 人',
        dateRange: '2026/04/10 ～ 04/12',
        country: 'JP',
        status: 'upcoming',
        locked: false,
        createdAt: now - 86400000 * 2,
        updatedAt: now,
      },
      {
        id: osakaTripId,
        title: '2027大阪關西旅行',
        subtitle: '大阪・京都自由行範本',
        dateRange: '2027/02/15 ～ 02/17',
        country: 'JP',
        status: 'planning',
        locked: false,
        createdAt: now - 86400000,
        updatedAt: now - 3600000,
      },
    ],
    tripData: {
      [japanTripId]: {
        days: [
          { id: 'day-1', dayNumber: 1, date: '4/10 (五)', title: '淺草古風與晴空塔夜景' },
          { id: 'day-2', dayNumber: 2, date: '4/11 (六)', title: '明治神宮・A/B組分頭漫遊' },
          { id: 'day-3', dayNumber: 3, date: '4/12 (日)', title: '築地早午餐・台場與返程' },
        ],
        itinerary: [
          {
            id: 'item-101', dayId: 'day-1', time: '13:15', title: '成田國際機場 第一航廈',
            category: '交通', group: '全員', note: '領取行李後於入境大廳南翼集合，搭預約包車直達飯店。',
            mapsUrl: 'https://www.google.com/maps/search/?api=1&query=成田国際空港第1ターミナル', lat: 35.7647, lng: 140.3863,
          },
          {
            id: 'item-102', dayId: 'day-1', time: '15:30', title: '淺草豪景飯店 Check-in',
            category: '住宿', group: '全員', note: '放行李稍作休息，16:30 一樓大廳集合步行前往淺草寺。',
            mapsUrl: 'https://www.google.com/maps/search/?api=1&query=浅草ビューホテル', lat: 35.7145, lng: 139.7916,
          },
          {
            id: 'item-103', dayId: 'day-1', time: '16:45', title: '淺草寺雷門＆仲見世通',
            category: '景點', group: '全員', note: '雷門大燈籠右側拍家族合照，沿途可吃人形燒、炸肉餅。',
            mapsUrl: 'https://www.google.com/maps/search/?api=1&query=浅草寺+雷門', lat: 35.7111, lng: 139.7963,
          },
          {
            id: 'item-104', dayId: 'day-1', time: '18:30', title: '敘敘苑 晴空塔 30 樓',
            category: '美食', group: '全員', note: '已訂 18 人景觀座位，邊吃和牛燒肉邊看東京夜景。',
            mapsUrl: 'https://www.google.com/maps/search/?api=1&query=叙々苑+東京スカイツリータウン・ソラマチ店', lat: 35.7100, lng: 139.8107,
          },
          {
            id: 'item-201', dayId: 'day-2', time: '09:00', title: '明治神宮',
            category: '景點', group: '全員', note: '林蔭平緩好走，適合長輩散步參拜（約停留 1.5 小時）。',
            mapsUrl: 'https://www.google.com/maps/search/?api=1&query=明治神宮', lat: 35.6764, lng: 139.6993,
          },
          {
            id: 'item-202', dayId: 'day-2', time: '11:30', title: '澀谷 Scramble Square 午餐',
            category: '美食', group: '全員', note: '12～13 樓餐廳街用餐，餐後分 A／B 兩組自由活動。',
            mapsUrl: 'https://www.google.com/maps/search/?api=1&query=渋谷スクランブルスクエア', lat: 35.6584, lng: 139.7022,
          },
          {
            id: 'item-203', dayId: 'day-2', time: '14:00', title: '新宿御苑 賞花喝茶',
            category: '景點', group: 'A組', note: '長輩悠閒組：園區平坦，有茶室與星巴克可隨時歇腳。',
            mapsUrl: 'https://www.google.com/maps/search/?api=1&query=新宿御苑', lat: 35.6852, lng: 139.7100,
          },
          {
            id: 'item-204', dayId: 'day-2', time: '14:00', title: '表參道＆原宿逛街',
            category: '購物', group: 'B組', note: '年輕活力組：逛貓街與藥妝，退稅記得帶護照正本。',
            mapsUrl: 'https://www.google.com/maps/search/?api=1&query=表参道ヒルズ', lat: 35.6673, lng: 139.7089,
          },
          {
            id: 'item-205', dayId: 'day-2', time: '18:30', title: '淺草今半 壽喜燒晚餐',
            category: '美食', group: '全員', note: '18:00 飯店會合後步行 3 分鐘，百年老店專人桌邊服務。',
            mapsUrl: 'https://www.google.com/maps/search/?api=1&query=浅草今半+国際通り本店', lat: 35.7131, lng: 139.7931,
          },
          {
            id: 'item-301', dayId: 'day-3', time: '08:30', title: '築地場外市場 早午餐',
            category: '美食', group: '全員', note: '玉子燒、草莓大福、海鮮丼，建議 3～4 人一組分頭買。',
            mapsUrl: 'https://www.google.com/maps/search/?api=1&query=築地場外市場', lat: 35.6655, lng: 139.7707,
          },
          {
            id: 'item-302', dayId: 'day-3', time: '10:30', title: '台場 DiverCity 獨角獸鋼彈',
            category: '購物', group: '全員', note: '拍大合照＋最後採買伴手禮，11:45 北口搭機場包車。',
            mapsUrl: 'https://www.google.com/maps/search/?api=1&query=ダイバーシティ東京+プラザ', lat: 35.6251, lng: 139.7755,
          },
          {
            id: 'item-303', dayId: 'day-3', time: '14:15', title: '成田國際機場 搭機返台',
            category: '交通', group: '全員', note: '長榮 BR197 班機返回桃園，祝全家族平安返家！',
            mapsUrl: 'https://www.google.com/maps/search/?api=1&query=成田国際空港第1ターミナル', lat: 35.7647, lng: 140.3863,
          },
        ],
        notes: [
          {
            id: 'note-1', category: '集合公告',
            content: '4/10 (五) 06:30 準時在桃園機場二航 8 號長榮櫃檯集合！請再檢查護照、Visit Japan Web 截圖與常備藥。',
            author: '領隊大哥', authorId: 'seed-leader', pinned: true, stamp: '', updatedAt: now - 3600000 * 5,
          },
          {
            id: 'note-2', category: '必吃美食',
            content: '淺草必吃：淺草炸肉餅、壽壽喜園濃抹茶冰；築地必吃：丸武玉子燒、現烤干貝。',
            author: '小美', authorId: 'seed-member', pinned: false, stamp: '必吃認證', updatedAt: now - 3600000 * 3,
          },
          {
            id: 'note-3', category: '必買清單',
            content: '合力他命 EX Plus、龍角散水蜜桃口味、休足時間、ROYCE 生巧克力（機場免稅店買最輕鬆）。',
            author: '媽媽', authorId: 'seed-member-2', pinned: false, stamp: '准奏', updatedAt: now - 3600000 * 2,
          },
        ],
        info: {
          flights: {
            outbound: { airline: '長榮 BR198', date: '4/10 (五)', dep: '08:50 桃園 T2', arr: '13:15 成田 T1', note: '06:30 桃園二航 8 號櫃檯集合｜托運 23kg×2' },
            returnFlight: { airline: '長榮 BR197', date: '4/12 (日)', dep: '14:15 成田 T1', arr: '16:55 桃園 T2', note: '11:45 台場集合搭包車前往機場' },
          },
          hotels: [
            {
              id: 'hotel-1', nameZh: '淺草豪景飯店', nameJp: '浅草ビューホテル',
              addressJp: '〒111-8765 東京都台東区西浅草3-17-1', phone: '+81-3-3847-1111',
              dates: '4/10～4/12（2晚）', note: '15:00 入住／11:00 退房，含 26 樓早餐',
              mapsUrl: 'https://www.google.com/maps/search/?api=1&query=浅草ビューホテル',
            },
          ],
          groups: createDefaultGroups(),
          contacts: [
            { id: 'contact-1', name: '大哥', role: '總領隊', phone: '+886-912-345-678', note: '集合、包車、走散隨時打' },
            { id: 'contact-2', name: '小美', role: '副領隊／翻譯', phone: '+886-923-456-789', note: '訂位、退稅、日文溝通' },
            { id: 'contact-3', name: '駐日代表處急難救助', role: '緊急', phone: '+81-80-1009-7179', note: '護照遺失或突發狀況 24H' },
            { id: 'contact-4', name: '日本救護車／火警', role: '緊急', phone: '119', note: '報警 110｜救護車 119' },
          ],
        },
      },
      [osakaTripId]: {
        days: [
          { id: 'day-1', dayNumber: 1, date: '2/15 (一)', title: '難波道頓堀・心齋橋美食巡禮' },
          { id: 'day-2', dayNumber: 2, date: '2/16 (二)', title: '大阪城公園與黑門市場' },
        ],
        itinerary: [
          {
            id: 'osaka-101', dayId: 'day-1', time: '14:00', title: '道頓堀固力果跑跑人＆心齋橋',
            category: '景點', group: '全員', note: '章魚燒、大阪燒與藥妝首站採買！',
            mapsUrl: 'https://www.google.com/maps/search/?api=1&query=道頓堀', lat: 34.6687, lng: 135.5013,
          },
          {
            id: 'osaka-201', dayId: 'day-2', time: '09:30', title: '大阪城天守閣',
            category: '景點', group: '全員', note: '園區寬敞好走，可搭園內小火車上坡。',
            mapsUrl: 'https://www.google.com/maps/search/?api=1&query=大阪城', lat: 34.6873, lng: 135.5262,
          },
        ],
        notes: [
          {
            id: 'osaka-note-1', category: '必吃美食',
            content: '難波必吃清單：一蘭拉麵、美津の大阪燒、老爺爺起司蛋糕！',
            author: '領隊', authorId: 'seed-leader', pinned: false, stamp: '', updatedAt: now - 3600000,
          },
        ],
        info: {
          flights: {
            outbound: { airline: '星宇 JX820', date: '2/15 (一)', dep: '07:40 桃園 T1', arr: '11:15 關西 T1', note: '搭南海電鐵 Rapi:t 直達難波' },
            returnFlight: { airline: '星宇 JX821', date: '2/17 (三)', dep: '12:30 關西 T1', arr: '14:40 桃園 T1', note: '10:00 前抵達關西機場' },
          },
          hotels: [
            {
              id: 'osaka-hotel-1', nameZh: '難波東方飯店', nameJp: 'なんばオリエンタルホテル',
              addressJp: '〒542-0074 大阪府大阪市中央区千日前2-8-17', phone: '+81-6-6647-8111',
              dates: '2/15～2/17（2晚）', note: '千日前商店街正中心，走路到黑門市場 5 分鐘',
              mapsUrl: 'https://www.google.com/maps/search/?api=1&query=なんばオリエンタルホテル',
            },
          ],
          groups: [],
          contacts: [
            { id: 'osaka-c1', name: '日本救護車／火警', role: '緊急', phone: '119', note: '報警 110｜救護車 119' },
          ],
        },
      },
    },
    effects: {
      effectRain: 'none',
      broadcast: null,
    },
  };
}

// ==================== 全域狀態 ====================
function getOrCreateClientId() {
  let id = localStorage.getItem(STORAGE_KEYS.clientId);
  if (!id) {
    id = `cid-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(STORAGE_KEYS.clientId, id);
  }
  return id;
}

const state = {
  clientId: getOrCreateClientId(),
  mode: 'local', // 'local' | 'firebase'
  selectedAuthRole: 'member',
  user: null, // { name, role: 'member' | 'leader' | 'owner' }
  view: 'lobby', // 'lobby' | 'trip'
  pendingTripIdFromUrl: new URLSearchParams(window.location.search).get('trip') || null,

  // 所有旅程列表與全域彩蛋狀態
  trips: [],
  effects: { effectRain: 'none', broadcast: null },
  currentRainRendered: 'none',

  // 當前開啟的單趟旅程資料
  activeTripId: null,
  activeTab: 'itinerary',
  activeDayId: null,
  groupFilter: '全部',
  noteFilter: '全部',
  tripData: createEmptyTripPayload(),

  // 本機模式資料庫快取
  localDb: null,

  // 小組編輯暫存
  editingGroupMembers: [],

  // 地圖實例
  map: null,
  mapMarkersLayer: null,
  mapRouteLayer: null,
  mapMarkerLookup: new Map(),
};

let fb = null; // Firebase SDK refs
let globalUnsubs = [];
let tripUnsubs = [];

// ==================== 權限核心判斷（嚴格對應三層設計） ====================
function getActiveTrip() {
  return state.trips.find((t) => t.id === state.activeTripId) || null;
}

function isTripLocked() {
  return Boolean(getActiveTrip()?.locked);
}

const can = {
  // 第二層（Leader）以上：建立／編輯／複製旅程、複製分享連結、鎖定旅程
  manageTrips: () => state.user?.role === 'leader' || state.user?.role === 'owner',
  // 第三層（Owner）限定：刪除整趟旅程 (A6)、備份還原 (F3)、G1/G2/G3
  deleteTrip: () => state.user?.role === 'owner',
  ownerTools: () => state.user?.role === 'owner',

  // 行程／天數／分組／航班／飯店／聯絡人編修（Leader & Owner，且旅程未鎖定）
  editTripContent: () =>
    (state.user?.role === 'leader' || state.user?.role === 'owner') && !isTripLocked(),

  // 鎖定／解鎖開關（F2：Leader & Owner 隨時可切換）
  toggleTripLock: () => state.user?.role === 'leader' || state.user?.role === 'owner',

  // 筆記：全員在未鎖定時皆可新增一般筆記 (D2)
  createNote: () => Boolean(state.user) && !isTripLocked(),
  // 筆記置頂 (D4) 與管理他人筆記 (D5)：Leader & Owner（未鎖定）
  pinNote: () => (state.user?.role === 'leader' || state.user?.role === 'owner') && !isTripLocked(),
  editNote: (note) => {
    if (!state.user || isTripLocked()) return false;
    if (state.user.role === 'leader' || state.user.role === 'owner') return true;
    // 第一層 (member) 僅能編輯／刪除自己發且未被置頂的筆記 (D3)
    return !note.pinned && note.authorId === state.clientId;
  },
  // 筆記御批紅印章 (G3)：僅 Owner
  stampNote: () => state.user?.role === 'owner',
};

// ==================== 工具函式 ====================
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function generateId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function getGoogleMapsUrl(title, customUrl) {
  const trimmed = (customUrl || '').trim();
  if (trimmed) {
    const upgraded = trimmed.replace(/^http:\/\//i, 'https://');
    if (/^https:\/\//i.test(upgraded)) return upgraded;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(title || '')}`;
}

function formatTimeAgo(ts) {
  if (!ts) return '剛剛';
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return '剛剛';
  return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function sortDays(days) {
  return [...days].sort((a, b) => (Number(a.dayNumber) || 0) - (Number(b.dayNumber) || 0));
}

function sortItinerary(items) {
  return [...items].sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
}

function sortTrips(trips) {
  const order = { ongoing: 0, upcoming: 1, planning: 2, archived: 3 };
  return [...trips].sort((a, b) => {
    const oa = order[a.status] ?? 2;
    const ob = order[b.status] ?? 2;
    if (oa !== ob) return oa - ob;
    return (b.updatedAt || 0) - (a.updatedAt || 0);
  });
}

function getGroupTextStyle(groupName) {
  if (!groupName || groupName === '全員') return 'text-subink';
  const found = (state.tripData.info.groups || []).find((g) => g.name === groupName);
  const colorKey = found?.color || 'indigo';
  return (GROUP_COLOR_META[colorKey] || GROUP_COLOR_META.indigo).text;
}

function getGroupDotClass(colorKey) {
  return (GROUP_COLOR_META[colorKey] || GROUP_COLOR_META.matcha).dot;
}

function getCountryMeta(code) {
  return COUNTRY_META[code] || COUNTRY_META.JP;
}

function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const bg = type === 'error' ? 'bg-red-600' : 'bg-ink';
  const el = document.createElement('div');
  el.className = `toast-item px-4 py-2.5 rounded-full shadow-md text-xs font-bold text-white text-center ${bg}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 2200);
}

function buildTripShareUrl(tripId) {
  const url = new URL(window.location.href);
  url.searchParams.set('trip', tripId);
  url.hash = '';
  return url.toString();
}

async function copyTextToClipboard(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg || '已複製連結');
  } catch (_) {
    window.prompt('請複製以下連結分享到 LINE 群組：', text);
  }
}

function updateUrlTripParam(tripId) {
  try {
    const url = new URL(window.location.href);
    if (tripId) url.searchParams.set('trip', tripId);
    else url.searchParams.delete('trip');
    window.history.replaceState({}, '', url.toString());
  } catch (_) {}
}

// ==================== 本機 LocalStorage 資料層 ====================
function loadLocalDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.localDb);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.trips) && parsed.tripData) {
        if (!parsed.effects) parsed.effects = { effectRain: 'none', broadcast: null };
        return parsed;
      }
    }
  } catch (_) {}
  const sample = createSampleDatabase();
  localStorage.setItem(STORAGE_KEYS.localDb, JSON.stringify(sample));
  return sample;
}

function saveLocalDb() {
  if (!state.localDb) return;
  localStorage.setItem(STORAGE_KEYS.localDb, JSON.stringify(state.localDb));
}

function syncStateFromLocalDb() {
  state.trips = sortTrips(state.localDb.trips || []);
  state.effects = state.localDb.effects || { effectRain: 'none', broadcast: null };
  applyGlobalEffects();

  if (state.activeTripId) {
    const exists = state.trips.some((t) => t.id === state.activeTripId);
    if (!exists) {
      exitToLobby();
      return;
    }
    state.tripData = state.localDb.tripData[state.activeTripId] || createEmptyTripPayload();
    ensureActiveDay();
    renderTripView();
  }
  renderLobby();
}

// ==================== Firebase 初始化與監聽 ====================
async function initFirebaseSdk() {
  if (fb) return fb;
  const [appMod, authMod, fsMod] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js'),
    import('https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js'),
  ]);
  const app = appMod.initializeApp(firebaseConfig);
  fb = {
    auth: authMod.getAuth(app),
    signInWithEmailAndPassword: authMod.signInWithEmailAndPassword,
    signOut: authMod.signOut,
    onAuthStateChanged: authMod.onAuthStateChanged,
    db: fsMod.getFirestore(app),
    collection: fsMod.collection,
    doc: fsMod.doc,
    setDoc: fsMod.setDoc,
    deleteDoc: fsMod.deleteDoc,
    onSnapshot: fsMod.onSnapshot,
    getDoc: fsMod.getDoc,
    getDocs: fsMod.getDocs,
  };
  return fb;
}

function resolveRoleFromEmail(email) {
  const lower = (email || '').toLowerCase();
  if (lower === (APP_CONFIG.roleEmails.owner || '').toLowerCase()) return 'owner';
  if (lower === (APP_CONFIG.roleEmails.leader || '').toLowerCase()) return 'leader';
  return 'member';
}

function updateSyncBadge(mode, text) {
  const dot = document.getElementById('sync-dot');
  const label = document.getElementById('sync-label');
  const lobbyLabel = document.getElementById('lobby-sync-label');
  const resetLobby = document.getElementById('btn-reset-demo-lobby');

  if (dot) {
    dot.className =
      mode === 'firebase'
        ? 'w-2 h-2 rounded-full bg-emerald-500 shrink-0'
        : 'w-2 h-2 rounded-full bg-amber-500 shrink-0';
    dot.title = text;
  }
  if (label) label.textContent = text;
  if (lobbyLabel) lobbyLabel.textContent = text;
  if (resetLobby) resetLobby.classList.toggle('hidden', mode === 'firebase');
}

function clearGlobalListeners() {
  globalUnsubs.forEach((u) => {
    try { u(); } catch (_) {}
  });
  globalUnsubs = [];
}

function clearTripListeners() {
  tripUnsubs.forEach((u) => {
    try { u(); } catch (_) {}
  });
  tripUnsubs = [];
}

async function seedFirestoreIfEmpty() {
  // 僅允許領隊或管理員在資料庫全空時寫入範例旅程
  if (!can.manageTrips()) return;
  const tripsSnap = await fb.getDocs(fb.collection(fb.db, 'trips'));
  if (!tripsSnap.empty) return;

  const sample = createSampleDatabase();
  for (const trip of sample.trips) {
    await fb.setDoc(fb.doc(fb.db, 'trips', trip.id), trip);
    const payload = sample.tripData[trip.id];
    const tasks = [];
    (payload.days || []).forEach((d) => tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', trip.id, 'days', d.id), d)));
    (payload.itinerary || []).forEach((it) => tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', trip.id, 'itinerary', it.id), it)));
    (payload.notes || []).forEach((n) => tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', trip.id, 'notes', n.id), n)));
    tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', trip.id, 'info', 'flights'), payload.info.flights));
    tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', trip.id, 'info', 'hotels'), { items: payload.info.hotels }));
    tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', trip.id, 'info', 'groups'), { items: payload.info.groups }));
    tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', trip.id, 'info', 'contacts'), { items: payload.info.contacts }));
    await Promise.all(tasks);
  }
}

async function startDataSync() {
  clearGlobalListeners();
  clearTripListeners();

  if (state.mode === 'local') {
    state.localDb = loadLocalDb();
    updateSyncBadge('local', '本機預覽模式（測試用三層密碼已啟用）');
    syncStateFromLocalDb();
    tryOpenPendingUrlTrip();
    return;
  }

  updateSyncBadge('firebase', '連線雲端資料庫...');
  try {
    await seedFirestoreIfEmpty();

    const unsubTrips = fb.onSnapshot(
      fb.collection(fb.db, 'trips'),
      (snap) => {
        state.trips = sortTrips(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        renderLobby();
        if (state.pendingTripIdFromUrl) {
          tryOpenPendingUrlTrip();
        } else if (state.view === 'trip' && state.activeTripId) {
          if (!state.trips.some((t) => t.id === state.activeTripId)) {
            exitToLobby();
          } else {
            updateTripHeaderAndLockUI();
            renderTripView();
          }
        }
      },
      (err) => {
        console.error('讀取 trips 失敗：', err);
        showToast('讀取旅程失敗，請確認 Firestore 安全規則已更新', 'error');
      }
    );

    const unsubEffects = fb.onSnapshot(
      fb.doc(fb.db, 'app_global', 'effects'),
      (snap) => {
        state.effects = snap.exists() ? snap.data() : { effectRain: 'none', broadcast: null };
        applyGlobalEffects();
      },
      () => {}
    );

    globalUnsubs.push(unsubTrips, unsubEffects);
    updateSyncBadge('firebase', `雲端即時同步中 · ${ROLE_META[state.user.role].label}`);
  } catch (err) {
    console.error('Firestore 啟動失敗：', err);
    showToast('雲端同步異常，請檢查 Firebase 設定與規則', 'error');
  }
}

function subscribeActiveTrip(tripId) {
  clearTripListeners();

  if (state.mode === 'local') {
    state.tripData = state.localDb.tripData[tripId] || createEmptyTripPayload();
    if (!state.localDb.tripData[tripId]) {
      state.localDb.tripData[tripId] = state.tripData;
      saveLocalDb();
    }
    ensureActiveDay();
    renderTripView();
    return;
  }

  state.tripData = createEmptyTripPayload();
  const basePath = ['trips', tripId];

  const uDays = fb.onSnapshot(fb.collection(fb.db, ...basePath, 'days'), (snap) => {
    state.tripData.days = sortDays(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    ensureActiveDay();
    renderItinerary();
    renderMapTab();
  });

  const uItin = fb.onSnapshot(fb.collection(fb.db, ...basePath, 'itinerary'), (snap) => {
    state.tripData.itinerary = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderItinerary();
    renderMapTab();
  });

  const uNotes = fb.onSnapshot(fb.collection(fb.db, ...basePath, 'notes'), (snap) => {
    state.tripData.notes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderNotes();
  });

  const uInfo = fb.onSnapshot(fb.collection(fb.db, ...basePath, 'info'), (snap) => {
    snap.docs.forEach((d) => {
      if (d.id === 'flights') state.tripData.info.flights = d.data();
      if (d.id === 'hotels') state.tripData.info.hotels = d.data().items || [];
      if (d.id === 'groups') state.tripData.info.groups = d.data().items || [];
      if (d.id === 'contacts') state.tripData.info.contacts = d.data().items || [];
    });
    renderItinerary();
    renderInfo();
  });

  tripUnsubs.push(uDays, uItin, uNotes, uInfo);
}

// ==================== 統一資料寫入層 (CRUD) ====================
const store = {
  // --- A. 旅程層操作 ---
  async saveTrip(tripObj, isNew = false) {
    if (state.mode === 'firebase') {
      await fb.setDoc(fb.doc(fb.db, 'trips', tripObj.id), tripObj);
      if (isNew) {
        const init = createEmptyTripPayload();
        await Promise.all([
          fb.setDoc(fb.doc(fb.db, 'trips', tripObj.id, 'days', 'day-1'), init.days[0]),
          fb.setDoc(fb.doc(fb.db, 'trips', tripObj.id, 'info', 'flights'), init.info.flights),
          fb.setDoc(fb.doc(fb.db, 'trips', tripObj.id, 'info', 'hotels'), { items: [] }),
          fb.setDoc(fb.doc(fb.db, 'trips', tripObj.id, 'info', 'groups'), { items: [] }),
          fb.setDoc(fb.doc(fb.db, 'trips', tripObj.id, 'info', 'contacts'), { items: [] }),
        ]);
      }
    } else {
      const idx = state.localDb.trips.findIndex((t) => t.id === tripObj.id);
      if (idx >= 0) state.localDb.trips[idx] = tripObj;
      else state.localDb.trips.push(tripObj);
      if (isNew && !state.localDb.tripData[tripObj.id]) {
        state.localDb.tripData[tripObj.id] = createEmptyTripPayload();
      }
      saveLocalDb();
      syncStateFromLocalDb();
    }
  },

  async duplicateTrip(sourceTrip) {
    const newId = generateId('trip');
    const now = Date.now();
    const newTrip = {
      ...sourceTrip,
      id: newId,
      title: `${sourceTrip.title}（複製）`,
      status: 'planning',
      locked: false,
      createdAt: now,
      updatedAt: now,
    };

    if (state.mode === 'firebase') {
      const srcId = sourceTrip.id;
      const [daysSnap, itinSnap, notesSnap, infoSnap] = await Promise.all([
        fb.getDocs(fb.collection(fb.db, 'trips', srcId, 'days')),
        fb.getDocs(fb.collection(fb.db, 'trips', srcId, 'itinerary')),
        fb.getDocs(fb.collection(fb.db, 'trips', srcId, 'notes')),
        fb.getDocs(fb.collection(fb.db, 'trips', srcId, 'info')),
      ]);
      await fb.setDoc(fb.doc(fb.db, 'trips', newId), newTrip);
      const tasks = [];
      daysSnap.docs.forEach((d) => tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', newId, 'days', d.id), d.data())));
      itinSnap.docs.forEach((d) => tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', newId, 'itinerary', d.id), d.data())));
      notesSnap.docs.forEach((d) => tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', newId, 'notes', d.id), { ...d.data(), stamp: '' })));
      infoSnap.docs.forEach((d) => tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', newId, 'info', d.id), d.data())));
      await Promise.all(tasks);
    } else {
      const srcPayload = state.localDb.tripData[sourceTrip.id] || createEmptyTripPayload();
      state.localDb.trips.push(newTrip);
      state.localDb.tripData[newId] = JSON.parse(JSON.stringify(srcPayload));
      saveLocalDb();
      syncStateFromLocalDb();
    }
    return newTrip;
  },

  async deleteTrip(tripId) {
    if (state.mode === 'firebase') {
      const subs = ['days', 'itinerary', 'notes', 'info'];
      for (const colName of subs) {
        const snap = await fb.getDocs(fb.collection(fb.db, 'trips', tripId, colName));
        await Promise.all(snap.docs.map((d) => fb.deleteDoc(fb.doc(fb.db, 'trips', tripId, colName, d.id))));
      }
      await fb.deleteDoc(fb.doc(fb.db, 'trips', tripId));
    } else {
      state.localDb.trips = state.localDb.trips.filter((t) => t.id !== tripId);
      delete state.localDb.tripData[tripId];
      saveLocalDb();
      syncStateFromLocalDb();
    }
  },

  async setTripLocked(tripId, locked) {
    const trip = state.trips.find((t) => t.id === tripId);
    if (!trip) return;
    const updated = { ...trip, locked: Boolean(locked), updatedAt: Date.now() };
    await this.saveTrip(updated, false);
  },

  // --- B/D/E. 單趟旅程資料操作 ---
  async saveDay(dayObj) {
    const tid = state.activeTripId;
    if (!tid) return;
    if (state.mode === 'firebase') {
      await fb.setDoc(fb.doc(fb.db, 'trips', tid, 'days', dayObj.id), dayObj);
    } else {
      const list = state.localDb.tripData[tid].days;
      const idx = list.findIndex((d) => d.id === dayObj.id);
      if (idx >= 0) list[idx] = dayObj;
      else list.push(dayObj);
      state.localDb.tripData[tid].days = sortDays(list);
      saveLocalDb();
      syncStateFromLocalDb();
    }
  },

  async deleteDay(dayId) {
    const tid = state.activeTripId;
    if (!tid) return;
    const toRemove = state.tripData.itinerary.filter((it) => it.dayId === dayId);
    if (state.mode === 'firebase') {
      await Promise.all([
        fb.deleteDoc(fb.doc(fb.db, 'trips', tid, 'days', dayId)),
        ...toRemove.map((it) => fb.deleteDoc(fb.doc(fb.db, 'trips', tid, 'itinerary', it.id))),
      ]);
    } else {
      const td = state.localDb.tripData[tid];
      td.days = td.days.filter((d) => d.id !== dayId);
      td.itinerary = td.itinerary.filter((it) => it.dayId !== dayId);
      saveLocalDb();
      syncStateFromLocalDb();
    }
  },

  async saveItineraryItem(itemObj) {
    const tid = state.activeTripId;
    if (!tid) return;
    if (state.mode === 'firebase') {
      await fb.setDoc(fb.doc(fb.db, 'trips', tid, 'itinerary', itemObj.id), itemObj);
    } else {
      const list = state.localDb.tripData[tid].itinerary;
      const idx = list.findIndex((i) => i.id === itemObj.id);
      if (idx >= 0) list[idx] = itemObj;
      else list.push(itemObj);
      saveLocalDb();
      syncStateFromLocalDb();
    }
  },

  async deleteItineraryItem(itemId) {
    const tid = state.activeTripId;
    if (!tid) return;
    if (state.mode === 'firebase') {
      await fb.deleteDoc(fb.doc(fb.db, 'trips', tid, 'itinerary', itemId));
    } else {
      state.localDb.tripData[tid].itinerary = state.localDb.tripData[tid].itinerary.filter((i) => i.id !== itemId);
      saveLocalDb();
      syncStateFromLocalDb();
    }
  },

  async saveNote(noteObj) {
    const tid = state.activeTripId;
    if (!tid) return;
    if (state.mode === 'firebase') {
      await fb.setDoc(fb.doc(fb.db, 'trips', tid, 'notes', noteObj.id), noteObj);
    } else {
      const list = state.localDb.tripData[tid].notes;
      const idx = list.findIndex((n) => n.id === noteObj.id);
      if (idx >= 0) list[idx] = noteObj;
      else list.push(noteObj);
      saveLocalDb();
      syncStateFromLocalDb();
    }
  },

  async deleteNote(noteId) {
    const tid = state.activeTripId;
    if (!tid) return;
    if (state.mode === 'firebase') {
      await fb.deleteDoc(fb.doc(fb.db, 'trips', tid, 'notes', noteId));
    } else {
      state.localDb.tripData[tid].notes = state.localDb.tripData[tid].notes.filter((n) => n.id !== noteId);
      saveLocalDb();
      syncStateFromLocalDb();
    }
  },

  async saveInfoSection(sectionKey, dataObj) {
    const tid = state.activeTripId;
    if (!tid) return;
    if (state.mode === 'firebase') {
      const payload = sectionKey === 'flights' ? dataObj : { items: dataObj };
      await fb.setDoc(fb.doc(fb.db, 'trips', tid, 'info', sectionKey), payload);
    } else {
      state.localDb.tripData[tid].info[sectionKey] = dataObj;
      saveLocalDb();
      syncStateFromLocalDb();
    }
  },

  // --- G1 & G2. 全域特效與即時廣播（僅 Owner） ---
  async saveEffects(partialEffects) {
    const next = { ...state.effects, ...partialEffects };
    if (state.mode === 'firebase') {
      await fb.setDoc(fb.doc(fb.db, 'app_global', 'effects'), next);
    } else {
      state.localDb.effects = next;
      saveLocalDb();
      syncStateFromLocalDb();
    }
  },

  // --- F3. 備份匯出／還原（僅 Owner） ---
  async exportBackup(singleTripId = null) {
    let payload;
    if (state.mode === 'firebase') {
      const targetTrips = singleTripId ? state.trips.filter((t) => t.id === singleTripId) : state.trips;
      const tripData = {};
      for (const t of targetTrips) {
        const [dSnap, iSnap, nSnap, infoSnap] = await Promise.all([
          fb.getDocs(fb.collection(fb.db, 'trips', t.id, 'days')),
          fb.getDocs(fb.collection(fb.db, 'trips', t.id, 'itinerary')),
          fb.getDocs(fb.collection(fb.db, 'trips', t.id, 'notes')),
          fb.getDocs(fb.collection(fb.db, 'trips', t.id, 'info')),
        ]);
        const info = { flights: { outbound: {}, returnFlight: {} }, hotels: [], groups: [], contacts: [] };
        infoSnap.docs.forEach((docSnap) => {
          if (docSnap.id === 'flights') info.flights = docSnap.data();
          if (docSnap.id === 'hotels') info.hotels = docSnap.data().items || [];
          if (docSnap.id === 'groups') info.groups = docSnap.data().items || [];
          if (docSnap.id === 'contacts') info.contacts = docSnap.data().items || [];
        });
        tripData[t.id] = {
          days: dSnap.docs.map((x) => ({ id: x.id, ...x.data() })),
          itinerary: iSnap.docs.map((x) => ({ id: x.id, ...x.data() })),
          notes: nSnap.docs.map((x) => ({ id: x.id, ...x.data() })),
          info,
        };
      }
      payload = { version: 2, exportedAt: Date.now(), trips: targetTrips, tripData };
    } else {
      const targetTrips = singleTripId ? state.localDb.trips.filter((t) => t.id === singleTripId) : state.localDb.trips;
      const tripData = {};
      targetTrips.forEach((t) => {
        tripData[t.id] = state.localDb.tripData[t.id] || createEmptyTripPayload();
      });
      payload = { version: 2, exportedAt: Date.now(), trips: targetTrips, tripData };
    }

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 10);
    a.download = singleTripId ? `mytrip-${singleTripId}-${stamp}.json` : `mytrip-all-backup-${stamp}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  },

  async importBackup(jsonObj) {
    if (!jsonObj || !Array.isArray(jsonObj.trips) || !jsonObj.tripData) {
      throw new Error('備份檔案格式不正確');
    }
    if (state.mode === 'firebase') {
      for (const trip of jsonObj.trips) {
        const td = jsonObj.tripData[trip.id] || createEmptyTripPayload();
        await fb.setDoc(fb.doc(fb.db, 'trips', trip.id), trip);
        const tasks = [];
        (td.days || []).forEach((d) => tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', trip.id, 'days', d.id), d)));
        (td.itinerary || []).forEach((it) => tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', trip.id, 'itinerary', it.id), it)));
        (td.notes || []).forEach((n) => tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', trip.id, 'notes', n.id), n)));
        const info = td.info || createEmptyTripPayload().info;
        tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', trip.id, 'info', 'flights'), info.flights || {}));
        tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', trip.id, 'info', 'hotels'), { items: info.hotels || [] }));
        tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', trip.id, 'info', 'groups'), { items: info.groups || [] }));
        tasks.push(fb.setDoc(fb.doc(fb.db, 'trips', trip.id, 'info', 'contacts'), { items: info.contacts || [] }));
        await Promise.all(tasks);
      }
    } else {
      jsonObj.trips.forEach((trip) => {
        const idx = state.localDb.trips.findIndex((t) => t.id === trip.id);
        if (idx >= 0) state.localDb.trips[idx] = trip;
        else state.localDb.trips.push(trip);
        state.localDb.tripData[trip.id] = jsonObj.tripData[trip.id] || createEmptyTripPayload();
      });
      saveLocalDb();
      syncStateFromLocalDb();
    }
  },
};

// ==================== G1 廣播與 G2 全站特效雨執行 ====================
function applyGlobalEffects() {
  // 1. G2 全站特效雨
  const rainMode = state.effects?.effectRain || 'none';
  renderRainEffect(rainMode);
  updateOwnerConsoleRainUI(rainMode);

  // 2. G1 全員即時廣播
  const bc = state.effects?.broadcast;
  if (bc && bc.id && bc.message) {
    const lastSeen = localStorage.getItem(STORAGE_KEYS.lastBroadcastId);
    const isFresh = Date.now() - (bc.sentAt || 0) < 10 * 60 * 1000;
    if (bc.id !== lastSeen && isFresh) {
      localStorage.setItem(STORAGE_KEYS.lastBroadcastId, bc.id);
      showBroadcastPopup(bc);
    }
  }
}

function renderRainEffect(mode) {
  if (state.currentRainRendered === mode) return;
  state.currentRainRendered = mode;

  const layer = document.getElementById('effect-rain-layer');
  if (!layer) return;

  if (!mode || mode === 'none') {
    layer.innerHTML = '';
    layer.classList.add('hidden');
    return;
  }

  const symbols = {
    sakura: ['🌸', '🌸', '💮'],
    money: ['💴', '💰', '💴'],
    confetti: ['🎉', '✨', '🎊', '🎈'],
  }[mode] || ['🌸'];

  const count = 18;
  let html = '';
  for (let i = 0; i < count; i++) {
    const left = Math.round((i / count) * 100 + (Math.random() * 5 - 2.5));
    const size = 16 + Math.round(Math.random() * 12);
    const duration = (5.5 + Math.random() * 5).toFixed(1);
    const delay = (Math.random() * -8).toFixed(1);
    const drift = `${Math.round(Math.random() * 60 - 30)}px`;
    const sym = symbols[i % symbols.length];
    html += `<span class="rain-particle" style="left:${left}%; font-size:${size}px; animation-duration:${duration}s; animation-delay:${delay}s; --drift:${drift};">${sym}</span>`;
  }

  layer.innerHTML = html;
  layer.classList.remove('hidden');
}

function updateOwnerConsoleRainUI(mode) {
  const label = document.getElementById('current-rain-label');
  if (label) label.textContent = `目前：${RAIN_LABELS[mode] || '關閉'}`;
  document.querySelectorAll('#rain-effect-btns .rain-opt-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.rain === mode);
  });
}

function showBroadcastPopup(bc) {
  const card = document.getElementById('broadcast-card');
  const iconEl = document.getElementById('broadcast-icon');
  const badgeEl = document.getElementById('broadcast-badge');
  const textEl = document.getElementById('broadcast-text');
  const metaEl = document.getElementById('broadcast-meta');

  const styles = {
    normal: { icon: '📢', badge: '團長即時廣播' },
    fun: { icon: '🎉', badge: '老闆突襲廣播' },
    alert: { icon: '🚨', badge: '緊急集合廣播' },
  };
  const cfg = styles[bc.style] || styles.normal;

  iconEl.textContent = cfg.icon;
  badgeEl.textContent = cfg.badge;
  textEl.textContent = bc.message;
  metaEl.textContent = `來自 ${bc.sentBy || '管理員'} · ${formatTimeAgo(bc.sentAt)}`;

  card.classList.remove('broadcast-shake');
  if (bc.style === 'alert') {
    void card.offsetWidth;
    card.classList.add('broadcast-shake');
    if (navigator.vibrate) {
      try { navigator.vibrate([200, 100, 200]); } catch (_) {}
    }
  }

  openModal('modal-broadcast');
}

// ==================== 登入驗證（方案 A：Firebase Auth / 本機三層測試） ====================
function loadSavedProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.userProfile);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function saveUserProfile(profile) {
  localStorage.setItem(STORAGE_KEYS.userProfile, JSON.stringify(profile));
}

function showAuthScreen() {
  document.getElementById('auth-screen').classList.remove('hidden');
  document.getElementById('app-shell').classList.add('hidden');
  const hint = document.getElementById('auth-hint');
  if (hint) {
    hint.textContent = isFirebaseConfigured()
      ? '登入一次手機會自動記住，下次點開直接看行程'
      : '本機預覽密碼：旅伴 2026 ／ 領隊 leader2026 ／ 管理員 owner2026';
  }
  refreshIcons();
}

async function initAuth() {
  document.title = APP_CONFIG.appName;
  document.getElementById('auth-app-name').textContent = APP_CONFIG.appName;
  document.getElementById('auth-app-subtitle').textContent = APP_CONFIG.appSubtitle;

  // 角色選擇切換
  document.querySelectorAll('#auth-role-tabs .role-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedAuthRole = btn.dataset.role;
      document.querySelectorAll('#auth-role-tabs .role-pill').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  // 快速選稱呼
  document.querySelectorAll('.quick-name-btn').forEach((btn) => {
    if (btn.closest('#quick-name-chips')) {
      btn.addEventListener('click', () => {
        const input = document.getElementById('auth-name');
        input.value = btn.dataset.name;
        input.focus();
      });
    }
  });

  // 檢查啟動模式
  if (isFirebaseConfigured()) {
    state.mode = 'firebase';
    try {
      await initFirebaseSdk();
      fb.onAuthStateChanged(fb.auth, (firebaseUser) => {
        if (firebaseUser) {
          const role = resolveRoleFromEmail(firebaseUser.email);
          const saved = loadSavedProfile();
          const name = saved?.name || ROLE_META[role].label;
          const profile = { name, role };
          saveUserProfile(profile);
          enterApp(profile);
        } else {
          state.user = null;
          clearGlobalListeners();
          clearTripListeners();
          showAuthScreen();
        }
      });
    } catch (err) {
      console.error('Firebase 初始化失敗，暫切本機模式：', err);
      state.mode = 'local';
      bootLocalAuth();
    }
  } else {
    state.mode = 'local';
    bootLocalAuth();
  }

  // 登入表單送出
  document.getElementById('auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const role = state.selectedAuthRole || 'member';
    const pass = document.getElementById('auth-passcode').value.trim();
    const name = document.getElementById('auth-name').value.trim();
    const errEl = document.getElementById('auth-error');
    const submitBtn = document.getElementById('btn-auth-submit');

    if (!name) {
      errEl.textContent = '請輸入您的稱呼';
      errEl.classList.remove('hidden');
      return;
    }

    errEl.classList.add('hidden');

    if (state.mode === 'firebase') {
      const email = APP_CONFIG.roleEmails[role];
      submitBtn.disabled = true;
      submitBtn.textContent = '驗證中...';
      try {
        // 先儲存稱呼，onAuthStateChanged 觸發時就會帶入
        saveUserProfile({ name, role });
        await fb.signInWithEmailAndPassword(fb.auth, email, pass);
        showToast(`歡迎，${name}`);
      } catch (err) {
        console.error('Firebase 登入失敗：', err);
        errEl.textContent = '密碼錯誤或尚未於 Firebase 後台建立該角色帳號';
        errEl.classList.remove('hidden');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = '進入旅冊';
      }
    } else {
      const expected = APP_CONFIG.localPreviewPasscodes[role];
      if (pass !== expected) {
        errEl.textContent = `本機預覽密碼不正確（${ROLE_META[role].label}密碼為 ${expected}）`;
        errEl.classList.remove('hidden');
        return;
      }
      const profile = { name, role };
      saveUserProfile(profile);
      enterApp(profile);
      showToast(`歡迎，${name}（${ROLE_META[role].label}）`);
    }
  });
}

function bootLocalAuth() {
  const saved = loadSavedProfile();
  if (saved && saved.name && saved.role && ROLE_META[saved.role]) {
    enterApp(saved);
  } else {
    showAuthScreen();
  }
}

function enterApp(userObj) {
  state.user = userObj;
  document.getElementById('current-user-name').textContent = userObj.name;
  document.getElementById('btn-owner-console').classList.toggle('hidden', !can.ownerTools());
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');

  showLobbyView(false);
  startDataSync();
  refreshIcons();
}

// ==================== 視圖切換（大廳 <-> 單趟旅程） ====================
function tryOpenPendingUrlTrip() {
  if (!state.pendingTripIdFromUrl) return;
  const target = state.trips.find((t) => t.id === state.pendingTripIdFromUrl);
  if (target) {
    const tid = state.pendingTripIdFromUrl;
    state.pendingTripIdFromUrl = null;
    enterTrip(tid);
  }
}

function showLobbyView(pushUrl = true) {
  state.view = 'lobby';
  state.activeTripId = null;
  clearTripListeners();
  if (pushUrl) updateUrlTripParam(null);

  document.getElementById('lobby-view').classList.remove('hidden');
  document.getElementById('trip-view').classList.add('hidden');
  document.getElementById('bottom-nav').classList.add('hidden');
  document.getElementById('btn-back-lobby').classList.add('hidden');
  document.getElementById('header-title').textContent = APP_CONFIG.appName;
  document.title = APP_CONFIG.appName;

  updateFab();
  renderLobby();
  window.scrollTo({ top: 0, behavior: 'instant' });
  refreshIcons();
}

function exitToLobby() {
  showLobbyView(true);
}

function enterTrip(tripId) {
  const trip = state.trips.find((t) => t.id === tripId);
  if (!trip) return;

  state.view = 'trip';
  state.activeTripId = tripId;
  state.activeTab = 'itinerary';
  state.activeDayId = null;
  state.groupFilter = '全部';
  state.noteFilter = '全部';
  updateUrlTripParam(tripId);

  document.getElementById('lobby-view').classList.add('hidden');
  document.getElementById('trip-view').classList.remove('hidden');
  document.getElementById('bottom-nav').classList.remove('hidden');
  document.getElementById('btn-back-lobby').classList.remove('hidden');

  updateTripHeaderAndLockUI();
  switchTab('itinerary');
  subscribeActiveTrip(tripId);
}

function updateTripHeaderAndLockUI() {
  const trip = getActiveTrip();
  if (!trip) return;
  const meta = getCountryMeta(trip.country);
  document.getElementById('header-title').textContent = `${meta.flag} ${trip.title}`;
  document.title = `${trip.title}｜${APP_CONFIG.appName}`;

  const locked = Boolean(trip.locked);
  const banner = document.getElementById('trip-locked-banner');
  const unlockBtn = document.getElementById('btn-quick-unlock');
  banner.classList.toggle('hidden', !locked);
  unlockBtn.classList.toggle('hidden', !(locked && can.toggleTripLock()));
}

function updateFab() {
  const fab = document.getElementById('fab-add');
  const fabLabel = document.getElementById('fab-label');
  if (!fab || !fabLabel) return;

  if (state.view === 'lobby') {
    const show = can.manageTrips();
    fab.classList.toggle('hidden', !show);
    fab.style.bottom = '24px';
    fabLabel.textContent = '建立新旅程';
    return;
  }

  fab.style.bottom = '78px';
  if (state.activeTab === 'itinerary' && can.editTripContent()) {
    fab.classList.remove('hidden');
    fabLabel.textContent = '新增行程';
  } else if (state.activeTab === 'notes' && can.createNote()) {
    fab.classList.remove('hidden');
    fabLabel.textContent = '新增筆記';
  } else {
    fab.classList.add('hidden');
  }
}

function switchTab(tabName) {
  state.activeTab = tabName;

  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('hidden', panel.id !== `tab-${tabName}`);
  });
  document.querySelectorAll('.nav-tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });

  updateFab();
  if (tabName === 'map') initOrRefreshMap();
  window.scrollTo({ top: 0, behavior: 'instant' });
  refreshIcons();
}

// ==================== 渲染 VIEW A：旅程大廳 ====================
function renderLobby() {
  const listEl = document.getElementById('trips-list');
  const countEl = document.getElementById('lobby-trip-count');
  const subEl = document.getElementById('lobby-role-subtitle');
  if (!listEl) return;

  if (countEl) countEl.textContent = `${state.trips.length} 趟旅程`;
  if (subEl && state.user) subEl.textContent = `目前身分：${ROLE_META[state.user.role].badge}`;

  if (state.trips.length === 0) {
    listEl.innerHTML = `
      <div class="bg-white rounded-2xl border border-line p-8 text-center text-sm text-subink">
        目前尚無旅程${can.manageTrips() ? '，點右下角「+ 建立新旅程」開始規劃！' : ''}
      </div>
    `;
    refreshIcons();
    return;
  }

  const allowManage = can.manageTrips();

  listEl.innerHTML = state.trips
    .map((trip) => {
      const country = getCountryMeta(trip.country);
      const st = STATUS_META[trip.status] || STATUS_META.planning;
      return `
        <article class="bg-white rounded-2xl border border-line overflow-hidden transition hover:border-stone-300">
          <button type="button" data-open-trip="${escapeHtml(trip.id)}" class="w-full p-4 text-left block">
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="text-xl shrink-0">${country.flag}</span>
                <h3 class="text-base font-bold text-ink truncate">${escapeHtml(trip.title)}</h3>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                ${trip.locked ? '<span class="text-xs" title="已鎖定唯讀">🔒</span>' : ''}
                <span class="px-2 py-0.5 rounded-full text-[0.72rem] font-bold ${st.cls}">${st.label}</span>
              </div>
            </div>
            ${trip.dateRange ? `<p class="text-xs font-semibold text-subink mt-1.5">${escapeHtml(trip.dateRange)}</p>` : ''}
            ${trip.subtitle ? `<p class="text-xs text-muted mt-0.5 truncate">${escapeHtml(trip.subtitle)}</p>` : ''}
          </button>

          ${
            allowManage
              ? `<div class="px-4 py-2 bg-washi/70 border-t border-line flex items-center justify-end gap-4 text-xs font-semibold text-subink">
                  <button type="button" data-share-trip="${escapeHtml(trip.id)}" class="hover:text-indigoJp">分享連結</button>
                  <button type="button" data-dup-trip="${escapeHtml(trip.id)}" class="hover:text-ink">複製範本</button>
                  <button type="button" data-edit-trip="${escapeHtml(trip.id)}" class="hover:text-torii">編輯</button>
                </div>`
              : ''
          }
        </article>
      `;
    })
    .join('');

  listEl.querySelectorAll('[data-open-trip]').forEach((btn) => {
    btn.addEventListener('click', () => enterTrip(btn.dataset.openTrip));
  });

  listEl.querySelectorAll('[data-share-trip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const url = buildTripShareUrl(btn.dataset.shareTrip);
      copyTextToClipboard(url, '已複製專屬直達連結，可直接貼到 LINE 群組！');
    });
  });

  listEl.querySelectorAll('[data-dup-trip]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const target = state.trips.find((t) => t.id === btn.dataset.dupTrip);
      if (!target) return;
      if (confirm(`要複製「${target.title}」作為新旅程範本嗎？`)) {
        await store.duplicateTrip(target);
        showToast('已複製為新旅程範本');
      }
    });
  });

  listEl.querySelectorAll('[data-edit-trip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = state.trips.find((t) => t.id === btn.dataset.editTrip);
      if (target) openTripModal(target);
    });
  });

  refreshIcons();
}

// ==================== 渲染 VIEW B：單趟旅程 ====================
function ensureActiveDay() {
  const days = sortDays(state.tripData.days || []);
  if (days.length === 0) {
    state.activeDayId = null;
    return;
  }
  if (!days.some((d) => d.id === state.activeDayId)) {
    state.activeDayId = days[0].id;
  }
}

function renderTripView() {
  updateTripHeaderAndLockUI();
  updateFab();
  renderItinerary();
  renderMapTab();
  renderNotes();
  renderInfo();
}

function renderDayTabs(containerId, showAddButton = true) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const days = sortDays(state.tripData.days || []);
  let html = days
    .map((day) => {
      const activeClass = day.id === state.activeDayId ? 'active' : '';
      const shortDate = (day.date || '').split(' ')[0];
      return `
        <button type="button" class="day-tab-btn ${activeClass}" data-select-day="${escapeHtml(day.id)}">
          <span>Day ${escapeHtml(day.dayNumber)}</span>
          ${shortDate ? `<span class="day-sub">${escapeHtml(shortDate)}</span>` : ''}
        </button>
      `;
    })
    .join('');

  if (showAddButton && can.editTripContent()) {
    html += `
      <button type="button" class="day-add-btn" data-action="add-day" title="新增天數" aria-label="新增天數">
        <i data-lucide="plus" class="w-4 h-4"></i>
      </button>
    `;
  }

  container.innerHTML = html;

  container.querySelectorAll('[data-select-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeDayId = btn.dataset.selectDay;
      renderItinerary();
      renderMapTab();
    });
  });

  const addBtn = container.querySelector('[data-action="add-day"]');
  if (addBtn) addBtn.addEventListener('click', () => openDayModal(null));
}

function renderGroupFilterBar() {
  const bar = document.getElementById('group-filter-bar');
  const membersBar = document.getElementById('active-group-members-bar');
  const membersText = document.getElementById('active-group-members-text');
  const editActiveBtn = document.getElementById('btn-edit-active-group');
  if (!bar) return;

  const groups = state.tripData.info.groups || [];
  const validNames = new Set(['全部', '全員', ...groups.map((g) => g.name)]);
  if (!validNames.has(state.groupFilter)) state.groupFilter = '全部';

  const tabs = [
    { key: '全部', label: '全部' },
    { key: '全員', label: '全員' },
    ...groups.map((g) => ({ key: g.name, label: g.name })),
  ];

  bar.innerHTML = tabs
    .map(
      (t) => `
        <button type="button" data-group="${escapeHtml(t.key)}" class="seg-tab ${state.groupFilter === t.key ? 'active' : ''}">
          ${escapeHtml(t.label)}
        </button>
      `
    )
    .join('');

  bar.querySelectorAll('[data-group]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.groupFilter = btn.dataset.group;
      renderItinerary();
    });
  });

  const activeGroupObj = groups.find((g) => g.name === state.groupFilter);
  if (membersBar && membersText) {
    if (activeGroupObj) {
      const members = activeGroupObj.members || [];
      const memberStr = members.length > 0 ? members.join('、') : '尚未加入成員';
      const sub = activeGroupObj.subtitle ? `（${activeGroupObj.subtitle}）` : '';
      membersText.innerHTML = `<span class="font-bold text-ink">${escapeHtml(activeGroupObj.name)}${escapeHtml(sub)}・${members.length}人：</span>${escapeHtml(memberStr)}`;
      membersBar.classList.remove('hidden');
      editActiveBtn?.classList.toggle('hidden', !can.editTripContent());
    } else {
      membersBar.classList.add('hidden');
    }
  }
}

function renderItinerary() {
  renderDayTabs('itinerary-day-tabs', true);
  renderGroupFilterBar();

  const editable = can.editTripContent();
  document.getElementById('icon-edit-day')?.classList.toggle('hidden', !editable);

  const days = sortDays(state.tripData.days || []);
  const currentDay = days.find((d) => d.id === state.activeDayId);
  const dateEl = document.getElementById('active-day-date');
  const titleEl = document.getElementById('active-day-title');
  const listEl = document.getElementById('itinerary-list');

  if (!currentDay) {
    titleEl.textContent = editable ? '請點上方 + 新增天數' : '尚無行程天數';
    dateEl.textContent = '';
    listEl.innerHTML = '';
    refreshIcons();
    return;
  }

  titleEl.textContent = currentDay.title || `第 ${currentDay.dayNumber} 天`;
  dateEl.textContent = currentDay.date || '';

  let items = sortItinerary((state.tripData.itinerary || []).filter((it) => it.dayId === currentDay.id));
  if (state.groupFilter !== '全部') {
    items = items.filter((it) => it.group === state.groupFilter);
  }

  if (items.length === 0) {
    listEl.innerHTML = `
      <div class="py-12 text-center text-sm text-subink">
        這一天尚無符合條件的行程${editable ? '，點右下角「+ 新增行程」即可加入' : ''}
      </div>
    `;
    refreshIcons();
    return;
  }

  listEl.innerHTML = items
    .map((item) => {
      const grpStyle = getGroupTextStyle(item.group);
      const mapHref = getGoogleMapsUrl(item.title, item.mapsUrl);

      return `
        <article class="timeline-row">
          <div class="timeline-time">${escapeHtml(item.time || '--:--')}</div>
          <div class="timeline-card">
            <div class="flex items-center justify-between gap-2 mb-1">
              <div class="text-xs font-medium text-subink flex items-center gap-1.5">
                <span>${escapeHtml(item.category || '景點')}</span>
                <span class="text-line">·</span>
                <span class="${grpStyle}">${escapeHtml(item.group || '全員')}</span>
              </div>
              ${
                editable
                  ? `<button type="button" data-edit-item="${escapeHtml(item.id)}" class="text-xs font-medium text-muted hover:text-torii px-1 py-0.5 transition">編輯</button>`
                  : ''
              }
            </div>

            <h3 class="text-base font-bold text-ink leading-snug">${escapeHtml(item.title)}</h3>
            ${item.note ? `<p class="text-sm text-subink mt-1 leading-relaxed whitespace-pre-line">${escapeHtml(item.note)}</p>` : ''}

            <div class="mt-2.5 flex items-center">
              <a
                href="${escapeHtml(mapHref)}"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigoJp/10 text-indigoJp hover:bg-indigoJp hover:text-white text-xs font-bold transition"
              >
                <i data-lucide="navigation" class="w-3.5 h-3.5"></i>
                <span>Google Maps 導航</span>
              </a>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  if (editable) {
    listEl.querySelectorAll('[data-edit-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = state.tripData.itinerary.find((i) => i.id === btn.dataset.editItem);
        if (found) openItineraryModal(found);
      });
    });
  }

  refreshIcons();
}

// ==================== 渲染 TAB 2：地圖總覽 ====================
function initOrRefreshMap() {
  if (!window.L) return;

  if (!state.map) {
    state.map = window.L.map('leaflet-map', { zoomControl: true, scrollWheelZoom: true }).setView([35.6895, 139.6917], 12);
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(state.map);
    state.mapMarkersLayer = window.L.layerGroup().addTo(state.map);
    state.mapRouteLayer = window.L.layerGroup().addTo(state.map);
  }

  renderMapTab();
  setTimeout(() => {
    state.map?.invalidateSize();
    fitMapBounds();
  }, 150);
}

function fitMapBounds() {
  if (!state.map || !state.mapMarkersLayer) return;
  const markers = state.mapMarkersLayer.getLayers();
  if (markers.length === 0) return;
  if (markers.length === 1) state.map.setView(markers[0].getLatLng(), 15);
  else state.map.fitBounds(window.L.featureGroup(markers).getBounds().pad(0.18));
}

function renderMapTab() {
  renderDayTabs('map-day-tabs', false);

  const days = sortDays(state.tripData.days || []);
  const currentDay = days.find((d) => d.id === state.activeDayId);
  const listHeading = document.getElementById('map-list-heading');
  const pinCountEl = document.getElementById('map-pin-count');
  const stopsListEl = document.getElementById('map-stops-list');

  const dayItems = currentDay
    ? sortItinerary((state.tripData.itinerary || []).filter((it) => it.dayId === currentDay.id))
    : [];

  const pinnedItems = dayItems.filter((it) => {
    const lat = Number(it.lat);
    const lng = Number(it.lng);
    return Number.isFinite(lat) && Number.isFinite(lng) && it.lat !== '' && it.lat !== null && it.lat !== undefined && it.lng !== '' && it.lng !== null && it.lng !== undefined;
  });

  if (listHeading) listHeading.textContent = currentDay ? `Day ${currentDay.dayNumber} 景點順序` : '當天景點';
  if (pinCountEl) pinCountEl.textContent = `${pinnedItems.length} / ${dayItems.length} 個座標`;

  if (state.map && state.mapMarkersLayer && state.mapRouteLayer) {
    state.mapMarkersLayer.clearLayers();
    state.mapRouteLayer.clearLayers();
    state.mapMarkerLookup.clear();

    const coords = [];
    pinnedItems.forEach((item, index) => {
      const seq = index + 1;
      const latLng = [Number(item.lat), Number(item.lng)];
      coords.push(latLng);

      const icon = window.L.divIcon({
        className: '',
        html: `<div class="map-num-marker">${seq}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -16],
      });

      const mapHref = getGoogleMapsUrl(item.title, item.mapsUrl);
      const popupHtml = `
        <div style="font-family:'Noto Sans TC',sans-serif; line-height:1.45;">
          <div style="font-size:12px; color:#6B7280; margin-bottom:2px;">第 ${seq} 站 · ${escapeHtml(item.time || '')}</div>
          <div style="font-weight:700; font-size:15px; color:#1C1F23; margin-bottom:4px;">${escapeHtml(item.title)}</div>
          ${item.note ? `<div style="font-size:12.5px; color:#6B7280; margin-bottom:8px;">${escapeHtml(item.note)}</div>` : ''}
          <a href="${escapeHtml(mapHref)}" target="_blank" rel="noopener noreferrer"
             style="display:block; text-align:center; background:#2A4E82; color:#fff; font-weight:700; font-size:12.5px; padding:7px 10px; border-radius:8px; text-decoration:none;">
            用 Google Maps 導航
          </a>
        </div>
      `;

      const marker = window.L.marker(latLng, { icon }).bindPopup(popupHtml);
      marker.addTo(state.mapMarkersLayer);
      state.mapMarkerLookup.set(item.id, marker);
    });

    if (coords.length >= 2) {
      window.L.polyline(coords, { color: '#C84B31', weight: 2.5, opacity: 0.65, dashArray: '6, 6' }).addTo(state.mapRouteLayer);
    }

    if (state.view === 'trip' && state.activeTab === 'map') fitMapBounds();
  }

  if (!stopsListEl) return;
  if (dayItems.length === 0) {
    stopsListEl.innerHTML = `<p class="text-sm text-subink p-4 text-center">這一天尚無行程</p>`;
    return;
  }

  let seqCounter = 0;
  stopsListEl.innerHTML = dayItems
    .map((item) => {
      const hasCoords = pinnedItems.some((p) => p.id === item.id);
      const seqLabel = hasCoords ? ++seqCounter : '·';
      const mapHref = getGoogleMapsUrl(item.title, item.mapsUrl);

      return `
        <div class="flex items-center justify-between gap-2.5 px-3.5 py-3">
          <button
            type="button"
            data-focus-marker="${hasCoords ? escapeHtml(item.id) : ''}"
            class="flex items-center gap-3 min-w-0 flex-1 text-left ${hasCoords ? 'cursor-pointer' : 'opacity-55 cursor-default'}"
          >
            <span class="w-6 h-6 rounded-full shrink-0 flex items-center justify-center font-bold text-xs ${
              hasCoords ? 'bg-torii text-white' : 'bg-line text-subink'
            }">${seqLabel}</span>
            <div class="min-w-0">
              <p class="font-semibold text-ink text-sm truncate">${escapeHtml(item.title)}</p>
              <p class="text-xs text-subink">${escapeHtml(item.time || '')}${!hasCoords ? ' · 未填座標' : ''}</p>
            </div>
          </button>
          <a href="${escapeHtml(mapHref)}" target="_blank" rel="noopener noreferrer" class="shrink-0 px-2.5 py-1.5 rounded-full bg-indigoJp/10 text-indigoJp font-bold text-xs">
            導航
          </a>
        </div>
      `;
    })
    .join('');

  stopsListEl.querySelectorAll('[data-focus-marker]').forEach((btn) => {
    const id = btn.dataset.focusMarker;
    if (!id) return;
    btn.addEventListener('click', () => {
      const marker = state.mapMarkerLookup.get(id);
      if (marker && state.map) {
        state.map.flyTo(marker.getLatLng(), 15, { duration: 0.5 });
        marker.openPopup();
        document.getElementById('leaflet-map')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  });

  refreshIcons();
}

// ==================== 渲染 TAB 3：旅伴筆記（含 D3 本人編輯 & G3 老闆御批紅印章） ====================
function renderNotes() {
  const listEl = document.getElementById('notes-list');
  if (!listEl) return;

  let notes = [...(state.tripData.notes || [])];
  if (state.noteFilter !== '全部') {
    notes = notes.filter((n) => n.category === state.noteFilter);
  }

  notes.sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return (b.updatedAt || 0) - (a.updatedAt || 0);
  });

  if (notes.length === 0) {
    listEl.innerHTML = `<p class="py-12 text-center text-sm text-subink">尚無筆記${can.createNote() ? '，點右下角「+ 新增筆記」' : ''}</p>`;
    refreshIcons();
    return;
  }

  const allowPin = can.pinNote();
  const allowStamp = can.stampNote();

  listEl.innerHTML = notes
    .map((note) => {
      const pinnedBorder = note.pinned ? 'border-l-4 border-l-torii' : '';
      const allowEdit = can.editNote(note);
      const stampText = note.stamp ? STAMP_LABELS[note.stamp] || note.stamp : '';

      return `
        <article class="relative bg-white rounded-2xl border border-line p-4 ${pinnedBorder} overflow-hidden">
          <div class="flex items-center justify-between gap-2 mb-2">
            <div class="flex items-center gap-2 text-xs font-semibold">
              ${note.pinned ? '<span class="text-torii font-bold">置頂</span><span class="text-line">·</span>' : ''}
              <span class="text-subink">${escapeHtml(note.category || '其他雜記')}</span>
            </div>

            <div class="flex items-center gap-2.5 shrink-0">
              ${
                allowStamp
                  ? `<button type="button" data-stamp-note="${escapeHtml(note.id)}" class="text-xs font-semibold text-amber-700 hover:text-torii">蓋章</button>`
                  : ''
              }
              ${
                allowPin
                  ? `<button type="button" data-pin-note="${escapeHtml(note.id)}" class="text-xs font-medium ${note.pinned ? 'text-torii' : 'text-muted hover:text-ink'}">${note.pinned ? '取消置頂' : '置頂'}</button>`
                  : ''
              }
              ${
                allowEdit
                  ? `<button type="button" data-edit-note="${escapeHtml(note.id)}" class="text-xs font-medium text-muted hover:text-torii">編輯</button>`
                  : ''
              }
            </div>
          </div>

          <p class="text-ink text-[0.96rem] leading-relaxed whitespace-pre-line pr-2">
            ${escapeHtml(note.content)}
          </p>

          ${stampText ? `<div class="owner-stamp">${escapeHtml(stampText)}</div>` : ''}

          <div class="flex items-center justify-between mt-3 text-xs text-muted">
            <span>${escapeHtml(note.author || '旅伴')}</span>
            <span>${formatTimeAgo(note.updatedAt)}</span>
          </div>
        </article>
      `;
    })
    .join('');

  if (allowPin) {
    listEl.querySelectorAll('[data-pin-note]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const target = state.tripData.notes.find((n) => n.id === btn.dataset.pinNote);
        if (!target) return;
        const updated = { ...target, pinned: !target.pinned };
        await store.saveNote(updated);
        showToast(updated.pinned ? '已置頂' : '已取消置頂');
      });
    });
  }

  if (allowStamp) {
    listEl.querySelectorAll('[data-stamp-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('stamp-note-id').value = btn.dataset.stampNote;
        openModal('modal-stamp');
      });
    });
  }

  listEl.querySelectorAll('[data-edit-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = state.tripData.notes.find((n) => n.id === btn.dataset.editNote);
      if (target && can.editNote(target)) openNoteModal(target);
    });
  });

  refreshIcons();
}

// ==================== 渲染 TAB 4：重要資訊 ====================
function renderInfo() {
  const { flights, hotels, groups, contacts } = state.tripData.info;
  const editable = can.editTripContent();
  const trip = getActiveTrip();
  const countryMeta = getCountryMeta(trip?.country);

  // 控制各分區編輯／新增鈕顯示
  document.getElementById('btn-add-hotel')?.classList.toggle('hidden', !editable);
  document.getElementById('btn-edit-flights')?.classList.toggle('hidden', !editable);
  document.getElementById('btn-add-group')?.classList.toggle('hidden', !editable);
  document.getElementById('btn-add-contact')?.classList.toggle('hidden', !editable);

  // 旅程管理區塊（Leader & Owner）
  const adminSec = document.getElementById('trip-admin-section');
  if (adminSec) {
    adminSec.classList.toggle('hidden', !can.manageTrips());
    const locked = isTripLocked();
    const lockTitle = document.getElementById('lock-toggle-title');
    const lockPill = document.getElementById('lock-toggle-pill');
    if (lockTitle) lockTitle.textContent = locked ? '解除唯讀鎖定' : '鎖定為唯讀模式';
    if (lockPill) {
      lockPill.textContent = locked ? '🔒 已鎖定' : '未鎖定';
      lockPill.className = locked
        ? 'px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800'
        : 'px-2.5 py-1 rounded-full text-xs font-bold bg-washi text-subink border border-line';
    }
    document.getElementById('btn-export-current-trip')?.classList.toggle('hidden', !can.ownerTools());
  }

  // 1. 住宿飯店
  const hotelsEl = document.getElementById('info-hotels-list');
  if (hotelsEl) {
    if (!hotels || hotels.length === 0) {
      hotelsEl.innerHTML = `<div class="bg-white rounded-2xl border border-line p-4 text-sm text-subink text-center">尚未新增飯店</div>`;
    } else {
      hotelsEl.innerHTML = hotels
        .map((h) => {
          const mapHref = getGoogleMapsUrl(h.nameJp || h.nameZh, h.mapsUrl);
          return `
            <div class="bg-white rounded-2xl border border-line p-4 space-y-3">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <h3 class="text-base font-bold text-ink">${escapeHtml(h.nameZh)}</h3>
                    ${h.dates ? `<span class="text-xs text-subink">${escapeHtml(h.dates)}</span>` : ''}
                  </div>
                  <p class="text-sm text-subink mt-0.5">${escapeHtml(h.nameJp || '')}</p>
                </div>
                ${editable ? `<button type="button" data-edit-hotel="${escapeHtml(h.id)}" class="text-xs font-medium text-muted hover:text-torii shrink-0">編輯</button>` : ''}
              </div>

              <div class="text-sm text-ink leading-relaxed">
                <p>${escapeHtml(h.addressJp || '')}</p>
                ${h.note ? `<p class="text-xs text-subink mt-1">${escapeHtml(h.note)}</p>` : ''}
              </div>

              <div class="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  data-taxi-hotel="${escapeHtml(h.id)}"
                  class="flex-1 py-2.5 px-3 rounded-xl bg-torii hover:bg-toriiDark text-white font-bold text-sm transition flex items-center justify-center gap-1.5"
                >
                  <i data-lucide="maximize-2" class="w-4 h-4"></i>
                  <span>${escapeHtml(countryMeta.taxiBtn)}</span>
                </button>
                <a href="${escapeHtml(mapHref)}" target="_blank" rel="noopener noreferrer" class="py-2.5 px-3.5 rounded-xl bg-indigoJp/10 text-indigoJp font-bold text-sm shrink-0">
                  導航
                </a>
              </div>
            </div>
          `;
        })
        .join('');

      hotelsEl.querySelectorAll('[data-taxi-hotel]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const hotel = hotels.find((h) => h.id === btn.dataset.taxiHotel);
          if (hotel) openTaxiModal(hotel);
        });
      });

      if (editable) {
        hotelsEl.querySelectorAll('[data-edit-hotel]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const hotel = hotels.find((h) => h.id === btn.dataset.editHotel);
            if (hotel) openHotelModal(hotel);
          });
        });
      }
    }
  }

  // 2. 航班資訊
  const flightsEl = document.getElementById('info-flights-content');
  if (flightsEl) {
    const out = flights?.outbound || {};
    const ret = flights?.returnFlight || {};
    flightsEl.innerHTML = `
      <div class="p-4 space-y-1">
        <div class="flex items-center justify-between text-xs">
          <span class="font-bold text-indigoJp">去程 · ${escapeHtml(out.airline || '尚未填寫')}</span>
          <span class="text-subink">${escapeHtml(out.date || '')}</span>
        </div>
        <p class="text-base font-bold text-ink">${escapeHtml(out.dep || '—')} → ${escapeHtml(out.arr || '—')}</p>
        ${out.note ? `<p class="text-xs text-subink">${escapeHtml(out.note)}</p>` : ''}
      </div>
      <div class="p-4 space-y-1">
        <div class="flex items-center justify-between text-xs">
          <span class="font-bold text-torii">回程 · ${escapeHtml(ret.airline || '尚未填寫')}</span>
          <span class="text-subink">${escapeHtml(ret.date || '')}</span>
        </div>
        <p class="text-base font-bold text-ink">${escapeHtml(ret.dep || '—')} → ${escapeHtml(ret.arr || '—')}</p>
        ${ret.note ? `<p class="text-xs text-subink">${escapeHtml(ret.note)}</p>` : ''}
      </div>
    `;
  }

  // 3. 分組與成員名單
  const groupsEl = document.getElementById('info-groups-list');
  if (groupsEl) {
    const grpList = groups || [];
    if (grpList.length === 0) {
      groupsEl.innerHTML = `<p class="p-4 text-sm text-subink text-center">尚未建立分組</p>`;
    } else {
      groupsEl.innerHTML = grpList
        .map((g) => {
          const members = g.members || [];
          const dotClass = getGroupDotClass(g.color);
          const memberChips =
            members.length > 0
              ? members.map((m) => `<span class="member-chip-readonly">${escapeHtml(m)}</span>`).join('')
              : `<span class="text-xs text-muted">尚未加入成員</span>`;

          return `
            <div class="p-4 space-y-2.5">
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-2 flex-wrap min-w-0">
                  <span class="w-2.5 h-2.5 rounded-full ${dotClass} shrink-0"></span>
                  <h3 class="text-base font-bold text-ink">${escapeHtml(g.name)}</h3>
                  <span class="text-xs font-semibold text-subink">${members.length} 人</span>
                  ${g.subtitle ? `<span class="text-xs text-muted">· ${escapeHtml(g.subtitle)}</span>` : ''}
                </div>
                ${editable ? `<button type="button" data-edit-group="${escapeHtml(g.id)}" class="text-xs font-medium text-muted hover:text-torii shrink-0">編輯</button>` : ''}
              </div>
              <div class="flex flex-wrap gap-1.5">${memberChips}</div>
            </div>
          `;
        })
        .join('');

      if (editable) {
        groupsEl.querySelectorAll('[data-edit-group]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const g = grpList.find((x) => x.id === btn.dataset.editGroup);
            if (g) openGroupModal(g);
          });
        });
      }
    }
  }

  // 4. 領隊與緊急聯絡人
  const contactsEl = document.getElementById('info-contacts-list');
  if (contactsEl) {
    if (!contacts || contacts.length === 0) {
      contactsEl.innerHTML = `<p class="p-4 text-sm text-subink text-center">尚未新增聯絡電話</p>`;
    } else {
      contactsEl.innerHTML = contacts
        .map((c) => {
          const telHref = `tel:${(c.phone || '').replace(/[^+\d]/g, '')}`;
          const isUrgent = (c.role || '').includes('緊急');
          return `
            <div class="px-4 py-3 flex items-center justify-between gap-3">
              <div class="min-w-0 flex-1 ${editable ? 'cursor-pointer' : ''}" ${editable ? `data-edit-contact="${escapeHtml(c.id)}"` : ''}>
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="font-bold text-ink text-sm">${escapeHtml(c.name)}</span>
                  <span class="text-xs font-semibold ${isUrgent ? 'text-red-600' : 'text-subink'}">${escapeHtml(c.role || '')}</span>
                </div>
                <p class="text-xs text-subink mt-0.5 truncate">${escapeHtml(c.phone)}${c.note ? ` · ${escapeHtml(c.note)}` : ''}</p>
              </div>
              <a href="${escapeHtml(telHref)}" class="shrink-0 px-3.5 py-2 rounded-full bg-matcha text-white font-bold text-xs flex items-center gap-1">
                <i data-lucide="phone" class="w-3.5 h-3.5"></i>
                <span>撥號</span>
              </a>
            </div>
          `;
        })
        .join('');

      if (editable) {
        contactsEl.querySelectorAll('[data-edit-contact]').forEach((el) => {
          el.addEventListener('click', () => {
            const c = contacts.find((x) => x.id === el.dataset.editContact);
            if (c) openContactModal(c);
          });
        });
      }
    }
  }

  refreshIcons();
}

// ==================== Modal 控制 ====================
function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  refreshIcons();
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('hidden');
  const anyOpen = document.querySelectorAll('.modal-backdrop:not(.hidden), #modal-taxi:not(.hidden)').length > 0;
  if (!anyOpen) document.body.style.overflow = '';
}

function openTripModal(trip) {
  document.getElementById('modal-trip-title').textContent = trip ? '編輯旅程' : '建立新旅程';
  document.getElementById('trip-id').value = trip?.id || '';
  document.getElementById('trip-title').value = trip?.title || '';
  document.getElementById('trip-country').value = trip?.country || 'JP';
  document.getElementById('trip-status').value = trip?.status || 'planning';
  document.getElementById('trip-date-range').value = trip?.dateRange || '';
  document.getElementById('trip-subtitle').value = trip?.subtitle || '';
  // A6：僅 Owner 可看到刪除旅程按鈕
  document.getElementById('btn-delete-trip').classList.toggle('hidden', !(trip && can.deleteTrip()));
  openModal('modal-trip');
}

function openItineraryModal(item) {
  const daySelect = document.getElementById('itinerary-day');
  const days = sortDays(state.tripData.days || []);
  daySelect.innerHTML = days
    .map((d) => `<option value="${escapeHtml(d.id)}">Day ${escapeHtml(d.dayNumber)} ${escapeHtml(d.date || '')}</option>`)
    .join('');

  const groupSelect = document.getElementById('itinerary-group');
  const groups = state.tripData.info.groups || [];
  const groupOptions = ['全員', ...groups.map((g) => g.name)];
  if (item?.group && !groupOptions.includes(item.group)) groupOptions.push(item.group);
  groupSelect.innerHTML = groupOptions
    .map((name) => {
      const g = groups.find((x) => x.name === name);
      const label = g && g.subtitle ? `${name}（${g.subtitle}）` : name;
      return `<option value="${escapeHtml(name)}">${escapeHtml(label)}</option>`;
    })
    .join('');

  document.getElementById('modal-itinerary-title').textContent = item ? '編輯行程' : '新增行程';
  document.getElementById('itinerary-id').value = item?.id || '';
  daySelect.value = item?.dayId || state.activeDayId || days[0]?.id || '';
  document.getElementById('itinerary-time').value = item?.time || '09:00';
  document.getElementById('itinerary-title').value = item?.title || '';
  document.getElementById('itinerary-category').value = item?.category || '景點';
  groupSelect.value = item?.group || '全員';
  document.getElementById('itinerary-note').value = item?.note || '';
  document.getElementById('itinerary-maps-url').value = item?.mapsUrl || '';
  document.getElementById('itinerary-lat').value = item?.lat ?? '';
  document.getElementById('itinerary-lng').value = item?.lng ?? '';
  document.getElementById('btn-delete-itinerary').classList.toggle('hidden', !item);
  openModal('modal-itinerary');
}

function openDayModal(day) {
  const days = sortDays(state.tripData.days || []);
  const nextNum = days.length > 0 ? Math.max(...days.map((d) => Number(d.dayNumber) || 0)) + 1 : 1;

  document.getElementById('modal-day-title').textContent = day ? `編輯 Day ${day.dayNumber}` : '新增天數';
  document.getElementById('day-id').value = day?.id || '';
  document.getElementById('day-number').value = day?.dayNumber || nextNum;
  document.getElementById('day-date').value = day?.date || '';
  document.getElementById('day-title').value = day?.title || '';
  document.getElementById('btn-delete-day').classList.toggle('hidden', !day || days.length <= 1);
  openModal('modal-day');
}

function openNoteModal(note) {
  document.getElementById('modal-note-title').textContent = note ? '編輯筆記' : '新增筆記';
  document.getElementById('note-id').value = note?.id || '';
  document.getElementById('note-category').value = note?.category || (can.pinNote() ? '集合公告' : '必吃美食');
  document.getElementById('note-content').value = note?.content || '';
  document.getElementById('note-pinned').checked = Boolean(note?.pinned);
  document.getElementById('note-pinned-wrap').classList.toggle('hidden', !can.pinNote());
  document.getElementById('btn-delete-note').classList.toggle('hidden', !note);
  openModal('modal-note');
}

function openFlightModal() {
  const out = state.tripData.info.flights?.outbound || {};
  const ret = state.tripData.info.flights?.returnFlight || {};
  document.getElementById('out-airline').value = out.airline || '';
  document.getElementById('out-date').value = out.date || '';
  document.getElementById('out-dep').value = out.dep || '';
  document.getElementById('out-arr').value = out.arr || '';
  document.getElementById('out-note').value = out.note || '';
  document.getElementById('ret-airline').value = ret.airline || '';
  document.getElementById('ret-date').value = ret.date || '';
  document.getElementById('ret-dep').value = ret.dep || '';
  document.getElementById('ret-arr').value = ret.arr || '';
  document.getElementById('ret-note').value = ret.note || '';
  openModal('modal-flight');
}

function openHotelModal(hotel) {
  document.getElementById('modal-hotel-title').textContent = hotel ? '編輯飯店' : '新增飯店';
  document.getElementById('hotel-id').value = hotel?.id || '';
  document.getElementById('hotel-name-zh').value = hotel?.nameZh || '';
  document.getElementById('hotel-name-jp').value = hotel?.nameJp || '';
  document.getElementById('hotel-address-jp').value = hotel?.addressJp || '';
  document.getElementById('hotel-phone').value = hotel?.phone || '';
  document.getElementById('hotel-dates').value = hotel?.dates || '';
  document.getElementById('hotel-note').value = hotel?.note || '';
  document.getElementById('hotel-maps-url').value = hotel?.mapsUrl || '';
  document.getElementById('btn-delete-hotel').classList.toggle('hidden', !hotel);
  openModal('modal-hotel');
}

function openContactModal(contact) {
  document.getElementById('modal-contact-title').textContent = contact ? '編輯聯絡人' : '新增聯絡人';
  document.getElementById('contact-id').value = contact?.id || '';
  document.getElementById('contact-name').value = contact?.name || '';
  document.getElementById('contact-role').value = contact?.role || '領隊';
  document.getElementById('contact-phone').value = contact?.phone || '';
  document.getElementById('contact-note').value = contact?.note || '';
  document.getElementById('btn-delete-contact').classList.toggle('hidden', !contact);
  openModal('modal-contact');
}

function renderEditingGroupMembers() {
  const wrap = document.getElementById('group-members-chips');
  const countEl = document.getElementById('group-member-count');
  if (!wrap || !countEl) return;

  countEl.textContent = String(state.editingGroupMembers.length);
  if (state.editingGroupMembers.length === 0) {
    wrap.innerHTML = `<span class="text-xs text-muted self-center">尚未加入成員，請在下方輸入名字</span>`;
    return;
  }

  wrap.innerHTML = state.editingGroupMembers
    .map(
      (name, idx) => `
        <span class="member-chip">
          <span>${escapeHtml(name)}</span>
          <button type="button" data-remove-member="${idx}" class="text-muted hover:text-red-600 leading-none px-0.5" aria-label="移除 ${escapeHtml(name)}">×</button>
        </span>
      `
    )
    .join('');

  wrap.querySelectorAll('[data-remove-member]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.removeMember);
      if (Number.isInteger(idx) && idx >= 0) {
        state.editingGroupMembers.splice(idx, 1);
        renderEditingGroupMembers();
      }
    });
  });
}

function appendMembersFromInput() {
  const input = document.getElementById('group-member-input');
  if (!input) return;
  const raw = input.value.trim();
  if (!raw) return;

  raw
    .split(/[,，、\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((name) => {
      if (!state.editingGroupMembers.includes(name)) state.editingGroupMembers.push(name);
    });
  input.value = '';
  renderEditingGroupMembers();
}

function openGroupModal(group) {
  document.getElementById('modal-group-title').textContent = group ? `編輯 ${group.name}` : '新增小組';
  document.getElementById('group-id').value = group?.id || '';
  document.getElementById('group-name').value = group?.name || '';
  document.getElementById('group-subtitle').value = group?.subtitle || '';
  document.getElementById('group-color').value = group?.color || 'matcha';
  document.getElementById('group-member-input').value = '';
  state.editingGroupMembers = Array.isArray(group?.members) ? [...group.members] : [];
  renderEditingGroupMembers();
  document.getElementById('btn-delete-group').classList.toggle('hidden', !group);
  openModal('modal-group');
}

function openTaxiModal(hotel) {
  const trip = getActiveTrip();
  const cMeta = getCountryMeta(trip?.country);
  document.getElementById('taxi-greeting').textContent = cMeta.taxiGreeting;
  document.getElementById('taxi-address-label').textContent = cMeta.addrLabel;
  document.getElementById('taxi-hotel-jp').textContent = hotel.nameJp || hotel.nameZh || '';
  document.getElementById('taxi-hotel-zh').textContent = hotel.nameZh || '';
  document.getElementById('taxi-address-jp').textContent = hotel.addressJp || '尚未填寫地址';

  const phoneWrap = document.getElementById('taxi-phone-wrap');
  if (hotel.phone) {
    phoneWrap.classList.remove('hidden');
    document.getElementById('taxi-phone').textContent = hotel.phone;
    document.getElementById('taxi-tel-link').href = `tel:${hotel.phone.replace(/[^+\d]/g, '')}`;
  } else {
    phoneWrap.classList.add('hidden');
  }
  openModal('modal-taxi');
}

// ==================== 長輩友善：字體放大切換 ====================
function initFontSizeToggle() {
  const html = document.documentElement;
  const label = document.getElementById('font-size-label');
  const apply = (isLarge) => {
    html.classList.toggle('font-large', isLarge);
    label.textContent = isLarge ? '特大字' : '字體大';
  };
  apply(localStorage.getItem(STORAGE_KEYS.fontLarge) === '1');

  document.getElementById('btn-font-size').addEventListener('click', () => {
    const next = !html.classList.contains('font-large');
    localStorage.setItem(STORAGE_KEYS.fontLarge, next ? '1' : '0');
    apply(next);
    showToast(next ? '已切換為特大字體' : '已恢復標準字體');
  });
}

// ==================== 事件綁定 ====================
function bindUIEvents() {
  // 返回大廳
  document.getElementById('btn-back-lobby').addEventListener('click', () => exitToLobby());

  // 底部導覽列
  document.querySelectorAll('.nav-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // 浮動新增鈕（大廳 / 行程 / 筆記共用）
  document.getElementById('fab-add').addEventListener('click', () => {
    if (state.view === 'lobby') {
      if (can.manageTrips()) openTripModal(null);
      return;
    }
    if (state.activeTab === 'itinerary' && can.editTripContent()) {
      if ((state.tripData.days || []).length === 0) openDayModal(null);
      else openItineraryModal(null);
    } else if (state.activeTab === 'notes' && can.createNote()) {
      openNoteModal(null);
    }
  });

  // 關閉 Modal
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop:not(.hidden), #modal-taxi:not(.hidden)').forEach((m) => closeModal(m.id));
    }
  });

  // 頂部個人設定 & 登出
  document.getElementById('btn-user-profile').addEventListener('click', () => {
    document.getElementById('profile-name').value = state.user?.name || '';
    document.getElementById('profile-role-badge').textContent = ROLE_META[state.user?.role || 'member'].badge;
    openModal('modal-profile');
  });

  document.getElementById('form-profile').addEventListener('submit', (e) => {
    e.preventDefault();
    const nextName = document.getElementById('profile-name').value.trim();
    if (!nextName) return;
    state.user = { ...state.user, name: nextName };
    saveUserProfile(state.user);
    document.getElementById('current-user-name').textContent = nextName;
    closeModal('modal-profile');
    showToast(`已更新稱呼：${nextName}`);
  });

  document.getElementById('btn-logout').addEventListener('click', async () => {
    closeModal('modal-profile');
    clearGlobalListeners();
    clearTripListeners();
    if (state.mode === 'firebase' && fb?.auth) {
      await fb.signOut(fb.auth);
    } else {
      localStorage.removeItem(STORAGE_KEYS.userProfile);
      state.user = null;
      showAuthScreen();
    }
    document.getElementById('auth-passcode').value = '';
    showToast('已登出');
  });

  // 本機預覽重設範例
  document.getElementById('btn-reset-demo-lobby').addEventListener('click', () => {
    if (confirm('確定要重設為預設範例旅程資料嗎？')) {
      state.localDb = createSampleDatabase();
      saveLocalDb();
      syncStateFromLocalDb();
      showToast('已恢復預設範例');
    }
  });

  // 行程頁快捷按鈕
  document.getElementById('btn-manage-groups').addEventListener('click', () => {
    switchTab('info');
    setTimeout(() => {
      document.getElementById('info-groups-list')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  });

  document.getElementById('btn-edit-active-group').addEventListener('click', () => {
    if (!can.editTripContent()) return;
    const active = (state.tripData.info.groups || []).find((g) => g.name === state.groupFilter);
    if (active) openGroupModal(active);
  });

  document.getElementById('btn-edit-day').addEventListener('click', () => {
    if (!can.editTripContent()) return;
    const day = (state.tripData.days || []).find((d) => d.id === state.activeDayId);
    if (day) openDayModal(day);
  });

  document.getElementById('btn-map-fit').addEventListener('click', () => fitMapBounds());

  document.querySelectorAll('#note-filter-bar .seg-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.noteFilter = btn.dataset.category;
      document.querySelectorAll('#note-filter-bar .seg-tab').forEach((b) => b.classList.toggle('active', b === btn));
      renderNotes();
    });
  });

  // 資訊頁各新增／編輯鈕
  document.getElementById('btn-edit-flights').addEventListener('click', () => can.editTripContent() && openFlightModal());
  document.getElementById('btn-add-hotel').addEventListener('click', () => can.editTripContent() && openHotelModal(null));
  document.getElementById('btn-add-group').addEventListener('click', () => can.editTripContent() && openGroupModal(null));
  document.getElementById('btn-add-contact').addEventListener('click', () => can.editTripContent() && openContactModal(null));

  // A7 / F2 / F3 旅程管理
  document.getElementById('btn-copy-trip-link').addEventListener('click', () => {
    if (!state.activeTripId) return;
    copyTextToClipboard(buildTripShareUrl(state.activeTripId), '已複製本趟專屬連結！');
  });

  const handleToggleLock = async () => {
    if (!can.toggleTripLock() || !state.activeTripId) return;
    const nextLocked = !isTripLocked();
    await store.setTripLocked(state.activeTripId, nextLocked);
    showToast(nextLocked ? '已鎖定為唯讀模式' : '已解除唯讀鎖定');
  };
  document.getElementById('btn-toggle-trip-lock').addEventListener('click', handleToggleLock);
  document.getElementById('btn-quick-unlock').addEventListener('click', handleToggleLock);

  document.getElementById('btn-export-current-trip').addEventListener('click', async () => {
    if (!can.ownerTools() || !state.activeTripId) return;
    await store.exportBackup(state.activeTripId);
    showToast('已下載本趟備份 JSON');
  });

  // 小組加入成員
  document.getElementById('btn-add-group-member').addEventListener('click', () => appendMembersFromInput());
  document.getElementById('group-member-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      appendMembersFromInput();
    }
  });

  // ==================== 👑 老闆秘密控制台（G1 / G2 / G3 / F3） ====================
  document.getElementById('btn-owner-console').addEventListener('click', () => {
    if (!can.ownerTools()) return;
    updateOwnerConsoleRainUI(state.effects?.effectRain || 'none');
    openModal('modal-owner-console');
  });

  document.querySelectorAll('#broadcast-presets button').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('broadcast-message').value = btn.dataset.msg;
    });
  });

  document.getElementById('form-broadcast').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!can.ownerTools()) return;
    const msg = document.getElementById('broadcast-message').value.trim();
    if (!msg) return;
    const style = document.getElementById('broadcast-style').value;
    const bc = {
      id: generateId('bc'),
      message: msg,
      style,
      sentAt: Date.now(),
      sentBy: state.user?.name || '老闆',
    };
    await store.saveEffects({ broadcast: bc });
    document.getElementById('broadcast-message').value = '';
    closeModal('modal-owner-console');
    showToast('已推播至所有在線手機！');
  });

  document.querySelectorAll('#rain-effect-btns .rain-opt-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!can.ownerTools()) return;
      const rain = btn.dataset.rain;
      await store.saveEffects({ effectRain: rain });
      showToast(`全站特效已切換：${RAIN_LABELS[rain] || '關閉'}`);
    });
  });

  document.getElementById('btn-export-all-json').addEventListener('click', async () => {
    if (!can.ownerTools()) return;
    await store.exportBackup(null);
    showToast('已匯出全部旅程備份');
  });

  document.getElementById('input-import-json').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !can.ownerTools()) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (confirm(`確定要匯入並還原這份備份中的 ${parsed.trips?.length || 0} 趟旅程嗎？`)) {
        await store.importBackup(parsed);
        closeModal('modal-owner-console');
        showToast('備份還原完成！');
      }
    } catch (err) {
      showToast(`匯入失敗：${err.message}`, 'error');
    }
  });

  // G3：老闆御批紅印章點選
  document.querySelectorAll('#stamp-options .stamp-pick-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!can.stampNote()) return;
      const noteId = document.getElementById('stamp-note-id').value;
      const target = (state.tripData.notes || []).find((n) => n.id === noteId);
      if (!target) return;
      const stamp = btn.dataset.stamp || '';
      await store.saveNote({ ...target, stamp });
      closeModal('modal-stamp');
      showToast(stamp ? `已蓋上「${stamp}」印章` : '已清除印章');
    });
  });

  // ==================== 表單送出與刪除 ====================

  // 旅程建立／編輯／刪除
  document.getElementById('form-trip').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!can.manageTrips()) return;
    const existingId = document.getElementById('trip-id').value;
    const existing = existingId ? state.trips.find((t) => t.id === existingId) : null;
    const now = Date.now();
    const tripObj = {
      id: existingId || generateId('trip'),
      title: document.getElementById('trip-title').value.trim(),
      country: document.getElementById('trip-country').value,
      status: document.getElementById('trip-status').value,
      dateRange: document.getElementById('trip-date-range').value.trim(),
      subtitle: document.getElementById('trip-subtitle').value.trim(),
      locked: Boolean(existing?.locked),
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    await store.saveTrip(tripObj, !existingId);
    closeModal('modal-trip');
    showToast(existingId ? '已更新旅程' : '已建立新旅程');
  });

  document.getElementById('btn-delete-trip').addEventListener('click', async () => {
    if (!can.deleteTrip()) return;
    const id = document.getElementById('trip-id').value;
    const target = state.trips.find((t) => t.id === id);
    if (!target) return;
    if (confirm(`確定要永久刪除整趟「${target.title}」及其所有行程與筆記嗎？此操作無法復原。`)) {
      await store.deleteTrip(id);
      closeModal('modal-trip');
      showToast('已刪除旅程');
    }
  });

  // 行程
  document.getElementById('form-itinerary').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!can.editTripContent()) return;
    const id = document.getElementById('itinerary-id').value || generateId('item');
    const latRaw = document.getElementById('itinerary-lat').value.trim();
    const lngRaw = document.getElementById('itinerary-lng').value.trim();
    const dayId = document.getElementById('itinerary-day').value;

    const itemObj = {
      id,
      dayId,
      time: document.getElementById('itinerary-time').value || '09:00',
      title: document.getElementById('itinerary-title').value.trim(),
      category: document.getElementById('itinerary-category').value,
      group: document.getElementById('itinerary-group').value,
      note: document.getElementById('itinerary-note').value.trim(),
      mapsUrl: document.getElementById('itinerary-maps-url').value.trim(),
      lat: latRaw !== '' ? Number(latRaw) : null,
      lng: lngRaw !== '' ? Number(lngRaw) : null,
      updatedAt: Date.now(),
    };

    state.activeDayId = dayId;
    await store.saveItineraryItem(itemObj);
    closeModal('modal-itinerary');
    showToast('已儲存行程');
  });

  document.getElementById('btn-delete-itinerary').addEventListener('click', async () => {
    if (!can.editTripContent()) return;
    const id = document.getElementById('itinerary-id').value;
    if (id && confirm('確定要刪除這個行程嗎？')) {
      await store.deleteItineraryItem(id);
      closeModal('modal-itinerary');
      showToast('已刪除行程');
    }
  });

  // 天數
  document.getElementById('form-day').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!can.editTripContent()) return;
    const id = document.getElementById('day-id').value || generateId('day');
    const dayObj = {
      id,
      dayNumber: Number(document.getElementById('day-number').value) || 1,
      date: document.getElementById('day-date').value.trim(),
      title: document.getElementById('day-title').value.trim(),
    };
    state.activeDayId = id;
    await store.saveDay(dayObj);
    closeModal('modal-day');
    showToast(`已儲存 Day ${dayObj.dayNumber}`);
  });

  document.getElementById('btn-delete-day').addEventListener('click', async () => {
    if (!can.editTripContent()) return;
    const dayId = document.getElementById('day-id').value;
    if (dayId && confirm('確定要刪除這一天及當天的所有行程嗎？')) {
      await store.deleteDay(dayId);
      closeModal('modal-day');
      showToast('已刪除該天數');
    }
  });

  // 筆記
  document.getElementById('form-note').addEventListener('submit', async (e) => {
    e.preventDefault();
    const existingId = document.getElementById('note-id').value;
    const existing = existingId ? (state.tripData.notes || []).find((n) => n.id === existingId) : null;
    if (existing && !can.editNote(existing)) return;
    if (!existing && !can.createNote()) return;

    const pinned = can.pinNote() ? document.getElementById('note-pinned').checked : false;
    const noteObj = {
      id: existingId || generateId('note'),
      category: document.getElementById('note-category').value,
      content: document.getElementById('note-content').value.trim(),
      pinned,
      stamp: existing?.stamp || '',
      author: existing?.author || state.user?.name || '旅伴',
      authorId: existing?.authorId || state.clientId,
      updatedAt: Date.now(),
    };
    await store.saveNote(noteObj);
    closeModal('modal-note');
    showToast('已儲存筆記');
  });

  document.getElementById('btn-delete-note').addEventListener('click', async () => {
    const id = document.getElementById('note-id').value;
    const existing = (state.tripData.notes || []).find((n) => n.id === id);
    if (!existing || !can.editNote(existing)) return;
    if (confirm('確定要刪除這則筆記嗎？')) {
      await store.deleteNote(id);
      closeModal('modal-note');
      showToast('已刪除筆記');
    }
  });

  // 航班
  document.getElementById('form-flight').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!can.editTripContent()) return;
    const flightsObj = {
      outbound: {
        airline: document.getElementById('out-airline').value.trim(),
        date: document.getElementById('out-date').value.trim(),
        dep: document.getElementById('out-dep').value.trim(),
        arr: document.getElementById('out-arr').value.trim(),
        note: document.getElementById('out-note').value.trim(),
      },
      returnFlight: {
        airline: document.getElementById('ret-airline').value.trim(),
        date: document.getElementById('ret-date').value.trim(),
        dep: document.getElementById('ret-dep').value.trim(),
        arr: document.getElementById('ret-arr').value.trim(),
        note: document.getElementById('ret-note').value.trim(),
      },
    };
    await store.saveInfoSection('flights', flightsObj);
    closeModal('modal-flight');
    showToast('已更新航班');
  });

  // 飯店
  document.getElementById('form-hotel').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!can.editTripContent()) return;
    const id = document.getElementById('hotel-id').value || generateId('hotel');
    const hotelObj = {
      id,
      nameZh: document.getElementById('hotel-name-zh').value.trim(),
      nameJp: document.getElementById('hotel-name-jp').value.trim(),
      addressJp: document.getElementById('hotel-address-jp').value.trim(),
      phone: document.getElementById('hotel-phone').value.trim(),
      dates: document.getElementById('hotel-dates').value.trim(),
      note: document.getElementById('hotel-note').value.trim(),
      mapsUrl: document.getElementById('hotel-maps-url').value.trim(),
    };
    const next = [...(state.tripData.info.hotels || [])];
    const idx = next.findIndex((h) => h.id === id);
    if (idx >= 0) next[idx] = hotelObj;
    else next.push(hotelObj);

    await store.saveInfoSection('hotels', next);
    closeModal('modal-hotel');
    showToast('已儲存飯店');
  });

  document.getElementById('btn-delete-hotel').addEventListener('click', async () => {
    if (!can.editTripContent()) return;
    const id = document.getElementById('hotel-id').value;
    if (id && confirm('確定要刪除這間飯店嗎？')) {
      const next = (state.tripData.info.hotels || []).filter((h) => h.id !== id);
      await store.saveInfoSection('hotels', next);
      closeModal('modal-hotel');
      showToast('已刪除飯店');
    }
  });

  // 聯絡人
  document.getElementById('form-contact').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!can.editTripContent()) return;
    const id = document.getElementById('contact-id').value || generateId('contact');
    const contactObj = {
      id,
      name: document.getElementById('contact-name').value.trim(),
      role: document.getElementById('contact-role').value.trim() || '聯絡人',
      phone: document.getElementById('contact-phone').value.trim(),
      note: document.getElementById('contact-note').value.trim(),
    };
    const next = [...(state.tripData.info.contacts || [])];
    const idx = next.findIndex((c) => c.id === id);
    if (idx >= 0) next[idx] = contactObj;
    else next.push(contactObj);

    await store.saveInfoSection('contacts', next);
    closeModal('modal-contact');
    showToast('已儲存聯絡人');
  });

  document.getElementById('btn-delete-contact').addEventListener('click', async () => {
    if (!can.editTripContent()) return;
    const id = document.getElementById('contact-id').value;
    if (id && confirm('確定要刪除這位聯絡人嗎？')) {
      const next = (state.tripData.info.contacts || []).filter((c) => c.id !== id);
      await store.saveInfoSection('contacts', next);
      closeModal('modal-contact');
      showToast('已刪除聯絡人');
    }
  });

  // 小組與成員名單
  document.getElementById('form-group').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!can.editTripContent()) return;
    appendMembersFromInput();

    const id = document.getElementById('group-id').value || generateId('grp');
    const name = document.getElementById('group-name').value.trim();
    if (!name) return;

    if (name === '全部' || name === '全員') {
      showToast('「全部」與「全員」為系統保留名稱', 'error');
      return;
    }

    const existingList = [...(state.tripData.info.groups || [])];
    if (existingList.some((g) => g.name === name && g.id !== id)) {
      showToast(`已有重複的小組名稱「${name}」`, 'error');
      return;
    }

    const oldName = existingList.find((g) => g.id === id)?.name;
    const groupObj = {
      id,
      name,
      subtitle: document.getElementById('group-subtitle').value.trim(),
      color: document.getElementById('group-color').value || 'matcha',
      members: [...state.editingGroupMembers],
    };

    const idx = existingList.findIndex((g) => g.id === id);
    if (idx >= 0) existingList[idx] = groupObj;
    else existingList.push(groupObj);

    await store.saveInfoSection('groups', existingList);

    if (oldName && oldName !== name) {
      const affected = (state.tripData.itinerary || []).filter((it) => it.group === oldName);
      await Promise.all(affected.map((it) => store.saveItineraryItem({ ...it, group: name })));
      if (state.groupFilter === oldName) state.groupFilter = name;
    }

    closeModal('modal-group');
    showToast(`已儲存「${name}」`);
  });

  document.getElementById('btn-delete-group').addEventListener('click', async () => {
    if (!can.editTripContent()) return;
    const id = document.getElementById('group-id').value;
    const target = (state.tripData.info.groups || []).find((g) => g.id === id);
    if (!target) return;

    if (confirm(`確定要刪除「${target.name}」嗎？該組行程將改回「全員」。`)) {
      const next = (state.tripData.info.groups || []).filter((g) => g.id !== id);
      await store.saveInfoSection('groups', next);
      const affected = (state.tripData.itinerary || []).filter((it) => it.group === target.name);
      await Promise.all(affected.map((it) => store.saveItineraryItem({ ...it, group: '全員' })));
      if (state.groupFilter === target.name) state.groupFilter = '全部';
      closeModal('modal-group');
      showToast(`已刪除「${target.name}」`);
    }
  });
}

// ==================== 啟動應用程式 ====================
document.addEventListener('DOMContentLoaded', () => {
  initFontSizeToggle();
  bindUIEvents();
  initAuth();
});
