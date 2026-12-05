/* =================================================================
   主程式 v10（最終完整版）：
   RTDB 先同步再交易搶房、獨立排隊池秒配（含伺服器校時防誤殺）、
   重力旋轉、10種獨立消失動畫、6種連線動畫、新玩家推薦登入、即時流量監控
   ================================================================= */
import {
  SKINS, EFFECTS, WIN_FX, THEMES, FRAMES,
  getSkin, renderPieceSVG, renderEffectIcon, renderWinFxPreview, renderThemePreview, getRankInfo
} from './catalog.js?v=7';
import { Cloud } from './cloud.js?v=7';

const MODE_STORAGE_KEY = 'inf_ttt_color_mode_v4';
const STREAK_KEY = 'inf_ttt_streak_v4';
const WELCOME_KEY = 'inf_ttt_welcomed_v1';
const BLITZ_MS = 6000;
const BLIND_DELAY_MS = 1100;
const QUICK_MATCH_WAIT_MS = 8000;

/* =================================================================
   1. PWA 註冊與自動更新（維持使用你的 icon.png）
   ================================================================= */
const PWA = (() => {
  let deferredPrompt = window.__pwaPrompt || null;
  const installBtn = document.getElementById('btn-install-pwa');

  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }

  function syncButton() {
    if (!installBtn) return;
    if (isStandalone()) {
      installBtn.style.display = 'none';
      return;
    }
    installBtn.style.display = 'flex';
  }

  function init() {
    syncButton();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => { try { reg.update(); } catch (_) {} })
        .catch(() => {});
    }

    window.addEventListener('pwa-prompt-ready', () => {
      deferredPrompt = window.__pwaPrompt;
      syncButton();
    });

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      window.__pwaPrompt = e;
      syncButton();
    });

    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      window.__pwaPrompt = null;
      if (installBtn) installBtn.style.display = 'none';
      UI.toast('已成功加入主畫面！');
    });
  }

  async function triggerInstall() {
    const promptEvt = deferredPrompt || window.__pwaPrompt;
    if (promptEvt) {
      try {
        await promptEvt.prompt();
        const { outcome } = await promptEvt.userChoice;
        deferredPrompt = null;
        window.__pwaPrompt = null;
        syncButton();
        if (outcome === 'accepted') {
          UI.toast('正在加入主畫面...');
        } else {
          UI.toast('已取消，隨時可再點此加入主畫面');
        }
        return;
      } catch (_) {
        deferredPrompt = null;
        window.__pwaPrompt = null;
      }
    }

    // 瀏覽器不支援原生安裝彈窗（或已安裝）時才改跳對應引導
    const ua = navigator.userAgent || '';
    const isInApp = /Line\/|FBAN|FBAV|Instagram/i.test(ua);
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    const isFirefox = /Firefox|FxiOS/i.test(ua);
    const tipEl = document.getElementById('pwa-modal-hint');

    if (tipEl) {
      if (isInApp) {
        tipEl.innerHTML = '<li><strong>目前為 App 內建瀏覽器：</strong>請點選單選擇<strong>「以預設瀏覽器（Chrome / Safari）開啟」</strong>，再點下載鈕即可直接安裝。</li>';
      } else if (isIOS) {
        tipEl.innerHTML = '<li><strong>iPhone (Safari) 系統限制：</strong>Safari 不允許網頁直接彈出安裝視窗，請點下方<strong>「分享」</strong>圖示 → 選擇<strong>「加入主畫面」</strong>。</li>';
      } else if (isFirefox) {
        tipEl.innerHTML = '<li><strong>Firefox 瀏覽器：</strong>請點網址列旁的<strong>「⋮」</strong>選單 → 選擇<strong>「安裝」</strong>或<strong>「新增至主畫面」</strong>。</li>';
      } else {
        tipEl.innerHTML = '<li><strong>尚未觸發系統安裝視窗：</strong>如果你<strong>已經安裝過</strong>此 App，瀏覽器不會重複彈出；否則請重整一次，或點右上角<strong>「⋮」→「安裝應用程式 / 加到主畫面」</strong>。</li>';
      }
    }
    UI.openModal('modal-pwa');
  }

  return { init, triggerInstall };
})();

/* =================================================================
   2. 淺深色切換、頭像安全渲染與輔助工具
   ================================================================= */
const ThemeMode = (() => {
  const sunSVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`;
  const moonSVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>`;

  let mode = localStorage.getItem(MODE_STORAGE_KEY) || 'light';

  function apply(m) {
    mode = m;
    document.documentElement.dataset.mode = mode;
    document.getElementById('icon-theme-mode').innerHTML = mode === 'dark' ? sunSVG : moonSVG;
    const meta = document.getElementById('meta-theme-color');
    if (meta) meta.content = mode === 'dark' ? '#090c14' : '#f5f6f8';
  }

  function toggle() {
    apply(mode === 'light' ? 'dark' : 'light');
    try { localStorage.setItem(MODE_STORAGE_KEY, mode); } catch (_) {}
  }

  apply(mode);
  return { toggle, isDark: () => mode === 'dark' };
})();

function vibrate(pattern) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (_) {}
}

function getStreak() { return Math.max(0, Number(localStorage.getItem(STREAK_KEY) || 0)); }
function setStreak(n) { try { localStorage.setItem(STREAK_KEY, String(Math.max(0, n))); } catch (_) {} }

function isSafeAvatar(url) {
  if (!url || typeof url !== 'string') return false;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(url)) return true;
  if (/^https:\/\/[^\s"'<>]+$/.test(url)) return true;
  return false;
}

function safeFrameClass(frameId) {
  const valid = FRAMES.some(f => f.id === frameId) ? frameId : 'none';
  return `frame-${valid}`;
}

function applyAvatarDOM(wrapEl, innerEl, { avatar, frame, name }, sizeClass = '') {
  if (!wrapEl || !innerEl) return;
  wrapEl.className = `avatar-frame ${sizeClass} ${safeFrameClass(frame)}`.trim();
  innerEl.innerHTML = '';
  if (isSafeAvatar(avatar)) {
    const img = document.createElement('img');
    img.src = avatar;
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.onerror = () => { innerEl.textContent = (name || 'P').trim().charAt(0).toUpperCase(); };
    innerEl.appendChild(img);
  } else {
    innerEl.textContent = (name || 'P').trim().charAt(0).toUpperCase();
  }
}

function compressAvatarFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('請選擇圖片檔案'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('圖片讀取失敗'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('圖片格式不支援'));
      img.onload = () => {
        const size = 128;
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const ctx = c.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(c.toDataURL('image/jpeg', 0.78));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function resolvePieceColor(player, skinId) {
  const skin = getSkin(skinId);
  if ((skin.id === 'zen' || skin.id === 'shuriken') && player === 'X') {
    return ThemeMode.isDark() ? '#f8fafc' : '#1e293b';
  }
  return player === 'X' ? skin.xColor : skin.oColor;
}

/* =================================================================
   3. 清脆 Web Audio 合成音效引擎
   ================================================================= */
const SoundFX = (() => {
  const onSVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9.5 9.5 0 0 1 0 14"/></svg>`;
  const offSVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;

  let ctx = null;
  let enabled = true;
  document.getElementById('icon-sound').innerHTML = onSVG;

  function init() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  ['pointerdown', 'keydown'].forEach(evt => {
    window.addEventListener(evt, init, { once: true, passive: true });
  });

  function playPlace(player, tense = false) {
    if (!enabled) return;
    init();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = (player === 'X' ? 540 : 420) * (tense ? 1.13 : 1);
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.32, now + 0.065);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  function playVanish() {
    if (!enabled) return;
    init();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(860, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.2);
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.2);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  function playRotate() {
    if (!enabled) return;
    init();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(760, now + 0.16);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.3);
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(270, now + 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  function playThud() {
    if (!enabled) return;
    init();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.12);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  function playBlocked() {
    if (!enabled) return;
    init();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(105, now + 0.09);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  function playTick() {
    if (!enabled) return;
    init();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, now);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  function playWin() {
    if (!enabled) return;
    init();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const now = ctx.currentTime + i * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.17, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.31);
    });
  }

  function playClick() {
    if (!enabled) return;
    init();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  function toggle() {
    enabled = !enabled;
    document.getElementById('icon-sound').innerHTML = enabled ? onSVG : offSVG;
    if (enabled) playClick();
    return enabled;
  }

  return { playPlace, playVanish, playRotate, playThud, playBlocked, playTick, playWin, playClick, toggle };
})();

/* =================================================================
   4. 按需渲染 Canvas 粒子引擎（完整 10 種消失特效）
   ================================================================= */
const Particles = (() => {
  const canvas = document.getElementById('particle-canvas');
  const ctx = canvas.getContext('2d');
  let particles = [];
  let rings = [];
  let bolts = [];
  let rafId = null;

  const CONFETTI_COLORS = ['#0066ff', '#ff2e55', '#f59e0b', '#10b981', '#8b5cf6'];
  const EMBER_COLORS = ['#fef08a', '#f97316', '#ef4444', '#f59e0b'];
  const SHATTER_COLORS = ['#38bdf8', '#0284c7', '#818cf8', '#e0f2fe'];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function wake() { if (!rafId) rafId = requestAnimationFrame(loop); }

  function spawnEffect(x, y, color, fxId = 'vortex', intensity = 1) {
    const count = Math.round(16 * intensity);
    const secondary = ThemeMode.isDark() ? '#f8fafc' : '#0f172a';

    if (fxId === 'shockwave' || fxId === 'supernova') {
      rings.push({ x, y, r: 8, maxR: 56 * intensity, color, alpha: 0.9, lw: 3.5, implode: false });
      if (fxId === 'supernova') {
        rings.push({ x, y, r: 2, maxR: 80 * intensity, color: secondary, alpha: 0.55, lw: 2.2, implode: false });
      }
    }

    if (fxId === 'vortex') {
      rings.push({ x, y, r: 54 * intensity, maxR: 4, color: '#7c3aed', alpha: 0.9, lw: 3.4, implode: true });
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const radius = (28 + Math.random() * 26) * intensity;
        particles.push({
          mode: 'vortex',
          cx: x, cy: y,
          angle,
          radius,
          vr: 1.55 + Math.random() * 1.1,
          va: 0.17 + Math.random() * 0.08,
          x: x + Math.cos(angle) * radius,
          y: y + Math.sin(angle) * radius,
          size: 2.8 + Math.random() * 2.5,
          color: i % 2 ? '#8b5cf6' : color,
          alpha: 1,
          decay: 0.024
        });
      }
      wake();
      return;
    }

    if (fxId === 'lightning') {
      const n = Math.round(5 * intensity);
      for (let b = 0; b < n; b++) {
        const angle = (Math.PI * 2 * b) / n + Math.random() * 0.5;
        const pts = [{ x, y }];
        let cx = x, cy = y;
        for (let s = 1; s <= 4; s++) {
          const dist = (13 + Math.random() * 13) * intensity;
          const jitter = (Math.random() - 0.5) * 0.85;
          cx += Math.cos(angle + jitter) * dist;
          cy += Math.sin(angle + jitter) * dist;
          pts.push({ x: cx, y: cy });
        }
        bolts.push({ pts, color, alpha: 1 });
      }
    }

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (1.7 + Math.random() * 3.8) * intensity;
      let shape = 'dot';
      let pColor = color;
      let vx = Math.cos(angle) * speed;
      let vy = Math.sin(angle) * speed;
      let gravity = 0.05;
      let size = 2.4 + Math.random() * 2.8;
      let decay = 0.025 + Math.random() * 0.018;

      if (fxId === 'sakura') {
        shape = 'petal'; pColor = i % 2 ? '#fb7185' : '#f43f5e';
        size = 4.2 + Math.random() * 3; gravity = 0.09; decay = 0.016;
      } else if (fxId === 'supernova') {
        shape = 'star';
      } else if (fxId === 'confetti') {
        shape = i % 2 ? 'rect' : 'tri';
        pColor = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        vy -= 1.2; size = 4 + Math.random() * 3; gravity = 0.12; decay = 0.017;
      } else if (fxId === 'shatter') {
        shape = 'shard';
        pColor = i % 3 === 0 ? color : SHATTER_COLORS[i % SHATTER_COLORS.length];
        size = 5.2 + Math.random() * 4; gravity = 0.14; decay = 0.02;
      } else if (fxId === 'ember') {
        shape = 'ember';
        pColor = EMBER_COLORS[i % EMBER_COLORS.length];
        vx = (Math.random() - 0.5) * 2.6 * intensity;
        vy = -(1.5 + Math.random() * 3.4) * intensity;
        gravity = -0.05; size = 2.6 + Math.random() * 3; decay = 0.019;
      } else if (fxId === 'pixel') {
        shape = 'pixel';
        pColor = i % 3 === 0 ? secondary : color;
        const snapAng = Math.floor(Math.random() * 8) * (Math.PI / 4);
        vx = Math.cos(snapAng) * speed * 0.95;
        vy = Math.sin(snapAng) * speed * 0.95;
        gravity = 0.02; size = 4.2 + Math.floor(Math.random() * 3.5); decay = 0.022;
      }

      particles.push({
        mode: 'normal',
        x, y, vx, vy, gravity, size,
        rot: Math.random() * Math.PI * 2,
        vrot: fxId === 'pixel' ? 0 : (Math.random() - 0.5) * 0.28,
        shape, color: pColor, alpha: 1, decay
      });
    }
    wake();
  }

  function fireworks(color, fxId = 'confetti') {
    const w = window.innerWidth;
    const h = window.innerHeight;
    [0.24, 0.5, 0.76].forEach((rx, idx) => {
      setTimeout(() => {
        spawnEffect(w * rx, h * (0.3 + Math.random() * 0.22), color, fxId, 1.45);
      }, idx * 140);
    });
  }

  function loop() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      if (r.implode) {
        r.r = Math.max(2, r.r - (r.r - r.maxR) * 0.16 - 1.1);
        r.alpha -= 0.045;
      } else {
        r.r += (r.maxR - r.r) * 0.16 + 1.2;
        r.alpha -= 0.045;
      }
      if (r.alpha <= 0) { rings.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = r.alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lw;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      b.alpha -= 0.085;
      if (b.alpha <= 0) { bolts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = b.alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      b.pts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
      ctx.stroke();
      ctx.restore();
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      if (p.mode === 'vortex') {
        p.angle += p.va;
        p.radius = Math.max(0, p.radius - p.vr);
        p.x = p.cx + Math.cos(p.angle) * p.radius;
        p.y = p.cy + Math.sin(p.angle) * p.radius;
        p.alpha -= p.radius < 4 ? 0.12 : p.decay;
        if (p.alpha <= 0) { particles.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + p.radius / 50), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;
      p.vy = p.vy * 0.96 + p.gravity;
      if (p.shape === 'ember') p.x += Math.sin(p.y * 0.08) * 0.5;
      p.rot += p.vrot;
      p.alpha -= p.decay;
      if (p.alpha <= 0) { particles.splice(i, 1); continue; }

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.shape === 'petal') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'rect') {
        ctx.fillRect(-p.size * 0.7, -p.size * 0.45, p.size * 1.4, p.size * 0.9);
      } else if (p.shape === 'pixel') {
        ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size);
      } else if (p.shape === 'tri') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 0.8);
        ctx.lineTo(p.size * 0.75, p.size * 0.65);
        ctx.lineTo(-p.size * 0.75, p.size * 0.65);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'shard') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.5, 0);
        ctx.lineTo(-p.size * 0.25, p.size * 0.85);
        ctx.lineTo(-p.size * 0.6, -p.size * 0.15);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'star') {
        ctx.fillRect(-p.size, -1.2, p.size * 2, 2.4);
        ctx.fillRect(-1.2, -p.size, 2.4, p.size * 2);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (particles.length || rings.length || bolts.length) {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = null;
    }
  }

  return { spawnEffect, fireworks };
})();

