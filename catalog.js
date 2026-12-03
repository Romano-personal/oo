/* =================================================================
   全免費造型、特效、棋盤主題目錄 + 段位與 ELO 計算
   (所有項目 price 皆為 0，與現有 cloud.js / firestore.rules 100% 相容)
   ================================================================= */

export const REWARDS = {
  DAILY_COINS: 0,
  LOCAL_WIN: 0,
  AI_WIN: { easy: 0, medium: 0, hard: 0 },
  AI_LOSS: 0,
  ONLINE_WIN: 0,
  ONLINE_LOSS: 0
};

export const SKINS = [
  { id: 'classic', name: '原色極簡', desc: '電光鈷藍與珊瑚緋紅', price: 0, xColor: '#0066ff', oColor: '#ff2e55' },
  { id: 'zen',     name: '墨韻印章', desc: '日系濃墨與朱砂印紅', price: 0, xColor: '#1e293b', oColor: '#dc2626' },
  { id: 'mint',    name: '森系撞色', desc: '森林松綠與暖陽橘紅', price: 0, xColor: '#059669', oColor: '#f97316' },
  { id: 'cyber',   name: '建築雙軌', desc: '俐落鏤空線與八角環', price: 0, xColor: '#0284c7', oColor: '#9333ea' },
  { id: 'crimson', name: '赤焰刃鋒', desc: '銳利幾何刃與雙重炎環', price: 0, xColor: '#e11d48', oColor: '#ea580c' },
  { id: 'gold',    name: '鎏金徽章', desc: '暖金漸層雙層紋飾', price: 0, xColor: '#d97706', oColor: '#ea580c' },
  { id: 'prism',   name: '極光稜鏡', desc: '高飽和多色光譜漸層', price: 0, xColor: '#059669', oColor: '#db2777' },
  { id: 'void',    name: '星環軌道', desc: '核心星環與行星軌道', price: 0, xColor: '#7c3aed', oColor: '#0891b2' }
];

export const EFFECTS = [
  { id: 'confetti',  name: '幾何紙花', desc: '彩色幾何碎片旋轉飛散', price: 0 },
  { id: 'spark',     name: '俐落星塵', desc: '極簡光點精準炸開', price: 0 },
  { id: 'shockwave', name: '能量波紋', desc: '水波震盪環與微塵', price: 0 },
  { id: 'sakura',    name: '落櫻飛舞', desc: '旋轉飄落粉櫻花瓣', price: 0 },
  { id: 'lightning', name: '脈衝電弧', desc: '高對比鋸齒放電效果', price: 0 },
  { id: 'supernova', name: '星芒爆發', desc: '雙層衝擊波與星芒', price: 0 }
];

export const THEMES = [
  { id: 'midnight', name: '極簡紙白', desc: '冷調紙白／深夜藍自適應', price: 0, swatch: 'linear-gradient(135deg,#f5f6f8 50%,#121826 50%)' },
  { id: 'matrix',   name: '鼠尾草綠', desc: '清爽草木綠與墨綠夜色', price: 0, swatch: 'linear-gradient(135deg,#eef4ef 50%,#0b1f15 50%)' },
  { id: 'sunset',   name: '奶油拿鐵', desc: '暖杏奶油與絲絨紫夜', price: 0, swatch: 'linear-gradient(135deg,#f8f3ed 50%,#231427 50%)' },
  { id: 'obsidian', name: '建築水泥', desc: '清水模灰與純黑 OLED', price: 0, swatch: 'linear-gradient(135deg,#dee2e6 50%,#0a0a0d 50%)' },
  { id: 'sakura',   name: '晨霧櫻粉', desc: '淡雅櫻霧與深玫瑰夜色', price: 0, swatch: 'linear-gradient(135deg,#faf2f4 50%,#26121b 50%)' }
];

export const getSkin = (id) => SKINS.find(s => s.id === id) || SKINS[0];
export const getEffect = (id) => EFFECTS.find(e => e.id === id) || EFFECTS[0];
export const getTheme = (id) => THEMES.find(t => t.id === id) || THEMES[0];

