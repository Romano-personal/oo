/* =================================================================
   雲端核心 v8：Auth、Firestore 戰績/排行、RTDB 秒配、即時流量監控、管理員後台 API
   ================================================================= */
import { SKINS, EFFECTS, WIN_FX, THEMES, FRAMES, calcEloDelta } from './catalog.js?v=7';
// ⚠️ 1. 請貼回你原本 cloud.js 的 6 行金鑰（databaseURL 已為你填好）
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDKhsEig3W2IPNCCFR9BH09zPH7d1j191Y",
authDomain: "ooxx-6110a.firebaseapp.com",
projectId: "ooxx-6110a",
storageBucket: "ooxx-6110a.firebasestorage.app",
messagingSenderId: "1028717778465",
appId: "1:1028717778465:web:4bad736c24ff107f17b560",
  databaseURL: "https://ooxx-6110a-default-rtdb.asia-southeast1.firebasedatabase.app"
};

// ⚠️ 2. 請貼上你的 Firebase User UID（與 Firestore Rules 相同，只用來顯示你的專屬後台入口）
const ADMIN_UID = "dViyLHviT8UDLsnJjuVt5U55MNk2";


const LOCAL_KEY = 'inf_ttt_profile_v4';
const LB_PAGE_SIZE = 30;

function createDefaultProfile(name = '', avatar = '') {
  return {
    name: name || `玩家${Math.floor(1000 + Math.random() * 9000)}`,
    avatar: avatar || '',
    coins: 100,
    elo: 1000,
    wins: 0,
    losses: 0,
    ownedSkins: ['classic'],
    ownedFx: ['spark'],
    ownedThemes: ['midnight'],
    equippedSkin: 'classic',
    equippedFx: 'vortex',
    equippedWinFx: 'laser',
    equippedTheme: 'midnight',
    equippedFrame: 'none',
    lastDaily: ''
  };
}

function loadLocalProfile() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY) || localStorage.getItem('inf_ttt_profile_v2');
    if (!raw) return createDefaultProfile();
    return { ...createDefaultProfile(), ...JSON.parse(raw) };
  } catch (_) {
    return createDefaultProfile();
  }
}

function saveLocalProfile(p) {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(p)); } catch (_) {}
}