/* =================================================================
   5. 核心遊戲狀態、重力旋轉純運算 & 支援旋轉戰術的 Minimax AI
   ================================================================= */
const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

const Game = {
  mode: 'local',          // 'local' | 'ai' | 'online' | 'quickbot'
  aiDiff: 'hard',
  gravity: false,
  blitz: false,
  blind: false,
  queues: { X: [], O: [] },
  placedAt: { X: [], O: [] },
  rotCooldown: { X: false, O: false },
  turn: 'X',
  roundNum: 1,
  step: 0,
  scores: { X: 0, O: 0 },
  gameOver: false,
  matchSettled: false,
  isReplaying: false,
  myRole: 'X',
  isLocked: false,
  aiTimer: null,
  blindTimers: [],
  rotTimers: [],
  replayTimers: [],
  rematchMe: false,
  rematchPeer: false,
  lastEmoteAt: 0,
  history: [],
  winLine: null,
  lastWinner: null,
  lastWinReason: '',
  lastEloDelta: 0,
  players: {
    X: { name: '玩家 X', elo: 1000, skin: 'classic', fx: 'vortex', winFx: 'laser', avatar: '', frame: 'none' },
    O: { name: '玩家 O', elo: 1000, skin: 'classic', fx: 'vortex', winFx: 'laser', avatar: '', frame: 'none' }
  }
};

function getWinningLine(queue) {
  if (queue.length < 3) return null;
  const set = new Set(queue);
  for (const line of WIN_LINES) {
    if (set.has(line[0]) && set.has(line[1]) && set.has(line[2])) return line;
  }
  return null;
}

function simulateRotation(qX, qO, dir) {
  const pieces = [];
  qX.forEach((idx, order) => pieces.push({ owner: 'X', order, idx }));
  qO.forEach((idx, order) => pieces.push({ owner: 'O', order, idx }));

  pieces.forEach((p) => {
    const r = Math.floor(p.idx / 3);
    const c = p.idx % 3;
    if (dir === 'cw') { p.rotR = c; p.rotC = 2 - r; }
    else { p.rotR = 2 - c; p.rotC = r; }
  });

  const dropMap = {};
  let maxDrop = 0;
  for (let col = 0; col < 3; col++) {
    const colPieces = pieces.filter(p => p.rotC === col).sort((a, b) => b.rotR - a.rotR);
    colPieces.forEach((p, stackIdx) => {
      p.finalR = 2 - stackIdx;
      p.finalIdx = p.finalR * 3 + col;
      const dist = p.finalR - p.rotR;
      dropMap[p.finalIdx] = dist;
      if (dist > maxDrop) maxDrop = dist;
    });
  }

  const nextX = pieces.filter(p => p.owner === 'X').sort((a, b) => a.order - b.order).map(p => p.finalIdx);
  const nextO = pieces.filter(p => p.owner === 'O').sort((a, b) => a.order - b.order).map(p => p.finalIdx);
  return { nextX, nextO, dropMap, maxDrop };
}

const AI = (() => {
  function avail(qA, qB) {
    const occ = new Set([...qA, ...qB]);
    const res = [];
    for (let i = 0; i < 9; i++) if (!occ.has(i)) res.push(i);
    return res;
  }
  function applyMove(q, idx) { return q.length === 3 ? [q[1], q[2], idx] : [...q, idx]; }

  function evaluate(aiQ, huQ, isAiTurn) {
    let score = 0;
    const kAi = (aiQ.length === 3 && isAiTurn) ? aiQ.slice(1) : aiQ;
    const kHu = (huQ.length === 3 && !isAiTurn) ? huQ.slice(1) : huQ;
    const sAi = new Set(kAi);
    const sHu = new Set(kHu);
    for (const [a, b, c] of WIN_LINES) {
      const aiC = (sAi.has(a) ? 1 : 0) + (sAi.has(b) ? 1 : 0) + (sAi.has(c) ? 1 : 0);
      const huC = (sHu.has(a) ? 1 : 0) + (sHu.has(b) ? 1 : 0) + (sHu.has(c) ? 1 : 0);
      if (aiC === 2 && huC === 0) score += 12;
      if (huC === 2 && aiC === 0) score -= 14;
    }
    if (sAi.has(4)) score += 4;
    if (sHu.has(4)) score -= 4;
    return score;
  }

  function minimax(aiQ, huQ, isMax, depth, maxDepth, alpha, beta, gravity, aiCd, huCd) {
    if (depth >= maxDepth) return evaluate(aiQ, huQ, isMax);
    const moves = avail(aiQ, huQ);
    const canRot = gravity && (aiQ.length + huQ.length >= 2) && (isMax ? !aiCd : !huCd);

    if (isMax) {
      let best = -Infinity;
      for (const m of moves) {
        const nAi = applyMove(aiQ, m);
        const val = getWinningLine(nAi)
          ? (100 - depth)
          : minimax(nAi, huQ, false, depth + 1, maxDepth, alpha, beta, gravity, false, huCd);
        if (val > best) best = val;
        if (best > alpha) alpha = best;
        if (beta <= alpha) return best;
      }
      if (canRot) {
        for (const dir of ['cw', 'ccw']) {
          const { nextX: nAi, nextO: nHu } = simulateRotation(aiQ, huQ, dir);
          let val;
          if (getWinningLine(nAi)) val = 100 - depth;
          else if (getWinningLine(nHu)) val = depth - 100;
          else val = minimax(nAi, nHu, false, depth + 1, maxDepth, alpha, beta, gravity, true, huCd);
          if (val > best) best = val;
          if (best > alpha) alpha = best;
          if (beta <= alpha) return best;
        }
      }
      return best;
    } else {
      let best = Infinity;
      for (const m of moves) {
        const nHu = applyMove(huQ, m);
        const val = getWinningLine(nHu)
          ? (depth - 100)
          : minimax(aiQ, nHu, true, depth + 1, maxDepth, alpha, beta, gravity, aiCd, false);
        if (val < best) best = val;
        if (best < beta) beta = best;
        if (beta <= alpha) return best;
      }
      if (canRot) {
        for (const dir of ['cw', 'ccw']) {
          const { nextX: nAi, nextO: nHu } = simulateRotation(aiQ, huQ, dir);
          let val;
          if (getWinningLine(nHu)) val = depth - 100;
          else if (getWinningLine(nAi)) val = 100 - depth;
          else val = minimax(nAi, nHu, true, depth + 1, maxDepth, alpha, beta, gravity, aiCd, true);
          if (val < best) best = val;
          if (best < beta) beta = best;
          if (beta <= alpha) return best;
        }
      }
      return best;
    }
  }

  function chooseAction(aiQ, huQ, diff, gravity, aiCd, huCd) {
    const moves = avail(aiQ, huQ);
    if (!moves.length) return null;
    const canRot = gravity && (aiQ.length + huQ.length >= 2) && !aiCd;

    if (diff === 'easy') {
      if (Math.random() < 0.35) {
        for (const m of moves) if (getWinningLine(applyMove(aiQ, m))) return { type: 'move', index: m };
        if (canRot) {
          for (const dir of ['cw', 'ccw']) {
            if (getWinningLine(simulateRotation(aiQ, huQ, dir).nextX)) return { type: 'rotate', dir };
          }
        }
      }
      if (canRot && Math.random() < 0.16) return { type: 'rotate', dir: Math.random() < 0.5 ? 'cw' : 'ccw' };
      return { type: 'move', index: moves[Math.floor(Math.random() * moves.length)] };
    }

    if (diff === 'medium') {
      for (const m of moves) if (getWinningLine(applyMove(aiQ, m))) return { type: 'move', index: m };
      if (canRot) {
        for (const dir of ['cw', 'ccw']) {
          if (getWinningLine(simulateRotation(aiQ, huQ, dir).nextX)) return { type: 'rotate', dir };
        }
      }
      for (const m of moves) if (getWinningLine(applyMove(huQ, m))) return { type: 'move', index: m };
      if (canRot && Math.random() < 0.24) {
        const safeDirs = ['cw', 'ccw'].filter(dir => !getWinningLine(simulateRotation(aiQ, huQ, dir).nextO));
        if (safeDirs.length) return { type: 'rotate', dir: safeDirs[Math.floor(Math.random() * safeDirs.length)] };
      }
      if (moves.includes(4) && Math.random() < 0.65) return { type: 'move', index: 4 };
      return { type: 'move', index: moves[Math.floor(Math.random() * moves.length)] };
    }

    const maxDepth = gravity ? 5 : 6;
    let bestScore = -Infinity;
    let bestActions = [];

    for (const m of moves) {
      const nAi = applyMove(aiQ, m);
      const s = getWinningLine(nAi)
        ? 99
        : minimax(nAi, huQ, false, 1, maxDepth, -Infinity, Infinity, gravity, false, huCd);
      if (s > bestScore) { bestScore = s; bestActions = [{ type: 'move', index: m }]; }
      else if (s === bestScore) bestActions.push({ type: 'move', index: m });
    }

    if (canRot) {
      for (const dir of ['cw', 'ccw']) {
        const { nextX: nAi, nextO: nHu } = simulateRotation(aiQ, huQ, dir);
        let s;
        if (getWinningLine(nAi)) s = 99;
        else if (getWinningLine(nHu)) s = -99;
        else s = minimax(nAi, nHu, false, 1, maxDepth, -Infinity, Infinity, gravity, true, huCd);
        if (s > bestScore) { bestScore = s; bestActions = [{ type: 'rotate', dir }]; }
        else if (s === bestScore) bestActions.push({ type: 'rotate', dir });
      }
    }
    return bestActions[Math.floor(Math.random() * bestActions.length)];
  }

  return { chooseAction };
})();

/* =================================================================
   6. 6 秒快棋倒數控制器
   ================================================================= */