/** 外觀視窗特效向量圖示 */
export function renderEffectIcon(fxId) {
  if (fxId === 'confetti') {
    return `<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><rect x="4" y="5" width="4" height="4" transform="rotate(20 6 7)" fill="#0066ff"/><circle cx="17" cy="7" r="2.2" fill="#ff2e55"/><polygon points="12,12 15,18 9,18" fill="#f59e0b"/><rect x="16" y="15" width="3.5" height="3.5" transform="rotate(-18 17 17)" fill="#10b981"/></svg>`;
  }
  if (fxId === 'shockwave') {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="var(--color-x)" stroke-width="1.8"><circle cx="12" cy="12" r="9" opacity="0.35"/><circle cx="12" cy="12" r="5.5" opacity="0.7"/><circle cx="12" cy="12" r="2" fill="var(--color-x)"/></svg>`;
  }
  if (fxId === 'sakura') {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="1.8"><path d="M12 4c2 2.5 2 5.5 0 8-2-2.5-2-5.5 0-8zM20 12c-2.5 2-5.5 2-8 0 2.5-2 5.5-2 8 0zM12 20c-2-2.5-2-5.5 0-8 2 2.5 2 5.5 0 8zM4 12c2.5-2 5.5-2 8 0-2.5 2-5.5 2-8 0z"/></svg>`;
  }
  if (fxId === 'lightning') {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2" stroke-linejoin="round"><polygon points="13 2 4 14 12 14 11 22 20 10 12 10 13 2"/></svg>`;
  }
  if (fxId === 'supernova') {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="#7c3aed" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/><circle cx="12" cy="12" r="3"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24" fill="none" stroke="var(--color-x)" stroke-width="1.8" stroke-linecap="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/></svg>`;
}

/** 依造型與角色回傳高對比俐落 SVG（支援淺深色自適應） */
export function renderPieceSVG(player, skinId = 'classic') {
  const skin = getSkin(skinId);
  const color = (skin.id === 'zen' && player === 'X')
    ? 'var(--text-main)'
    : (player === 'X' ? skin.xColor : skin.oColor);

  if (skin.id === 'zen') {
    if (player === 'X') {
      return `<svg class="piece-svg" viewBox="0 0 100 100">
        <line x1="21" y1="21" x2="79" y2="79" stroke="${color}" stroke-width="14" stroke-linecap="round"/>
        <line x1="79" y1="21" x2="21" y2="79" stroke="${color}" stroke-width="14" stroke-linecap="round"/>
      </svg>`;
    }
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <rect x="18" y="18" width="64" height="64" rx="18" fill="none" stroke="${color}" stroke-width="11"/>
      <circle cx="50" cy="50" r="14" fill="${color}"/>
    </svg>`;
  }

  if (skin.id === 'cyber') {
    if (player === 'X') {
      return `<svg class="piece-svg" viewBox="0 0 100 100">
        <line x1="20" y1="20" x2="80" y2="80" stroke="${color}" stroke-width="15" stroke-linecap="square"/>
        <line x1="80" y1="20" x2="20" y2="80" stroke="${color}" stroke-width="15" stroke-linecap="square"/>
        <line x1="20" y1="20" x2="80" y2="80" stroke="var(--cell-bg)" stroke-width="4.5"/>
        <line x1="80" y1="20" x2="20" y2="80" stroke="var(--cell-bg)" stroke-width="4.5"/>
      </svg>`;
    }
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <polygon points="34,14 66,14 86,34 86,66 66,86 34,86 14,66 14,34" fill="none" stroke="${color}" stroke-width="10"/>
      <circle cx="50" cy="50" r="18" fill="none" stroke="${color}" stroke-width="4" stroke-dasharray="10 6"/>
    </svg>`;
  }

  if (skin.id === 'crimson') {
    if (player === 'X') {
      return `<svg class="piece-svg" viewBox="0 0 100 100">
        <polygon points="15,24 24,15 85,76 76,85" fill="${color}"/>
        <polygon points="85,24 76,15 15,76 24,85" fill="${color}"/>
        <circle cx="50" cy="50" r="6" fill="var(--cell-bg)"/>
      </svg>`;
    }
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="34" fill="none" stroke="${color}" stroke-width="11"/>
      <circle cx="50" cy="50" r="20" fill="none" stroke="${color}" stroke-width="3.5" opacity="0.45"/>
    </svg>`;
  }

  if (skin.id === 'gold') {
    const grad = player === 'X' ? 'url(#grad-gold-x)' : 'url(#grad-gold-o)';
    if (player === 'X') {
      return `<svg class="piece-svg" viewBox="0 0 100 100">
        <line x1="20" y1="20" x2="80" y2="80" stroke="${grad}" stroke-width="14" stroke-linecap="round"/>
        <line x1="80" y1="20" x2="20" y2="80" stroke="${grad}" stroke-width="14" stroke-linecap="round"/>
        <polygon points="50,37 63,50 50,63 37,50" fill="var(--cell-bg)" stroke="${grad}" stroke-width="4"/>
      </svg>`;
    }
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="33" fill="none" stroke="${grad}" stroke-width="12"/>
      <circle cx="50" cy="50" r="20" fill="none" stroke="${grad}" stroke-width="3" opacity="0.65"/>
    </svg>`;
  }

  if (skin.id === 'prism') {
    const grad = player === 'X' ? 'url(#grad-prism-x)' : 'url(#grad-prism-o)';
    if (player === 'X') {
      return `<svg class="piece-svg" viewBox="0 0 100 100">
        <line x1="19" y1="19" x2="81" y2="81" stroke="${grad}" stroke-width="14" stroke-linecap="round"/>
        <line x1="81" y1="19" x2="19" y2="81" stroke="${grad}" stroke-width="14" stroke-linecap="round"/>
      </svg>`;
    }
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="33" fill="none" stroke="${grad}" stroke-width="13"/>
    </svg>`;
  }

  if (skin.id === 'void') {
    if (player === 'X') {
      return `<svg class="piece-svg" viewBox="0 0 100 100">
        <line x1="20" y1="20" x2="80" y2="80" stroke="${color}" stroke-width="12" stroke-linecap="round"/>
        <line x1="80" y1="20" x2="20" y2="80" stroke="${color}" stroke-width="12" stroke-linecap="round"/>
        <circle cx="50" cy="50" r="14" fill="var(--cell-bg)" stroke="${color}" stroke-width="4.5"/>
      </svg>`;
    }
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="31" fill="none" stroke="${color}" stroke-width="10"/>
      <ellipse cx="50" cy="50" rx="40" ry="15" transform="rotate(-30 50 50)" fill="none" stroke="${color}" stroke-width="3.5" opacity="0.7"/>
    </svg>`;
  }

  // classic / mint
  if (player === 'X') {
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <line x1="20" y1="20" x2="80" y2="80" stroke="${color}" stroke-width="13" stroke-linecap="round"/>
      <line x1="80" y1="20" x2="20" y2="80" stroke="${color}" stroke-width="13" stroke-linecap="round"/>
    </svg>`;
  }
  return `<svg class="piece-svg" viewBox="0 0 100 100">
    <circle cx="50" cy="50" r="32" fill="none" stroke="${color}" stroke-width="13"/>
  </svg>`;
}

export function calcEloDelta(myElo, oppElo, didWin) {
  const expected = 1 / (1 + Math.pow(10, (oppElo - myElo) / 400));
  const raw = Math.round(32 * ((didWin ? 1 : 0) - expected));
  return Math.max(-35, Math.min(35, raw === 0 ? (didWin ? 1 : -1) : raw));
}

export function getRankInfo(elo) {
  if (elo >= 1600) return { label: '宗師', color: '#e11d48' };
  if (elo >= 1400) return { label: '鑽石', color: '#0284c7' };
  if (elo >= 1200) return { label: '白金', color: '#059669' };
  if (elo >= 1050) return { label: '黃金', color: '#d97706' };
  if (elo >= 900)  return { label: '白銀', color: '#64748b' };
  return { label: '青銅', color: '#c2410c' };
}

export function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
