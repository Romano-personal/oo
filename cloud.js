/* =================================================================
   雲端帳號、免費外觀同步（含大頭照與頭像框）、無限分頁全球排行榜
   ================================================================= */
import { SKINS, EFFECTS, THEMES, FRAMES, REWARDS, calcEloDelta } from './catalog.js';

// ⚠️ 請將你原本 cloud.js 裡已填好的 6 行 Firebase 金鑰貼回這裡
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDKhsEig3W2IPNCCFR9BH09zPH7d1j191Y",
authDomain: "ooxx-6110a.firebaseapp.com",
projectId: "ooxx-6110a",
storageBucket: "ooxx-6110a.firebasestorage.app",
messagingSenderId: "1028717778465",
appId: "1:1028717778465:web:4bad736c24ff107f17b560",
measurementId: "G-SEPEFPFR4D"
};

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
    equippedFx: 'confetti',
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

export const Cloud = (() => {
  const hasConfig = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
  let fb = null;
  let user = null;
  let profile = loadLocalProfile();
  let lbLastDoc = null;
  let lbLoadedCount = 0;
  const listeners = new Set();

  function notify() {
    listeners.forEach(fn => {
      try { fn(profile, user); } catch (_) {}
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    fn(profile, user);
  }

  async function init() {
    if (!hasConfig) {
      notify();
      return;
    }
    try {
      const [appMod, authMod, fsMod] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js'),
        import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js')
      ]);

      const app = appMod.initializeApp(FIREBASE_CONFIG);
      const auth = authMod.getAuth(app);
      const db = fsMod.getFirestore(app);
      fb = { auth, db, authMod, fsMod };

      authMod.onAuthStateChanged(auth, async (u) => {
        user = u;
        if (u) {
          await syncOrCreateCloudProfile(u);
        } else {
          profile = loadLocalProfile();
          notify();
        }
      });
    } catch (err) {
      console.warn('Firebase 載入失敗，自動切換本地模式:', err);
      notify();
    }
  }

  async function syncOrCreateCloudProfile(u) {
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
    notify();
  }

  function isCloudReady() { return Boolean(fb); }
  function isLoggedIn() { return Boolean(fb && user); }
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
    if (type === 'themes')  return { item: THEMES.find(x => x.id === id),  eqKey: 'equippedTheme' };
    return { item: FRAMES.find(x => x.id === id), eqKey: 'equippedFrame' };
  }

  /** 全外觀免費即時切換並同步雲端 */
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

  /** 對戰結算（更新勝敗場與線上排位 ELO） */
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

  /** 查詢全球排行榜（每次載入 30 名，支援無限往後翻頁與查詢自己的精準排名） */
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

    // 僅在第一次載入時查詢自己在全球的精準名次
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

  return {
    init,
    subscribe,
    isCloudReady,
    isLoggedIn,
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
    fetchLeaderboard
  };
})();