const TurnTimer = (() => {
  const wrap = document.getElementById('timer-wrap');
  const bar = document.getElementById('timer-bar');
  const txt = document.getElementById('timer-text');
  const boardEl = document.getElementById('board');
  let rafId = null;
  let deadline = 0;
  let lastTickSec = -1;

  function stop() {
    cancelAnimationFrame(rafId);
    rafId = null;
    lastTickSec = -1;
    boardEl.classList.remove('urgent');
    txt.classList.remove('urgent');
    if (!Game.blitz) {
      wrap.classList.remove('visible');
      txt.textContent = '';
    }
  }

  function start() {
    stop();
    if (!Game.blitz || Game.gameOver || Game.isReplaying) {
      wrap.classList.remove('visible');
      txt.textContent = '';
      return;
    }

    wrap.classList.add('visible');
    bar.classList.toggle('o-turn', Game.turn === 'O');
    bar.classList.remove('urgent');
    deadline = performance.now() + BLITZ_MS;
    lastTickSec = 3;

    function tick(now) {
      if (Game.gameOver || Game.isReplaying) { stop(); return; }
      const diff = deadline - now;
      const remain = Math.max(0, diff);
      bar.style.transform = `scaleX(${remain / BLITZ_MS})`;
      txt.textContent = `${(remain / 1000).toFixed(1)}s`;

      const urgent = remain <= 2000;
      bar.classList.toggle('urgent', urgent);
      txt.classList.toggle('urgent', urgent);
      boardEl.classList.toggle('urgent', urgent);

      const secCeil = Math.ceil(remain / 1000);
      if (urgent && secCeil > 0 && secCeil < lastTickSec) {
        lastTickSec = secCeil;
        SoundFX.playTick();
      }

      if (Game.mode === 'online' && Game.turn !== Game.myRole) {
        if (diff <= -2500) {
          stop();
          Net.sendAction(Game.step + 1, { type: 'TIMEOUT', winner: Game.myRole });
          finishRound(Game.myRole, null, '對手超時判負');
          return;
        }
      } else if (diff <= 0) {
        stop();
        handleTurnTimeout();
        return;
      }
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
  }

  return { start, stop };
})();

function handleTurnTimeout() {
  if (Game.gameOver) return;
  const loser = Game.turn;
  const winner = loser === 'X' ? 'O' : 'X';
  if (Game.mode === 'online') {
    Net.sendAction(Game.step + 1, { type: 'TIMEOUT', winner });
  }
  const msg = Game.mode === 'local'
    ? `${Game.players[loser].name} 超時判負`
    : (winner === Game.myRole ? '對手超時判負' : '時間耗盡判負');
  finishRound(winner, null, msg);
}

/* =================================================================
   7. Firebase Realtime Database 連線引擎 v3
      - 先同步伺服器資料再執行 Transaction，徹底解決空快取找不到房號
      - 獨立排隊池 queue/$cid + 伺服器校時（未校時不誤殺真人）+ 同毫秒破僵局
   ================================================================= */
const Net = (() => {
  const clientId = `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  let roomCode = '';
  let isHost = false;
  let roomUnsub = null;
  let connUnsub = null;
  let queueUnsub = null;
  let offsetUnsub = null;
  let serverOffset = 0;
  let offsetReady = false;
  let started = false;
  let lastRoomSnapshot = null;
  let lastEmoteTs = 0;
  let processedStepKey = '';
  let rematchAdvancingRound = 0;
  let netOpId = 0;

  let qmActive = false;
  let qmMatched = false;
  let qmJoining = false;
  let qmFallbackTimer = null;

  function serverNow() {
    return Date.now() + serverOffset;
  }

  function ensureOffsetSync(rtdb, dbMod) {
    if (offsetUnsub) return;
    try {
      offsetUnsub = dbMod.onValue(dbMod.ref(rtdb, '.info/serverTimeOffset'), (snap) => {
        const val = snap.val();
        if (typeof val === 'number' && Number.isFinite(val)) {
          serverOffset = val;
          offsetReady = true;
        }
      });
    } catch (_) {}
  }

  function myHandshakeInfo() {
    const p = Cloud.getProfile() || {};
    const safeAv = isSafeAvatar(p.avatar) && p.avatar.length <= 45000 ? p.avatar : '';
    return {
      name: String(p.name || '玩家').slice(0, 12),
      elo: Number.isFinite(Number(p.elo)) ? Number(p.elo) : 1000,
      skin: p.equippedSkin || 'classic',
      fx: p.equippedFx || 'vortex',
      winFx: p.equippedWinFx || 'laser',
      avatar: safeAv,
      frame: p.equippedFrame || 'none'
    };
  }

  function genCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function waitForRefSync(targetRef, dbMod, timeoutMs = 4500) {
    return new Promise((resolve, reject) => {
      let done = false;
      let unsub = null;
      const detach = () => {
        if (unsub) { try { unsub(); } catch (_) {} unsub = null; }
      };
      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        detach();
        reject(new Error('連線逾時，請檢查網路'));
      }, timeoutMs);

      unsub = dbMod.onValue(targetRef, (snap) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        queueMicrotask(() => resolve({ snap, detach }));
      }, (err) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        queueMicrotask(() => { detach(); reject(err); });
      });
    });
  }

  async function claimRoomAsGuest(code, rtdb, dbMod) {
    const rRef = dbMod.ref(rtdb, `rooms/${code}`);
    let sync = null;
    try {
      sync = await waitForRefSync(rRef, dbMod, 4500);
      const curData = sync.snap.val();
      if (!curData) return { ok: false, reason: '找不到該房間，請確認房號' };
      if (curData.status !== 'waiting') return { ok: false, reason: '該房間已滿人或已開局' };
      if (curData.hostId === clientId) return { ok: false, reason: '不能加入自己建立的房間' };

      let failReason = '';
      const txRes = await dbMod.runTransaction(rRef, (cur) => {
        if (!cur) { failReason = '房間已關閉'; return; }
        if (cur.status !== 'waiting') { failReason = '該房間已被其他人加入'; return; }
        if (cur.hostId === clientId) { failReason = '不能加入自己建立的房間'; return; }
        return {
          ...cur,
          guestId: clientId,
          guestOnline: true,
          status: 'playing',
          players: { ...(cur.players || {}), O: myHandshakeInfo() }
        };
      });

      if (!txRes.committed) {
        return { ok: false, reason: failReason || '加入房間失敗，請再試一次' };
      }
      return { ok: true };
    } finally {
      if (sync) sync.detach();
    }
  }

  function detachListeners() {
    if (roomUnsub) { try { roomUnsub(); } catch (_) {} roomUnsub = null; }
    if (connUnsub) { try { connUnsub(); } catch (_) {} connUnsub = null; }
    if (queueUnsub) { try { queueUnsub(); } catch (_) {} queueUnsub = null; }
  }

  async function cleanup() {
    netOpId += 1;
    const op = netOpId;
    clearTimeout(qmFallbackTimer);
    qmActive = false;
    qmMatched = false;
    qmJoining = false;
    detachListeners();

    const codeToClean = roomCode;
    const wasHost = isHost;
    const wasStarted = started;
    roomCode = '';
    started = false;
    lastRoomSnapshot = null;
    processedStepKey = '';
    rematchAdvancingRound = 0;

    const ctx = await Cloud.ensureRTDB();
    if (!ctx) return op;
    const { rtdb, dbMod } = ctx;

    try {
      const qRef = dbMod.ref(rtdb, `queue/${clientId}`);
      await dbMod.onDisconnect(qRef).cancel();
      await dbMod.remove(qRef);
    } catch (_) {}

    if (codeToClean) {
      const rRef = dbMod.ref(rtdb, `rooms/${codeToClean}`);
      try {
        await dbMod.onDisconnect(rRef).cancel();
        if (wasHost && !wasStarted) {
          await dbMod.remove(rRef);
        } else {
          const onlineField = wasHost ? 'hostOnline' : 'guestOnline';
          await dbMod.onDisconnect(dbMod.ref(rtdb, `rooms/${codeToClean}/${onlineField}`)).cancel();
          await dbMod.update(rRef, { [onlineField]: false });
        }
      } catch (_) {}
    }
    return op;
  }

  function cancelQuickMatch() {
    cleanup();
  }

  async function measureLatency(rtdb, dbMod) {
    const code = roomCode;
    if (!code) return;
    const t0 = performance.now();
    try {
      await dbMod.get(dbMod.ref(rtdb, `rooms/${code}/status`));
      if (roomCode !== code) return;
      const ms = Math.max(8, Math.round(performance.now() - t0));
      UI.updatePing(ms);
    } catch (_) {}
  }

  function subscribeRoom(code, asHost, rtdb, dbMod) {
    if (roomUnsub) { try { roomUnsub(); } catch (_) {} roomUnsub = null; }
    if (connUnsub) { try { connUnsub(); } catch (_) {} connUnsub = null; }

    roomCode = code;
    isHost = asHost;
    started = false;
    lastEmoteTs = Date.now();
    processedStepKey = '';
    rematchAdvancingRound = 0;

    const rRef = dbMod.ref(rtdb, `rooms/${code}`);
    const onlineField = asHost ? 'hostOnline' : 'guestOnline';
    const onlineRef = dbMod.ref(rtdb, `rooms/${code}/${onlineField}`);

    const infoConnRef = dbMod.ref(rtdb, '.info/connected');
    connUnsub = dbMod.onValue(infoConnRef, (snap) => {
      const connected = snap.val() === true;
      if (connected) {
        if (started) {
          dbMod.onDisconnect(onlineRef).set(false).catch(() => {});
          dbMod.set(onlineRef, true).catch(() => {});
        } else if (asHost) {
          dbMod.onDisconnect(rRef).remove().catch(() => {});
        }
        measureLatency(rtdb, dbMod);
      } else if (started) {
        UI.setNetStatus('warn', '網路重連中...');
      }
    });

    roomUnsub = dbMod.onValue(rRef, (snap) => {
      const room = snap.val();
      if (!room) {
        if (started && Game.mode === 'online') {
          UI.showReconnect('房間已關閉');
        }
        return;
      }
      lastRoomSnapshot = room;
      syncRoomState(room, rtdb, dbMod);
    });
  }

  function syncRoomState(room, rtdb, dbMod) {
    if (!room) return;

    if (!started && room.status === 'playing' && room.players?.X && room.players?.O) {
      started = true;
      qmMatched = true;
      qmActive = false;
      clearTimeout(qmFallbackTimer);
      if (queueUnsub) { try { queueUnsub(); } catch (_) {} queueUnsub = null; }

      const myQRef = dbMod.ref(rtdb, `queue/${clientId}`);
      dbMod.onDisconnect(myQRef).cancel().catch(() => {});
      dbMod.remove(myQRef).catch(() => {});

      const rRef = dbMod.ref(rtdb, `rooms/${roomCode}`);
      const onlineField = isHost ? 'hostOnline' : 'guestOnline';
      dbMod.onDisconnect(rRef).cancel().catch(() => {});
      dbMod.onDisconnect(dbMod.ref(rtdb, `rooms/${roomCode}/${onlineField}`)).set(false).catch(() => {});
      dbMod.set(dbMod.ref(rtdb, `rooms/${roomCode}/${onlineField}`), true).catch(() => {});

      Game.players.X = room.players.X;
      Game.players.O = room.players.O;
      const rules = room.rules || {};
      UI.closeModal('modal-quickmatch');
      startGame('online', isHost ? 'X' : 'O', Boolean(rules.blitz), Boolean(rules.blind), Boolean(rules.gravity));
      measureLatency(rtdb, dbMod);
      return;
    }

    if (!started || Game.mode !== 'online') return;

    const peerOnline = isHost ? room.guestOnline !== false : room.hostOnline !== false;
    if (!peerOnline) {
      UI.setNetStatus('warn', '對手暫時離線');
      UI.showReconnect('對手切出畫面或網路不穩，等待恢復中...');
    } else {
      UI.hideReconnect();
      UI.setNetStatus('ok', '雲端即時同步');
    }

    if (room.emote && room.emote.ts > lastEmoteTs) {
      lastEmoteTs = room.emote.ts;
      if (room.emote.role !== Game.myRole && typeof room.emote.text === 'string') {
        UI.showEmote(room.emote.role, room.emote.text.slice(0, 12));
      }
    }

    const remoteRound = Number(room.roundNum || 1);
    if (remoteRound > Game.roundNum) {
      Game.roundNum = remoteRound;
      processedStepKey = '';
      resetRound();
      UI.toast('開始新一局！');
      return;
    }

    const peerRole = Game.myRole === 'X' ? 'O' : 'X';
    const rem = room.rematch || {};
    if (rem[peerRole] && !Game.rematchPeer) {
      Game.rematchPeer = true;
      if (!Game.rematchMe) {
        UI.toast('對手想再來一局！');
        const btn = document.getElementById('btn-play-again');
        if (btn) btn.textContent = '對手已準備 · 點此開局';
      }
    }
    if (rem.X && rem.O && isHost && rematchAdvancingRound !== Game.roundNum) {
      rematchAdvancingRound = Game.roundNum;
      dbMod.update(dbMod.ref(rtdb, `rooms/${roomCode}`), {
        roundNum: Game.roundNum + 1,
        rematch: { X: false, O: false }
      }).catch(() => {});
      return;
    }

    drainPendingActions();
  }

  function drainPendingActions() {
    if (!lastRoomSnapshot || Game.mode !== 'online' || Game.gameOver || Game.isLocked) return;
    const actions = lastRoomSnapshot.rounds?.[Game.roundNum];
    if (!actions) return;

    const nextStep = Game.step + 1;
    const act = actions[nextStep];
    if (!act) return;

    const key = `${Game.roundNum}:${nextStep}`;
    if (processedStepKey === key) return;
    processedStepKey = key;

    if (act.type === 'MOVE' && typeof act.index === 'number') {
      executeMove(act.index);
    } else if (act.type === 'ROTATE' && (act.dir === 'cw' || act.dir === 'ccw')) {
      executeRotate(act.dir);
    } else if (act.type === 'TIMEOUT' && (act.winner === 'X' || act.winner === 'O')) {
      finishRound(act.winner, null, act.winner === Game.myRole ? '對手超時判負' : '時間耗盡判負');
    }
  }

  async function sendAction(step, payload) {
    if (!roomCode) return;
    processedStepKey = `${Game.roundNum}:${step}`;
    const ctx = await Cloud.ensureRTDB();
    if (!ctx || !roomCode) return;
    const { rtdb, dbMod } = ctx;
    dbMod.set(dbMod.ref(rtdb, `rooms/${roomCode}/rounds/${Game.roundNum}/${step}`), {
      ...payload,
      ts: Date.now()
    }).catch(() => {});
  }

  async function sendEmote(text) {
    if (!roomCode) return;
    const ctx = await Cloud.ensureRTDB();
    if (!ctx || !roomCode) return;
    const { rtdb, dbMod } = ctx;
    dbMod.set(dbMod.ref(rtdb, `rooms/${roomCode}/emote`), {
      role: Game.myRole,
      text,
      ts: Date.now()
    }).catch(() => {});
  }

  async function requestRematch() {
    if (!roomCode) return;
    const ctx = await Cloud.ensureRTDB();
    if (!ctx || !roomCode) return;
    const { rtdb, dbMod } = ctx;
    await dbMod.set(dbMod.ref(rtdb, `rooms/${roomCode}/rematch/${Game.myRole}`), true).catch(() => {});
  }

  async function requestRestart() {
    if (!roomCode) return;
    const ctx = await Cloud.ensureRTDB();
    if (!ctx || !roomCode) return;
    const { rtdb, dbMod } = ctx;
    const nextR = Game.roundNum + 1;
    Game.roundNum = nextR;
    processedStepKey = '';
    resetRound();
    await dbMod.update(dbMod.ref(rtdb, `rooms/${roomCode}`), {
      roundNum: nextR,
      rematch: { X: false, O: false }
    }).catch(() => {});
    UI.toast('已同步重新開局');
  }

  /** 建立好友 4 碼房 */
  async function createRoom() {
    const ctx = await Cloud.ensureRTDB();
    if (!ctx) { UI.toast('請先於 cloud.js 填入 Firebase 金鑰'); return; }
    const { rtdb, dbMod } = ctx;
    ensureOffsetSync(rtdb, dbMod);

    const myOp = await cleanup();
    const rules = {
      blitz: document.getElementById('toggle-online-blitz').checked,
      blind: document.getElementById('toggle-online-blind').checked,
      gravity: document.getElementById('toggle-online-gravity').checked
    };

    for (let attempt = 0; attempt < 4; attempt++) {
      if (myOp !== netOpId) return;
      const code = genCode();
      UI.showWaitStep(code, '正在建立雲端房間...');

      const rRef = dbMod.ref(rtdb, `rooms/${code}`);
      let sync = null;
      try {
        sync = await waitForRefSync(rRef, dbMod, 4500);
        if (myOp !== netOpId) return;
        const existing = sync.snap.val();
        const age = serverNow() - (existing?.createdAt || 0);
        const isOccupied = existing && (
          (existing.status === 'playing' && age < 3600000) ||
          (existing.status === 'waiting' && age < 600000)
        );
        if (isOccupied) continue;

        await dbMod.set(rRef, {
          hostId: clientId,
          status: 'waiting',
          hostOnline: true,
          guestOnline: false,
          rules,
          players: { X: myHandshakeInfo() },
          roundNum: 1,
          rematch: { X: false, O: false },
          createdAt: dbMod.serverTimestamp()
        });

        if (myOp !== netOpId) {
          dbMod.remove(rRef).catch(() => {});
          return;
        }
        sync.detach();
        sync = null;

        UI.setWaitStatus('房間已就緒（4G/5G 皆可秒連），等待朋友加入...');
        subscribeRoom(code, true, rtdb, dbMod);
        return;
      } catch (err) {
        console.warn('建立房間失敗:', err);
        const denied = err?.code === 'PERMISSION_DENIED' || String(err?.message || '').includes('PERMISSION_DENIED');
        UI.setWaitStatus(denied ? '資料庫權限被拒，請先發佈新版 RTDB 規則' : '建立失敗，請確認網路連線');
        return;
      } finally {
        if (sync) sync.detach();
      }
    }
    UI.setWaitStatus('建立失敗，請再試一次');
  }

  /** 加入好友 4 碼房 */
  async function joinRoom(rawCode) {
    const clean = rawCode.trim().toUpperCase();
    if (clean.length !== 4) { UI.setJoinStatus('請輸入 4 碼房號'); return; }

    const ctx = await Cloud.ensureRTDB();
    if (!ctx) { UI.toast('請先於 cloud.js 填入 Firebase 金鑰'); return; }
    const { rtdb, dbMod } = ctx;
    ensureOffsetSync(rtdb, dbMod);

    const myOp = await cleanup();
    UI.setJoinStatus(`正在連入房間 ${clean}...`);

    try {
      const res = await claimRoomAsGuest(clean, rtdb, dbMod);
      if (myOp !== netOpId) return;
      if (!res.ok) {
        UI.setJoinStatus(res.reason || '無法加入該房間');
        return;
      }
      subscribeRoom(clean, false, rtdb, dbMod);
    } catch (err) {
      console.warn('加入房間失敗:', err);
      const denied = err?.code === 'PERMISSION_DENIED' || String(err?.message || '').includes('PERMISSION_DENIED');
      UI.setJoinStatus(denied ? '資料庫權限被拒，請先發佈新版 RTDB 規則' : '連線失敗，請確認網路狀態');
    }
  }

  function extractFreshCandidates(queueObj, onlySmallerId = false) {
    if (!queueObj || typeof queueObj !== 'object') return [];
    const now = serverNow();
    return Object.values(queueObj)
      .filter(entry =>
        entry &&
        typeof entry.hostId === 'string' &&
        typeof entry.roomCode === 'string' &&
        entry.roomCode.length === 4 &&
        entry.hostId !== clientId &&
        (!onlySmallerId || entry.hostId < clientId) &&
        (!offsetReady || !entry.ts || (now - entry.ts < 60000))
      )
      .sort((a, b) => (a.ts || 0) - (b.ts || 0));
  }

  async function tryJoinQueueCandidates(candidates, myOp, rtdb, dbMod) {
    for (const cand of candidates) {
      if (myOp !== netOpId || !qmActive || qmMatched || started) return false;
      const res = await claimRoomAsGuest(cand.roomCode, rtdb, dbMod);
      if (myOp !== netOpId || !qmActive || qmMatched || started) return false;

      if (res.ok) {
        dbMod.remove(dbMod.ref(rtdb, `queue/${cand.hostId}`)).catch(() => {});
        if (roomCode && roomCode !== cand.roomCode && isHost && !started) {
          const oldRoom = roomCode;
          detachListeners();
          const myQRef = dbMod.ref(rtdb, `queue/${clientId}`);
          dbMod.onDisconnect(myQRef).cancel().catch(() => {});
          dbMod.remove(myQRef).catch(() => {});
          dbMod.onDisconnect(dbMod.ref(rtdb, `rooms/${oldRoom}`)).cancel().catch(() => {});
          dbMod.remove(dbMod.ref(rtdb, `rooms/${oldRoom}`)).catch(() => {});
        }
        qmMatched = true;
        qmActive = false;
        clearTimeout(qmFallbackTimer);
        if (queueUnsub) { try { queueUnsub(); } catch (_) {} queueUnsub = null; }
        subscribeRoom(cand.roomCode, false, rtdb, dbMod);
        return true;
      } else {
        dbMod.remove(dbMod.ref(rtdb, `queue/${cand.hostId}`)).catch(() => {});
      }
    }
    return false;
  }

  /** 公開快速排位（獨立排隊池秒配，優先真人 8 秒，無縫擬真補位） */
  async function startQuickMatch() {
    const myOp = await cleanup();
    UI.openModal('modal-quickmatch');
    document.getElementById('qm-status').textContent = '優先搜尋在線真人對手中...';
    qmActive = true;
    qmMatched = false;
    qmJoining = false;

    qmFallbackTimer = setTimeout(() => {
      if (myOp !== netOpId || !qmActive || qmMatched) return;
      launchQuickBotMatch();
    }, QUICK_MATCH_WAIT_MS);

    const ctx = await Cloud.ensureRTDB();
    if (!ctx || myOp !== netOpId || !qmActive || qmMatched) return;
    const { rtdb, dbMod } = ctx;
    ensureOffsetSync(rtdb, dbMod);

    const queueRef = dbMod.ref(rtdb, 'queue');
    let initSync = null;
    try {
      initSync = await waitForRefSync(queueRef, dbMod, 4000);
      if (myOp !== netOpId || !qmActive || qmMatched) return;
      const existing = extractFreshCandidates(initSync.snap.val(), false);
      initSync.detach();
      initSync = null;

      if (existing.length) {
        const joined = await tryJoinQueueCandidates(existing, myOp, rtdb, dbMod);
        if (joined || myOp !== netOpId || !qmActive || qmMatched) return;
      }

      const myCode = genCode();
      const myRoomRef = dbMod.ref(rtdb, `rooms/${myCode}`);
      const myQueueRef = dbMod.ref(rtdb, `queue/${clientId}`);

      await dbMod.set(myRoomRef, {
        hostId: clientId,
        status: 'waiting',
        hostOnline: true,
        guestOnline: false,
        rules: { blitz: true, blind: false, gravity: false },
        players: { X: myHandshakeInfo() },
        roundNum: 1,
        rematch: { X: false, O: false },
        createdAt: dbMod.serverTimestamp()
      });

      if (myOp !== netOpId || !qmActive || qmMatched) {
        dbMod.remove(myRoomRef).catch(() => {});
        return;
      }

      subscribeRoom(myCode, true, rtdb, dbMod);
      dbMod.onDisconnect(myQueueRef).remove().catch(() => {});
      await dbMod.set(myQueueRef, {
        hostId: clientId,
        roomCode: myCode,
        ts: dbMod.serverTimestamp()
      });

      queueUnsub = dbMod.onValue(queueRef, async (snap) => {
        if (myOp !== netOpId || !qmActive || qmMatched || started || qmJoining) return;
        const peers = extractFreshCandidates(snap.val(), true);
        if (!peers.length) return;
        qmJoining = true;
        try {
          await tryJoinQueueCandidates(peers, myOp, rtdb, dbMod);
        } finally {
          qmJoining = false;
        }
      });
    } catch (err) {
      console.warn('快速配對連線異常:', err);
      const denied = err?.code === 'PERMISSION_DENIED' || String(err?.message || '').includes('PERMISSION_DENIED');
      if (denied) {
        document.getElementById('qm-status').textContent = '請先發佈新版 RTDB 規則（將自動改配電腦）';
      }
    } finally {
      if (initSync) initSync.detach();
    }
  }

  function launchQuickBotMatch() {
    cleanup();
    const p = Cloud.getProfile();
    const names = ['Kai_09', 'Momo', 'Lin.Z', 'Yuki', 'Ethan', 'Sora', 'Nora_tw', 'Leo.K', 'Hana', 'Ray_77', 'Chloe', 'Jayden', 'Toby', 'Mina'];
    const botName = names[Math.floor(Math.random() * names.length)];
    const botElo = Math.max(720, Math.min(2200, p.elo + Math.round((Math.random() - 0.5) * 150)));
    const botSkin = SKINS[Math.floor(Math.random() * SKINS.length)].id;
    const botFx = EFFECTS[Math.floor(Math.random() * EFFECTS.length)].id;
    const botWinFx = WIN_FX[Math.floor(Math.random() * WIN_FX.length)].id;
    const botFrame = FRAMES[Math.floor(Math.random() * FRAMES.length)].id;

    const myRole = Math.random() < 0.5 ? 'X' : 'O';
    const oppRole = myRole === 'X' ? 'O' : 'X';
    Game.players[myRole] = myHandshakeInfo();
    Game.players[oppRole] = { name: botName, elo: botElo, skin: botSkin, fx: botFx, winFx: botWinFx, avatar: '', frame: botFrame };

    UI.closeModal('modal-quickmatch');
    startGame('quickbot', myRole, true, false, false);
  }

  async function reconnect() {
    if (!roomCode) return;
    const ctx = await Cloud.ensureRTDB();
    if (!ctx) return;
    const { rtdb, dbMod } = ctx;
    UI.toast('正在重新同步盤面...');
    try {
      const snap = await dbMod.get(dbMod.ref(rtdb, `rooms/${roomCode}`));
      if (snap.exists()) {
        lastRoomSnapshot = snap.val();
        syncRoomState(lastRoomSnapshot, rtdb, dbMod);
      }
      measureLatency(rtdb, dbMod);
    } catch (_) {
      UI.toast('同步失敗，請檢查網路');
    }
  }

  return {
    createRoom,
    joinRoom,
    startQuickMatch,
    cancelQuickMatch,
    reconnect,
    sendAction,
    sendEmote,
    requestRematch,
    requestRestart,
    drainPendingActions,
    cleanup,
    getRoomCode: () => roomCode
  };
})();

/* =================================================================
   8. UI 渲染、獨立棋子消散動畫、6 種連線動畫、管理員後台與即時流量看板
   ================================================================= */
const UI = (() => {
  const boardEl = document.getElementById('board');
  const boardStage = document.getElementById('board-stage');
  const boardWrap = document.getElementById('board-wrap');
  const winSvg = document.getElementById('win-line-svg');
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  let activeStyleTab = 'skins';
  const emoteTimers = { X: null, O: null };

  const VANISH_ANIM_MAP = {
    vortex: 'v-vortex',
    shatter: 'v-shatter',
    ember: 'v-ember',
    pixel: 'v-pixel',
    lightning: 'v-lightning',
    supernova: 'v-supernova',
    sakura: 'v-sakura'
  };

  function initBoardDOM() {
    boardEl.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.index = i;
      cell.addEventListener('pointerdown', (e) => {
        if (e.button && e.button !== 0) return;
        handleCellClick(i);
      });
      boardEl.appendChild(cell);
    }
  }

  function getCellCenter(index) {
    const rect = boardEl.children[index].getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  function getCellStepPx() {
    const first = boardEl.children[0];
    return first ? (first.getBoundingClientRect().height + 10) : 112;
  }

  function playVanishEffect(index, player) {
    const cell = boardEl.children[index];
    const pInfo = Game.players[player];
    const fxId = pInfo.fx || 'vortex';

    const ghost = document.createElement('div');
    ghost.className = `vanish-ghost ${VANISH_ANIM_MAP[fxId] || ''}`.trim();
    ghost.innerHTML = renderPieceSVG(player, pInfo.skin);
    const innerSvg = ghost.querySelector('.piece-svg');
    if (innerSvg) innerSvg.style.animation = 'none';
    cell.appendChild(ghost);
    setTimeout(() => ghost.remove(), 400);

    const pos = getCellCenter(index);
    Particles.spawnEffect(pos.x, pos.y, resolvePieceColor(player, pInfo.skin), fxId, 1.28);
  }

  function flashBlockedCell(index) {
    const cell = boardEl.children[index];
    cell.classList.remove('blocked-shake');
    void cell.offsetWidth;
    cell.classList.add('blocked-shake');
    setTimeout(() => cell.classList.remove('blocked-shake'), 300);
  }

  function scheduleBlindHide(index, expectedSkinKey, delayMs = BLIND_DELAY_MS) {
    if (!Game.blind || Game.isReplaying) return;
    const t = setTimeout(() => {
      if (Game.gameOver || Game.isReplaying) return;
      const cell = boardEl.children[index];
      if (!cell || cell.dataset.skinKey !== expectedSkinKey) return;
      const svg = cell.querySelector(':scope > .piece-svg');
      if (svg) svg.classList.add('blind-hidden');
    }, Math.max(0, delayMs));
    Game.blindTimers.push(t);
  }

  function updateRotateControls() {
    const bar = document.getElementById('rotate-bar');
    const btnCcw = document.getElementById('btn-rotate-ccw');
    const btnCw = document.getElementById('btn-rotate-cw');
    const hint = document.getElementById('rotate-hint');

    if (!Game.gravity) {
      bar.classList.remove('visible');
      return;
    }
    bar.classList.add('visible');

    const totalPieces = Game.queues.X.length + Game.queues.O.length;
    const humanTurn = isHumanTurn();
    const inCd = Game.rotCooldown[Game.turn];
    const canRot = !Game.gameOver && !Game.isLocked && !Game.isReplaying && humanTurn && totalPieces >= 2 && !inCd;

    btnCcw.disabled = !canRot;
    btnCw.disabled = !canRot;
    hint.classList.remove('cd');

    if (Game.isReplaying) hint.textContent = '回放中';
    else if (Game.gameOver) hint.textContent = '對局結束';
    else if (!humanTurn) hint.textContent = '等待對手';
    else if (totalPieces < 2) hint.textContent = '滿 2 子解鎖';
    else if (inCd) { hint.textContent = '冷卻 1 回合'; hint.classList.add('cd'); }
    else hint.textContent = '可旋轉';
  }

  function resetRotationVisuals() {
    boardStage.classList.remove('rot-anim', 'rot-cw', 'rot-ccw');
    boardEl.classList.remove('dropping');
    boardWrap.classList.remove('drop-thud');
  }

  function renderBoard(queues = Game.queues, newlyPlacedIndex = -1, opts = {}) {
    const cells = boardEl.children;
    const { forceRebuild = false, dropMap = null } = opts;
    const stepPx = dropMap ? getCellStepPx() : 0;
    const now = Date.now();

    boardEl.classList.toggle('revealed', Game.gameOver || Game.isReplaying);

    let warnIdx = -1;
    let warnOwner = '';
    if (!Game.gameOver && !Game.isReplaying && !Game.blind && !Game.isLocked && isHumanTurn()) {
      const activeQ = queues[Game.turn];
      if (activeQ && activeQ.length === 3) {
        warnIdx = activeQ[0];
        warnOwner = Game.turn;
      }
    }

    for (let i = 0; i < 9; i++) {
      const cell = cells[i];
      const idxX = queues.X.indexOf(i);
      const idxO = queues.O.indexOf(i);
      const owner = idxX !== -1 ? 'X' : (idxO !== -1 ? 'O' : '');
      const skinKey = owner ? `${owner}:${Game.players[owner].skin}:${Game.step}` : '';

      if (!owner) {
        if (cell.dataset.owner || forceRebuild) {
          cell.dataset.owner = '';
          cell.dataset.skinKey = '';
          const old = cell.querySelector(':scope > .piece-svg');
          if (old) old.remove();
        }
      } else if (forceRebuild || cell.dataset.owner !== owner || i === newlyPlacedIndex) {
        cell.dataset.owner = owner;
        cell.dataset.skinKey = skinKey;
        const old = cell.querySelector(':scope > .piece-svg');
        if (old) old.remove();
        cell.insertAdjacentHTML('beforeend', renderPieceSVG(owner, Game.players[owner].skin));

        const svg = cell.querySelector(':scope > .piece-svg');
        if (forceRebuild && svg) {
          const dropRows = dropMap ? (dropMap[i] || 0) : 0;
          if (dropRows > 0) {
            svg.style.setProperty('--drop-from', `${-dropRows * stepPx}px`);
            svg.classList.add('gravity-drop');
          } else {
            svg.style.animation = 'none';
          }
          if (Game.blind && !Game.gameOver && !Game.isReplaying) {
            const qOrder = owner === 'X' ? idxX : idxO;
            const ts = Game.placedAt[owner]?.[qOrder] || 0;
            const remain = BLIND_DELAY_MS - (now - ts);
            if (remain <= 0) svg.classList.add('blind-hidden');
            else scheduleBlindHide(i, skinKey, remain);
          }
        } else if (i === newlyPlacedIndex) {
          scheduleBlindHide(i, skinKey, BLIND_DELAY_MS);
        }
      }

      cell.classList.toggle('occupied', Boolean(owner));
      const isWarn = i === warnIdx;
      cell.classList.toggle('vanish-warn', isWarn);
      cell.classList.toggle('warn-x', isWarn && warnOwner === 'X');
      cell.classList.toggle('warn-o', isWarn && warnOwner === 'O');
    }

    updateBars('dots-x', queues.X.length, 'filled-x');
    updateBars('dots-o', queues.O.length, 'filled-o');
    updateRotateControls();

    if (Game.isReplaying) return;

    document.getElementById('card-x').classList.toggle('active-x', !Game.gameOver && Game.turn === 'X');
    document.getElementById('card-o').classList.toggle('active-o', !Game.gameOver && Game.turn === 'O');

    const banner = document.getElementById('turn-banner');
    if (!Game.gameOver) {
      if (Game.mode === 'online' || Game.mode === 'quickbot') {
        banner.textContent = Game.turn === Game.myRole
          ? `輪到你行動 (${Game.myRole})`
          : `等待 ${Game.players[Game.turn].name} 思考...`;
      } else if (Game.mode === 'ai') {
        banner.textContent = Game.turn === 'X' ? '輪到你行動 (X)' : 'AI 思考中...';
      } else {
        banner.textContent = `輪到 ${Game.players[Game.turn].name}`;
      }
    }
  }

  function updateBars(id, count, cls) {
    const bars = document.getElementById(id).children;
    for (let i = 0; i < 3; i++) bars[i].classList.toggle(cls, i < count);
  }

  function drawWinLine(line, winner) {
    if (!line) return;
    const wrapRect = boardWrap.getBoundingClientRect();
    const pts = line.map(idx => {
      const c = getCellCenter(idx);
      return { x: c.x - wrapRect.left, y: c.y - wrapRect.top, absX: c.x, absY: c.y };
    });
    const p1 = pts[0];
    const p2 = pts[2];
    const pInfo = Game.players[winner];
    const color = resolvePieceColor(winner, pInfo.skin);
    const style = pInfo.winFx || 'laser';

    if (style === 'laser') {
      winSvg.innerHTML = `
        <line class="win-line-outer" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${color}" stroke-width="22" />
        <line class="win-line-core"  x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${color}" stroke-width="10" />
        <line class="win-line-core"  x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="#ffffff" stroke-width="3.6" />
      `;
      return;
    }

    if (style === 'lightning') {
      const dx = p2.x - p1.x, dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const segs = 8;
      const poly = [`${p1.x},${p1.y}`];
      for (let s = 1; s < segs; s++) {
        const t = s / segs;
        const offset = (s % 2 === 0 ? 1 : -1) * (8 + Math.random() * 8);
        poly.push(`${(p1.x + dx * t + nx * offset).toFixed(1)},${(p1.y + dy * t + ny * offset).toFixed(1)}`);
      }
      poly.push(`${p2.x},${p2.y}`);
      const ptsStr = poly.join(' ');
      winSvg.innerHTML = `
        <polyline class="win-line-outer" points="${ptsStr}" stroke="#f59e0b" stroke-width="15" />
        <polyline class="win-line-bolt"  points="${ptsStr}" stroke="${color}" stroke-width="6.5" />
        <polyline class="win-line-bolt"  points="${ptsStr}" stroke="#fef9c3" stroke-width="2.4" />
      `;
      pts.forEach(pt => Particles.spawnEffect(pt.absX, pt.absY, '#f59e0b', 'lightning', 0.75));
      return;
    }

    if (style === 'prism') {
      winSvg.innerHTML = `
        <defs>
          <linearGradient id="live-win-prism" gradientUnits="userSpaceOnUse" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}">
            <stop offset="0%" stop-color="#38bdf8" />
            <stop offset="33%" stop-color="#8b5cf6" />
            <stop offset="66%" stop-color="#ec4899" />
            <stop offset="100%" stop-color="#f59e0b" />
          </linearGradient>
        </defs>
        <line class="win-line-outer" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="url(#live-win-prism)" stroke-width="20" />
        <line class="win-line-core"  x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="url(#live-win-prism)" stroke-width="10" />
      `;
      pts.forEach((pt, i) => setTimeout(() => Particles.spawnEffect(pt.absX, pt.absY, color, 'confetti', 0.65), i * 90));
      return;
    }

    if (style === 'flame') {
      winSvg.innerHTML = `
        <defs>
          <linearGradient id="live-win-flame" gradientUnits="userSpaceOnUse" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}">
            <stop offset="0%" stop-color="#fef08a" />
            <stop offset="45%" stop-color="#f97316" />
            <stop offset="100%" stop-color="#dc2626" />
          </linearGradient>
        </defs>
        <line class="win-line-outer" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="url(#live-win-flame)" stroke-width="20" />
        <line class="win-line-core"  x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="url(#live-win-flame)" stroke-width="10" />
        <line class="win-line-core"  x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="#fef08a" stroke-width="3.2" />
      `;
      pts.forEach((pt, i) => setTimeout(() => Particles.spawnEffect(pt.absX, pt.absY, '#f97316', 'ember', 0.9), i * 85));
      return;
    }

    if (style === 'pulse') {
      const ringsHtml = pts.map((pt, i) =>
        `<circle class="win-node-ring" cx="${pt.x}" cy="${pt.y}" r="24" stroke="${color}" style="animation-delay:${i * 0.1}s" />`
      ).join('');
      winSvg.innerHTML = `
        <line class="win-line-outer" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${color}" stroke-width="14" />
        <line class="win-line-dash"  x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${color}" stroke-width="7.5" />
        ${ringsHtml}
      `;
      return;
    }

    winSvg.innerHTML = `<line class="win-line-path" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${color}" />`;
  }

  function showEmote(role, text) {
    const el = document.getElementById(role === 'X' ? 'emote-x' : 'emote-o');
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(emoteTimers[role]);
    emoteTimers[role] = setTimeout(() => el.classList.remove('show'), 2100);
  }

  function renderProfileHUD(p, user) {
    document.body.dataset.theme = p.equippedTheme || 'midnight';
    const rank = getRankInfo(p.elo);
    const streak = getStreak();

    applyAvatarDOM(
      document.getElementById('hud-avatar-wrap'),
      document.getElementById('hud-avatar'),
      { avatar: p.avatar, frame: p.equippedFrame, name: p.name }
    );

    document.getElementById('hud-name').textContent = p.name;
    const rankEl = document.getElementById('hud-rank');
    rankEl.textContent = rank.label;
    rankEl.style.color = rank.color;
    document.getElementById('hud-elo').textContent = `ELO ${p.elo}`;

    const streakEl = document.getElementById('hud-streak');
    streakEl.textContent = `${streak} 連勝`;
    streakEl.classList.toggle('show', streak >= 2);

    const badge = document.getElementById('hud-cloud-badge');
    badge.textContent = user ? '雲端' : '本地';
    badge.classList.toggle('online', Boolean(user));

    document.getElementById('preview-x').innerHTML = renderPieceSVG('X', p.equippedSkin);
    document.getElementById('preview-o').innerHTML = renderPieceSVG('O', p.equippedSkin);

    if (document.getElementById('modal-style').classList.contains('open')) renderStyleModal();
    if (document.getElementById('modal-account').classList.contains('open')) renderAccountModal();
  }

  function renderAvatarHTML(avatar, frame, name, sizeClass = 'avatar-sm') {
    const inner = isSafeAvatar(avatar)
      ? `<img src="${avatar}" alt="" referrerpolicy="no-referrer" />`
      : escapeHTML((name || 'P').trim().charAt(0).toUpperCase());
    return `<div class="avatar-frame ${sizeClass} ${safeFrameClass(frame)}"><div class="avatar-inner">${inner}</div></div>`;
  }

  function renderStyleModal(tab = activeStyleTab) {
    activeStyleTab = tab;
    document.querySelectorAll('.style-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
    const grid = document.getElementById('style-grid');
    const p = Cloud.getProfile();

    const map = {
      skins:   { list: SKINS,   eqKey: 'equippedSkin',  def: 'classic' },
      effects: { list: EFFECTS, eqKey: 'equippedFx',    def: 'vortex' },
      winfx:   { list: WIN_FX,  eqKey: 'equippedWinFx', def: 'laser' },
      themes:  { list: THEMES,  eqKey: 'equippedTheme', def: 'midnight' },
      frames:  { list: FRAMES,  eqKey: 'equippedFrame', def: 'none' }
    };
    const { list, eqKey, def } = map[tab] || map.skins;

    grid.innerHTML = list.map(item => {
      const equipped = (p[eqKey] || def) === item.id;
      let preview = '';
      if (tab === 'skins')        preview = `${renderPieceSVG('X', item.id)}${renderPieceSVG('O', item.id)}`;
      else if (tab === 'effects') preview = renderEffectIcon(item.id);
      else if (tab === 'winfx')   preview = renderWinFxPreview(item.id);
      else if (tab === 'themes')  preview = renderThemePreview(item.id);
      else                        preview = renderAvatarHTML(p.avatar, item.id, p.name, 'avatar-md');

      const selectBtn = equipped
        ? `<button class="btn btn-sm" disabled>使用中</button>`
        : `<button class="btn btn-primary btn-sm" data-act="select" data-id="${item.id}">套用</button>`;

      const demoBtn = (tab === 'effects' || tab === 'winfx')
        ? `<button class="btn btn-sm" data-act="demo" data-tab="${tab}" data-id="${item.id}">預覽</button>`
        : '';

      return `<div class="style-item ${equipped ? 'equipped' : ''}" data-card-id="${item.id}">
        <div class="style-preview">${preview}</div>
        <div class="style-name">${item.name}</div>
        <div class="style-desc">${item.desc}</div>
        <div class="style-actions">${demoBtn}${selectBtn}</div>
      </div>`;
    }).join('');
  }

  function renderLeaderboardRow(r) {
    const rk = getRankInfo(r.elo);
    return `<div class="lb-row ${r.isMe ? 'me' : ''}">
      <div class="lb-left">
        <span class="lb-rank ${r.rank <= 3 ? 'top' : ''}">${r.rank}</span>
        ${renderAvatarHTML(r.avatar, r.frame, r.name, 'avatar-sm')}
        <div style="min-width:0">
          <div class="lb-name">${escapeHTML(r.name)}</div>
          <div style="font-size:0.68rem;color:${rk.color}">${rk.label} · ${r.wins} 勝</div>
        </div>
      </div>
      <div class="lb-elo">${r.elo}</div>
    </div>`;
  }

  async function loadLeaderboard(reset = true) {
    const listEl = document.getElementById('lb-list');
    const hintEl = document.getElementById('lb-hint');
    const moreBtn = document.getElementById('lb-load-more');
    const myRankEl = document.getElementById('lb-my-rank');

    if (reset) {
      openModal('modal-leaderboard');
      listEl.innerHTML = '<div class="muted-center">讀取全球排行榜中...</div>';
      moreBtn.style.display = 'none';
      myRankEl.classList.remove('show');
      hintEl.textContent = '';
    } else {
      moreBtn.disabled = true;
      moreBtn.textContent = '載入中...';
    }

    try {
      const { isCloud, rows, myRank, hasMore } = await Cloud.fetchLeaderboard(reset);
      const html = rows.map(renderLeaderboardRow).join('');
      if (reset) listEl.innerHTML = html || '<div class="muted-center">目前還沒有排位紀錄</div>';
      else listEl.insertAdjacentHTML('beforeend', html);

      if (reset && myRank) {
        const p = Cloud.getProfile();
        myRankEl.innerHTML = `<span>你的全球排名：第 #${myRank} 名</span><span>ELO ${p.elo}</span>`;
        myRankEl.classList.add('show');
      }

      moreBtn.style.display = hasMore ? 'inline-flex' : 'none';
      moreBtn.disabled = false;
      moreBtn.textContent = '載入更多玩家';
      const totalShown = listEl.querySelectorAll('.lb-row').length;
      hintEl.textContent = isCloud
        ? `目前顯示前 ${totalShown} 名玩家（不限名額，可往下繼續載入）`
        : '本地模式中，登入雲端帳號即可參與全球排位榜';
    } catch (_) {
      if (reset) listEl.innerHTML = '<div class="muted-center">讀取失敗，請確認網路連線</div>';
      moreBtn.disabled = false;
      moreBtn.textContent = '載入更多玩家';
    }
  }

  function renderAccountModal() {
    const p = Cloud.getProfile();
    const user = Cloud.getUser();
    const ready = Cloud.isCloudReady();
    const total = p.wins + p.losses;
    const rate = total ? Math.round((p.wins / total) * 100) : 0;

    applyAvatarDOM(
      document.getElementById('acc-avatar-wrap'),
      document.getElementById('acc-avatar'),
      { avatar: p.avatar, frame: p.equippedFrame, name: p.name },
      'avatar-lg'
    );

    document.getElementById('acc-status').textContent = user
      ? `雲端同步中 · ${user.email || user.displayName || 'Google 玩家'}`
      : '本地訪客模式（資料暫存於此瀏覽器）';

    document.getElementById('acc-stats').innerHTML = `
      <div class="stat-box"><div class="stat-val">${p.elo}</div><div class="stat-lbl">ELO 積分</div></div>
      <div class="stat-box"><div class="stat-val">${p.wins}</div><div class="stat-lbl">總勝場</div></div>
      <div class="stat-box"><div class="stat-val">${rate}%</div><div class="stat-lbl">勝率</div></div>
    `;

    document.getElementById('acc-name-input').value = p.name;

    const uidRow = document.getElementById('acc-uid-row');
    if (user) {
      uidRow.style.display = 'flex';
      document.getElementById('acc-uid-text').textContent = `UID: ${user.uid}`;
    } else {
      uidRow.style.display = 'none';
    }

    document.getElementById('btn-open-admin').style.display = Cloud.isAdmin() ? 'inline-flex' : 'none';
    document.getElementById('acc-auth-section').style.display = (ready && !user) ? 'block' : 'none';
    document.getElementById('btn-logout').style.display = (ready && user) ? 'inline-flex' : 'none';
    document.getElementById('acc-cloud-tip').textContent = ready
      ? (user ? '照片頭像、造型偏好與 ELO 段位皆已雲端同步' : '登入雲端帳號以跨裝置保存段位與參與全球排行')
      : '尚未填入 Firebase 金鑰（於 cloud.js 設定即可開啟雲端）';
  }

  /* 管理員積分後台 + 即時流量監控 */
  let adminCache = [];
  let adminTrafficUnsub = null;
  let adminOpen = false;

  function renderAdminTraffic(t) {
    const el = document.getElementById('admin-traffic');
    if (!el) return;
    const daysHtml = t.recent.length
      ? `<div class="traffic-days">${t.recent.map(d =>
          `<span class="traffic-day-chip">${escapeHTML(d.date.slice(5))} <strong>${d.visits}</strong>次 / ${d.uv}人</span>`
        ).join('')}</div>`
      : '';
    el.innerHTML = `
      <div class="traffic-grid">
        <div class="traffic-box"><div class="traffic-val live">${t.online}</div><div class="traffic-lbl">即時在線</div></div>
        <div class="traffic-box"><div class="traffic-val">${t.todayVisits}</div><div class="traffic-lbl">今日人次</div></div>
        <div class="traffic-box"><div class="traffic-val">${t.todayUv}</div><div class="traffic-lbl">今日訪客</div></div>
        <div class="traffic-box"><div class="traffic-val">${t.totalVisits}</div><div class="traffic-lbl">累積人次</div></div>
      </div>
      ${daysHtml}
    `;
  }

  function renderAdminList(keyword = '') {
    const listEl = document.getElementById('admin-list');
    const q = keyword.trim().toLowerCase();
    const filtered = q
      ? adminCache.filter(u => u.name.toLowerCase().includes(q) || u.uid.toLowerCase().includes(q))
      : adminCache;

    document.getElementById('admin-count').textContent = `${filtered.length} 位玩家`;
    if (!filtered.length) {
      listEl.innerHTML = '<div class="muted-center">找不到符合條件的玩家</div>';
      return;
    }

    listEl.innerHTML = filtered.map(u => {
      const rk = getRankInfo(u.elo);
      return `<div class="admin-card" data-uid="${escapeHTML(u.uid)}">
        <div class="admin-card-head">
          <div class="admin-user-left">
            ${renderAvatarHTML(u.avatar, u.frame, u.name, 'avatar-sm')}
            <div style="min-width:0">
              <div class="admin-user-name">${escapeHTML(u.name)}</div>
              <div class="admin-user-uid">${escapeHTML(u.uid.slice(0, 12))}...</div>
            </div>
          </div>
          <span style="font-size:0.74rem;font-weight:800;color:${rk.color}">${rk.label}</span>
        </div>
        <div class="admin-controls">
          <div class="admin-field">
            <label>ELO 積分</label>
            <input type="number" class="admin-input" data-field="elo" value="${u.elo}" min="0" max="9999" />
          </div>
          <div class="admin-field">
            <label>勝場</label>
            <input type="number" class="admin-input" data-field="wins" value="${u.wins}" min="0" max="99999" />
          </div>
          <div class="admin-field">
            <label>敗場</label>
            <input type="number" class="admin-input" data-field="losses" value="${u.losses}" min="0" max="99999" />
          </div>
          <button class="btn btn-sm btn-primary" data-admin-save="${escapeHTML(u.uid)}" type="button">儲存</button>
        </div>
      </div>`;
    }).join('');
  }

  async function openAdminModal() {
    if (!Cloud.isAdmin()) { toast('沒有管理員權限'); return; }
    adminOpen = true;
    closeModal('modal-account');
    openModal('modal-admin');
    document.getElementById('admin-search').value = '';
    document.getElementById('admin-list').innerHTML = '<div class="muted-center">讀取玩家資料中...</div>';
    const trafficEl = document.getElementById('admin-traffic');
    if (trafficEl) trafficEl.innerHTML = '<div class="muted-center">讀取即時流量中...</div>';

    if (adminTrafficUnsub) { try { adminTrafficUnsub(); } catch (_) {} adminTrafficUnsub = null; }
    Cloud.adminSubscribeTraffic(renderAdminTraffic).then(unsub => {
      if (!adminOpen) { try { unsub(); } catch (_) {} }
      else adminTrafficUnsub = unsub;
    });

    try {
      adminCache = await Cloud.adminFetchUsers();
      renderAdminList('');
    } catch (err) {
      document.getElementById('admin-list').innerHTML = `<div class="muted-center">讀取失敗：${escapeHTML(err.message)}</div>`;
    }
  }

  function closeAdminModal() {
    adminOpen = false;
    if (adminTrafficUnsub) { try { adminTrafficUnsub(); } catch (_) {} adminTrafficUnsub = null; }
    closeModal('modal-admin');
  }

  function updateAdminCacheItem(uid, next) {
    const idx = adminCache.findIndex(u => u.uid === uid);
    if (idx !== -1) adminCache[idx] = { ...adminCache[idx], ...next };
  }

  function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('open');
  }
  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  }

  return {
    initBoardDOM,
    renderBoard,
    updateRotateControls,
    resetRotationVisuals,
    playVanishEffect,
    flashBlockedCell,
    drawWinLine,
    showEmote,
    clearWinLine: () => { winSvg.innerHTML = ''; },
    updateScores: () => {
      document.getElementById('score-x').textContent = Game.scores.X;
      document.getElementById('score-o').textContent = Game.scores.O;
    },
    renderProfileHUD,
    renderStyleModal,
    loadLeaderboard,
    renderAccountModal,
    openAdminModal,
    closeAdminModal,
    renderAdminList,
    updateAdminCacheItem,
    getActiveStyleTab: () => activeStyleTab,
    getCellCenter,
    showScreen: (id) => {
      document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
      document.getElementById(id).classList.add('active');
    },
    openModal,
    closeModal,
    toast,
    setNetStatus: (state, text) => {
      document.getElementById('net-dot').className = 'status-dot' + (state === 'warn' ? ' warn' : state === 'err' ? ' err' : '');
      document.getElementById('net-status-text').textContent = text;
    },
    updatePing: (ms) => {
      document.getElementById('net-ping').textContent = `${ms} ms`;
      UI.setNetStatus(ms < 120 ? 'ok' : ms < 280 ? 'warn' : 'err', ms < 120 ? '雲端即時同步' : ms < 280 ? '延遲略高' : '網路不穩');
    },
    showReconnect: (msg) => {
      const el = document.getElementById('reconnect-banner');
      el.querySelector('span').textContent = msg;
      el.classList.add('show');
    },
    hideReconnect: () => document.getElementById('reconnect-banner').classList.remove('show'),
    showWaitStep: (code, status) => {
      document.getElementById('online-step-choose').style.display = 'none';
      document.getElementById('online-step-wait').style.display = 'block';
      document.getElementById('display-room-code').textContent = code;
      document.getElementById('online-wait-status').textContent = status;
    },
    resetOnlineModal: () => {
      document.getElementById('online-step-choose').style.display = 'block';
      document.getElementById('online-step-wait').style.display = 'none';
      document.getElementById('online-join-status').textContent = '';
      document.getElementById('input-room-code').value = '';
    },
    setWaitStatus: (t) => document.getElementById('online-wait-status').textContent = t,
    setJoinStatus: (t) => document.getElementById('online-join-status').textContent = t
  };
})();

