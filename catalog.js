/* =================================================================
   全免費外觀目錄：10 款棋子、10 種專屬消失特效、6 種連線動畫、5 套主題、8 款頭像框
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
  { id: 'classic',   name: '原色極簡', desc: '俐落電光藍與珊瑚紅',   price: 0, xColor: '#0066ff', oColor: '#ff2e55' },
  { id: 'cyber',     name: '賽博雙刃', desc: '漸層機甲切線與戰術環', price: 0, xColor: '#0284c7', oColor: '#9333ea' },
  { id: 'flame',     name: '熾炎龍刃', desc: '烈焰交叉鋒刃與雙炎輪', price: 0, xColor: '#ea580c', oColor: '#e11d48' },
  { id: 'crystal',   name: '冰晶稜鑽', desc: '多面體晶鑽與六角秘環', price: 0, xColor: '#0284c7', oColor: '#db2777' },
  { id: 'celestial', name: '星界星盤', desc: '四角星芒與天體星軌環', price: 0, xColor: '#6366f1', oColor: '#e11d48' },
  { id: 'shuriken',  name: '影刃風車', desc: '四刃手里劍與雙月刃環', price: 0, xColor: '#1e293b', oColor: '#e11d48' },
  { id: 'gold',      name: '皇家鎏金', desc: '鎏金菱徽與王冠紋飾環', price: 0, xColor: '#d97706', oColor: '#b45309' },
  { id: 'prism',     name: '極光稜鏡', desc: '雙層光譜霓虹折射紋',   price: 0, xColor: '#059669', oColor: '#db2777' },
  { id: 'void',      name: '黑洞視界', desc: '奇點十字與引力吸積盤', price: 0, xColor: '#7c3aed', oColor: '#0891b2' },
  { id: 'zen',       name: '墨韻朱印', desc: '日系書道筆鋒與朱砂印', price: 0, xColor: '#1e293b', oColor: '#dc2626' }
];

export const EFFECTS = [
  { id: 'vortex',    name: '黑洞吞噬', desc: '棋子旋轉吸入奇點坍縮', price: 0 },
  { id: 'shatter',   name: '碎晶崩裂', desc: '棋子龜裂炸成冰晶碎片', price: 0 },
  { id: 'ember',     name: '熾焰焚毀', desc: '化為炙熱火星升騰燃盡', price: 0 },
  { id: 'pixel',     name: '故障解體', desc: '數位雜訊閃爍方塊消散', price: 0 },
  { id: 'lightning', name: '雷擊汽化', desc: '高壓電弧瞬間擊碎消散', price: 0 },
  { id: 'supernova', name: '超新星爆', desc: '棋子膨脹閃爆雙衝擊波', price: 0 },
  { id: 'sakura',    name: '落櫻消散', desc: '隨風化作粉櫻花瓣飄散', price: 0 },
  { id: 'shockwave', name: '波紋消逝', desc: '擴散能量震盪環與微塵', price: 0 },
  { id: 'confetti',  name: '幾何碎散', desc: '彩色幾何碎片旋轉飛散', price: 0 },
  { id: 'spark',     name: '俐落星塵', desc: '極簡光點俐落炸開消失', price: 0 }
];

export const WIN_FX = [
  { id: 'laser',     name: '雙重雷射', desc: '高能外暈搭配白熱核心', price: 0 },
  { id: 'lightning', name: '雷電貫穿', desc: '高壓鋸齒電弧閃爍擊穿', price: 0 },
  { id: 'prism',     name: '極光虹橋', desc: '多色流彩漸層搭配星塵', price: 0 },
  { id: 'flame',     name: '烈焰斬擊', desc: '熾熱金紅光刃伴隨火星', price: 0 },
  { id: 'pulse',     name: '雙向脈衝', desc: '流光波紋與三點震盪環', price: 0 },
  { id: 'classic',   name: '極簡光束', desc: '俐落單色貫穿三子連線', price: 0 }
];

export const THEMES = [
  {
    id: 'midnight', name: '極簡紙白', desc: '冷調紙白／深夜極光', price: 0,
    preview: { bg: '#e5eaf2', cell: '#ffffff', orbA: '#3b82f6', orbB: '#f43f5e' }
  },
  {
    id: 'matrix', name: '鼠尾草綠', desc: '清爽草木／墨綠流光', price: 0,
    preview: { bg: '#d7e6da', cell: '#fcfefd', orbA: '#10b981', orbB: '#06b6d4' }
  },
  {
    id: 'sunset', name: '奶油拿鐵', desc: '暖杏拿鐵／絲絨落日', price: 0,
    preview: { bg: '#e9dbcc', cell: '#fffcf8', orbA: '#f97316', orbB: '#ec4899' }
  },
  {
    id: 'obsidian', name: '建築水泥', desc: '清水模灰／純黑 OLED', price: 0,
    preview: { bg: '#cfd6de', cell: '#ffffff', orbA: '#475569', orbB: '#0ea5e9' }
  },
  {
    id: 'sakura', name: '晨霧櫻粉', desc: '淡雅櫻霧／深玫瑰夜', price: 0,
    preview: { bg: '#edd7de', cell: '#fffcfd', orbA: '#f43f5e', orbB: '#a855f7' }
  }
];

export const FRAMES = [
  { id: 'none',   name: '極簡無框', desc: '純淨俐落圓角邊界',   price: 0 },
  { id: 'neon',   name: '霓虹流光', desc: '藍紅雙色極速旋光環', price: 0 },
  { id: 'gold',   name: '王者鎏金', desc: '奢華流動金屬光澤環', price: 0 },
  { id: 'prism',  name: '彩虹稜鏡', desc: '全光譜動態流彩光環', price: 0 },
  { id: 'flame',  name: '熾熱烈焰', desc: '灼熱赤金能量旋轉環', price: 0 },
  { id: 'sakura', name: '落櫻粉環', desc: '柔和粉櫻花霧光澤環', price: 0 },
  { id: 'cyber',  name: '賽博脈衝', desc: '機甲刻度青紫分段環', price: 0 },
  { id: 'void',   name: '虛空星蝕', desc: '深紫電藍星雲渦流環', price: 0 }
];

export const getSkin   = (id) => SKINS.find(s => s.id === id)   || SKINS[0];
export const getEffect = (id) => EFFECTS.find(e => e.id === id) || EFFECTS[0];
export const getWinFx  = (id) => WIN_FX.find(w => w.id === id)  || WIN_FX[0];
export const getTheme  = (id) => THEMES.find(t => t.id === id)  || THEMES[0];
export const getFrame  = (id) => FRAMES.find(f => f.id === id)  || FRAMES[0];

export function renderThemePreview(themeId) {
  const t = getTheme(themeId);
  const { bg, cell, orbA, orbB } = t.preview;
  return `<svg class="theme-board-svg" viewBox="0 0 64 64" fill="none">
    <rect width="64" height="64" rx="12" fill="${bg}"/>
    <circle cx="14" cy="14" r="24" fill="${orbA}" opacity="0.28"/>
    <circle cx="52" cy="52" r="24" fill="${orbB}" opacity="0.28"/>
    <rect x="6"  y="6"  width="15" height="15" rx="4" fill="${cell}"/>
    <rect x="24.5" y="6"  width="15" height="15" rx="4" fill="${cell}"/>
    <rect x="43" y="6"  width="15" height="15" rx="4" fill="${cell}"/>
    <rect x="6"  y="24.5" width="15" height="15" rx="4" fill="${cell}"/>
    <rect x="24.5" y="24.5" width="15" height="15" rx="4" fill="${cell}"/>
    <rect x="43" y="24.5" width="15" height="15" rx="4" fill="${cell}"/>
    <rect x="6"  y="43" width="15" height="15" rx="4" fill="${cell}"/>
    <rect x="24.5" y="43" width="15" height="15" rx="4" fill="${cell}"/>
    <rect x="43" y="43" width="15" height="15" rx="4" fill="${cell}"/>
    <path d="M10 10L17 17M17 10L10 17" stroke="${orbA}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="32" cy="32" r="4.2" stroke="${orbB}" stroke-width="2.4"/>
    <path d="M47 47L54 54M54 47L47 54" stroke="${orbA}" stroke-width="2.4" stroke-linecap="round"/>
  </svg>`;
}

export function renderEffectIcon(fxId) {
  if (fxId === 'vortex') {
    return `<svg class="fx-icon-svg" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" stroke-width="1.9" stroke-linecap="round"><path d="M12 12a2 2 0 1 0 2-2 4.5 4.5 0 1 0-4.5 4.5A7.5 7.5 0 1 0 19.5 12"/><circle cx="12" cy="12" r="1.8" fill="#7c3aed"/></svg>`;
  }
  if (fxId === 'shatter') {
    return `<svg class="fx-icon-svg" viewBox="0 0 24 24" fill="none"><polygon points="12,3 17,9 11,11" fill="#38bdf8"/><polygon points="5,10 10,12 7,19" fill="#0284c7"/><polygon points="14,12 20,14 15,21" fill="#6366f1"/></svg>`;
  }
  if (fxId === 'ember') {
    return `<svg class="fx-icon-svg" viewBox="0 0 24 24" fill="none"><path d="M12 3c2.8 4 5 6.4 5 10a5 5 0 1 1-10 0c0-2.5 1.3-4.6 3-6.5.2 2 1.2 3 2 3.2-.5-2.2-.3-4.5 0-6.7z" fill="#f97316"/><circle cx="18" cy="6" r="1.6" fill="#facc15"/><circle cx="6" cy="8" r="1.3" fill="#ef4444"/></svg>`;
  }
  if (fxId === 'pixel') {
    return `<svg class="fx-icon-svg" viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="5" height="5" fill="#06b6d4"/><rect x="11" y="6" width="4" height="4" fill="#0066ff"/><rect x="16" y="12" width="4" height="4" fill="#8b5cf6"/><rect x="7" y="13" width="5" height="5" fill="#ff2e55"/><rect x="14" y="18" width="3" height="3" fill="#10b981"/></svg>`;
  }
  if (fxId === 'lightning') {
    return `<svg class="fx-icon-svg" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2" stroke-linejoin="round"><polygon points="13 2 4 14 12 14 11 22 20 10 12 10 13 2"/></svg>`;
  }
  if (fxId === 'supernova') {
    return `<svg class="fx-icon-svg" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/><circle cx="12" cy="12" r="3"/></svg>`;
  }
  if (fxId === 'sakura') {
    return `<svg class="fx-icon-svg" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="1.8"><path d="M12 4c2 2.5 2 5.5 0 8-2-2.5-2-5.5 0-8zM20 12c-2.5 2-5.5 2-8 0 2.5-2 5.5-2 8 0zM12 20c-2-2.5-2-5.5 0-8 2 2.5 2 5.5 0 8zM4 12c2.5-2 5.5-2 8 0-2.5 2-5.5 2-8 0z"/></svg>`;
  }
  if (fxId === 'shockwave') {
    return `<svg class="fx-icon-svg" viewBox="0 0 24 24" fill="none" stroke="var(--color-x)" stroke-width="1.8"><circle cx="12" cy="12" r="9" opacity="0.35"/><circle cx="12" cy="12" r="5.5" opacity="0.7"/><circle cx="12" cy="12" r="2.2" fill="var(--color-x)"/></svg>`;
  }
  if (fxId === 'confetti') {
    return `<svg class="fx-icon-svg" viewBox="0 0 24 24" fill="none"><rect x="4" y="5" width="4.2" height="4.2" transform="rotate(20 6 7)" fill="#0066ff"/><circle cx="17" cy="7" r="2.3" fill="#ff2e55"/><polygon points="12,11 15.5,18 8.5,18" fill="#f59e0b"/><rect x="16" y="15" width="3.8" height="3.8" transform="rotate(-18 17 17)" fill="#10b981"/></svg>`;
  }
  return `<svg class="fx-icon-svg" viewBox="0 0 24 24" fill="none" stroke="var(--color-x)" stroke-width="1.8" stroke-linecap="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/></svg>`;
}

export function renderWinFxPreview(winFxId) {
  if (winFxId === 'laser') {
    return `<svg class="winfx-svg" viewBox="0 0 120 36" fill="none">
      <line x1="12" y1="18" x2="108" y2="18" stroke="#0066ff" stroke-width="12" stroke-linecap="round" opacity="0.3"/>
      <line x1="12" y1="18" x2="108" y2="18" stroke="#0066ff" stroke-width="6" stroke-linecap="round"/>
      <line x1="14" y1="18" x2="106" y2="18" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`;
  }
  if (winFxId === 'lightning') {
    return `<svg class="winfx-svg" viewBox="0 0 120 36" fill="none">
      <polyline points="10,20 28,10 44,24 62,11 78,24 96,12 110,18" stroke="#f59e0b" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity="0.32"/>
      <polyline points="10,20 28,10 44,24 62,11 78,24 96,12 110,18" stroke="#d97706" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }
  if (winFxId === 'prism') {
    return `<svg class="winfx-svg" viewBox="0 0 120 36" fill="none">
      <defs>
        <linearGradient id="prev-win-prism" gradientUnits="userSpaceOnUse" x1="12" y1="18" x2="108" y2="18">
          <stop offset="0%" stop-color="#38bdf8" />
          <stop offset="33%" stop-color="#8b5cf6" />
          <stop offset="66%" stop-color="#ec4899" />
          <stop offset="100%" stop-color="#f59e0b" />
        </linearGradient>
      </defs>
      <line x1="12" y1="18" x2="108" y2="18" stroke="url(#prev-win-prism)" stroke-width="12" stroke-linecap="round" opacity="0.32"/>
      <line x1="12" y1="18" x2="108" y2="18" stroke="url(#prev-win-prism)" stroke-width="6" stroke-linecap="round"/>
    </svg>`;
  }
  if (winFxId === 'flame') {
    return `<svg class="winfx-svg" viewBox="0 0 120 36" fill="none">
      <defs>
        <linearGradient id="prev-win-flame" gradientUnits="userSpaceOnUse" x1="12" y1="18" x2="108" y2="18">
          <stop offset="0%" stop-color="#fef08a" />
          <stop offset="45%" stop-color="#f97316" />
          <stop offset="100%" stop-color="#dc2626" />
        </linearGradient>
      </defs>
      <line x1="12" y1="18" x2="108" y2="18" stroke="url(#prev-win-flame)" stroke-width="11" stroke-linecap="round" opacity="0.35"/>
      <line x1="12" y1="18" x2="108" y2="18" stroke="url(#prev-win-flame)" stroke-width="5.5" stroke-linecap="round"/>
      <circle cx="36" cy="9" r="2.2" fill="#f97316"/><circle cx="72" cy="8" r="2.5" fill="#facc15"/><circle cx="94" cy="27" r="2" fill="#ef4444"/>
    </svg>`;
  }
  if (winFxId === 'pulse') {
    return `<svg class="winfx-svg" viewBox="0 0 120 36" fill="none">
      <line x1="14" y1="18" x2="106" y2="18" stroke="#0066ff" stroke-width="5" stroke-dasharray="12 8" stroke-linecap="round"/>
      <circle cx="20" cy="18" r="8" stroke="#0066ff" stroke-width="2" opacity="0.5"/>
      <circle cx="60" cy="18" r="8" stroke="#0066ff" stroke-width="2" opacity="0.5"/>
      <circle cx="100" cy="18" r="8" stroke="#0066ff" stroke-width="2" opacity="0.5"/>
    </svg>`;
  }
  return `<svg class="winfx-svg" viewBox="0 0 120 36" fill="none">
    <line x1="14" y1="18" x2="106" y2="18" stroke="var(--color-x)" stroke-width="6.5" stroke-linecap="round"/>
  </svg>`;
}

export function renderPieceSVG(player, skinId = 'classic') {
  const skin = getSkin(skinId);
  const adaptiveInk = 'var(--text-main)';

  if (skin.id === 'cyber') {
    const g = player === 'X' ? 'url(#grad-cyber-x)' : 'url(#grad-cyber-o)';
    if (player === 'X') {
      return `<svg class="piece-svg" viewBox="0 0 100 100">
        <path d="M16 24L24 16L84 76L76 84Z" fill="${g}"/>
        <path d="M84 24L76 16L16 76L24 84Z" fill="${g}"/>
        <path d="M23 23L77 77M77 23L23 77" stroke="var(--cell-solid)" stroke-width="3.2"/>
        <polygon points="50,38 62,50 50,62 38,50" fill="var(--cell-solid)" stroke="${g}" stroke-width="4"/>
      </svg>`;
    }
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <polygon points="34,12 66,12 88,34 88,66 66,88 34,88 12,66 12,34" fill="none" stroke="${g}" stroke-width="9.5"/>
      <polygon points="39,23 61,23 77,39 77,61 61,77 39,77 23,61 23,39" fill="none" stroke="${g}" stroke-width="3" stroke-dasharray="12 7" opacity="0.8"/>
      <circle cx="50" cy="50" r="7" fill="${g}"/>
    </svg>`;
  }

  if (skin.id === 'flame') {
    const g = player === 'X' ? 'url(#grad-flame-x)' : 'url(#grad-flame-o)';
    if (player === 'X') {
      return `<svg class="piece-svg" viewBox="0 0 100 100">
        <path d="M14 14 Q50 38 86 86 Q62 50 14 14 Z" fill="${g}"/>
        <path d="M86 14 Q62 50 14 86 Q38 50 86 14 Z" fill="${g}"/>
        <path d="M20 20 L80 80 M80 20 L20 80" stroke="${g}" stroke-width="10" stroke-linecap="round"/>
        <polygon points="50,33 57,43 67,50 57,57 50,67 43,57 33,50 43,43" fill="var(--cell-solid)"/>
        <circle cx="50" cy="50" r="6" fill="${g}"/>
      </svg>`;
    }
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="35" fill="none" stroke="${g}" stroke-width="11"/>
      <circle cx="50" cy="50" r="24" fill="none" stroke="${g}" stroke-width="3.5" stroke-dasharray="16 8" opacity="0.75"/>
      <path d="M50 8 L55 18 L45 18 Z M92 50 L82 55 L82 45 Z M50 92 L45 82 L55 82 Z M8 50 L18 45 L18 55 Z" fill="${g}"/>
    </svg>`;
  }

  if (skin.id === 'crystal') {
    const g = player === 'X' ? 'url(#grad-crystal-x)' : 'url(#grad-crystal-o)';
    if (player === 'X') {
      return `<svg class="piece-svg" viewBox="0 0 100 100">
        <polygon points="15,15 36,24 50,40 64,24 85,15 76,36 60,50 76,64 85,85 64,76 50,60 36,76 15,85 24,64 40,50 24,36" fill="${g}"/>
        <polygon points="50,38 62,50 50,62 38,50" fill="var(--cell-solid)"/>
      </svg>`;
    }
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <polygon points="50,11 84,30 84,70 50,89 16,70 16,30" fill="none" stroke="${g}" stroke-width="10" stroke-linejoin="round"/>
      <polygon points="50,24 72,37 72,63 50,76 28,63 28,37" fill="none" stroke="${g}" stroke-width="3" opacity="0.6"/>
      <polygon points="50,39 60,50 50,61 40,50" fill="${g}"/>
    </svg>`;
  }

  if (skin.id === 'celestial') {
    const g = player === 'X' ? 'url(#grad-celestial-x)' : 'url(#grad-celestial-o)';
    if (player === 'X') {
      return `<svg class="piece-svg" viewBox="0 0 100 100">
        <path d="M20 20L80 80M80 20L20 80" stroke="${g}" stroke-width="11" stroke-linecap="round"/>
        <path d="M50 10 Q54 44 90 50 Q54 56 50 90 Q46 56 10 50 Q46 44 50 10 Z" fill="${g}" opacity="0.32"/>
        <circle cx="50" cy="50" r="10" fill="var(--cell-solid)" stroke="${g}" stroke-width="4"/>
      </svg>`;
    }
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="32" fill="none" stroke="${g}" stroke-width="9.5"/>
      <ellipse cx="50" cy="50" rx="43" ry="15" transform="rotate(-32 50 50)" fill="none" stroke="${g}" stroke-width="3.5"/>
      <circle cx="84" cy="28" r="5.5" fill="${g}"/>
      <circle cx="16" cy="72" r="4" fill="${g}" opacity="0.7"/>
    </svg>`;
  }

  if (skin.id === 'shuriken') {
    if (player === 'X') {
      return `<svg class="piece-svg" viewBox="0 0 100 100">
        <path d="M50 8 L61 39 L92 50 L61 61 L50 92 L39 61 L8 50 L39 39 Z" fill="${adaptiveInk}" transform="rotate(45 50 50)"/>
        <circle cx="50" cy="50" r="11" fill="var(--cell-solid)"/>
        <circle cx="50" cy="50" r="4.5" fill="#e11d48"/>
      </svg>`;
    }
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="33" fill="none" stroke="#e11d48" stroke-width="10" stroke-dasharray="84 20" stroke-linecap="round"/>
      <circle cx="50" cy="50" r="21" fill="none" stroke="${adaptiveInk}" stroke-width="4" stroke-dasharray="48 18" stroke-linecap="round"/>
      <circle cx="50" cy="50" r="6" fill="#e11d48"/>
    </svg>`;
  }

  if (skin.id === 'gold') {
    const g = player === 'X' ? 'url(#grad-gold-x)' : 'url(#grad-gold-o)';
    if (player === 'X') {
      return `<svg class="piece-svg" viewBox="0 0 100 100">
        <line x1="20" y1="20" x2="80" y2="80" stroke="${g}" stroke-width="14" stroke-linecap="round"/>
        <line x1="80" y1="20" x2="20" y2="80" stroke="${g}" stroke-width="14" stroke-linecap="round"/>
        <polygon points="50,34 66,50 50,66 34,50" fill="var(--cell-solid)" stroke="${g}" stroke-width="4.5"/>
        <circle cx="50" cy="50" r="5.5" fill="${g}"/>
      </svg>`;
    }
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="34" fill="none" stroke="${g}" stroke-width="11"/>
      <circle cx="50" cy="50" r="22" fill="none" stroke="${g}" stroke-width="3" stroke-dasharray="6 5"/>
      <polygon points="50,8 56,17 44,17" fill="${g}"/>
    </svg>`;
  }

  if (skin.id === 'prism') {
    const g = player === 'X' ? 'url(#grad-prism-x)' : 'url(#grad-prism-o)';
    if (player === 'X') {
      return `<svg class="piece-svg" viewBox="0 0 100 100">
        <line x1="18" y1="18" x2="82" y2="82" stroke="${g}" stroke-width="16" stroke-linecap="round" opacity="0.28"/>
        <line x1="82" y1="18" x2="18" y2="82" stroke="${g}" stroke-width="16" stroke-linecap="round" opacity="0.28"/>
        <line x1="21" y1="21" x2="79" y2="79" stroke="${g}" stroke-width="11" stroke-linecap="round"/>
        <line x1="79" y1="21" x2="21" y2="79" stroke="${g}" stroke-width="11" stroke-linecap="round"/>
      </svg>`;
    }
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="34" fill="none" stroke="${g}" stroke-width="16" opacity="0.26"/>
      <circle cx="50" cy="50" r="34" fill="none" stroke="${g}" stroke-width="10"/>
    </svg>`;
  }

  if (skin.id === 'void') {
    const c = player === 'X' ? skin.xColor : skin.oColor;
    if (player === 'X') {
      return `<svg class="piece-svg" viewBox="0 0 100 100">
        <line x1="18" y1="18" x2="82" y2="82" stroke="${c}" stroke-width="12" stroke-linecap="round"/>
        <line x1="82" y1="18" x2="18" y2="82" stroke="${c}" stroke-width="12" stroke-linecap="round"/>
        <circle cx="50" cy="50" r="16" fill="var(--cell-solid)" stroke="${c}" stroke-width="4.5"/>
        <circle cx="50" cy="50" r="7" fill="${c}"/>
      </svg>`;
    }
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="29" fill="none" stroke="${c}" stroke-width="10"/>
      <ellipse cx="50" cy="50" rx="42" ry="13" transform="rotate(-26 50 50)" fill="none" stroke="${c}" stroke-width="3.5"/>
      <ellipse cx="50" cy="50" rx="42" ry="13" transform="rotate(26 50 50)" fill="none" stroke="${c}" stroke-width="2.5" opacity="0.5"/>
    </svg>`;
  }

  if (skin.id === 'zen') {
    if (player === 'X') {
      return `<svg class="piece-svg" viewBox="0 0 100 100">
        <line x1="21" y1="21" x2="79" y2="79" stroke="${adaptiveInk}" stroke-width="14" stroke-linecap="round"/>
        <line x1="79" y1="21" x2="21" y2="79" stroke="${adaptiveInk}" stroke-width="14" stroke-linecap="round"/>
      </svg>`;
    }
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <rect x="17" y="17" width="66" height="66" rx="18" fill="none" stroke="#dc2626" stroke-width="10.5"/>
      <circle cx="50" cy="50" r="14" fill="#dc2626"/>
    </svg>`;
  }

  if (player === 'X') {
    return `<svg class="piece-svg" viewBox="0 0 100 100">
      <line x1="20" y1="20" x2="80" y2="80" stroke="${skin.xColor}" stroke-width="13" stroke-linecap="round"/>
      <line x1="80" y1="20" x2="20" y2="80" stroke="${skin.xColor}" stroke-width="13" stroke-linecap="round"/>
    </svg>`;
  }
  return `<svg class="piece-svg" viewBox="0 0 100 100">
    <circle cx="50" cy="50" r="32" fill="none" stroke="${skin.oColor}" stroke-width="13"/>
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