function localTodayKey() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export const Cloud = (() => {
  const hasConfig = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
  let fb = null;
  let initPromise = null;
  let user = null;
  let authReady = false;
  let profile = loadLocalProfile();
  let lbLastDoc = null;
  let lbLoadedCount = 0;
  const listeners = new Set();

  function notify() {
    listeners.forEach(fn => {
      try { fn(profile, user, authReady); } catch (_) {}
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    fn(profile, user, authReady);
  }

  function init() {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      if (!hasConfig) {
        authReady = true;
        notify();
        return;
      }
      try {
        const [appMod, authMod, fsMod, dbMod] = await Promise.all([
          import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'),
          import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js'),
          import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js'),
          import('https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js')
        ]);

        const app = appMod.initializeApp(FIREBASE_CONFIG);
        const auth = authMod.getAuth(app);
        const db = fsMod.getFirestore(app);
        const rtdb = FIREBASE_CONFIG.databaseURL ? dbMod.getDatabase(app) : null;
        fb = { auth, db, rtdb, authMod, fsMod, dbMod };

        authMod.onAuthStateChanged(auth, async (u) => {
          user = u;
          if (u) {
            await syncOrCreateCloudProfile(u);
          } else {
            profile = loadLocalProfile();
            authReady = true;
            notify();
          }
        });
      } catch (err) {
        console.warn('Firebase 載入失敗，自動切換本地模式:', err);
        authReady = true;
        notify();
      }
    })();
    return initPromise;
  }

  async function ensureRTDB() {
    await init();
    if (!fb || !fb.rtdb) return null;
    return { rtdb: fb.rtdb, dbMod: fb.dbMod };
  }

  async function syncOrCreateCloudProfile(u) {
    try {
      const { doc, getDoc, setDoc } = fb.fsMod;
      const ref = doc(fb.db, 'users', u.uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        profile = { ...createDefaultProfile(), ...snap.data() };
      } else {
        const baseName = (u.displayName || u.email?.split('@')[0] || '新玩家').slice(0, 12);
        const fresh = {
          ...createDefaultProfile(baseName, u.photoURL || ''),
          lastEarnAt: null
        };
        await setDoc(ref, fresh);
        profile = fresh;
      }
    } catch (err) {
      console.warn('同步雲端玩家檔案失敗:', err);
    }
    authReady = true;
    notify();
  }

  function isCloudReady() { return Boolean(fb); }
  function isLoggedIn() { return Boolean(fb && user); }
  function isAdmin() { return Boolean(user && ADMIN_UID && user.uid === ADMIN_UID); }
  function getProfile() { return profile; }
  function getUser() { return user; }

  async function loginGoogle() {
    if (!fb) throw new Error('尚未設定 Firebase');
    const provider = new fb.authMod.GoogleAuthProvider();
    await fb.authMod.signInWithPopup(fb.auth, provider);
  }

  async function loginEmail(email, password) {
    if (!fb) throw new Error('尚未設定 Firebase');
    await fb.authMod.signInWithEmailAndPassword(fb.auth, email.trim(), password);
  }

  async function registerEmail(email, password) {
    if (!fb) throw new Error('尚未設定 Firebase');
    await fb.authMod.createUserWithEmailAndPassword(fb.auth, email.trim(), password);
  }

  async function logout() {
    if (!fb) return;
    await fb.authMod.signOut(fb.auth);
  }

  async function updateNickname(rawName) {
    const name = rawName.trim().slice(0, 12);
    if (!name) throw new Error('暱稱不能空白');
    profile = { ...profile, name };
    if (isLoggedIn()) {
      const { doc, updateDoc } = fb.fsMod;
      await updateDoc(doc(fb.db, 'users', user.uid), { name });
    } else {
      saveLocalProfile(profile);
    }
    notify();
  }

  async function updateAvatar(dataUrl) {
    if (dataUrl && dataUrl.length > 60000) {
      throw new Error('照片檔案過大，請換一張圖片');
    }
    profile = { ...profile, avatar: dataUrl || '' };
    if (isLoggedIn()) {
      const { doc, updateDoc } = fb.fsMod;
      await updateDoc(doc(fb.db, 'users', user.uid), { avatar: profile.avatar });
    } else {
      saveLocalProfile(profile);
    }
    notify();
  }

  function resolveStyle(type, id) {
    if (type === 'skins')   return { item: SKINS.find(x => x.id === id),   eqKey: 'equippedSkin' };
    if (type === 'effects') return { item: EFFECTS.find(x => x.id === id), eqKey: 'equippedFx' };
    if (type === 'winfx')   return { item: WIN_FX.find(x => x.id === id),  eqKey: 'equippedWinFx' };
    if (type === 'themes')  return { item: THEMES.find(x => x.id === id),  eqKey: 'equippedTheme' };
    return { item: FRAMES.find(x => x.id === id), eqKey: 'equippedFrame' };
  }

  async function equipStyle(type, id) {
    const { item, eqKey } = resolveStyle(type, id);
    if (!item) throw new Error('找不到此項目');
    profile = { ...profile, [eqKey]: id };
    if (isLoggedIn()) {
      const { doc, updateDoc } = fb.fsMod;
      await updateDoc(doc(fb.db, 'users', user.uid), { [eqKey]: id });
    } else {
      saveLocalProfile(profile);
    }
    notify();
    return item;
  }

  async function recordMatch({ mode, didWin, oppElo = 1000 }) {
    let eloDelta = 0;
    let winAdd = 0;
    let lossAdd = 0;

    if (mode === 'ai') {
      if (didWin) winAdd = 1; else lossAdd = 1;
    } else if (mode === 'online') {
      eloDelta = calcEloDelta(profile.elo, oppElo, didWin);
      if (didWin) winAdd = 1; else lossAdd = 1;
    }

    if (winAdd === 0 && lossAdd === 0 && eloDelta === 0) {
      return { eloDelta: 0 };
    }

    const nextElo = Math.max(100, Math.min(3500, profile.elo + eloDelta));

    if (isLoggedIn()) {
      try {
        const { doc, runTransaction } = fb.fsMod;
        const ref = doc(fb.db, 'users', user.uid);
        await runTransaction(fb.db, async (tx) => {
          const snap = await tx.get(ref);
          const cur = snap.data();
          const newElo = Math.max(100, Math.min(3500, (cur.elo || 1000) + eloDelta));
          const newWins = (cur.wins || 0) + winAdd;
          const newLosses = (cur.losses || 0) + lossAdd;
          tx.update(ref, { elo: newElo, wins: newWins, losses: newLosses });
          profile = { ...profile, elo: newElo, wins: newWins, losses: newLosses };
        });
      } catch (e) {
        console.warn('雲端戰績寫入失敗:', e);
        return { eloDelta: 0 };
      }
    } else {
      profile = {
        ...profile,
        elo: nextElo,
        wins: profile.wins + winAdd,
        losses: profile.losses + lossAdd
      };
      saveLocalProfile(profile);
    }

    notify();
    return { eloDelta };
  }

  async function fetchLeaderboard(reset = true) {
    if (!fb) {
      return {
        isCloud: false,
        rows: [{
          id: 'me',
          rank: 1,
          name: profile.name,
          avatar: profile.avatar || '',
          frame: profile.equippedFrame || 'none',
          elo: profile.elo,
          wins: profile.wins,
          isMe: true
        }],
        myRank: 1,
        hasMore: false
      };
    }

    const { collection, query, orderBy, limit, startAfter, getDocs, where, getCountFromServer } = fb.fsMod;
    const colRef = collection(fb.db, 'users');

    if (reset) {
      lbLastDoc = null;
      lbLoadedCount = 0;
    }

    const constraints = [orderBy('elo', 'desc'), limit(LB_PAGE_SIZE)];
    if (!reset && lbLastDoc) constraints.splice(1, 0, startAfter(lbLastDoc));

    const snap = await getDocs(query(colRef, ...constraints));
    const rows = [];
    snap.docs.forEach((d, idx) => {
      const data = d.data();
      rows.push({
        id: d.id,
        rank: lbLoadedCount + idx + 1,
        name: data.name || '匿名玩家',
        avatar: data.avatar || '',
        frame: data.equippedFrame || 'none',
        elo: data.elo || 1000,
        wins: data.wins || 0,
        isMe: Boolean(user && d.id === user.uid)
      });
    });

    lbLoadedCount += rows.length;
    lbLastDoc = snap.docs[snap.docs.length - 1] || lbLastDoc;

    let myRank = null;
    if (reset && user) {
      try {
        const higherSnap = await getCountFromServer(query(colRef, where('elo', '>', profile.elo)));
        myRank = (higherSnap.data().count || 0) + 1;
      } catch (_) {
        const found = rows.find(r => r.isMe);
        if (found) myRank = found.rank;
      }
    }

    return {
      isCloud: true,
      rows,
      myRank,
      hasMore: snap.docs.length === LB_PAGE_SIZE
    };
  }

  /** 管理員專屬：讀取所有玩家名單（上限 200 筆，依 ELO 排序） */
  async function adminFetchUsers() {
    if (!isAdmin() || !fb) throw new Error('沒有管理員權限');
    const { collection, query, orderBy, limit, getDocs } = fb.fsMod;
    const snap = await getDocs(query(collection(fb.db, 'users'), orderBy('elo', 'desc'), limit(200)));
    return snap.docs.map(d => {
      const data = d.data();
      return {
        uid: d.id,
        name: data.name || '匿名玩家',
        avatar: data.avatar || '',
        frame: data.equippedFrame || 'none',
        elo: Number.isFinite(data.elo) ? data.elo : 1000,
        wins: Number.isFinite(data.wins) ? data.wins : 0,
        losses: Number.isFinite(data.losses) ? data.losses : 0
      };
    });
  }

  /** 管理員專屬：直接修改指定玩家的 ELO 與勝敗場 */
  async function adminUpdateUser(targetUid, { elo, wins, losses }) {
    if (!isAdmin() || !fb) throw new Error('沒有管理員權限');
    const cleanElo = Math.max(0, Math.min(9999, Math.round(Number(elo))));
    const cleanWins = Math.max(0, Math.min(99999, Math.round(Number(wins))));
    const cleanLosses = Math.max(0, Math.min(99999, Math.round(Number(losses))));
    if (!Number.isFinite(cleanElo) || !Number.isFinite(cleanWins) || !Number.isFinite(cleanLosses)) {
      throw new Error('數值格式錯誤');
    }

    const { doc, updateDoc } = fb.fsMod;
    await updateDoc(doc(fb.db, 'users', targetUid), {
      elo: cleanElo,
      wins: cleanWins,
      losses: cleanLosses
    });

    if (user && targetUid === user.uid) {
      profile = { ...profile, elo: cleanElo, wins: cleanWins, losses: cleanLosses };
      notify();
    }
    return { elo: cleanElo, wins: cleanWins, losses: cleanLosses };
  }

  /** 記錄網站即時在線人數、造訪人次與每日/累積不重複訪客 (UV) */
  async function trackVisit() {
    const ctx = await ensureRTDB();
    if (!ctx) return;
    const { rtdb, dbMod } = ctx;

    try {
      let cid = sessionStorage.getItem('inf_ttt_client_id_v6');
      if (!cid) {
        cid = `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
        sessionStorage.setItem('inf_ttt_client_id_v6', cid);
      }
      const pRef = dbMod.ref(rtdb, `analytics/presence/${cid}`);
      dbMod.onValue(dbMod.ref(rtdb, '.info/connected'), (snap) => {
        if (snap.val() === true) {
          dbMod.onDisconnect(pRef).remove().catch(() => {});
          dbMod.set(pRef, true).catch(() => {});
        }
      });
    } catch (_) {}

    try {
      const today = localTodayKey();
      const updates = {};
      if (!sessionStorage.getItem('inf_ttt_visit_counted')) {
        sessionStorage.setItem('inf_ttt_visit_counted', '1');
        updates['totalVisits'] = dbMod.increment(1);
        updates[`daily/${today}/visits`] = dbMod.increment(1);
      }
      if (localStorage.getItem('inf_ttt_last_uv_date') !== today) {
        localStorage.setItem('inf_ttt_last_uv_date', today);
        updates[`daily/${today}/uv`] = dbMod.increment(1);
      }
      if (!localStorage.getItem('inf_ttt_total_uv_counted')) {
        localStorage.setItem('inf_ttt_total_uv_counted', '1');
        updates['totalUniques'] = dbMod.increment(1);
      }
      if (Object.keys(updates).length) {
        await dbMod.update(dbMod.ref(rtdb, 'analytics'), updates);
      }
    } catch (_) {}
  }

  /** 管理員專屬：即時訂閱網站流量與在線人數 */
  async function adminSubscribeTraffic(cb) {
    if (!isAdmin()) return () => {};
    const ctx = await ensureRTDB();
    if (!ctx) return () => {};
    const { rtdb, dbMod } = ctx;
    const aRef = dbMod.ref(rtdb, 'analytics');
    return dbMod.onValue(aRef, (snap) => {
      const val = snap.val() || {};
      const online = val.presence ? Object.keys(val.presence).length : 0;
      const today = localTodayKey();
      const daily = val.daily || {};
      const todayStat = daily[today] || {};
      const recent = Object.keys(daily)
        .sort((a, b) => b.localeCompare(a))
        .slice(0, 7)
        .map(date => ({
          date,
          visits: daily[date]?.visits || 0,
          uv: daily[date]?.uv || 0
        }));
      cb({
        online,
        todayVisits: todayStat.visits || 0,
        todayUv: todayStat.uv || 0,
        totalVisits: val.totalVisits || 0,
        totalUniques: val.totalUniques || 0,
        recent
      });
    }, () => {});
  }
/** 即時訂閱全站公告 */
  async function subscribeAnnouncement(cb) {
    const ctx = await ensureRTDB();
    if (!ctx) return () => {};
    const { rtdb, dbMod } = ctx;
    const ref = dbMod.ref(rtdb, 'announcement');
    return dbMod.onValue(ref, (snap) => {
      cb(snap.val() || null);
    }, () => {});
  }

  /** 管理員專屬：發布、更新或撤下全站公告 */
  async function adminSaveAnnouncement(payload) {
    if (!isAdmin()) throw new Error('沒有管理員權限');
    const ctx = await ensureRTDB();
    if (!ctx) throw new Error('尚未設定 Realtime Database');
    const { rtdb, dbMod } = ctx;
    const ref = dbMod.ref(rtdb, 'announcement');

    if (!payload) {
      await dbMod.remove(ref);
      return null;
    }

    const title = String(payload.title || '').trim().slice(0, 40);
    const body = String(payload.body || '').trim().slice(0, 500);
    const tag = ['公告', '更新', '活動', '維護'].includes(payload.tag) ? payload.tag : '公告';
    if (!title || !body) throw new Error('請填寫公告標題與內容');

    const data = {
      active: true,
      tag,
      title,
      body,
      popup: Boolean(payload.popup),
      updatedAt: dbMod.serverTimestamp()
    };
    await dbMod.set(ref, data);
    return data;
  }
  return {
    init,
    ensureRTDB,
    subscribe,
    isCloudReady,
    isLoggedIn,
    isAdmin,
    getProfile,
    getUser,
    loginGoogle,
    loginEmail,
    registerEmail,
    logout,
    updateNickname,
    updateAvatar,
    equipStyle,
    recordMatch,
    fetchLeaderboard,
    adminFetchUsers,
    adminUpdateUser,
    trackVisit,
    adminSubscribeTraffic,
    subscribeAnnouncement,
    adminSaveAnnouncement
  };
})();