/* =================================================================
   9. 遊戲流程、兩段式重力旋轉動畫、重播與分享圖卡
   ================================================================= */
function clearBlindTimers() {
  Game.blindTimers.forEach(t => clearTimeout(t));
  Game.blindTimers = [];
}

function clearRotTimers() {
  Game.rotTimers.forEach(t => clearTimeout(t));
  Game.rotTimers = [];
  UI.resetRotationVisuals();
}

function isBotTurn() {
  if (Game.mode === 'ai') return Game.turn === 'O';
  if (Game.mode === 'quickbot') return Game.turn !== Game.myRole;
  return false;
}

function isHumanTurn() {
  if (Game.mode === 'local') return true;
  if (Game.mode === 'ai') return Game.turn === 'X';
  return Game.turn === Game.myRole;
}

function startGame(mode, myRole = 'X', blitz = false, blind = false, gravity = false) {
  Game.mode = mode;
  Game.myRole = myRole;
  Game.blitz = blitz;
  Game.blind = blind;
  Game.gravity = gravity;
  Game.roundNum = 1;
  Game.scores = { X: 0, O: 0 };

  document.getElementById('screen-game').classList.toggle('gravity-active', gravity);

  const p = Cloud.getProfile();
  const netBar = document.getElementById('net-bar');
  const emoteBar = document.getElementById('emote-bar');

  if (mode === 'local') {
    Game.players.X = { name: p.name, elo: null, skin: p.equippedSkin, fx: p.equippedFx, winFx: p.equippedWinFx, avatar: p.avatar, frame: p.equippedFrame };
    Game.players.O = { name: '玩家 O', elo: null, skin: p.equippedSkin, fx: p.equippedFx, winFx: p.equippedWinFx, avatar: '', frame: 'none' };
    netBar.classList.remove('visible');
    emoteBar.classList.remove('visible');
  } else if (mode === 'ai') {
    const diffLabel = { easy: 'AI · 簡單', medium: 'AI · 中等', hard: 'AI · 困難' }[Game.aiDiff];
    const aiSkin = Game.aiDiff === 'hard' ? 'celestial' : (Game.aiDiff === 'medium' ? 'cyber' : 'zen');
    const aiFrame = Game.aiDiff === 'hard' ? 'void' : (Game.aiDiff === 'medium' ? 'cyber' : 'none');
    const aiWinFx = Game.aiDiff === 'hard' ? 'lightning' : (Game.aiDiff === 'medium' ? 'laser' : 'classic');
    Game.players.X = { name: p.name, elo: p.elo, skin: p.equippedSkin, fx: p.equippedFx, winFx: p.equippedWinFx, avatar: p.avatar, frame: p.equippedFrame };
    Game.players.O = { name: diffLabel, elo: null, skin: aiSkin, fx: 'vortex', winFx: aiWinFx, avatar: '', frame: aiFrame };
    netBar.classList.remove('visible');
    emoteBar.classList.remove('visible');
  } else if (mode === 'quickbot') {
    netBar.classList.add('visible');
    emoteBar.classList.add('visible');
    UI.setNetStatus('ok', '排位對戰中');
    document.getElementById('net-ping').textContent = `${16 + Math.floor(Math.random() * 22)} ms`;
    document.getElementById('net-room-pill').textContent = 'RANK';
  } else {
    netBar.classList.add('visible');
    emoteBar.classList.add('visible');
    document.getElementById('net-room-pill').textContent = Net.getRoomCode();
  }

  applyAvatarDOM(document.getElementById('game-avatar-wrap-x'), document.getElementById('game-avatar-x'), Game.players.X, 'avatar-sm');
  applyAvatarDOM(document.getElementById('game-avatar-wrap-o'), document.getElementById('game-avatar-o'), Game.players.O, 'avatar-sm');

  document.getElementById('label-x').textContent = Game.players.X.name;
  document.getElementById('label-o').textContent = Game.players.O.name;
  document.getElementById('elo-x').textContent = Game.players.X.elo ? `ELO ${Game.players.X.elo}` : '';
  document.getElementById('elo-o').textContent = Game.players.O.elo ? `ELO ${Game.players.O.elo}` : '';

  const tags = [];
  if (gravity) tags.push('<span class="mode-tag gravity">重力旋轉</span>');
  if (blitz) tags.push('<span class="mode-tag">6s 快棋</span>');
  if (blind) tags.push('<span class="mode-tag blind">盲棋</span>');
  document.getElementById('mode-tags').innerHTML = tags.join('');

  UI.hideReconnect();
  UI.updateScores();
  UI.closeModal('modal-offline');
  UI.closeModal('modal-online');
  UI.closeModal('modal-quickmatch');
  UI.showScreen('screen-game');
  resetRound();
}

function resetRound() {
  stopReplay(false);
  clearTimeout(Game.aiTimer);
  clearBlindTimers();
  clearRotTimers();
  TurnTimer.stop();

  Game.queues = { X: [], O: [] };
  Game.placedAt = { X: [], O: [] };
  Game.rotCooldown = { X: false, O: false };
  Game.history = [];
  Game.winLine = null;
  Game.lastWinner = null;
  Game.lastWinReason = '';
  Game.lastEloDelta = 0;
  Game.turn = Game.roundNum % 2 === 1 ? 'X' : 'O';
  Game.step = 0;
  Game.gameOver = false;
  Game.matchSettled = false;
  Game.isLocked = false;
  Game.rematchMe = false;
  Game.rematchPeer = false;

  UI.clearWinLine();
  UI.closeModal('modal-gameover');
  UI.renderBoard();
  TurnTimer.start();

  if (isBotTurn()) triggerBotAction();
  else if (Game.mode === 'online') Net.drainPendingActions();
}

function nextRound() {
  Game.roundNum += 1;
  resetRound();
}

function handleCellClick(index) {
  if (Game.gameOver || Game.isLocked || Game.isReplaying) return;
  if (!isHumanTurn()) return;

  if (Game.queues.X.includes(index) || Game.queues.O.includes(index)) {
    if (Game.blind) {
      UI.flashBlockedCell(index);
      SoundFX.playBlocked();
      vibrate(25);
    }
    return;
  }

  if (Game.mode === 'online') {
    Net.sendAction(Game.step + 1, { type: 'MOVE', index, player: Game.myRole });
  }
  executeMove(index);
}

function handleRotateClick(dir) {
  if (!Game.gravity || Game.gameOver || Game.isLocked || Game.isReplaying) return;
  if (!isHumanTurn()) return;
  if (Game.queues.X.length + Game.queues.O.length < 2) return;
  if (Game.rotCooldown[Game.turn]) return;

  if (Game.mode === 'online') {
    Net.sendAction(Game.step + 1, { type: 'ROTATE', dir, player: Game.myRole });
  }
  executeRotate(dir);
}

function executeMove(index) {
  if (Game.gameOver) return;
  const player = Game.turn;
  const q = Game.queues[player];
  const tsList = Game.placedAt[player];
  const pInfo = Game.players[player];
  let vanishedIdx = null;

  if (q.length === 3) {
    vanishedIdx = q.shift();
    tsList.shift();
    UI.playVanishEffect(vanishedIdx, player);
    SoundFX.playVanish();
    vibrate([12, 22, 12]);
  } else {
    vibrate(10);
  }

  q.push(index);
  tsList.push(Date.now());
  Game.rotCooldown[player] = false;
  Game.step += 1;
  Game.history.push({ type: 'move', player, index, vanishedIdx });

  const tense = Game.queues.X.length === 3 && Game.queues.O.length === 3;
  SoundFX.playPlace(player, tense);

  const pos = UI.getCellCenter(index);
  Particles.spawnEffect(pos.x, pos.y, resolvePieceColor(player, pInfo.skin), 'spark', 0.36);

  const winLine = getWinningLine(q);
  if (winLine) {
    finishRound(player, winLine, `激戰 ${Game.step} 手連成一線`);
    return;
  }

  Game.turn = player === 'X' ? 'O' : 'X';
  UI.renderBoard(Game.queues, index);
  TurnTimer.start();

  if (isBotTurn()) triggerBotAction();
  else if (Game.mode === 'online') Net.drainPendingActions();
}

function playRotationAnimation(dir, targetQueues, dropMap, maxDrop, onDone, timerBucket = Game.rotTimers) {
  const stage = document.getElementById('board-stage');
  const board = document.getElementById('board');
  const wrap = document.getElementById('board-wrap');

  SoundFX.playRotate();
  vibrate(14);

  stage.classList.remove('rot-anim', 'rot-cw', 'rot-ccw');
  void stage.offsetWidth;
  stage.classList.add('rot-anim', dir === 'cw' ? 'rot-cw' : 'rot-ccw');

  const t1 = setTimeout(() => {
    stage.classList.remove('rot-anim', 'rot-cw', 'rot-ccw');
    board.classList.add('dropping');
    UI.renderBoard(targetQueues, -1, { forceRebuild: true, dropMap });

    if (maxDrop > 0) {
      const tThud = setTimeout(() => {
        SoundFX.playThud();
        vibrate(18);
        wrap.classList.remove('drop-thud');
        void wrap.offsetWidth;
        wrap.classList.add('drop-thud');
        Object.keys(dropMap).forEach((idxStr) => {
          const idx = Number(idxStr);
          if (dropMap[idx] > 0) {
            const owner = targetQueues.X.includes(idx) ? 'X' : 'O';
            const pos = UI.getCellCenter(idx);
            Particles.spawnEffect(pos.x, pos.y + 12, resolvePieceColor(owner, Game.players[owner].skin), 'spark', 0.42);
          }
        });
      }, 185);
      timerBucket.push(tThud);
    }

    const t2 = setTimeout(() => {
      board.classList.remove('dropping');
      wrap.classList.remove('drop-thud');
      if (onDone) onDone();
    }, maxDrop > 0 ? 270 : 90);
    timerBucket.push(t2);
  }, 325);
  timerBucket.push(t1);
}

function executeRotate(dir) {
  if (Game.gameOver || !Game.gravity) return;
  const player = Game.turn;
  const opp = player === 'X' ? 'O' : 'X';

  Game.isLocked = true;
  TurnTimer.stop();
  UI.updateRotateControls();
  document.getElementById('turn-banner').textContent =
    `${Game.players[player].name} 發動${dir === 'cw' ? '順時針' : '逆時針'}重力旋轉！`;

  const { nextX, nextO, dropMap, maxDrop } = simulateRotation(Game.queues.X, Game.queues.O, dir);
  Game.queues = { X: nextX, O: nextO };
  Game.rotCooldown[player] = true;
  Game.step += 1;
  Game.history.push({ type: 'rotate', player, dir });

  playRotationAnimation(dir, Game.queues, dropMap, maxDrop, () => {
    if (Game.gameOver) return;
    Game.isLocked = false;

    const myWin = getWinningLine(Game.queues[player]);
    const oppWin = getWinningLine(Game.queues[opp]);

    if (myWin) {
      finishRound(player, myWin, `重力旋轉翻盤！共 ${Game.step} 手獲勝`);
      return;
    }
    if (oppWin) {
      finishRound(opp, oppWin, `重力旋轉助攻對手！共 ${Game.step} 手`);
      return;
    }

    Game.turn = opp;
    UI.renderBoard(Game.queues);
    TurnTimer.start();

    if (isBotTurn()) triggerBotAction();
    else if (Game.mode === 'online') Net.drainPendingActions();
  });
}

function triggerBotAction() {
  Game.isLocked = true;
  UI.updateRotateControls();
  clearTimeout(Game.aiTimer);

  const delay = Game.mode === 'quickbot' ? 600 + Math.random() * 1200 : 380;
  Game.aiTimer = setTimeout(() => {
    if (Game.gameOver || !isBotTurn()) return;
    const botRole = Game.turn;
    const humanRole = botRole === 'X' ? 'O' : 'X';

    let diff = Game.aiDiff;
    if (Game.mode === 'quickbot') {
      const botElo = Game.players[botRole].elo || 1000;
      const r = Math.random();
      if (botElo < 940) diff = r < 0.45 ? 'medium' : 'easy';
      else if (botElo < 1160) diff = r < 0.38 ? 'hard' : 'medium';
      else diff = r < 0.76 ? 'hard' : 'medium';
    }

    const action = AI.chooseAction(
      Game.queues[botRole],
      Game.queues[humanRole],
      diff,
      Game.gravity,
      Game.rotCooldown[botRole],
      Game.rotCooldown[humanRole]
    );
    Game.isLocked = false;
    if (!action) return;
    if (action.type === 'rotate') executeRotate(action.dir);
    else executeMove(action.index);
  }, delay);
}

async function finishRound(winner, winLine, reason) {
  Game.gameOver = true;
  Game.isLocked = false;
  Game.winLine = winLine;
  Game.lastWinner = winner;
  Game.lastWinReason = reason;
  Game.scores[winner] += 1;
  clearTimeout(Game.aiTimer);
  clearBlindTimers();
  TurnTimer.stop();

  const pInfo = Game.players[winner];
  const winColor = resolvePieceColor(winner, pInfo.skin);

  UI.renderBoard();
  UI.updateScores();
  if (winLine) UI.drawWinLine(winLine, winner);

  const wrap = document.getElementById('board-wrap');
  wrap.classList.remove('win-shake');
  void wrap.offsetWidth;
  wrap.classList.add('win-shake');

  SoundFX.playWin();
  vibrate([18, 34, 34]);
  Particles.fireworks(winColor, pInfo.fx);
  document.getElementById('turn-banner').textContent = `${pInfo.name} 獲勝`;

  if (!Game.matchSettled) {
    Game.matchSettled = true;
    const oppRole = Game.myRole === 'X' ? 'O' : 'X';
    const didWin = Game.mode === 'local' ? true : (winner === Game.myRole);

    if (Game.mode !== 'local') setStreak(didWin ? getStreak() + 1 : 0);

    const res = await Cloud.recordMatch({
      mode: Game.mode === 'quickbot' ? 'online' : Game.mode,
      didWin,
      oppElo: Game.players[oppRole].elo || 1000
    });
    Game.lastEloDelta = res?.eloDelta || 0;
    UI.renderProfileHUD(Cloud.getProfile(), Cloud.getUser());
  }

  setTimeout(() => {
    if (Game.gameOver && !Game.isReplaying) openGameOverModal();
  }, 720);
}

function openGameOverModal() {
  const winner = Game.lastWinner;
  if (!winner) return;

  const badgeEl = document.getElementById('go-icon');
  const titleEl = document.getElementById('go-title');
  const subEl = document.getElementById('go-sub');
  const scoreEl = document.getElementById('go-score');
  const rewardsEl = document.getElementById('go-rewards');
  const btnAgain = document.getElementById('btn-play-again');

  btnAgain.disabled = false;
  btnAgain.textContent = Game.rematchPeer ? '對手已準備 · 點此開局' : '再來一局';

  if (Game.mode === 'local') {
    badgeEl.textContent = 'MATCH POINT';
    titleEl.textContent = `${Game.players[winner].name} 獲勝`;
  } else {
    const iWon = winner === Game.myRole;
    badgeEl.textContent = iWon ? 'VICTORY' : 'DEFEAT';
    titleEl.textContent = iWon ? '贏得勝利' : '惜敗，再戰一局';
  }

  titleEl.style.color = resolvePieceColor(winner, Game.players[winner].skin);
  subEl.textContent = Game.lastWinReason;
  scoreEl.textContent = `X ${Game.scores.X} — ${Game.scores.O} O`;

  if (Game.lastEloDelta !== 0) {
    const up = Game.lastEloDelta > 0;
    rewardsEl.innerHTML = `<span class="reward-chip ${up ? 'elo-up' : 'elo-down'}">ELO ${up ? '+' : ''}${Game.lastEloDelta}</span>`;
  } else {
    rewardsEl.innerHTML = '';
  }

  document.getElementById('btn-replay').style.display = Game.history.length ? 'inline-flex' : 'none';
  UI.openModal('modal-gameover');
}

function startReplay() {
  if (!Game.history.length) return;
  stopReplay(false);
  Game.isReplaying = true;
  UI.closeModal('modal-gameover');
  document.getElementById('replay-banner').classList.add('show');
  UI.clearWinLine();

  const tempQ = { X: [], O: [] };
  UI.renderBoard(tempQ);

  function runStep(idx) {
    if (!Game.isReplaying) return;
    if (idx >= Game.history.length) {
      if (Game.winLine) UI.drawWinLine(Game.winLine, Game.lastWinner);
      const doneT = setTimeout(() => stopReplay(true), 950);
      Game.replayTimers.push(doneT);
      return;
    }

    const step = Game.history[idx];
    const label = step.type === 'rotate'
      ? `REPLAY · 第 ${idx + 1}/${Game.history.length} 手（${step.dir === 'cw' ? '右轉' : '左轉'}）`
      : `REPLAY · 第 ${idx + 1}/${Game.history.length} 手`;
    document.getElementById('replay-step-text').textContent = label;

    if (step.type === 'rotate') {
      const { nextX, nextO, dropMap, maxDrop } = simulateRotation(tempQ.X, tempQ.O, step.dir);
      tempQ.X = nextX;
      tempQ.O = nextO;
      playRotationAnimation(step.dir, tempQ, dropMap, maxDrop, () => {
        const nextT = setTimeout(() => runStep(idx + 1), 220);
        Game.replayTimers.push(nextT);
      }, Game.replayTimers);
    } else {
      if (step.vanishedIdx !== null && step.vanishedIdx !== undefined) {
        tempQ[step.player].shift();
        UI.playVanishEffect(step.vanishedIdx, step.player);
        SoundFX.playVanish();
      }
      tempQ[step.player].push(step.index);
      UI.renderBoard(tempQ, step.index);
      SoundFX.playPlace(step.player, tempQ.X.length === 3 && tempQ.O.length === 3);
      const nextT = setTimeout(() => runStep(idx + 1), 430);
      Game.replayTimers.push(nextT);
    }
  }

  const startT = setTimeout(() => runStep(0), 260);
  Game.replayTimers.push(startT);
}

function stopReplay(reopenModal = false) {
  Game.replayTimers.forEach(t => clearTimeout(t));
  Game.replayTimers = [];
  UI.resetRotationVisuals();
  if (!Game.isReplaying) return;
  Game.isReplaying = false;
  document.getElementById('replay-banner').classList.remove('show');
  UI.renderBoard(Game.queues, -1, { forceRebuild: true });
  if (Game.winLine) UI.drawWinLine(Game.winLine, Game.lastWinner);
  if (reopenModal && Game.gameOver) openGameOverModal();
}

async function shareResultCard() {
  const c = document.createElement('canvas');
  c.width = 900;
  c.height = 1120;
  const ctx = c.getContext('2d');
  const dark = ThemeMode.isDark();
  const p = Cloud.getProfile();
  const rk = getRankInfo(p.elo);
  const iWon = Game.mode === 'local' ? true : (Game.lastWinner === Game.myRole);

  ctx.fillStyle = dark ? '#090c14' : '#f5f6f8';
  ctx.fillRect(0, 0, 900, 1120);

  ctx.fillStyle = dark ? '#121826' : '#ffffff';
  roundRect(ctx, 56, 56, 788, 1008, 42);
  ctx.fill();

  const tags = [];
  if (Game.gravity) tags.push('重力旋轉');
  if (Game.blitz) tags.push('6秒快棋');
  if (Game.blind) tags.push('記憶盲棋');
  const modeStr = tags.length ? tags.join(' · ') : '經典對戰';

  ctx.fillStyle = dark ? '#94a3b8' : '#64748b';
  ctx.font = '700 24px -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`消失圈圈叉叉  ·  ${modeStr}`, 450, 134);

  ctx.fillStyle = iWon ? '#0066ff' : '#ff2e55';
  ctx.font = '900 76px -apple-system, sans-serif';
  ctx.fillText(iWon ? 'VICTORY' : 'DEFEAT', 450, 232);

  ctx.fillStyle = dark ? '#cbd5e1' : '#475569';
  ctx.font = '600 28px -apple-system, sans-serif';
  ctx.fillText(`${Game.lastWinReason}  ·  ${p.name}`, 450, 286);

  const bx = 210, by = 345, bSize = 480, gap = 18;
  const cellSize = (bSize - gap * 4) / 3;
  ctx.fillStyle = dark ? '#0e1422' : '#e5eaf2';
  roundRect(ctx, bx, by, bSize, bSize, 32);
  ctx.fill();

  const centers = [];
  for (let i = 0; i < 9; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    const x = bx + gap + col * (cellSize + gap);
    const y = by + gap + row * (cellSize + gap);
    const cx = x + cellSize / 2, cy = y + cellSize / 2;
    centers.push({ cx, cy });

    ctx.fillStyle = dark ? '#172033' : '#ffffff';
    roundRect(ctx, x, y, cellSize, cellSize, 22);
    ctx.fill();

    if (Game.queues.X.includes(i)) {
      ctx.strokeStyle = resolvePieceColor('X', Game.players.X.skin);
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 32, cy - 32); ctx.lineTo(cx + 32, cy + 32);
      ctx.moveTo(cx + 32, cy - 32); ctx.lineTo(cx - 32, cy + 32);
      ctx.stroke();
    } else if (Game.queues.O.includes(i)) {
      ctx.strokeStyle = resolvePieceColor('O', Game.players.O.skin);
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  if (Game.winLine) {
    const p1 = centers[Game.winLine[0]];
    const p2 = centers[Game.winLine[2]];
    ctx.strokeStyle = resolvePieceColor(Game.lastWinner, Game.players[Game.lastWinner].skin);
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1.cx, p1.cy);
    ctx.lineTo(p2.cx, p2.cy);
    ctx.stroke();
  }

  ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
  ctx.font = '800 34px -apple-system, sans-serif';
  const streak = getStreak();
  ctx.fillText(`${rk.label} · ELO ${p.elo}${streak >= 2 ? ` · ${streak}連勝` : ''}`, 450, 916);

  ctx.fillStyle = dark ? '#94a3b8' : '#64748b';
  ctx.font = '600 24px ui-monospace, monospace';
  ctx.fillText(`${location.host}${location.pathname}`.replace(/\/$/, ''), 450, 978);

  const shareText = `我在「消失圈圈叉叉（${modeStr}）」${iWon ? `激戰 ${Game.step} 手獲勝` : `打了 ${Game.step} 手`}，敢不敢來單挑：${location.origin}${location.pathname}`;

  c.toBlob(async (blob) => {
    if (!blob) return;
    const file = new File([blob], 'infinite-ttt.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: '消失圈圈叉叉', text: shareText });
        return;
      } catch (_) {}
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'infinite-ttt.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    copyText(shareText, '已下載戰績圖卡並複製分享文字！');
  }, 'image/png');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function copyText(text, msg) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => UI.toast(msg)).catch(() => fallbackCopy(text, msg));
  } else {
    fallbackCopy(text, msg);
  }
}

function fallbackCopy(text, msg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); UI.toast(msg); } catch (_) { UI.toast('請手動複製'); }
  ta.remove();
}

/* =================================================================
   10. 事件綁定、新玩家推薦登入視窗與流量追蹤啟動
   ================================================================= */
let welcomeChecked = false;

function maybeShowWelcome(user, authReady) {
  if (welcomeChecked || !authReady) return;
  welcomeChecked = true;
  if (user || !Cloud.isCloudReady()) return;
  if (localStorage.getItem(WELCOME_KEY)) return;
  if (new URLSearchParams(location.search).get('room')) return;
  UI.openModal('modal-welcome');
}

PWA.init();
UI.initBoardDOM();
Cloud.subscribe((p, u, ready) => {
  UI.renderProfileHUD(p, u);
  maybeShowWelcome(u, ready);
});
Cloud.init();
Cloud.trackVisit();

document.getElementById('btn-welcome-google')?.addEventListener('click', async () => {
  SoundFX.playClick();
  try {
    await Cloud.loginGoogle();
    try { localStorage.setItem(WELCOME_KEY, '1'); } catch (_) {}
    UI.closeModal('modal-welcome');
    UI.toast('Google 登入成功！');
  } catch (e) {
    UI.toast(`登入失敗：${e.code || e.message}`);
  }
});
document.getElementById('btn-welcome-guest')?.addEventListener('click', () => {
  SoundFX.playClick();
  try { localStorage.setItem(WELCOME_KEY, '1'); } catch (_) {}
  UI.closeModal('modal-welcome');
});

document.getElementById('btn-install-pwa').addEventListener('click', () => { SoundFX.playClick(); PWA.triggerInstall(); });
document.getElementById('btn-share-game')?.addEventListener('click', async () => {
  SoundFX.playClick();
  const shareData = {
    title: '消失圈圈叉叉',
    text: '來玩「消失圈圈叉叉」！最多三子、下四消一，還有重力旋轉模式，敢不敢來單挑？',
    url: `${location.origin}${location.pathname}`
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return; // 使用者手動關閉分享選單時不彈提示
    }
  }
  copyText(`${shareData.text}\n${shareData.url}`, '已複製遊戲分享連結！');
});
document.getElementById('btn-close-pwa').addEventListener('click', () => { SoundFX.playClick(); UI.closeModal('modal-pwa'); });
document.getElementById('btn-theme-mode').addEventListener('click', () => { SoundFX.playClick(); ThemeMode.toggle(); });
document.getElementById('btn-sound').addEventListener('click', () => SoundFX.toggle());
document.getElementById('btn-rules').addEventListener('click', () => { SoundFX.playClick(); UI.openModal('modal-rules'); });
document.getElementById('btn-close-rules').addEventListener('click', () => { SoundFX.playClick(); UI.closeModal('modal-rules'); });

document.getElementById('btn-rotate-ccw').addEventListener('click', () => handleRotateClick('ccw'));
document.getElementById('btn-rotate-cw').addEventListener('click', () => handleRotateClick('cw'));

function openStyleStudio(tab = 'skins') {
  SoundFX.playClick();
  UI.renderStyleModal(tab);
  UI.openModal('modal-style');
}
document.getElementById('btn-style').addEventListener('click', () => openStyleStudio('skins'));
document.getElementById('hero-preview').addEventListener('click', () => openStyleStudio('skins'));
document.getElementById('btn-close-style').addEventListener('click', () => { SoundFX.playClick(); UI.closeModal('modal-style'); });

document.querySelectorAll('.style-tab').forEach(tab => {
  tab.addEventListener('click', () => { SoundFX.playClick(); UI.renderStyleModal(tab.dataset.tab); });
});

document.getElementById('style-grid').addEventListener('click', async (e) => {
  const demoBtn = e.target.closest('button[data-act="demo"]');
  if (demoBtn) {
    const card = demoBtn.closest('.style-item');
    const previewBox = card ? card.querySelector('.style-preview') : demoBtn;
    const rect = previewBox.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    if (demoBtn.dataset.tab === 'winfx') {
      const winFxId = demoBtn.dataset.id;
      const svg = previewBox.querySelector('.winfx-svg');
      if (svg) {
        svg.classList.remove('playing');
        void svg.offsetWidth;
        svg.classList.add('playing');
      }
      SoundFX.playWin();
      const fxMap = {
        laser: ['spark', '#0066ff'],
        lightning: ['lightning', '#f59e0b'],
        prism: ['confetti', '#8b5cf6'],
        flame: ['ember', '#f97316'],
        pulse: ['shockwave', '#0066ff'],
        classic: ['spark', '#0066ff']
      };
      const [pFx, pCol] = fxMap[winFxId] || ['spark', '#0066ff'];
      Particles.spawnEffect(cx, cy, pCol, pFx, 0.95);
    } else {
      SoundFX.playVanish();
      Particles.spawnEffect(cx, cy, '#0066ff', demoBtn.dataset.id, 1.3);
    }
    return;
  }

  const card = e.target.closest('.style-item');
  if (!card) return;
  const id = card.dataset.cardId;
  const tab = UI.getActiveStyleTab();

  try {
    const item = await Cloud.equipStyle(tab, id);
    SoundFX.playClick();
    UI.toast(`已套用「${item.name}」`);
  } catch (err) {
    UI.toast(err.message || '套用失敗');
  }
});

document.getElementById('btn-leaderboard').addEventListener('click', () => { SoundFX.playClick(); UI.loadLeaderboard(true); });
document.getElementById('lb-load-more').addEventListener('click', () => { SoundFX.playClick(); UI.loadLeaderboard(false); });
document.getElementById('btn-close-lb').addEventListener('click', () => { SoundFX.playClick(); UI.closeModal('modal-leaderboard'); });

document.getElementById('profile-bar').addEventListener('click', () => { SoundFX.playClick(); UI.renderAccountModal(); UI.openModal('modal-account'); });
document.getElementById('btn-close-acc').addEventListener('click', () => { SoundFX.playClick(); UI.closeModal('modal-account'); });
document.getElementById('btn-copy-uid').addEventListener('click', () => {
  const u = Cloud.getUser();
  if (u) copyText(u.uid, '已複製你的 UID！');
});
document.getElementById('btn-open-admin').addEventListener('click', () => { SoundFX.playClick(); UI.openAdminModal(); });

document.getElementById('btn-close-admin').addEventListener('click', () => { SoundFX.playClick(); UI.closeAdminModal(); });
document.getElementById('btn-admin-refresh').addEventListener('click', () => { SoundFX.playClick(); UI.openAdminModal(); });
document.getElementById('admin-search').addEventListener('input', (e) => UI.renderAdminList(e.target.value));
document.getElementById('admin-list').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-admin-save]');
  if (!btn) return;
  const uid = btn.dataset.adminSave;
  const card = btn.closest('.admin-card');
  const elo = card.querySelector('input[data-field="elo"]').value;
  const wins = card.querySelector('input[data-field="wins"]').value;
  const losses = card.querySelector('input[data-field="losses"]').value;
  const name = card.querySelector('.admin-user-name').textContent;

  btn.disabled = true;
  btn.textContent = '...';
  try {
    const updated = await Cloud.adminUpdateUser(uid, { elo, wins, losses });
    UI.updateAdminCacheItem(uid, updated);
    SoundFX.playClick();
    UI.toast(`已更新「${name}」為 ELO ${updated.elo}`);
    UI.renderAdminList(document.getElementById('admin-search').value);
  } catch (err) {
    UI.toast(`修改失敗：${err.message || '請確認 Firestore 規則已發佈'}`);
    btn.disabled = false;
    btn.textContent = '儲存';
  }
});

const avatarInput = document.getElementById('acc-avatar-input');
document.getElementById('btn-upload-avatar').addEventListener('click', () => {
  SoundFX.playClick();
  avatarInput.value = '';
  avatarInput.click();
});
avatarInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    UI.toast('正在處理照片...');
    const dataUrl = await compressAvatarFile(file);
    await Cloud.updateAvatar(dataUrl);
    SoundFX.playClick();
    UI.toast('已更新大頭照！');
  } catch (err) {
    UI.toast(err.message || '照片更新失敗');
  }
});
document.getElementById('btn-clear-avatar').addEventListener('click', async () => {
  try {
    await Cloud.updateAvatar('');
    SoundFX.playClick();
    UI.toast('已恢復預設頭像');
  } catch (err) {
    UI.toast(err.message || '操作失敗');
  }
});

document.getElementById('btn-save-name').addEventListener('click', async () => {
  try { await Cloud.updateNickname(document.getElementById('acc-name-input').value); SoundFX.playClick(); UI.toast('暱稱已更新'); }
  catch (e) { UI.toast(e.message); }
});
document.getElementById('btn-google-login').addEventListener('click', async () => {
  try { await Cloud.loginGoogle(); UI.toast('Google 登入成功！'); }
  catch (e) { UI.toast(`登入失敗：${e.code || e.message}`); }
});
document.getElementById('btn-email-login').addEventListener('click', async () => {
  try { await Cloud.loginEmail(document.getElementById('acc-email').value, document.getElementById('acc-pass').value); UI.toast('登入成功！'); }
  catch (_) { UI.toast('帳號或密碼錯誤'); }
});
document.getElementById('btn-email-reg').addEventListener('click', async () => {
  try { await Cloud.registerEmail(document.getElementById('acc-email').value, document.getElementById('acc-pass').value); UI.toast('註冊並登入成功！'); }
  catch (_) { UI.toast('註冊失敗（密碼至少 6 碼或信箱已註冊）'); }
});
document.getElementById('btn-logout').addEventListener('click', async () => {
  await Cloud.logout();
  UI.toast('已登出雲端帳號');
});

document.getElementById('btn-quick-match').addEventListener('click', () => { SoundFX.playClick(); Net.startQuickMatch(); });
document.getElementById('btn-cancel-qm').addEventListener('click', () => { SoundFX.playClick(); Net.cancelQuickMatch(); UI.closeModal('modal-quickmatch'); });

document.getElementById('btn-mode-offline').addEventListener('click', () => { SoundFX.playClick(); UI.openModal('modal-offline'); });
document.getElementById('btn-close-offline').addEventListener('click', () => { SoundFX.playClick(); UI.closeModal('modal-offline'); });
document.getElementById('btn-start-local').addEventListener('click', () => {
  SoundFX.playClick();
  startGame(
    'local', 'X',
    document.getElementById('toggle-offline-blitz').checked,
    document.getElementById('toggle-offline-blind').checked,
    document.getElementById('toggle-offline-gravity').checked
  );
});
document.querySelectorAll('.diff-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    SoundFX.playClick();
    Game.aiDiff = btn.dataset.diff;
    startGame(
      'ai', 'X',
      document.getElementById('toggle-offline-blitz').checked,
      document.getElementById('toggle-offline-blind').checked,
      document.getElementById('toggle-offline-gravity').checked
    );
  });
});

document.getElementById('btn-mode-friend').addEventListener('click', () => {
  SoundFX.playClick();
  UI.resetOnlineModal();
  UI.openModal('modal-online');
});
document.getElementById('btn-create-room').addEventListener('click', () => { SoundFX.playClick(); Net.createRoom(); });
document.getElementById('btn-join-room').addEventListener('click', () => { SoundFX.playClick(); Net.joinRoom(document.getElementById('input-room-code').value); });
document.getElementById('btn-copy-code').addEventListener('click', () => { SoundFX.playClick(); copyText(Net.getRoomCode(), `已複製房號：${Net.getRoomCode()}`); });
document.getElementById('btn-copy-link').addEventListener('click', () => {
  SoundFX.playClick();
  copyText(`${location.origin}${location.pathname}?room=${Net.getRoomCode()}`, '已複製邀請連結！');
});
document.getElementById('net-room-pill').addEventListener('click', () => {
  if (Game.mode === 'online') copyText(Net.getRoomCode(), `已複製房號：${Net.getRoomCode()}`);
});
document.getElementById('btn-close-online').addEventListener('click', () => { SoundFX.playClick(); Net.cleanup(); UI.closeModal('modal-online'); });
document.getElementById('btn-reconnect').addEventListener('click', () => { SoundFX.playClick(); Net.reconnect(); });

document.getElementById('emote-bar').addEventListener('click', (e) => {
  const btn = e.target.closest('.emote-chip');
  if (!btn) return;
  const now = Date.now();
  if (now - Game.lastEmoteAt < 1400) return;
  Game.lastEmoteAt = now;

  const text = btn.dataset.msg;
  SoundFX.playClick();
  UI.showEmote(Game.myRole, text);

  if (Game.mode === 'online') {
    Net.sendEmote(text);
  } else if (Game.mode === 'quickbot' && Math.random() < 0.55) {
    const replies = ['漂亮一手', '好險！', '哈哈', '來吧！'];
    const oppRole = Game.myRole === 'X' ? 'O' : 'X';
    setTimeout(() => {
      if (Game.mode === 'quickbot') UI.showEmote(oppRole, replies[Math.floor(Math.random() * replies.length)]);
    }, 900 + Math.random() * 600);
  }
});

document.getElementById('btn-restart').addEventListener('click', () => {
  SoundFX.playClick();
  if (Game.mode === 'online') {
    Net.requestRestart();
  } else {
    resetRound();
  }
});

function backToLobby() {
  SoundFX.playClick();
  stopReplay(false);
  clearTimeout(Game.aiTimer);
  clearBlindTimers();
  clearRotTimers();
  TurnTimer.stop();
  Net.cancelQuickMatch();
  UI.closeModal('modal-gameover');
  UI.showScreen('screen-lobby');
}
document.getElementById('btn-back-lobby').addEventListener('click', backToLobby);
document.getElementById('btn-go-lobby').addEventListener('click', backToLobby);

document.getElementById('btn-replay').addEventListener('click', () => { SoundFX.playClick(); startReplay(); });
document.getElementById('btn-stop-replay').addEventListener('click', () => { SoundFX.playClick(); stopReplay(true); });
document.getElementById('btn-share-card').addEventListener('click', () => { SoundFX.playClick(); shareResultCard(); });

document.getElementById('btn-play-again').addEventListener('click', (e) => {
  SoundFX.playClick();
  if (Game.mode === 'online') {
    Game.rematchMe = true;
    e.currentTarget.disabled = true;
    e.currentTarget.textContent = Game.rematchPeer ? '正在開局...' : '等待對手確認...';
    Net.requestRematch();
  } else if (Game.mode === 'quickbot') {
    e.currentTarget.disabled = true;
    e.currentTarget.textContent = '等待對手確認...';
    setTimeout(() => { if (Game.gameOver && Game.mode === 'quickbot') nextRound(); }, 720);
  } else {
    nextRound();
  }
});

function checkInviteLink() {
  const code = new URLSearchParams(location.search).get('room');
  if (code && /^[A-Za-z0-9]{4}$/.test(code.trim())) {
    const clean = code.trim().toUpperCase();
    history.replaceState({}, document.title, location.pathname);
    UI.resetOnlineModal();
    document.getElementById('input-room-code').value = clean;
    UI.openModal('modal-online');
    Net.joinRoom(clean);
  }
}
if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', checkInviteLink);
} else {
  checkInviteLink();
}
/* =================================================================
   11. 雙軌全站公告系統（大廳置頂條 + 未讀彈窗 + 管理員即時發布器）
   ================================================================= */
const Ann = (() => {
  const READ_KEY = 'inf_ttt_ann_read_v1';
  const TAG_CLS = { '公告': '', '更新': 'tag-update', '活動': 'tag-event', '維護': 'tag-warn' };

  let current = null;
  let authSettled = false;
  let selectedTag = '公告';

  function isRead(ann) {
    if (!ann?.updatedAt) return true;
    try { return localStorage.getItem(READ_KEY) === String(ann.updatedAt); }
    catch (_) { return false; }
  }

  function markRead(ann) {
    if (!ann?.updatedAt) return;
    try { localStorage.setItem(READ_KEY, String(ann.updatedAt)); } catch (_) {}
    document.getElementById('ann-unread-dot')?.classList.remove('show');
  }

  function formatTime(ts) {
    if (!ts) return '';
    const d = new Date(Number(ts));
    if (Number.isNaN(d.getTime())) return '';
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function applyTag(el, tag) {
    if (!el) return;
    const t = TAG_CLS[tag] !== undefined ? tag : '公告';
    el.textContent = t;
    el.className = `ann-tag ${TAG_CLS[t]}`.trim();
  }

  function renderBanner() {
    const banner = document.getElementById('ann-banner');
    if (!banner) return;
    if (!current || !current.active || !current.title) {
      banner.classList.remove('show');
      return;
    }
    applyTag(document.getElementById('ann-banner-tag'), current.tag);
    document.getElementById('ann-banner-title').textContent = current.title;
    document.getElementById('ann-unread-dot')?.classList.toggle('show', !isRead(current));
    banner.classList.add('show');
  }

  function openReader() {
    if (!current || !current.active) return;
    applyTag(document.getElementById('ann-modal-tag'), current.tag);
    document.getElementById('ann-modal-time').textContent = formatTime(current.updatedAt);
    document.getElementById('ann-modal-title').textContent = current.title;
    document.getElementById('ann-modal-body').textContent = current.body;
    UI.openModal('modal-announcement');
  }

  function closeReader() {
    markRead(current);
    UI.closeModal('modal-announcement');
  }

  function maybeAutoPopup() {
    if (!authSettled || !current || !current.active || !current.popup) return;
    if (isRead(current)) return;

    const busy =
      document.getElementById('screen-game')?.classList.contains('active') ||
      document.getElementById('modal-welcome')?.classList.contains('open') ||
      document.getElementById('modal-online')?.classList.contains('open') ||
      document.getElementById('modal-quickmatch')?.classList.contains('open') ||
      document.getElementById('modal-admin')?.classList.contains('open') ||
      document.getElementById('modal-announcement')?.classList.contains('open');

    if (!busy) openReader();
  }

  function setPickerTag(tag) {
    selectedTag = TAG_CLS[tag] !== undefined ? tag : '公告';
    document.querySelectorAll('#admin-ann-tags .ann-pick-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tag === selectedTag);
    });
  }

  function syncAdminStatus() {
    const statusEl = document.getElementById('admin-ann-status');
    const clearBtn = document.getElementById('btn-admin-ann-clear');
    const live = Boolean(current && current.active && current.title);
    if (statusEl) {
      statusEl.textContent = live ? (current.popup ? '刊登中 · 彈窗' : '刊登中') : '未發布';
      statusEl.classList.toggle('live', live);
    }
    if (clearBtn) clearBtn.disabled = !live;
  }

  function syncAdminForm() {
    syncAdminStatus();
    const titleEl = document.getElementById('admin-ann-title');
    const bodyEl = document.getElementById('admin-ann-content');
    const popEl = document.getElementById('admin-ann-popup');
    if (!titleEl || !bodyEl || !popEl) return;

    if (current && current.active) {
      setPickerTag(current.tag || '公告');
      titleEl.value = current.title || '';
      bodyEl.value = current.body || '';
      popEl.checked = Boolean(current.popup);
    } else {
      setPickerTag('公告');
      titleEl.value = '';
      bodyEl.value = '';
      popEl.checked = false;
    }
  }

  function init() {
    document.getElementById('ann-banner')?.addEventListener('click', () => {
      SoundFX.playClick();
      openReader();
    });
    document.getElementById('btn-close-ann')?.addEventListener('click', () => {
      SoundFX.playClick();
      closeReader();
    });
    document.getElementById('modal-announcement')?.addEventListener('click', (e) => {
      if (e.target.id === 'modal-announcement') closeReader();
    });

    document.getElementById('btn-open-admin')?.addEventListener('click', syncAdminForm);
    document.getElementById('btn-admin-refresh')?.addEventListener('click', syncAdminForm);
    document.getElementById('btn-welcome-guest')?.addEventListener('click', () => {
      setTimeout(maybeAutoPopup, 280);
    });

    document.getElementById('admin-ann-tags')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.ann-pick-btn');
      if (!btn) return;
      SoundFX.playClick();
      setPickerTag(btn.dataset.tag);
    });

    document.getElementById('btn-admin-ann-save')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const title = document.getElementById('admin-ann-title').value;
      const body = document.getElementById('admin-ann-content').value;
      const popup = document.getElementById('admin-ann-popup').checked;

      btn.disabled = true;
      btn.textContent = '發布中...';
      try {
        await Cloud.adminSaveAnnouncement({ tag: selectedTag, title, body, popup });
        SoundFX.playClick();
        UI.toast(popup ? '公告已發布（置頂條＋強制彈窗）' : '公告已發布至大廳置頂條！');
      } catch (err) {
        UI.toast(err.message || '發布失敗，請確認 RTDB 規則已發佈');
      } finally {
        btn.disabled = false;
        btn.textContent = '發布 / 更新';
      }
    });

    document.getElementById('btn-admin-ann-clear')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        await Cloud.adminSaveAnnouncement(null);
        SoundFX.playClick();
        syncAdminForm();
        UI.toast('已撤下全站公告');
      } catch (err) {
        UI.toast(err.message || '撤下失敗');
        syncAdminStatus();
      }
    });

    Cloud.subscribe((_p, _u, ready) => {
      if (ready) {
        authSettled = true;
        setTimeout(maybeAutoPopup, 380);
      }
    });

    Cloud.subscribeAnnouncement((ann) => {
      current = ann;
      renderBanner();
      syncAdminStatus();
      setTimeout(maybeAutoPopup, 220);
    });
  }

  init();
  return { openReader, syncAdminForm };
})();
