(() => {
"use strict";

// ==========================================
// 0. 外部ライブラリの遅延読み込み
//    （CDN障害や file:// 起動でもアプリ本体が止まらないよう、書き出し時に初めて読み込む）
// ==========================================
const LIB_URLS = {
  screenshot: "https://esm.sh/modern-screenshot@4.4.39",
  mp4: "https://esm.sh/mp4-muxer@5.1.3",
  // gifenc は CommonJS 変換版だと名前付き export が取れないため、配布されている ESM ファイルを直接読み込む
  gifenc: "https://cdn.jsdelivr.net/npm/gifenc@1.0.3/dist/gifenc.esm.js",
  gifencFallback: "https://unpkg.com/gifenc@1.0.3/dist/gifenc.esm.js"
};
const libPromises = {};

function loadLib(key) {
  if (!libPromises[key]) {
    libPromises[key] = import(LIB_URLS[key]).catch(err => {
      delete libPromises[key];
      throw new Error(`ライブラリの読み込みに失敗しました（${key}）。ネットワーク接続を確認してください`);
    });
  }
  return libPromises[key];
}

async function getDomToCanvas() {
  const m = await loadLib("screenshot");
  return m.domToCanvas || m.default?.domToCanvas;
}
async function getGifLib() {
  for (const key of ["gifenc", "gifencFallback"]) {
    try {
      const { GIFEncoder, quantize, applyPalette } = await loadLib(key);
      if ([GIFEncoder, quantize, applyPalette].every(fn => typeof fn === "function")) {
        return { GIFEncoder, quantize, applyPalette };
      }
      console.warn(`GIFライブラリの形式が想定外です: ${LIB_URLS[key]}`);
    } catch (e) {
      console.warn(e);
    }
  }
  throw new Error("GIFライブラリの読み込みに失敗しました。ネットワーク接続を確認してください");
}
async function getMp4Lib() {
  const m = await loadLib("mp4");
  return {
    Muxer: m.Muxer || m.default?.Muxer,
    ArrayBufferTarget: m.ArrayBufferTarget || m.default?.ArrayBufferTarget
  };
}

// ==========================================
// 1. フォント定数レジストリ & 平成定型文リスト
// ==========================================
const FONT_REGISTRY = {
  "Dela Gothic One": {
    cssUrl: "https://cdn.jsdelivr.net/npm/@fontsource/dela-gothic-one@5.0.1/index.min.css"
  },
  "Reggae One": {
    cssUrl: "https://cdn.jsdelivr.net/npm/@fontsource/reggae-one@5.0.1/index.min.css"
  },
  "RocknRoll One": {
    cssUrl: "https://cdn.jsdelivr.net/npm/@fontsource/rocknroll-one@5.0.1/index.min.css"
  },
  "Yuji Syuku": {
    cssUrl: "https://cdn.jsdelivr.net/npm/@fontsource/yuji-syuku@5.0.1/index.min.css"
  },
  "Hachi Maru Pop": {
    cssUrl: "https://cdn.jsdelivr.net/npm/@fontsource/hachi-maru-pop@5.0.1/index.min.css"
  },
  "DotGothic16": {
    cssUrl: "https://cdn.jsdelivr.net/npm/@fontsource/dotgothic16@5.0.1/index.min.css"
  },
  "Noto Sans JP": {
    cssUrl: "https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-jp@5.0.1/index.min.css"
  },
  "Noto Serif JP": {
    cssUrl: "https://cdn.jsdelivr.net/npm/@fontsource/noto-serif-jp@5.0.1/index.min.css"
  }
};

const HEISEI_MEMES = [
  "祝！キリ番10000HIT達成！！",
  "★☆ようこそ管理人の部屋へ☆★",
  "※無断転載・直リンク厳禁※",
  "あなたは12345人目の迷える子羊です",
  "工事中（完成予定：未定）",
  "相互リンク募集中！バナーは持ち帰りで♪",
  "荒らしはスルー！大人の対応を！！",
  "大激熱！！レインボー確定演出！！",
  "Internet Explorer 6.0 推奨",
  "カキコしないと呪われます（嘘）"
];

// テキスト実測用オフスクリーンCanvas
const measureCanvas = document.createElement("canvas");
const measureCtx = measureCanvas.getContext("2d");

function measureLinePixelWidth(text, fontFamily, fontSize) {
  measureCtx.font = `900 ${fontSize}px '${fontFamily}', sans-serif`;
  return measureCtx.measureText(text).width;
}

// ==========================================
// 2. トータルプリセット定義
// ==========================================
const PRESETS = {
  excel97: {
    rainbowMode: "vivid", solidColor: "#ff0055", angle: 90, repeat: 1, hardStop: false,
    rainbowStroke: false, rainbowExtrude: false,
    font: "Dela Gothic One", size: 64, lineHeight: 1.2, offsetX: 0, offsetY: 0, vertical: false,
    stroke: 3, strokeColor: "#000080", tripleStroke: false,
    extrude: 6, extrudeColor: "#1e1b4b", shadowDist: 6, shadowBlur: 4, shadowColor: "#000000",
    warpMode: "arch", warpAmount: 35, skew: 0, scaleX: 1.0, perspective: 0,
    rainbowAnim: "none", rainbowSpeed: 2.0,
    motionAnim: "none", subMotion: "none", motionSpeed: 2.0, easing: "linear",
    bgMode: "transparent", bgScale: 100, bgSpeed: 3.0, bgColor1: "#000080", bgColor2: "#008080",
    borderStyle: "none", stampMode: "none", counterMode: "none"
  },
  gaming: {
    rainbowMode: "cyber", solidColor: "#ff0055", angle: 45, repeat: 2, hardStop: false,
    rainbowStroke: true, rainbowExtrude: true,
    font: "RocknRoll One", size: 68, lineHeight: 1.2, offsetX: 0, offsetY: 0, vertical: false,
    stroke: 4, strokeColor: "#ffffff", tripleStroke: true,
    extrude: 10, extrudeColor: "#000000", shadowDist: 0, shadowBlur: 12, shadowColor: "#00ffcc",
    warpMode: "none", warpAmount: 0, skew: -8, scaleX: 1.0, perspective: 0,
    rainbowAnim: "hue", rainbowSpeed: 0.4,
    motionAnim: "pulse", subMotion: "shake", motionSpeed: 0.8, easing: "linear",
    bgMode: "solid", bgScale: 100, bgSpeed: 3.0, bgColor1: "#000000", bgColor2: "#111111",
    borderStyle: "rainbow", stampMode: "new", counterMode: "none"
  },
  kiriban: {
    rainbowMode: "vivid", solidColor: "#ff0055", angle: 0, repeat: 1, hardStop: true,
    rainbowStroke: false, rainbowExtrude: false,
    font: "Reggae One", size: 54, lineHeight: 1.2, offsetX: 0, offsetY: 0, vertical: false,
    stroke: 6, strokeColor: "#ffffff", tripleStroke: true,
    extrude: 5, extrudeColor: "#000080", shadowDist: 4, shadowBlur: 2, shadowColor: "#000000",
    warpMode: "wave", warpAmount: 25, skew: 0, scaleX: 1.0, perspective: 0,
    rainbowAnim: "charWave", rainbowSpeed: 1.2,
    motionAnim: "none", subMotion: "bounce", motionSpeed: 1.5, easing: "bounce",
    bgMode: "space", bgScale: 100, bgSpeed: 4.0, bgColor1: "#000022", bgColor2: "#000044",
    borderStyle: "ridge", stampMode: "kiriban", counterMode: "bottom"
  },
  pachinko: {
    rainbowMode: "metallic", solidColor: "#ffd700", angle: 135, repeat: 3, hardStop: true,
    rainbowStroke: true, rainbowExtrude: true,
    font: "Dela Gothic One", size: 72, lineHeight: 1.1, offsetX: 0, offsetY: 0, vertical: false,
    stroke: 6, strokeColor: "#ff0000", tripleStroke: true,
    extrude: 20, extrudeColor: "#880000", shadowDist: 10, shadowBlur: 6, shadowColor: "#000000",
    warpMode: "none", warpAmount: 0, skew: -10, scaleX: 1.1, perspective: -20,
    rainbowAnim: "hue", rainbowSpeed: 0.6,
    motionAnim: "pulse", subMotion: "none", motionSpeed: 1.2, easing: "easeInOut",
    bgMode: "sunburst", bgScale: 150, bgSpeed: 2.5, bgColor1: "#ff0000", bgColor2: "#ffff00",
    borderStyle: "rainbow", stampMode: "fire", counterMode: "none"
  },
  void3d: {
    rainbowMode: "pastel", solidColor: "#a5f3fc", angle: 90, repeat: 1, hardStop: false,
    rainbowStroke: false, rainbowExtrude: true,
    font: "Noto Serif JP", size: 60, lineHeight: 1.3, offsetX: 0, offsetY: 0, vertical: false,
    stroke: 2, strokeColor: "#1e3a8a", tripleStroke: false,
    extrude: 14, extrudeColor: "#1e3a8a", shadowDist: 12, shadowBlur: 8, shadowColor: "#000000",
    warpMode: "none", warpAmount: 0, skew: 0, scaleX: 1.0, perspective: 0,
    rainbowAnim: "flow", rainbowSpeed: 1.8,
    motionAnim: "rotateY", subMotion: "none", motionSpeed: 4.0, easing: "linear",
    bgMode: "grad2", bgScale: 100, bgSpeed: 3.0, bgColor1: "#1e3a8a", bgColor2: "#3b82f6",
    borderStyle: "groove", stampMode: "none", counterMode: "none"
  }
};

// ==========================================
// 3. 状態管理 & 短縮URL圧縮マッピング & 履歴
// ==========================================
let state = {
  text: "祝！キリ番10000HIT達成！！",
  canvasSize: "auto",
  customW: 600,
  customH: 300,
  jpegQuality: 0.85,
  gifDuration: "auto",
  gifDither: true,
  retroFilter: "none",
  bgImageDataUri: null,
  imgSaturate: true,
  imgMosaic: false,
  imgRainbow: false,
  counterMode: "none",
  counterNum: "001234",
  freeStamps: [], // [{ id, text, x, y, rot }]
  ...PRESETS.excel97
};

const DEFAULT_STATE = JSON.parse(JSON.stringify(state));

// URL共有・JSON復元・マイプリセット経由の値を検証（スタイル属性へ流れるためXSS対策を兼ねる）
const COLOR_KEYS = ["solidColor", "strokeColor", "extrudeColor", "shadowColor", "bgColor1", "bgColor2"];
const BOOL_KEYS = ["gifDither", "imgSaturate", "imgMosaic", "imgRainbow", "hardStop", "rainbowStroke", "rainbowExtrude", "vertical", "tripleStroke"];
const NUM_RANGES = {
  customW: [32, 2400], customH: [32, 2400], jpegQuality: [0.1, 1], angle: [0, 360], repeat: [1, 10],
  size: [16, 240], lineHeight: [0.8, 2.5], offsetX: [-400, 400], offsetY: [-400, 400],
  stroke: [0, 20], extrude: [0, 25], shadowDist: [0, 40], shadowBlur: [0, 30],
  warpAmount: [-100, 100], skew: [-45, 45], scaleX: [0.5, 2], perspective: [-45, 45],
  rainbowSpeed: [0.3, 10], motionSpeed: [0.3, 10], bgScale: [20, 300], bgSpeed: [0.3, 10]
};
const ENUMS = {
  canvasSize: ["auto", "800x800", "1200x675", "468x60", "88x31", "custom"],
  gifDuration: ["auto", "1", "2", "3"],
  retroFilter: ["none", "color16", "lowjpg", "crt"],
  rainbowMode: ["vivid", "pastel", "cyber", "metallic", "solid", "tex_water", "tex_marble", "tex_denim", "tex_fire", "tex_chrome"],
  warpMode: ["none", "arch", "wave"],
  rainbowAnim: ["none", "hue", "flow", "charWave"],
  motionAnim: ["none", "rotate2d", "rotateY", "rotateX", "drill", "pulse"],
  subMotion: ["none", "bounce", "shake", "marquee"],
  easing: ["linear", "easeInOut", "bounce"],
  bgMode: ["transparent", "solid", "grad2", "sunburst", "rainbowStripe", "space", "brick", "sky", "dots", "image"],
  borderStyle: ["none", "ridge", "groove", "rainbow"],
  stampMode: ["none", "new", "construction", "kiriban", "fire"],
  counterMode: ["none", "bottom", "top"]
};

function newStampId() {
  return `st_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
}

function mergeSafeState(base, patch) {
  const out = { ...base };
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) return out;
  for (const [k, v] of Object.entries(patch)) {
    if (!Object.prototype.hasOwnProperty.call(DEFAULT_STATE, k) || k === "bgImageDataUri") continue;
    if (k === "text") {
      if (typeof v === "string") out.text = v.slice(0, 100);
    } else if (k === "counterNum") {
      if (typeof v === "string") out.counterNum = v.slice(0, 8);
    } else if (k === "font") {
      if (typeof v === "string" && Object.prototype.hasOwnProperty.call(FONT_REGISTRY, v)) out.font = v;
    } else if (COLOR_KEYS.includes(k)) {
      if (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) out[k] = v;
    } else if (BOOL_KEYS.includes(k)) {
      if (typeof v === "boolean") out[k] = v;
    } else if (k in ENUMS) {
      if (ENUMS[k].includes(String(v))) out[k] = String(v);
    } else if (k in NUM_RANGES) {
      const n = Number(v);
      if (Number.isFinite(n)) out[k] = Math.min(NUM_RANGES[k][1], Math.max(NUM_RANGES[k][0], n));
    } else if (k === "freeStamps") {
      if (Array.isArray(v)) {
        out.freeStamps = v
          .filter(o => o && typeof o === "object" && typeof o.text === "string")
          .slice(0, 30)
          .map(o => ({
            id: String(o.id ?? "").replace(/[^\w-]/g, "") || newStampId(),
            text: o.text.slice(0, 40),
            x: Number(o.x) || 0,
            y: Number(o.y) || 0,
            rot: Number(o.rot) || 0
          }));
      }
    }
  }
  return out;
}

// 短縮URL用キー辞書
const SHORT_KEY_MAP = {
  text: "t", canvasSize: "cs", customW: "cw", customH: "ch",
  rainbowMode: "rm", solidColor: "sc", angle: "an", repeat: "rp", hardStop: "hs",
  rainbowStroke: "rs", rainbowExtrude: "re", font: "fn", size: "sz", lineHeight: "lh",
  offsetX: "ox", offsetY: "oy", vertical: "vt", stroke: "st", strokeColor: "stc",
  tripleStroke: "ts", extrude: "ex", extrudeColor: "exc", shadowDist: "sd",
  shadowBlur: "sb", shadowColor: "shc", warpMode: "wm", warpAmount: "wa",
  skew: "sk", scaleX: "sx", perspective: "pr", rainbowAnim: "ra", rainbowSpeed: "rsp",
  motionAnim: "ma", subMotion: "sm", motionSpeed: "msp", easing: "ea",
  bgMode: "bm", bgScale: "bs", bgSpeed: "bsp", bgColor1: "bc1", bgColor2: "bc2",
  borderStyle: "bd", stampMode: "stm", counterMode: "cm", counterNum: "cn",
  freeStamps: "fs", retroFilter: "rf"
};

function encodeCompactState(st) {
  const compact = {};
  for (const [k, shortK] of Object.entries(SHORT_KEY_MAP)) {
    if (st[k] !== undefined) compact[shortK] = st[k];
  }
  const bytes = new TextEncoder().encode(JSON.stringify(compact));
  let bin = "";
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeCompactState(hashStr) {
  const b64 = hashStr.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const parsed = JSON.parse(new TextDecoder().decode(bytes));
  const reverseMap = Object.fromEntries(Object.entries(SHORT_KEY_MAP).map(([k, v]) => [v, k]));
  const restored = {};
  for (const [k, v] of Object.entries(parsed)) {
    restored[reverseMap[k] || k] = v;
  }
  return restored;
}

const locks = {
  text: false,
  font: false,
  color: false,
  shape: false,
  motion: false,
  bg: false
};

const viewport = {
  zoom: 1.0,
  panX: 0,
  panY: 0,
  isDragging: false,
  dragStartX: 0,
  dragStartY: 0,
  draggingStampId: null,
  stampOffsetX: 0,
  stampOffsetY: 0
};

const undoStack = [];
const MAX_UNDO = 15;
let isPlaying = true;
let startTime = performance.now();
let isExportCancelled = false;
let exportRunning = false;
let pausedT = 0;
let renderSerial = 0;
let modalObjectUrl = null;

// 一時停止中は停止時刻で固定、再生中は経過時刻
function getCurrentT() {
  return isPlaying ? performance.now() - startTime : pausedT;
}
function renderNow() {
  renderAtTime(getCurrentT());
}

function pushUndo() {
  const snap = JSON.stringify(state);
  if (undoStack.length > 0 && undoStack[undoStack.length - 1] === snap) return;
  undoStack.push(snap);
  if (undoStack.length > MAX_UNDO) undoStack.shift();
  updateUndoUI();
}

function updateUndoUI() {
  const btn = document.getElementById("btn-undo");
  if (btn) btn.disabled = undoStack.length === 0;
  const cnt = document.getElementById("undo-count");
  if (cnt) cnt.textContent = undoStack.length;
}

function updateViewportTransform() {
  const el = document.getElementById("viewport-transform");
  if (el) {
    el.style.transform = `translate(${viewport.panX}px, ${viewport.panY}px) scale(${viewport.zoom})`;
  }
  const pctText = `${Math.round(viewport.zoom * 100)}%`;
  const badge = document.getElementById("zoom-badge");
  const hud = document.getElementById("hud-zoom-text");
  if (badge) badge.textContent = pctText;
  if (hud) hud.textContent = pctText;
}

// ==========================================
// 4. グラデーション・質感テクスチャ & イージング計算
// ==========================================
function applyEasing(t, type) {
  if (type === "easeInOut") return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  if (type === "bounce") {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  }
  return t;
}

function getPalette(s) {
  const palettes = {
    vivid: ["#ff0000", "#ff8800", "#ffff00", "#00ff00", "#00ffff", "#0000ff", "#ff00ff"],
    pastel: ["#ff9aa2", "#ffb7b2", "#ffdac1", "#e2f0cb", "#b5ead7", "#c7ceea"],
    cyber: ["#ff0055", "#00ffcc", "#ffff00", "#9d00ff", "#00ccff"],
    metallic: ["#ffd700", "#ffffff", "#ff4500", "#00ffff", "#ffd700", "#c0c0c0"],
    solid: [s.solidColor, s.solidColor],
    tex_water: ["#0284c7", "#7dd3fc", "#ffffff", "#0369a1", "#bae6fd"],
    tex_marble: ["#064e3b", "#10b981", "#ecfdf5", "#047857", "#6ee7b7"],
    tex_denim: ["#1e3a8a", "#3b82f6", "#1d4ed8", "#93c5fd", "#1e40af"],
    tex_fire: ["#7f1d1d", "#ef4444", "#f97316", "#facc15", "#ffffff"],
    tex_chrome: ["#18181b", "#e4e4e7", "#ffffff", "#52525b", "#38bdf8", "#f4f4f5"]
  };
  return palettes[s.rainbowMode] || palettes.vivid;
}

function getGradientStops(s) {
  const colors = getPalette(s);
  const stops = [];
  const totalSteps = colors.length * s.repeat;
  for (let i = 0; i <= totalSteps; i++) {
    const color = colors[i % colors.length];
    const pct = Number(((i / totalSteps) * 100).toFixed(2));
    if (s.hardStop && i > 0) {
      stops.push({ color: colors[(i - 1) % colors.length], pct });
    }
    stops.push({ color, pct });
  }
  return stops;
}

function buildGradientCSS(s) {
  if (s.rainbowMode === "tex_water") {
    return `radial-gradient(circle at 25% 25%, #ffffff 4%, #7dd3fc 18%, #0284c7 45%, #0369a1 70%, #bae6fd 95%)`;
  }
  if (s.rainbowMode === "tex_marble") {
    return `repeating-linear-gradient(115deg, #064e3b 0px, #10b981 12px, #ecfdf5 16px, #047857 28px, #6ee7b7 40px)`;
  }
  if (s.rainbowMode === "tex_denim") {
    return `repeating-linear-gradient(45deg, #1e3a8a 0 2px, #2563eb 2px 4px), repeating-linear-gradient(-45deg, #172554 0 2px, #3b82f6 2px 4px)`;
  }
  if (s.rainbowMode === "tex_fire") {
    return `linear-gradient(0deg, #7f1d1d 0%, #dc2626 30%, #f97316 60%, #facc15 85%, #ffffff 100%)`;
  }
  if (s.rainbowMode === "tex_chrome") {
    return `linear-gradient(180deg, #09090b 0%, #e4e4e7 22%, #ffffff 35%, #27272a 50%, #38bdf8 65%, #f4f4f5 88%, #18181b 100%)`;
  }
  const stops = getGradientStops(s).map(st => `${st.color} ${st.pct}%`);
  return `linear-gradient(${s.angle}deg, ${stops.join(", ")})`;
}

// ==========================================
// 5. 時刻 t 同期型の決定論的描画エンジン
// ==========================================
function renderAtTime(tMs, options = {}) {
  const mount = options.targetMount || document.getElementById("wordart-mount");

  const colorPeriodMs = Math.max(300, state.rainbowSpeed * 1000);
  const colorProgress = (tMs % colorPeriodMs) / colorPeriodMs;

  const motionPeriodMs = Math.max(300, state.motionSpeed * 1000);
  const rawMotionProgress = (tMs % motionPeriodMs) / motionPeriodMs;
  const p = applyEasing(rawMotionProgress, state.easing);

  const bgPeriodMs = Math.max(300, state.bgSpeed * 1000);
  const bgProgress = (tMs % bgPeriodMs) / bgPeriodMs;

  const hueDeg = state.rainbowAnim === "hue" ? Math.round(colorProgress * 360) : 0;

  let transforms = [`translate(${state.offsetX}px, ${state.offsetY}px)`];
  if (state.skew !== 0) transforms.push(`skewX(${state.skew}deg)`);
  if (state.scaleX !== 1.0) transforms.push(`scaleX(${state.scaleX})`);
  if (state.warpMode === "none" && state.perspective !== 0) {
    transforms.push(`perspective(400px) rotateX(${state.perspective}deg)`);
  }

  if (state.motionAnim === "rotate2d") transforms.push(`rotate(${p * 360}deg)`);
  else if (state.motionAnim === "rotateY") transforms.push(`perspective(600px) rotateY(${p * 360}deg)`);
  else if (state.motionAnim === "rotateX") transforms.push(`perspective(600px) rotateX(${p * 360}deg)`);
  else if (state.motionAnim === "drill") transforms.push(`perspective(600px) rotateY(${p * 720}deg) rotateZ(${p * 360}deg)`);
  else if (state.motionAnim === "pulse") {
    const sc = 1 + Math.sin(p * Math.PI * 2) * 0.2;
    transforms.push(`scale(${sc.toFixed(3)})`);
  }

  if (state.subMotion === "bounce") {
    const y = -Math.abs(Math.sin(rawMotionProgress * Math.PI * 2)) * 22;
    transforms.push(`translateY(${y.toFixed(1)}px)`);
  } else if (state.subMotion === "shake") {
    const x = Math.sin(rawMotionProgress * Math.PI * 10) * 6;
    const r = Math.cos(rawMotionProgress * Math.PI * 8) * 3;
    transforms.push(`translateX(${x.toFixed(1)}px) rotate(${r.toFixed(1)}deg)`);
  } else if (state.subMotion === "marquee") {
    const mx = (0.5 - rawMotionProgress) * 260;
    transforms.push(`translateX(${mx.toFixed(1)}px)`);
  }

  const transformStr = transforms.join(" ");

  // 背景スタイル
  const scaleFactor = state.bgScale / 100;
  let bgStyle = "background: transparent;";
  let bgLayerHtml = "";

  if (state.bgMode === "solid") {
    bgStyle = `background: ${state.bgColor1};`;
  } else if (state.bgMode === "grad2") {
    bgStyle = `background: linear-gradient(135deg, ${state.bgColor1}, ${state.bgColor2});`;
  } else if (state.bgMode === "sunburst") {
    const rayDeg = Math.max(4, Math.round(15 * scaleFactor));
    bgLayerHtml += `<div style="position:absolute;inset:-50%;background:repeating-conic-gradient(from ${bgProgress * 360}deg, #ff0000 0deg ${rayDeg}deg, #ffff00 ${rayDeg}deg ${rayDeg*2}deg, #00ff00 ${rayDeg*2}deg ${rayDeg*3}deg, #00ffff ${rayDeg*3}deg ${rayDeg*4}deg, #ff00ff ${rayDeg*4}deg ${rayDeg*5}deg);"></div>`;
  } else if (state.bgMode === "rainbowStripe") {
    const stripeW = Math.max(8, Math.round(20 * scaleFactor));
    const totalW = stripeW * 5;
    const pos = Math.round(bgProgress * totalW);
    bgStyle = `background: repeating-linear-gradient(45deg, #ff0000 0 ${stripeW}px, #ffff00 ${stripeW}px ${stripeW*2}px, #00ff00 ${stripeW*2}px ${stripeW*3}px, #00ffff ${stripeW*3}px ${stripeW*4}px, #ff00ff ${stripeW*4}px ${totalW}px); background-position: ${pos}px 0;`;
  } else if (state.bgMode === "space") {
    const tile = Math.max(12, Math.round(40 * scaleFactor));
    const half = Math.round(tile / 2);
    const move = Math.round(bgProgress * tile);
    bgStyle = `background-color: #000022; background-image: radial-gradient(#ffffff 1.5px, transparent 1.5px), radial-gradient(#ffff00 1px, transparent 1px); background-size: ${tile}px ${tile}px; background-position: ${move}px ${move}px, ${half + move}px ${half + move}px;`;
  } else if (state.bgMode === "brick") {
    const tile = Math.max(20, Math.round(58 * scaleFactor));
    bgStyle = `background-color: #991b1b; background-image: linear-gradient(335deg, #7f1d1d ${Math.round(tile*0.4)}px, transparent ${Math.round(tile*0.4)}px), linear-gradient(155deg, #7f1d1d ${Math.round(tile*0.4)}px, transparent ${Math.round(tile*0.4)}px); background-size: ${tile}px ${tile}px;`;
  } else if (state.bgMode === "sky") {
    const tile = Math.max(40, Math.round(140 * scaleFactor));
    const move = Math.round(bgProgress * tile);
    bgStyle = `background-color: #38bdf8; background-image: radial-gradient(circle at 30% 35%, #ffffff 18%, transparent 19%), radial-gradient(circle at 46% 38%, #ffffff 14%, transparent 15%); background-size: ${tile}px ${tile}px; background-position: ${move}px 0;`;
  } else if (state.bgMode === "dots") {
    const tile = Math.max(12, Math.round(40 * scaleFactor));
    const half = Math.round(tile / 2);
    const move = Math.round(bgProgress * tile);
    bgStyle = `background-color: #fef08a; background-image: radial-gradient(#ef4444 22%, transparent 23%), radial-gradient(#3b82f6 22%, transparent 23%); background-size: ${tile}px ${tile}px; background-position: ${move}px 0, ${half + move}px ${half}px;`;
  } else if (state.bgMode === "image" && state.bgImageDataUri) {
    const filters = [];
    if (state.imgSaturate) filters.push("saturate(260%) contrast(120%)");
    if (state.imgMosaic) filters.push("blur(2px)");
    const imgSize = state.bgScale === 100 ? "cover" : `${state.bgScale}% auto`;
    bgLayerHtml += `<div style="position:absolute;inset:0;background:url('${state.bgImageDataUri}') center/${imgSize} no-repeat;filter:${filters.join(" ")};${state.imgMosaic ? "image-rendering:pixelated;" : ""}"></div>`;
    if (state.imgRainbow) {
      bgLayerHtml += `<div style="position:absolute;inset:0;background:linear-gradient(45deg,rgba(255,0,0,0.45),rgba(255,255,0,0.45),rgba(0,255,0,0.45),rgba(0,255,255,0.45),rgba(255,0,255,0.45));mix-blend-mode:overlay;"></div>`;
    }
  }

  // 平成固定スタンプ装飾
  let stampHtml = "";
  const blink = Math.floor(bgProgress * 4) % 2 === 0;
  if (state.stampMode === "new") {
    stampHtml = `<div style="position:absolute;top:6px;left:8px;z-index:5;background:${blink ? "#ff0000" : "#ffff00"};color:${blink ? "#ffff00" : "#ff0000"};font-weight:900;font-size:14px;padding:2px 8px;border:2px outset #fff;transform:rotate(-8deg);font-family:sans-serif;">NEW!!</div>`;
  } else if (state.stampMode === "construction") {
    stampHtml = `<div style="position:absolute;bottom:6px;right:8px;z-index:5;background:repeating-linear-gradient(45deg,#facc15 0 8px,#000 8px 16px);color:#fff;text-shadow:1px 1px 0 #000,-1px -1px 0 #000;font-weight:900;font-size:13px;padding:3px 10px;border:2px ridge #facc15;">🚧 工事中 🚧</div>`;
  } else if (state.stampMode === "kiriban") {
    const rot = Math.round(bgProgress * 360);
    stampHtml = `
      <div style="position:absolute;top:6px;left:10px;z-index:5;font-size:20px;transform:rotate(${rot}deg);">🌟</div>
      <div style="position:absolute;top:6px;right:10px;z-index:5;font-size:20px;transform:rotate(${-rot}deg);">🌟</div>
      <div style="position:absolute;bottom:6px;left:10px;z-index:5;font-size:13px;font-weight:900;color:#ffff00;text-shadow:1px 1px 2px #000;">★祝キリ番★</div>
    `;
  } else if (state.stampMode === "fire") {
    const scaleFire = 1 + Math.sin(bgProgress * Math.PI * 4) * 0.15;
    stampHtml = `<div style="position:absolute;bottom:2px;left:0;right:0;text-align:center;z-index:5;font-size:22px;letter-spacing:6px;transform:scaleY(${scaleFire.toFixed(2)});pointer-events:none;">🔥🔥🔥🔥🔥</div>`;
  }

  // 自由配置スタンプ描画
  const freeStampsHtml = (state.freeStamps || []).map(st => {
    const isHanko = st.text.startsWith("【");
    const style = isHanko
      ? `border:3px solid #ef4444;color:#ef4444;background:rgba(255,255,255,0.85);padding:2px 6px;border-radius:4px;font-family:'Yuji Syuku',serif;`
      : `background:#ffff00;color:#ff0000;border:2px outset #ffffff;padding:2px 8px;text-shadow:1px 1px 0 #000;font-family:'Dela Gothic One',sans-serif;`;
    return `<div class="free-stamp-item" data-stamp-id="${escapeHtml(String(st.id))}" style="position:absolute;left:${Number(st.x) || 0}px;top:${Number(st.y) || 0}px;z-index:8;font-size:15px;font-weight:900;transform:rotate(${Number(st.rot) || 0}deg);white-space:nowrap;${style}">${escapeHtml(st.text)}</div>`;
  }).join("");

  // 平成アクセスカウンターHTML
  let counterHtml = "";
  if (state.counterMode && state.counterMode !== "none") {
    const digits = Array.from(String(state.counterNum || "001234")).map(d =>
      `<span style="display:inline-block;background:#000;color:#00ff00;font-family:'DotGothic16',monospace;font-size:14px;padding:1px 4px;border:1px inset #555;margin:0 1px;">${escapeHtml(d)}</span>`
    ).join("");
    counterHtml = `
      <div style="text-align:center;font-size:11px;font-weight:bold;color:#fff;background:rgba(0,0,0,0.75);padding:3px 10px;border:2px ridge #999;border-radius:4px;margin:4px 0;font-family:sans-serif;">
        あなたは ${digits} 人目の訪問者です
      </div>
    `;
  }

  const disableDropShadow = options.noBlurShadow === true;

  let borderStyle = "";
  if (state.borderStyle === "ridge") borderStyle = "border: 10px ridge #ffd700;";
  else if (state.borderStyle === "groove") borderStyle = "border: 10px groove #00ffff;";
  else if (state.borderStyle === "rainbow") borderStyle = `border: 10px solid hsl(${Math.round(bgProgress * 360)}, 100%, 50%);`;

  let sizeStyle = "padding: 28px 40px; display: inline-flex; flex-direction: column; align-items: center; justify-content: center; overflow: hidden;";
  if (state.canvasSize !== "auto") {
    const [w, h] = state.canvasSize === "custom"
      ? [Math.max(32, state.customW), Math.max(32, state.customH)]
      : state.canvasSize.split("x").map(Number);
    sizeStyle = `width: ${w}px; height: ${h}px; display: flex; flex-direction: column; align-items: center; justify-content: center; overflow: hidden;`;
  }

  // プレビュー用CRT走査線オーバーレイ
  const crtOverlay = state.retroFilter === "crt"
    ? `<div style="position:absolute;inset:0;z-index:15;pointer-events:none;background:repeating-linear-gradient(0deg, rgba(0,0,0,0.28) 0px, rgba(0,0,0,0.28) 1px, transparent 1px, transparent 3px);"></div>`
    : "";

  const grad = buildGradientCSS(state);
  const isTex = state.rainbowMode.startsWith("tex_");
  const bgSize = isTex ? "40px 40px" : "200% 200%";
  const bgPos = state.rainbowAnim === "flow" ? `${colorProgress * 200}% 50%` : "50% 50%";

  let innerContent = "";
  if (state.warpMode === "none") {
    innerContent = buildHtmlWordArt(state, transformStr, hueDeg, grad, bgSize, bgPos, colorProgress, disableDropShadow);
  } else {
    // 撮影用の複製DOMとプレビューでSVGのid（グラデーション/パス）が衝突しないよう接頭辞を分ける
    const idPrefix = options.targetMount ? `kx${++renderSerial}` : "kuso";
    innerContent = buildSvgWordArt(state, transformStr, hueDeg, colorProgress, disableDropShadow, idPrefix);
  }

  mount.innerHTML = `
    <div id="wordart-canvas-box" style="position:relative; ${sizeStyle} ${bgStyle} ${borderStyle} box-sizing:border-box;">
      ${bgLayerHtml}
      ${stampHtml}
      ${freeStampsHtml}
      ${state.counterMode === "top" ? `<div style="position:relative;z-index:4;">${counterHtml}</div>` : ""}
      <div style="position:relative; z-index:2;">${innerContent}</div>
      ${state.counterMode === "bottom" ? `<div style="position:relative;z-index:4;">${counterHtml}</div>` : ""}
      ${crtOverlay}
    </div>
  `;
}

function buildHtmlWordArt(s, transformStr, hueDeg, grad, bgSize, bgPos, colorProgress, disableDropShadow) {
  const layers = Math.min(25, s.extrude);
  const shadows = [];
  for (let i = 1; i <= layers; i++) {
    const c = s.rainbowExtrude ? `hsl(${(i * 24 + hueDeg) % 360}, 100%, 45%)` : s.extrudeColor;
    shadows.push(`${i}px ${i}px 0px ${c}`);
  }
  if (!disableDropShadow && (s.shadowDist > 0 || s.shadowBlur > 0)) {
    const baseOffset = layers + s.shadowDist;
    shadows.push(`${baseOffset}px ${baseOffset}px ${s.shadowBlur}px ${s.shadowColor}`);
  }
  const textShadowCSS = shadows.length ? `text-shadow: ${shadows.join(", ")};` : "";
  const writingModeCSS = s.vertical ? "writing-mode: vertical-rl; text-orientation: upright;" : "";

  const renderTextHtml = (isFront) => {
    if (s.rainbowAnim !== "charWave" || !isFront) {
      return escapeHtml(s.text).replace(/\n/g, "<br>");
    }
    let idx = 0;
    return s.text.split("").map(ch => {
      if (ch === "\n") return "<br>";
      const charHue = Math.round(((idx * 35) + colorProgress * 360) % 360);
      idx++;
      return `<span style="color: hsl(${charHue}, 100%, 55%);">${escapeHtml(ch)}</span>`;
    }).join("");
  };

  const strokeWidth = s.stroke * 2;
  const outerTriple = s.tripleStroke && s.stroke > 0
    ? `-webkit-text-stroke: ${strokeWidth + 8}px #ffffff; paint-order: stroke fill;`
    : "";

  const frontFillStyle = s.rainbowAnim === "charWave"
    ? ""
    : `background-image: ${grad}; background-size: ${bgSize}; background-position: ${bgPos}; -webkit-background-clip: text; background-clip: text; color: transparent;`;

  return `
    <div style="position: relative; display: inline-block; transform: ${transformStr}; filter: hue-rotate(${hueDeg}deg); ${writingModeCSS}">
      ${outerTriple ? `<div aria-hidden="true" style="position:absolute;inset:0;font-family:'${s.font}',sans-serif;font-size:${s.size}px;font-weight:900;line-height:${s.lineHeight};text-align:center;white-space:pre-wrap;color:transparent;${outerTriple}">${renderTextHtml(false)}</div>` : ""}
      <div aria-hidden="true" style="
        font-family: '${s.font}', sans-serif;
        font-size: ${s.size}px;
        font-weight: 900;
        line-height: ${s.lineHeight};
        text-align: center;
        white-space: pre-wrap;
        color: transparent;
        -webkit-text-stroke: ${strokeWidth}px ${s.rainbowStroke ? "#ff00ff" : s.strokeColor};
        paint-order: stroke fill;
        ${textShadowCSS}
      ">${renderTextHtml(false)}</div>
      <div style="
        position: absolute;
        inset: 0;
        font-family: '${s.font}', sans-serif;
        font-size: ${s.size}px;
        font-weight: 900;
        line-height: ${s.lineHeight};
        text-align: center;
        white-space: pre-wrap;
        ${frontFillStyle}
      ">${renderTextHtml(true)}</div>
    </div>
  `;
}

function buildSvgWordArt(s, transformStr, hueDeg, colorProgress, disableDropShadow, idPrefix = "kuso") {
  const lines = s.text.split("\n");
  const lineHeight = s.size * s.lineHeight;
  // 実測テキスト幅 + 押し出し・輪郭の安全余白を確保して見切れを防止
  const measuredWidths = lines.map(l => measureLinePixelWidth(l, s.font, s.size));
  const maxMeasured = Math.max(240, ...measuredWidths);
  const padX = s.stroke * 2 + s.extrude + 90;
  const width = Math.ceil(maxMeasured + padX * 2);
  const curve = s.warpAmount * 1.8;
  const padY = Math.abs(curve) * 1.2 + s.extrude + s.stroke + 40;
  const height = Math.ceil(lines.length * lineHeight + padY * 2);

  const gradId = `${idPrefix}-rainbow-grad`;
  const strokeGradId = `${idPrefix}-stroke-grad`;

  const stopsHtml = getGradientStops(s).map(st =>
    `<stop offset="${st.pct}%" stop-color="${st.color}" />`
  ).join("");

  const layers = Math.min(25, s.extrude);
  let pathsHtml = "";
  let shapesHtml = "";
  let tripleUsesHtml = "";
  let extrudeUsesHtml = "";
  let mainTextsHtml = "";
  let globalCharIdx = 0;

  const fontAttrs = `font-family="'${s.font}', sans-serif" font-size="${s.size}" font-weight="900" text-anchor="middle"`;

  lines.forEach((line, idx) => {
    const yBase = s.size + padY * 0.65 + idx * lineHeight;
    const pathId = `${idPrefix}-path-${idx}`;
    const shapeId = `${idPrefix}-shape-${idx}`;
    const d = s.warpMode === "arch"
      ? `M ${padX * 0.4},${yBase} Q ${width / 2},${yBase - curve * 2} ${width - padX * 0.4},${yBase}`
      : `M ${padX * 0.4},${yBase} Q ${width * 0.25},${yBase - curve} ${width * 0.5},${yBase} T ${width - padX * 0.4},${yBase}`;

    pathsHtml += `<path id="${pathId}" d="${d}" fill="none" />`;

    // fill / stroke を持たない「形だけ」のテキスト。<use> 側の fill / stroke が継承される
    shapesHtml += `<text id="${shapeId}" ${fontAttrs}><textPath href="#${pathId}" startOffset="50%">${escapeHtml(line)}</textPath></text>`;

    if (s.tripleStroke && s.stroke > 0) {
      tripleUsesHtml += `<use href="#${shapeId}" fill="none" stroke="#ffffff" stroke-width="${s.stroke * 2 + 8}" stroke-linejoin="round" />`;
    }

    for (let l = layers; l >= 1; l--) {
      const c = s.rainbowExtrude ? `hsl(${(l * 24 + hueDeg) % 360}, 100%, 45%)` : s.extrudeColor;
      extrudeUsesHtml += `<use href="#${shapeId}" x="${l}" y="${l}" fill="${c}" stroke="${c}" stroke-width="${s.stroke}" stroke-linejoin="round" />`;
    }

    const strokeAttr = s.rainbowStroke ? `url(#${strokeGradId})` : s.strokeColor;
    const fillAttr = s.rainbowAnim === "charWave" ? "#ff0055" : `url(#${gradId})`;

    const lineBodyHtml = s.rainbowAnim === "charWave"
      ? Array.from(line).map(ch => {
          const charHue = Math.round(((globalCharIdx * 35) + colorProgress * 360) % 360);
          globalCharIdx++;
          return `<tspan fill="hsl(${charHue}, 100%, 55%)">${escapeHtml(ch)}</tspan>`;
        }).join("")
      : escapeHtml(line);

    mainTextsHtml += `<text ${fontAttrs} fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${s.stroke}"
              stroke-linejoin="round" paint-order="stroke fill"><textPath href="#${pathId}" startOffset="50%">${lineBodyHtml}</textPath></text>`;
  });

  const dropShadowFilter = (!disableDropShadow && (s.shadowDist > 0 || s.shadowBlur > 0))
    ? `drop-shadow(${s.shadowDist}px ${s.shadowDist}px ${s.shadowBlur}px ${s.shadowColor})`
    : "";

  const shiftX = s.rainbowAnim === "flow" ? `${colorProgress * 100}%` : "0%";
  const endX = s.rainbowAnim === "flow" ? `${100 + colorProgress * 100}%` : "100%";

  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"
         style="overflow: visible; transform: ${transformStr}; filter: hue-rotate(${hueDeg}deg) ${dropShadowFilter};">
      <defs>
        <linearGradient id="${gradId}" x1="${shiftX}" y1="0%" x2="${endX}" y2="0%" spreadMethod="repeat">
          ${stopsHtml}
        </linearGradient>
        <linearGradient id="${strokeGradId}" x1="0%" y1="0%" x2="100%" y2="100%">
          ${stopsHtml}
        </linearGradient>
        ${pathsHtml}
        ${shapesHtml}
      </defs>
      ${tripleUsesHtml}
      ${extrudeUsesHtml}
      ${mainTextsHtml}
    </svg>
  `;
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, m => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}

// ==========================================
// 6. コピペ用 HTML/CSS/SVG コード生成（SVG変形・三重線・全モーション対応）
// ==========================================
function generateExportCode() {
  const suffix = Math.random().toString(36).substring(2, 6);
  const cls = `kuso-wordart-${suffix}`;
  const fontInfo = FONT_REGISTRY[state.font] || {};
  const grad = buildGradientCSS(state);
  const lines = escapeHtml(state.text).replace(/\n/g, "<br>");

  const shadows = [];
  const layers = Math.min(25, state.extrude);
  for (let i = 1; i <= layers; i++) {
    const c = state.rainbowExtrude ? `hsl(${(i * 24) % 360}, 100%, 45%)` : state.extrudeColor;
    shadows.push(`${i}px ${i}px 0px ${c}`);
  }
  if (state.shadowDist > 0 || state.shadowBlur > 0) {
    shadows.push(`${layers + state.shadowDist}px ${layers + state.shadowDist}px ${state.shadowBlur}px ${state.shadowColor}`);
  }
  const shadowCss = shadows.length ? `text-shadow: ${shadows.join(", ")};` : "";

  let animCss = "";
  let keyframeCss = "";
  if (state.rainbowAnim === "hue") {
    keyframeCss += `@keyframes kuso-hue-${suffix} { 0% { filter: hue-rotate(0deg); } 100% { filter: hue-rotate(360deg); } }\n`;
    animCss += `animation: kuso-hue-${suffix} ${state.rainbowSpeed}s linear infinite;`;
  } else if (state.rainbowAnim === "flow") {
    keyframeCss += `@keyframes kuso-flow-${suffix} { 0% { background-position: 0% 50%; } 100% { background-position: 200% 50%; } }\n`;
    animCss += `background-size: 200% 200%; animation: kuso-flow-${suffix} ${state.rainbowSpeed}s linear infinite;`;
  }

  let wrapAnimCss = "";
  if (state.motionAnim === "rotate2d") {
    keyframeCss += `@keyframes kuso-rot-${suffix} { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }\n`;
    wrapAnimCss = `animation: kuso-rot-${suffix} ${state.motionSpeed}s linear infinite;`;
  } else if (state.motionAnim === "rotateY") {
    keyframeCss += `@keyframes kuso-roty-${suffix} { 0% { transform: perspective(600px) rotateY(0deg); } 100% { transform: perspective(600px) rotateY(360deg); } }\n`;
    wrapAnimCss = `animation: kuso-roty-${suffix} ${state.motionSpeed}s linear infinite;`;
  } else if (state.motionAnim === "rotateX") {
    keyframeCss += `@keyframes kuso-rotx-${suffix} { 0% { transform: perspective(600px) rotateX(0deg); } 100% { transform: perspective(600px) rotateX(360deg); } }\n`;
    wrapAnimCss = `animation: kuso-rotx-${suffix} ${state.motionSpeed}s linear infinite;`;
  } else if (state.motionAnim === "drill") {
    keyframeCss += `@keyframes kuso-drill-${suffix} { 0% { transform: perspective(600px) rotateY(0deg) rotateZ(0deg); } 100% { transform: perspective(600px) rotateY(720deg) rotateZ(360deg); } }\n`;
    wrapAnimCss = `animation: kuso-drill-${suffix} ${state.motionSpeed}s linear infinite;`;
  } else if (state.motionAnim === "pulse") {
    keyframeCss += `@keyframes kuso-pulse-${suffix} { 0%,100% { transform: scale(1); } 50% { transform: scale(1.2); } }\n`;
    wrapAnimCss = `animation: kuso-pulse-${suffix} ${state.motionSpeed}s ease-in-out infinite;`;
  }

  const needJs = state.rainbowAnim === "charWave";
  if (needJs) {
    keyframeCss += `@keyframes kuso-hue-${suffix} { 0% { filter: hue-rotate(0deg); } 100% { filter: hue-rotate(360deg); } }\n`;
  }
  const jsSnippet = needJs ? `\n<script>
  document.querySelectorAll('.${cls}-char').forEach((el, i) => {
    el.style.display = 'inline-block';
    el.style.animation = 'kuso-hue-${suffix} ${state.rainbowSpeed}s linear infinite';
    el.style.animationDelay = (-i * 0.1) + 's';
  });
<\/script>` : "";

  const textBody = needJs
    ? state.text.split("").map(c => c === "\n" ? "<br>" : `<span class="${cls}-char">${escapeHtml(c)}</span>`).join("")
    : lines;

  // アーチ・ウェーブ時はSVG要素をそのままHTML内に埋め込む
  let innerHtmlBlock = "";
  if (state.warpMode !== "none") {
    const svgMarkup = buildSvgWordArt(state, "none", 0, 0, false, cls);
    innerHtmlBlock = `<div class="${cls}-stage">${svgMarkup}</div>`;
  } else {
    const tripleLayer = state.tripleStroke && state.stroke > 0
      ? `<div class="${cls}-triple" aria-hidden="true">${lines}</div>`
      : "";
    innerHtmlBlock = `
  <div class="${cls}-stage">
    ${tripleLayer}
    <div class="${cls}-back" aria-hidden="true">${lines}</div>
    <div class="${cls}-front">${textBody}</div>
  </div>`;
  }

  const code = `<!-- クソダサ・レインボーワードアート -->
<link rel="stylesheet" href="${fontInfo.cssUrl || ""}">
<style>
  ${keyframeCss}
  .${cls}-wrap {
    all: initial;
    display: inline-block;
    box-sizing: border-box;
    font-family: '${state.font}', sans-serif;
    padding: 28px 40px;
    ${state.bgMode === "solid" ? `background: ${state.bgColor1};` : ""}
    ${state.bgMode === "grad2" ? `background: linear-gradient(135deg, ${state.bgColor1}, ${state.bgColor2});` : ""}
    ${state.bgMode === "image" ? "background-image: url('/* ここに画像のURLを指定してください */');" : ""}
    ${state.borderStyle === "ridge" ? "border: 10px ridge #ffd700;" : ""}
    ${state.borderStyle === "groove" ? "border: 10px groove #00ffff;" : ""}
  }
  .${cls}-stage {
    position: relative;
    display: inline-block;
    transform: translate(${state.offsetX}px, ${state.offsetY}px) skewX(${state.skew}deg) scaleX(${state.scaleX});
    ${state.vertical ? "writing-mode: vertical-rl; text-orientation: upright;" : ""}
    ${wrapAnimCss}
  }
  .${cls}-triple {
    position: absolute;
    inset: 0;
    font-family: '${state.font}', sans-serif;
    font-size: ${state.size}px;
    font-weight: 900;
    line-height: ${state.lineHeight};
    text-align: center;
    white-space: pre-wrap;
    color: transparent;
    -webkit-text-stroke: ${state.stroke * 2 + 8}px #ffffff;
    paint-order: stroke fill;
  }
  .${cls}-back {
    font-family: '${state.font}', sans-serif;
    font-size: ${state.size}px;
    font-weight: 900;
    line-height: ${state.lineHeight};
    text-align: center;
    white-space: pre-wrap;
    color: transparent;
    -webkit-text-stroke: ${state.stroke * 2}px ${state.strokeColor};
    paint-order: stroke fill;
    ${shadowCss}
  }
  .${cls}-front {
    position: absolute;
    inset: 0;
    font-family: '${state.font}', sans-serif;
    font-size: ${state.size}px;
    font-weight: 900;
    line-height: ${state.lineHeight};
    text-align: center;
    white-space: pre-wrap;
    ${needJs ? "color: #ff0055;" : `background-image: ${grad}; -webkit-background-clip: text; background-clip: text; color: transparent;`}
    ${animCss}
  }
</style>
<div class="${cls}-wrap">${innerHtmlBlock}
</div>${jsSnippet}`;

  const out = document.getElementById("code-output");
  if (out) out.value = code;
  document.getElementById("code-image-notice").hidden = state.bgMode !== "image";
  return code;
}

// ==========================================
// 7. 書き出し用Webフォント埋め込み
//    撮影画像の中からは外部フォントを参照できないため、
//    画面表示と同じ @font-face のうち必要な分割ファイルだけを data URI にして渡す
// ==========================================
const FONT_FETCH_TIMEOUT_MS = 15000;
const fontCssCache = new Map();  // CSSのURL → Promise<CSS文字列>
const fontFileCache = new Map(); // woff2のURL → Promise<data URI>

// 今の画面で使われるWebフォントと、そのフォントで描く文字の一覧
function getFontRequests() {
  const map = new Map();
  const add = (family, text) => map.set(family, (map.get(family) || "") + text);

  add(state.font, state.text);
  if (state.counterMode !== "none") add("DotGothic16", String(state.counterNum || "001234"));
  (state.freeStamps || []).forEach(st => {
    add(st.text.startsWith("【") ? "Yuji Syuku" : "Dela Gothic One", st.text);
  });
  // 書体指定のない固定スタンプは、ページ本体の Noto Sans JP を引き継いで表示される
  if (state.stampMode === "construction") add("Noto Sans JP", "工事中");
  if (state.stampMode === "kiriban") add("Noto Sans JP", "★祝キリ番★");

  return Array.from(map, ([family, text]) => ({ family, text }));
}

// フォントが未ロードのままだと実測幅や撮影サイズがずれるため、事前に読み込む
async function ensureFontsLoaded() {
  try {
    await Promise.all(getFontRequests().map(({ family, text }) =>
      document.fonts.load(`900 ${state.size}px "${family}"`, text)
    ));
    await document.fonts.ready;
  } catch (e) {
    console.warn("フォント事前読み込みをスキップ:", e);
  }
}

// 同じURLの取得は1回だけ。失敗した場合は次回やり直せるようキャッシュから外す
function fetchCached(cache, url, read) {
  if (!cache.has(url)) {
    const job = (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), FONT_FETCH_TIMEOUT_MS);
      try {
        const res = await fetch(url, { signal: controller.signal, mode: "cors" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await read(res);
      } finally {
        clearTimeout(timer);
      }
    })();
    cache.set(url, job);
    job.catch(() => cache.delete(url));
  }
  return cache.get(url);
}

async function readAsFontDataUri(res) {
  const blob = new Blob([await res.arrayBuffer()], { type: "font/woff2" });
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

// @font-face の unicode-range が、使う文字を1つでも含むか（指定なしは全文字対象）
function fontFaceCovers(block, codePoints) {
  const m = block.match(/unicode-range\s*:\s*([^;}]+)/i);
  if (!m) return true;
  return m[1].split(",").some(part => {
    const token = part.trim().replace(/^u\+/i, "");
    const [from, to = from] = token.includes("?")
      ? [token.replace(/\?/g, "0"), token.replace(/\?/g, "F")]
      : token.split("-");
    const lo = parseInt(from, 16);
    const hi = parseInt(to, 16);
    return codePoints.some(cp => cp >= lo && cp <= hi);
  });
}

async function getFontFaceCss(family, text) {
  const cssUrl = FONT_REGISTRY[family]?.cssUrl;
  const codePoints = Array.from(new Set(text.replace(/[\r\n]/g, "")), ch => ch.codePointAt(0));
  if (!cssUrl || !codePoints.length) return "";

  const css = await fetchCached(fontCssCache, cssUrl, res => res.text());
  const blocks = css.match(/@font-face\s*\{[^}]*\}/g);
  if (!blocks) throw new Error("フォント定義が見つかりません");

  const faces = await Promise.all(
    blocks.filter(block => fontFaceCovers(block, codePoints)).map(async block => {
      const src = block.match(/url\(\s*['"]?([^'")]+\.woff2)['"]?\s*\)/i);
      if (!src) throw new Error("woff2ファイルの指定が見つかりません");
      const dataUri = await fetchCached(fontFileCache, new URL(src[1], cssUrl).href, readAsFontDataUri);
      return block
        .replace(/font-display\s*:[^;}]+;?/i, "")
        .replace(/src\s*:[^;}]+/i, () => `src:url('${dataUri}') format('woff2')`);
    })
  );
  return faces.join("\n");
}

async function buildEmbeddedFontCss() {
  const parts = await Promise.all(getFontRequests().map(async ({ family, text }) => {
    try {
      return await getFontFaceCss(family, text);
    } catch (e) {
      console.error(`Font Embed Error (${family}):`, e);
      throw new Error(`フォント「${family}」を取得できませんでした。ネットワーク接続を確認して再度お試しください`);
    }
  }));
  // 空文字を渡すと撮影ライブラリが外部CSSの自動解析に戻るため、コメントを入れておく
  return parts.join("\n").trim() || "/* no web font */";
}

// ==========================================
// 8. 静止画・GIF・MP4書き出しエンジン（サイズ固定＆エラー耐性強化版）
// ==========================================
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch { /* フォールバックへ */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

async function captureFrameCanvas(tMs, fontCss, noBlurShadow = false, maxDim = 1280) {
  const domToCanvas = await getDomToCanvas();
  const staging = document.createElement("div");
  staging.style.cssText = "position:fixed; left:-9999px; top:0; pointer-events:none;";
  document.body.appendChild(staging);
  try {
    renderAtTime(tMs, { targetMount: staging, noBlurShadow });

    const targetEl = staging.querySelector("#wordart-canvas-box");
    const rect = targetEl.getBoundingClientRect();
    const scale = Math.min(1, maxDim / Math.max(rect.width || 1, rect.height || 1));

    const rawCanvas = await domToCanvas(targetEl, {
      scale,
      backgroundColor: null,
      font: { cssText: fontCss }
    });
    return await applyRetroPostFilter(rawCanvas);
  } finally {
    staging.remove();
  }
}

// ==========================================
// 平成劣化フィルター（書き出し用ポストプロセス）
// ==========================================
const VGA16 = [
  [0, 0, 0], [128, 0, 0], [0, 128, 0], [128, 128, 0],
  [0, 0, 128], [128, 0, 128], [0, 128, 128], [192, 192, 192],
  [128, 128, 128], [255, 0, 0], [0, 255, 0], [255, 255, 0],
  [0, 0, 255], [255, 0, 255], [0, 255, 255], [255, 255, 255]
];

async function applyRetroPostFilter(canvas) {
  const mode = state.retroFilter;

  if (mode === "color16") {
    const ctx = canvas.getContext("2d");
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) { d[i + 3] = 0; continue; }
      let best = 0;
      let bestDist = Infinity;
      for (let p = 0; p < 16; p++) {
        const c = VGA16[p];
        const dr = d[i] - c[0], dg = d[i + 1] - c[1], db = d[i + 2] - c[2];
        const dist = dr * dr + dg * dg + db * db;
        if (dist < bestDist) { bestDist = dist; best = p; }
      }
      d[i] = VGA16[best][0];
      d[i + 1] = VGA16[best][1];
      d[i + 2] = VGA16[best][2];
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return canvas;
  }

  if (mode === "lowjpg") {
    try {
      const w = canvas.width, h = canvas.height;
      const flat = document.createElement("canvas");
      flat.width = w; flat.height = h;
      const fctx = flat.getContext("2d");
      fctx.fillStyle = "#ffffff";
      fctx.fillRect(0, 0, w, h);
      fctx.drawImage(canvas, 0, 0);
      const url = flat.toDataURL("image/jpeg", 0.1);
      const img = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = reject;
        im.src = url;
      });
      const out = document.createElement("canvas");
      out.width = w; out.height = h;
      const octx = out.getContext("2d");
      octx.drawImage(img, 0, 0);
      // 元画像のアルファ（透過）を維持する
      octx.globalCompositeOperation = "destination-in";
      octx.drawImage(canvas, 0, 0);
      return out;
    } catch (e) {
      console.warn("低画質JPG劣化をスキップ:", e);
      return canvas;
    }
  }

  // "crt" はプレビューDOM内の走査線オーバーレイとして描画済み
  return canvas;
}

// 簡易Bayerディザリング
const BAYER_MATRIX = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

function applyDitherToRgba(data, width, height) {
  const out = new Uint8ClampedArray(data);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (out[i + 3] < 128) continue;
      const threshold = (BAYER_MATRIX[y & 3][x & 3] - 7.5) * 1.6;
      out[i]     = Math.min(255, Math.max(0, out[i] + threshold));
      out[i + 1] = Math.min(255, Math.max(0, out[i + 1] + threshold));
      out[i + 2] = Math.min(255, Math.max(0, out[i + 2] + threshold));
    }
  }
  return out;
}

// ==========================================
// 進捗オーバーレイ & ダウンロード補助
// ==========================================
function showProgress(title) {
  isExportCancelled = false;
  document.getElementById("progress-title").textContent = title;
  updateProgress(0);
  document.getElementById("progress-overlay").hidden = false;
}

function updateProgress(pct) {
  const v = Math.max(0, Math.min(100, Math.round(pct)));
  document.getElementById("rainbow-progress-bar").style.width = `${v}%`;
  document.getElementById("progress-percent").textContent = `${v}%`;
}

function hideProgress() {
  document.getElementById("progress-overlay").hidden = true;
}

function closeModal() {
  document.getElementById("app-modal").hidden = true;
  if (modalObjectUrl) {
    URL.revokeObjectURL(modalObjectUrl);
    modalObjectUrl = null;
  }
}

function triggerDownloadOrModal(blob, filename, title) {
  const url = URL.createObjectURL(blob);
  const isCoarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;

  if (!isCoarse) {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    showToast(`💾 ${filename} を保存しました`);
    return;
  }

  // スマホ：自動ダウンロードが効かない環境があるため、プレビュー付きモーダルで保存させる
  if (modalObjectUrl) URL.revokeObjectURL(modalObjectUrl);
  modalObjectUrl = url;
  const media = blob.type.startsWith("video/")
    ? `<video src="${url}" controls loop autoplay muted playsinline style="max-width:100%;border-radius:6px;"></video>`
    : `<img src="${url}" alt="${escapeHtml(filename)}" style="max-width:100%;background:#fff;border-radius:6px;" />`;
  openModal(title, `
    <div style="display:flex; flex-direction:column; gap:10px; align-items:center;">
      ${media}
      <a class="btn btn-primary" href="${url}" download="${escapeHtml(filename)}">⬇️ ダウンロード</a>
      <p class="notice-text">保存できない場合は、画像・動画を長押しして保存してください。</p>
    </div>
  `);
}

// ==========================================
// ループ尺の自動計算（各アニメ周期の最小公倍数。長すぎる場合は最長周期で打ち切り）
// ==========================================
const EXPORT_FRAME_MS = 50; // 20fps（周期は100ms単位なので必ず割り切れる）

function gcd(a, b) {
  while (b) { [a, b] = [b, a % b]; }
  return a;
}

function getLoopDurationMs() {
  if (state.gifDuration !== "auto") {
    const sec = Number(state.gifDuration);
    if (Number.isFinite(sec) && sec > 0) return sec * 1000;
  }
  const toMs = sec => Math.max(300, Math.round(sec * 1000));
  const periods = [];
  if (state.rainbowAnim !== "none") periods.push(toMs(state.rainbowSpeed));
  if (state.motionAnim !== "none" || state.subMotion !== "none") periods.push(toMs(state.motionSpeed));
  const bgAnimated =
    ["sunburst", "rainbowStripe", "space", "sky", "dots"].includes(state.bgMode) ||
    ["new", "kiriban", "fire"].includes(state.stampMode) ||
    state.borderStyle === "rainbow";
  if (bgAnimated) periods.push(toMs(state.bgSpeed));
  if (!periods.length) return 1000;

  const CAP = 8000;
  let l = 1;
  for (const p of periods) {
    l = (l / gcd(l, p)) * p;
    if (l > CAP) break;
  }
  if (l > CAP) l = Math.min(CAP, Math.max(...periods));
  return l;
}

// ==========================================
// 静止画書き出し（PNG / JPEG / SNS共有）
// ==========================================
async function exportStaticImage(format = "png", share = false) {
  if (exportRunning) { showToast("⏳ 別の書き出しを処理中です。完了までお待ちください"); return; }
  exportRunning = true;
  try {
    showToast("🖼️ 画像を生成中...");
    await ensureFontsLoaded();
    const fontCss = await buildEmbeddedFontCss();
    let canvas = await captureFrameCanvas(getCurrentT(), fontCss, false, 2400);

    if (format === "jpeg") {
      // JPEGは透過非対応のため白背景に合成
      const flat = document.createElement("canvas");
      flat.width = canvas.width;
      flat.height = canvas.height;
      const fctx = flat.getContext("2d");
      fctx.fillStyle = "#ffffff";
      fctx.fillRect(0, 0, flat.width, flat.height);
      fctx.drawImage(canvas, 0, 0);
      canvas = flat;
    }

    const mime = format === "jpeg" ? "image/jpeg" : "image/png";
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        b => (b ? resolve(b) : reject(new Error("画像データの生成に失敗しました"))),
        mime,
        format === "jpeg" ? state.jpegQuality : undefined
      );
    });
    const filename = `kusodasa-${Date.now()}.${format === "jpeg" ? "jpg" : "png"}`;

    if (share && navigator.canShare) {
      const file = new File([blob], filename, { type: mime });
      if (navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "クソダサ・レインボーワードアート" });
          return;
        } catch (e) {
          if (e && e.name === "AbortError") return;
          // 共有に失敗したら通常の保存にフォールバック
        }
      }
    }
    triggerDownloadOrModal(blob, filename, format === "jpeg" ? "JPEG画像の保存" : "PNG画像の保存");
  } catch (err) {
    showToast(`❌ 画像の書き出しに失敗: ${err.message || "エラーが発生しました"}`);
    console.error("Static Export Error:", err);
  } finally {
    exportRunning = false;
  }
}

async function exportGifAnimation() {
  if (exportRunning) { showToast("⏳ 別の書き出しを処理中です。完了までお待ちください"); return; }

  let transparentMode = false;
  if (state.bgMode === "transparent") {
    transparentMode = confirm(
      "背景が「透過」になっています。\n" +
      "・OK：透過GIFモード（ぼかし影を自動オフにし1bit透過で出力）\n" +
      "・キャンセル：白背景に自動フォールバックして滑らかな影を維持"
    );
  }

  exportRunning = true;
  showProgress("🎞️ GIFフレームを撮影・エンコード中...");
  try {
    await ensureFontsLoaded();
    const { GIFEncoder, quantize, applyPalette } = await getGifLib();
    const delayMs = EXPORT_FRAME_MS;
    const totalFrames = Math.max(1, Math.round(getLoopDurationMs() / delayMs));

    const fontCss = await buildEmbeddedFontCss();
    if (isExportCancelled) return;
    // 0フレーム目で出力サイズを完全に確定させる
    const firstCanvas = await captureFrameCanvas(0, fontCss, transparentMode, 640);
    const width = Math.max(16, firstCanvas.width);
    const height = Math.max(16, firstCanvas.height);

    const gif = GIFEncoder();
    const maxColors = state.retroFilter === "color16" ? 16 : 256;
    const format = transparentMode ? "rgba4444" : "rgb565";

    for (let i = 0; i < totalFrames; i++) {
      if (isExportCancelled) return;

      const rawCanvas = i === 0
        ? firstCanvas
        : await captureFrameCanvas(i * delayMs, fontCss, transparentMode, 640);
      if (isExportCancelled) return;

      const workCanvas = document.createElement("canvas");
      workCanvas.width = width;
      workCanvas.height = height;
      const ctx = workCanvas.getContext("2d", { willReadFrequently: true });
      if (!transparentMode) {
        // 不透明モードでは白でベタ塗りしてから描画（アルファ混じりを残さない）
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
      }
      // 中央揃えで固定サイズCanvasに描画（フレーム間のサイズブレ防止）
      const dx = Math.round((width - rawCanvas.width) / 2);
      const dy = Math.round((height - rawCanvas.height) / 2);
      ctx.drawImage(rawCanvas, dx, dy);

      const rawRgba = ctx.getImageData(0, 0, width, height).data;
      const rgba = state.gifDither ? applyDitherToRgba(rawRgba, width, height) : rawRgba;
      const palette = quantize(rgba, maxColors, transparentMode ? { format, oneBitAlpha: true } : { format });
      // gifenc の applyPalette の第3引数は「文字列」のフォーマット名
      const index = applyPalette(rgba, palette, format);

      let transparentIndex = -1;
      if (transparentMode) {
        transparentIndex = palette.findIndex(p => p.length > 3 && p[3] < 128);
      }

      gif.writeFrame(index, width, height, {
        palette,
        delay: delayMs,
        transparent: transparentMode && transparentIndex !== -1,
        transparentIndex: transparentIndex !== -1 ? transparentIndex : 0,
        // 透過モードでは前のコマを毎回消去して残像を防ぐ
        dispose: transparentMode ? 2 : -1
      });

      updateProgress(((i + 1) / totalFrames) * 95);
      // メインスレッドのUI描画をブロックしないよう1フレームごとに譲る
      await new Promise(r => setTimeout(r, 0));
    }

    gif.finish();
    const blob = new Blob([gif.bytes()], { type: "image/gif" });
    hideProgress();
    triggerDownloadOrModal(blob, `kusodasa-${Date.now()}.gif`, "GIFアニメの保存");
  } catch (err) {
    hideProgress();
    showToast(`❌ GIF生成失敗: ${err.message || "エラーが発生しました"}`);
    console.error("GIF Export Error:", err);
  } finally {
    exportRunning = false;
    hideProgress();
  }
}

async function exportMp4Video() {
  if (typeof VideoEncoder === "undefined") {
    showToast("⚠️ お使いのブラウザはMP4出力に非対応です。GIF保存をご利用ください。");
    return;
  }
  if (exportRunning) { showToast("⏳ 別の書き出しを処理中です。完了までお待ちください"); return; }

  exportRunning = true;
  showProgress("🎬 24bitフルカラーMP4動画をエンコード中...");
  let encoder = null;
  try {
    await ensureFontsLoaded();
    const { Muxer, ArrayBufferTarget } = await getMp4Lib();
    const delayMs = EXPORT_FRAME_MS;
    const fps = 1000 / delayMs;
    const totalFrames = Math.max(2, Math.round(getLoopDurationMs() / delayMs));

    const fontCss = await buildEmbeddedFontCss();
    if (isExportCancelled) return;
    const firstCanvas = await captureFrameCanvas(0, fontCss, false, 640);

    // H.264制約に合わせ最小64px以上・偶数サイズへ正規化
    const rawW = Math.max(64, firstCanvas.width);
    const rawH = Math.max(64, firstCanvas.height);
    const width = rawW % 2 === 0 ? rawW : rawW + 1;
    const height = rawH % 2 === 0 ? rawH : rawH + 1;

    // ブラウザがサポートするH.264コーデックを順番に探索
    const candidateCodecs = ["avc1.42001f", "avc1.4d002a", "avc1.640028", "avc1.42E01E"];
    let selectedConfig = null;
    for (const codec of candidateCodecs) {
      const cfg = { codec, width, height, bitrate: 2_000_000, framerate: fps };
      try {
        const support = await VideoEncoder.isConfigSupported(cfg);
        if (support.supported) { selectedConfig = cfg; break; }
      } catch { /* 次の候補へ */ }
    }
    if (!selectedConfig) {
      throw new Error("このブラウザ環境ではH.264エンコードがサポートされていません");
    }

    const muxer = new Muxer({
      target: new ArrayBufferTarget(),
      video: { codec: "avc", width, height },
      fastStart: "in-memory"
    });

    let encodeError = null;
    encoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: e => { encodeError = e; console.error(e); }
    });
    encoder.configure(selectedConfig);

    for (let i = 0; i < totalFrames; i++) {
      if (isExportCancelled) return;
      if (encodeError) throw encodeError;

      const raw = i === 0 ? firstCanvas : await captureFrameCanvas(i * delayMs, fontCss, false, 640);
      if (isExportCancelled) return;

      const c = document.createElement("canvas");
      c.width = width;
      c.height = height;
      const ctx = c.getContext("2d");
      ctx.fillStyle = state.bgMode === "transparent" ? "#000000" : "#ffffff";
      ctx.fillRect(0, 0, width, height);

      const dx = Math.round((width - raw.width) / 2);
      const dy = Math.round((height - raw.height) / 2);
      ctx.drawImage(raw, dx, dy);

      const frame = new VideoFrame(c, {
        timestamp: Math.round(i * delayMs * 1000),
        duration: Math.round(delayMs * 1000)
      });
      encoder.encode(frame, { keyFrame: i % 20 === 0 });
      frame.close();

      // エンコーダのキューが溜まりすぎないよう待機
      while (encoder.encodeQueueSize > 8) {
        await new Promise(r => setTimeout(r, 10));
      }
      updateProgress(((i + 1) / totalFrames) * 90);
      await new Promise(r => setTimeout(r, 0));
    }

    await encoder.flush();
    if (encodeError) throw encodeError;
    muxer.finalize();
    hideProgress();

    const blob = new Blob([muxer.target.buffer], { type: "video/mp4" });
    triggerDownloadOrModal(blob, `kusodasa-${Date.now()}.mp4`, "MP4動画の保存");
  } catch (err) {
    hideProgress();
    showToast(`❌ MP4出力失敗: ${err.message || "GIF保存をお試しください"}`);
    console.error("MP4 Export Error:", err);
  } finally {
    try { if (encoder && encoder.state !== "closed") encoder.close(); } catch { /* 無視 */ }
    exportRunning = false;
    hideProgress();
  }
}

// ==========================================
// 9. マイプリセット & Auto-Fit & UI同期
// ==========================================
const MY_PRESET_KEY = "kusodasa_my_presets_v1";

function loadMyPresetsMap() {
  try {
    return JSON.parse(localStorage.getItem(MY_PRESET_KEY) || "{}");
  } catch { return {}; }
}

function saveMyPresetsMap(map) {
  try {
    localStorage.setItem(MY_PRESET_KEY, JSON.stringify(map));
    return true;
  } catch {
    showToast("❌ ブラウザの保存領域に書き込めませんでした");
    return false;
  }
}

function refreshMyPresetsDropdown() {
  const sel = document.getElementById("ctrl-my-presets");
  if (!sel) return;
  const map = loadMyPresetsMap();
  sel.innerHTML = `<option value="">-- マイプリセットを選択 (${Object.keys(map).length}件) --</option>`;
  Object.keys(map).forEach(name => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    sel.appendChild(opt);
  });
}

function autoFitFontSize() {
  pushUndo();
  if (state.canvasSize === "auto") {
    state.size = 64;
    state.offsetX = 0;
    state.offsetY = 0;
  } else {
    const [cw, ch] = state.canvasSize === "custom"
      ? [Math.max(32, state.customW), Math.max(32, state.customH)]
      : state.canvasSize.split("x").map(Number);
    const lines = state.text.split("\n");
    const maxLen = Math.max(1, ...lines.map(l => l.length));
    const fitW = Math.floor((cw * 0.85) / maxLen);
    const fitH = Math.floor((ch * 0.75) / (lines.length * state.lineHeight));
    state.size = Math.max(16, Math.min(240, Math.min(fitW, fitH)));
    state.offsetX = 0;
    state.offsetY = 0;
  }
  syncUIFromState();
  showToast(`🔍 フォントサイズを ${state.size}px に自動フィットしました`);
}

function openModal(title, htmlContent) {
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-body").innerHTML = htmlContent;
  document.getElementById("app-modal").hidden = false;
}

let toastTimer = null;
function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
}

function syncUIFromState() {
  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = val; };
  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

  setVal("ctrl-text", state.text);
  setTxt("char-count", state.text.length);
  setChk("ctrl-vertical", state.vertical);
  setVal("ctrl-canvas-size", state.canvasSize);
  document.getElementById("wrap-custom-size").hidden = state.canvasSize !== "custom";
  setVal("ctrl-custom-w", state.customW);
  setVal("ctrl-custom-h", state.customH);
  setVal("ctrl-retro-filter", state.retroFilter);
  setVal("ctrl-jpeg-quality", state.jpegQuality);
  setTxt("val-jpeg-quality", Math.round(state.jpegQuality * 100));
  setVal("ctrl-gif-duration", state.gifDuration);
  setChk("ctrl-gif-dither", state.gifDither);

  setVal("ctrl-line-height", state.lineHeight); setTxt("val-line-height", Number(state.lineHeight).toFixed(1));
  setVal("ctrl-size", state.size); setTxt("val-size", state.size);
  setVal("ctrl-offset-x", state.offsetX); setTxt("val-offset-x", state.offsetX);
  setVal("ctrl-offset-y", state.offsetY); setTxt("val-offset-y", state.offsetY);

  setVal("ctrl-rainbow-mode", state.rainbowMode);
  setVal("ctrl-solid-color", state.solidColor);
  document.getElementById("wrap-solid-color").hidden = state.rainbowMode !== "solid";
  setVal("ctrl-angle", state.angle); setTxt("val-angle", state.angle);
  setVal("ctrl-repeat", state.repeat); setTxt("val-repeat", state.repeat);
  setChk("ctrl-hard-stop", state.hardStop);
  setChk("ctrl-rainbow-stroke", state.rainbowStroke);
  setChk("ctrl-rainbow-extrude", state.rainbowExtrude);

  setVal("ctrl-font", state.font);
  setVal("ctrl-stroke", state.stroke); setTxt("val-stroke", state.stroke);
  setVal("ctrl-stroke-color", state.strokeColor);
  setChk("ctrl-triple-stroke", state.tripleStroke);
  setVal("ctrl-extrude", state.extrude); setTxt("val-extrude", state.extrude);
  setVal("ctrl-extrude-color", state.extrudeColor);
  setVal("ctrl-shadow-dist", state.shadowDist); setTxt("val-shadow-dist", state.shadowDist);
  setVal("ctrl-shadow-blur", state.shadowBlur); setTxt("val-shadow-blur", state.shadowBlur);
  setVal("ctrl-shadow-color", state.shadowColor);

  setVal("ctrl-warp-mode", state.warpMode);
  setVal("ctrl-warp-amount", state.warpAmount); setTxt("val-warp-amount", state.warpAmount);
  setVal("ctrl-skew", state.skew); setTxt("val-skew", state.skew);
  setVal("ctrl-scale-x", state.scaleX); setTxt("val-scale-x", Number(state.scaleX).toFixed(1));
  setVal("ctrl-perspective", state.perspective); setTxt("val-perspective", state.perspective);

  const wrapPersp = document.getElementById("wrap-perspective");
  const ctrlPersp = document.getElementById("ctrl-perspective");
  wrapPersp.classList.toggle("disabled-control", state.warpMode !== "none");
  ctrlPersp.disabled = state.warpMode !== "none";

  setVal("ctrl-rainbow-anim", state.rainbowAnim);
  setVal("ctrl-rainbow-speed", state.rainbowSpeed); setTxt("val-rainbow-speed", state.rainbowSpeed.toFixed(1));
  setVal("ctrl-motion-anim", state.motionAnim);
  setVal("ctrl-sub-motion", state.subMotion);
  setVal("ctrl-motion-speed", state.motionSpeed); setTxt("val-motion-speed", state.motionSpeed.toFixed(1));
  setVal("ctrl-easing", state.easing);

  setVal("ctrl-bg-mode", state.bgMode);
  setVal("ctrl-bg-scale", state.bgScale); setTxt("val-bg-scale", state.bgScale);
  setVal("ctrl-bg-speed", state.bgSpeed); setTxt("val-bg-speed", state.bgSpeed.toFixed(1));
  setVal("ctrl-bg-color1", state.bgColor1);
  setVal("ctrl-bg-color2", state.bgColor2);
  document.getElementById("wrap-bg-colors").hidden = !(state.bgMode === "solid" || state.bgMode === "grad2");
  document.getElementById("wrap-bg-image").hidden = state.bgMode !== "image";
  setChk("ctrl-img-saturate", state.imgSaturate);
  setChk("ctrl-img-mosaic", state.imgMosaic);
  setChk("ctrl-img-rainbow", state.imgRainbow);
  setVal("ctrl-border-style", state.borderStyle);
  setVal("ctrl-stamp-mode", state.stampMode);
  setVal("ctrl-counter-mode", state.counterMode);
  setVal("ctrl-counter-num", state.counterNum);
  setTxt("free-stamp-list", `現在配置中の自由スタンプ: ${(state.freeStamps || []).length}個`);

  generateExportCode();
  // 一時停止中でも操作がすぐ画面に反映されるよう、同期のたびに再描画
  renderNow();
}

// ==========================================
// 10. プレビュービューポート操作 & 自由スタンプドラッグ
// ==========================================
function initViewportInteractions() {
  const stage = document.getElementById("preview-stage");

  // 市松模様背景の3段階切替
  const checkerModes = [
    { cls: "checker-light", label: "🏁 背景: 白市松" },
    { cls: "checker-dark", label: "🏁 背景: 黒市松" },
    { cls: "checker-solid-dark", label: "⬛ 背景: 漆黒" }
  ];
  let checkerIdx = 0;
  document.getElementById("btn-checker-toggle").addEventListener("click", (e) => {
    stage.classList.remove(checkerModes[checkerIdx].cls);
    checkerIdx = (checkerIdx + 1) % checkerModes.length;
    stage.classList.add(checkerModes[checkerIdx].cls);
    e.currentTarget.textContent = checkerModes[checkerIdx].label;
  });

  const setZoom = (newZoom) => {
    viewport.zoom = Math.max(0.25, Math.min(3.0, Number(newZoom.toFixed(2))));
    updateViewportTransform();
  };

  document.getElementById("btn-zoom-in").addEventListener("click", () => setZoom(viewport.zoom + 0.15));
  document.getElementById("btn-zoom-out").addEventListener("click", () => setZoom(viewport.zoom - 0.15));
  document.getElementById("btn-view-reset").addEventListener("click", () => {
    viewport.zoom = 1.0;
    viewport.panX = 0;
    viewport.panY = 0;
    updateViewportTransform();
  });

  stage.addEventListener("wheel", (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom(viewport.zoom + delta);
  }, { passive: false });

  const onPointerDown = (target, clientX, clientY) => {
    const stampEl = target.closest?.(".free-stamp-item");
    if (stampEl) {
      pushUndo();
      const id = stampEl.dataset.stampId;
      const st = state.freeStamps.find(item => item.id === id);
      if (st) {
        viewport.draggingStampId = id;
        viewport.stampOffsetX = clientX / viewport.zoom - st.x;
        viewport.stampOffsetY = clientY / viewport.zoom - st.y;
        return;
      }
    }
    viewport.isDragging = true;
    viewport.dragStartX = clientX - viewport.panX;
    viewport.dragStartY = clientY - viewport.panY;
  };

  const onPointerMove = (clientX, clientY) => {
    if (viewport.draggingStampId) {
      const st = state.freeStamps.find(item => item.id === viewport.draggingStampId);
      if (st) {
        st.x = Math.round(clientX / viewport.zoom - viewport.stampOffsetX);
        st.y = Math.round(clientY / viewport.zoom - viewport.stampOffsetY);
        renderNow();
      }
      return;
    }
    if (!viewport.isDragging) return;
    viewport.panX = clientX - viewport.dragStartX;
    viewport.panY = clientY - viewport.dragStartY;
    updateViewportTransform();
  };

  const onPointerUp = () => {
    viewport.isDragging = false;
    viewport.draggingStampId = null;
  };

  stage.addEventListener("mousedown", e => onPointerDown(e.target, e.clientX, e.clientY));
  window.addEventListener("mousemove", e => onPointerMove(e.clientX, e.clientY));
  window.addEventListener("mouseup", onPointerUp);

  stage.addEventListener("touchstart", e => {
    if (e.touches.length === 1) onPointerDown(e.target, e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  stage.addEventListener("touchmove", e => {
    if (e.touches.length === 1 && (viewport.isDragging || viewport.draggingStampId)) {
      onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });
  stage.addEventListener("touchend", onPointerUp);
  stage.addEventListener("touchcancel", onPointerUp);

  updateViewportTransform();
}

// ==========================================
// 11. メイン初期化
// ==========================================
function init() {
  if (typeof VideoEncoder === "undefined") {
    const mp4Btn = document.getElementById("btn-export-mp4");
    if (mp4Btn) mp4Btn.style.display = "none";
  }

  if (navigator.share) {
    const shareBtn = document.getElementById("btn-web-share");
    if (shareBtn) shareBtn.hidden = false;
  }

  // 短縮URL(#c=)および旧URL(#config=)両対応で復元
  if (location.hash.startsWith("#c=")) {
    try {
      const restored = decodeCompactState(location.hash.slice(3));
      state = { ...mergeSafeState(state, restored), bgImageDataUri: null };
    } catch (e) { console.warn("短縮URL復元失敗", e); }
  } else if (location.hash.startsWith("#config=")) {
    try {
      const decoded = JSON.parse(decodeURIComponent(atob(location.hash.slice(8))));
      state = { ...mergeSafeState(state, decoded), bgImageDataUri: null };
    } catch (e) { console.warn("URL復元失敗", e); }
  }

  const bind = (id, key, type = "str") => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("pointerdown", () => pushUndo());
    el.addEventListener("focus", () => pushUndo());
    el.addEventListener("input", () => {
      state[key] = type === "bool" ? el.checked : (type === "num" ? Number(el.value) : el.value);
      syncUIFromState();
      renderNow();
    });
    // スライダーのダブルクリックで初期値にリセット
    if (el.type === "range" && el.dataset.default !== undefined) {
      el.addEventListener("dblclick", () => {
        pushUndo();
        el.value = el.dataset.default;
        state[key] = Number(el.dataset.default);
        syncUIFromState();
        renderNow();
        showToast(`🔄 初期値 (${el.dataset.default}) に戻しました`);
      });
    }
  };

  bind("ctrl-text", "text");
  bind("ctrl-vertical", "vertical", "bool");
  bind("ctrl-canvas-size", "canvasSize");
  bind("ctrl-custom-w", "customW", "num");
  bind("ctrl-custom-h", "customH", "num");
  bind("ctrl-jpeg-quality", "jpegQuality", "num");
  bind("ctrl-gif-duration", "gifDuration");
  bind("ctrl-gif-dither", "gifDither", "bool");
  bind("ctrl-retro-filter", "retroFilter");
  bind("ctrl-line-height", "lineHeight", "num");
  bind("ctrl-size", "size", "num");
  bind("ctrl-offset-x", "offsetX", "num");
  bind("ctrl-offset-y", "offsetY", "num");
  bind("ctrl-rainbow-mode", "rainbowMode");
  bind("ctrl-solid-color", "solidColor");
  bind("ctrl-angle", "angle", "num");
  bind("ctrl-repeat", "repeat", "num");
  bind("ctrl-hard-stop", "hardStop", "bool");
  bind("ctrl-rainbow-stroke", "rainbowStroke", "bool");
  bind("ctrl-rainbow-extrude", "rainbowExtrude", "bool");
  bind("ctrl-font", "font");
  bind("ctrl-stroke", "stroke", "num");
  bind("ctrl-stroke-color", "strokeColor");
  bind("ctrl-triple-stroke", "tripleStroke", "bool");
  bind("ctrl-extrude", "extrude", "num");
  bind("ctrl-extrude-color", "extrudeColor");
  bind("ctrl-shadow-dist", "shadowDist", "num");
  bind("ctrl-shadow-blur", "shadowBlur", "num");
  bind("ctrl-shadow-color", "shadowColor");
  bind("ctrl-warp-mode", "warpMode");
  bind("ctrl-warp-amount", "warpAmount", "num");
  bind("ctrl-skew", "skew", "num");
  bind("ctrl-scale-x", "scaleX", "num");
  bind("ctrl-perspective", "perspective", "num");
  bind("ctrl-rainbow-anim", "rainbowAnim");
  bind("ctrl-rainbow-speed", "rainbowSpeed", "num");
  bind("ctrl-motion-anim", "motionAnim");
  bind("ctrl-sub-motion", "subMotion");
  bind("ctrl-motion-speed", "motionSpeed", "num");
  bind("ctrl-easing", "easing");
  bind("ctrl-bg-mode", "bgMode");
  bind("ctrl-bg-scale", "bgScale", "num");
  bind("ctrl-bg-speed", "bgSpeed", "num");
  bind("ctrl-bg-color1", "bgColor1");
  bind("ctrl-bg-color2", "bgColor2");
  bind("ctrl-img-saturate", "imgSaturate", "bool");
  bind("ctrl-img-mosaic", "imgMosaic", "bool");
  bind("ctrl-img-rainbow", "imgRainbow", "bool");
  bind("ctrl-border-style", "borderStyle");
  bind("ctrl-stamp-mode", "stampMode");
  bind("ctrl-counter-mode", "counterMode");
  bind("ctrl-counter-num", "counterNum");

  document.getElementById("ctrl-jpeg-quality").addEventListener("input", e => {
    document.getElementById("val-jpeg-quality").textContent = Math.round(e.target.value * 100);
  });

  // 自由スタンプ追加・全消去
  document.getElementById("btn-add-free-stamp").addEventListener("click", () => {
    pushUndo();
    const text = document.getElementById("ctrl-free-stamp-type").value;
    state.freeStamps = state.freeStamps || [];
    state.freeStamps.push({
      id: newStampId(),
      text,
      x: 20 + state.freeStamps.length * 18,
      y: 20 + state.freeStamps.length * 18,
      rot: Math.floor(Math.random() * 24) - 12
    });
    syncUIFromState();
    renderNow();
    showToast(`🏷️ スタンプ「${text}」を追加しました（ドラッグで移動）`);
  });

  document.getElementById("btn-clear-free-stamps").addEventListener("click", () => {
    if (!state.freeStamps?.length) return;
    pushUndo();
    state.freeStamps = [];
    syncUIFromState();
    renderNow();
    showToast("🗑️ 自由スタンプをすべて消去しました");
  });

  // ロックボタン制御
  document.querySelectorAll(".btn-lock").forEach(btn => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.lock;
      locks[k] = !locks[k];
      btn.textContent = locks[k] ? "🔒" : "🔓";
      btn.classList.toggle("locked", locks[k]);
    });
  });

  // 平成定型文ガチャ
  document.getElementById("btn-meme-gacha").addEventListener("click", () => {
    pushUndo();
    const candidates = HEISEI_MEMES.filter(m => m !== state.text);
    state.text = candidates[Math.floor(Math.random() * candidates.length)];
    syncUIFromState();
    showToast("🎰 平成定型文を引きました！");
  });

  // マイプリセット保存・読込・削除
  refreshMyPresetsDropdown();
  document.getElementById("btn-save-preset").addEventListener("click", () => {
    const name = prompt("保存するマイプリセット名を入力してください:", `マイ設定_${new Date().toLocaleTimeString().slice(0,5)}`);
    if (!name || !name.trim()) return;
    const map = loadMyPresetsMap();
    const { bgImageDataUri, ...saveable } = state;
    map[name.trim()] = saveable;
    if (!saveMyPresetsMap(map)) return;
    refreshMyPresetsDropdown();
    document.getElementById("ctrl-my-presets").value = name.trim();
    showToast(`💾 「${name.trim()}」を保存しました`);
  });

  document.getElementById("ctrl-my-presets").addEventListener("change", e => {
    const name = e.target.value;
    if (!name) return;
    const map = loadMyPresetsMap();
    if (map[name]) {
      pushUndo();
      state = mergeSafeState(state, map[name]);
      syncUIFromState();
      showToast(`📂 「${name}」を読み込みました`);
    }
  });

  document.getElementById("btn-del-preset").addEventListener("click", () => {
    const sel = document.getElementById("ctrl-my-presets");
    const name = sel.value;
    if (!name) { showToast("⚠️ 削除するマイプリセットを選択してください"); return; }
    const map = loadMyPresetsMap();
    delete map[name];
    if (!saveMyPresetsMap(map)) return;
    refreshMyPresetsDropdown();
    showToast(`🗑️ 「${name}」を削除しました`);
  });

  // タブ切り替え
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      const tab = btn.dataset.tab;
      document.querySelectorAll(".control-group").forEach(grp => {
        grp.hidden = tab !== "all" && grp.dataset.group !== tab;
      });
    });
  });

  // 画像アップロード（ObjectURL自動解放付き）
  document.getElementById("btn-trigger-upload").addEventListener("click", () => document.getElementById("ctrl-bg-file").click());
  document.getElementById("ctrl-bg-file").addEventListener("change", e => {
    const input = e.target;
    const file = input.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { showToast("⚠️ 10MB以下の画像を選択してください"); input.value = ""; return; }
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objUrl);
      pushUndo();
      const maxDim = 1280;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const r = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * r);
        height = Math.round(height * r);
      }
      const c = document.createElement("canvas");
      c.width = width; c.height = height;
      c.getContext("2d").drawImage(img, 0, 0, width, height);
      state.bgImageDataUri = c.toDataURL("image/jpeg", 0.85);
      input.value = ""; // 同じファイルを再選択しても change が発火するようにする
      syncUIFromState();
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      input.value = "";
      showToast("❌ 画像を読み込めませんでした");
    };
    img.src = objUrl;
  });

  const applyPresetByKey = (key) => {
    if (!PRESETS[key]) return;
    pushUndo();
    state = { ...state, ...PRESETS[key] };
    syncUIFromState();
    renderNow();
  };

  document.getElementById("ctrl-preset").addEventListener("change", e => applyPresetByKey(e.target.value));
  document.getElementById("btn-reapply-preset").addEventListener("click", () => {
    applyPresetByKey(document.getElementById("ctrl-preset").value);
    showToast("✨ プリセットを再適用しました");
  });

  // ロック考慮型ランダム生成
  document.getElementById("btn-random").addEventListener("click", () => {
    pushUndo();
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const next = { ...state };

    if (!locks.font) {
      next.font = pick(Object.keys(FONT_REGISTRY));
      next.stroke = Math.floor(Math.random() * 10);
      next.tripleStroke = Math.random() > 0.5;
      next.extrude = Math.floor(Math.random() * 20);
    }
    if (!locks.color) {
      next.rainbowMode = pick(["vivid", "pastel", "cyber", "metallic", "tex_water", "tex_marble", "tex_fire", "tex_chrome"]);
      next.angle = Math.floor(Math.random() * 360);
      next.repeat = Math.floor(Math.random() * 5) + 1;
      next.hardStop = Math.random() > 0.5;
      next.rainbowStroke = Math.random() > 0.5;
      next.rainbowExtrude = Math.random() > 0.5;
    }
    if (!locks.shape) {
      next.warpMode = pick(["none", "arch", "wave"]);
      next.warpAmount = Math.floor(Math.random() * 120) - 60;
    }
    if (!locks.motion) {
      next.rainbowAnim = pick(["none", "hue", "flow", "charWave"]);
      next.rainbowSpeed = Number((Math.random() * 2.5 + 0.4).toFixed(1));
      next.motionAnim = pick(["none", "rotate2d", "rotateY", "pulse"]);
      next.subMotion = pick(["none", "bounce", "shake"]);
      next.motionSpeed = Number((Math.random() * 3.0 + 0.6).toFixed(1));
    }
    if (!locks.bg) {
      next.bgMode = pick(["transparent", "sunburst", "rainbowStripe", "space", "sky", "dots"]);
      next.bgScale = Math.floor(Math.random() * 150) + 50;
      next.bgSpeed = Number((Math.random() * 4.0 + 0.8).toFixed(1));
      next.borderStyle = pick(["none", "ridge", "groove", "rainbow"]);
      next.stampMode = pick(["none", "new", "construction", "kiriban", "fire"]);
      next.counterMode = pick(["none", "none", "bottom"]);
    }

    state = next;
    syncUIFromState();
  });

  const performUndo = () => {
    if (!undoStack.length) return;
    state = JSON.parse(undoStack.pop());
    updateUndoUI();
    syncUIFromState();
    showToast("↩️ 1つ前の状態に戻しました");
  };

  document.getElementById("btn-undo").addEventListener("click", performUndo);

  document.getElementById("btn-reset").addEventListener("click", () => {
    pushUndo();
    const p = document.getElementById("ctrl-preset").value;
    state = { ...state, ...PRESETS[p], bgImageDataUri: null, freeStamps: [], retroFilter: "none" };
    syncUIFromState();
  });

  document.getElementById("btn-autofit").addEventListener("click", autoFitFontSize);

  // 短縮URL共有
  document.getElementById("btn-share").addEventListener("click", async () => {
    const encoded = encodeCompactState(state);
    const url = `${location.origin}${location.pathname}#c=${encoded}`;
    const ok = await copyText(url);
    if (!ok) { showToast("❌ コピーに失敗しました（ブラウザの権限をご確認ください）"); return; }
    showToast(state.bgImageDataUri
      ? "📋 短縮URLをコピーしました（※アップロード画像は共有URLに含まれません）"
      : "📋 短縮共有URLをコピーしました！");
  });

  // JSON設定のバックアップ・復元モーダル
  document.getElementById("btn-backup").addEventListener("click", () => {
    const { bgImageDataUri, ...exportable } = state;
    const jsonStr = JSON.stringify(exportable, null, 2);
    openModal("💾 設定JSONのバックアップ / 復元", `
      <p style="font-size:0.8rem; margin-top:0;">現在の設定をJSONとして保存したり、貼り付けて復元できます。</p>
      <textarea id="modal-json-area" rows="8" style="font-family:monospace; font-size:0.75rem; margin-bottom:10px;">${escapeHtml(jsonStr)}</textarea>
      <div style="display:flex; gap:8px;">
        <button id="m-json-copy" class="btn btn-primary" style="flex:1;">📋 JSONコピー</button>
        <button id="m-json-load" class="btn btn-rainbow" style="flex:1;">📂 貼り付けたJSONを復元</button>
      </div>
    `);
    document.getElementById("m-json-copy").onclick = async () => {
      const ok = await copyText(document.getElementById("modal-json-area").value);
      showToast(ok ? "📋 設定JSONをコピーしました！" : "❌ コピーに失敗しました");
    };
    document.getElementById("m-json-load").onclick = () => {
      try {
        const parsed = JSON.parse(document.getElementById("modal-json-area").value);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid");
        pushUndo();
        state = mergeSafeState(state, parsed);
        syncUIFromState();
        renderNow();
        closeModal();
        showToast("✅ JSONから設定を復元しました！");
      } catch {
        showToast("❌ JSONの形式が正しくありません");
      }
    };
  });

  document.getElementById("btn-export-png").addEventListener("click", () => exportStaticImage("png"));
  document.getElementById("btn-export-jpeg").addEventListener("click", () => exportStaticImage("jpeg"));
  document.getElementById("btn-export-gif").addEventListener("click", exportGifAnimation);
  document.getElementById("btn-export-mp4").addEventListener("click", exportMp4Video);
  document.getElementById("btn-web-share")?.addEventListener("click", () => exportStaticImage("png", true));
  document.getElementById("btn-copy-code").addEventListener("click", async () => {
    const ok = await copyText(generateExportCode());
    showToast(ok ? "📋 HTML/CSS/SVGコードをコピーしました！" : "❌ コピーに失敗しました");
  });

  // スマホ用保存モーダル（JPEG品質・GIF尺・平成劣化フィルター設定を内包）
  document.getElementById("btn-mobile-save").addEventListener("click", () => {
    openModal("💾 画像・GIF・動画の保存", `
      <div style="display:flex; flex-direction:column; gap:10px;">
        <label style="font-size:0.8rem;">JPEG品質: <span id="m-val-jpg">${Math.round(state.jpegQuality * 100)}</span>%
          <input type="range" id="m-ctrl-jpg" min="0.1" max="1.0" step="0.1" value="${state.jpegQuality}" />
        </label>
        <div class="grid-2">
          <label style="font-size:0.8rem;">GIF尺:
            <select id="m-ctrl-gif-dur">
              <option value="auto" ${state.gifDuration === "auto" ? "selected" : ""}>自動ループ</option>
              <option value="1" ${state.gifDuration === "1" ? "selected" : ""}>1秒</option>
              <option value="2" ${state.gifDuration === "2" ? "selected" : ""}>2秒</option>
              <option value="3" ${state.gifDuration === "3" ? "selected" : ""}>3秒</option>
            </select>
          </label>
          <label style="font-size:0.8rem;">平成劣化:
            <select id="m-ctrl-retro">
              <option value="none" ${state.retroFilter === "none" ? "selected" : ""}>なし</option>
              <option value="color16" ${state.retroFilter === "color16" ? "selected" : ""}>16色減色GIF</option>
              <option value="lowjpg" ${state.retroFilter === "lowjpg" ? "selected" : ""}>低画質JPG</option>
              <option value="crt" ${state.retroFilter === "crt" ? "selected" : ""}>CRT走査線</option>
            </select>
          </label>
        </div>
        <label class="checkbox-label" style="font-size:0.8rem;">
          <input type="checkbox" id="m-ctrl-dither" ${state.gifDither ? "checked" : ""} /> GIFディザリング(滑らか)
        </label>
        <hr style="border-color:#3f3f46; width:100%;" />
        <button id="m-png" class="btn btn-primary">🖼️ PNG保存（透過・高画質）</button>
        <button id="m-jpeg" class="btn btn-primary">📷 JPEG保存</button>
        <button id="m-gif" class="btn btn-rainbow">🎞️ GIFアニメ保存（SNS自動再生用）</button>
        ${typeof VideoEncoder !== "undefined" ? `<button id="m-mp4" class="btn btn-primary">🎬 MP4動画保存</button>` : ""}
      </div>
    `);
    document.getElementById("m-ctrl-jpg").oninput = e => {
      state.jpegQuality = Number(e.target.value);
      document.getElementById("m-val-jpg").textContent = Math.round(state.jpegQuality * 100);
      syncUIFromState();
    };
    document.getElementById("m-ctrl-gif-dur").onchange = e => { state.gifDuration = e.target.value; syncUIFromState(); };
    document.getElementById("m-ctrl-retro").onchange = e => { state.retroFilter = e.target.value; syncUIFromState(); };
    document.getElementById("m-ctrl-dither").onchange = e => { state.gifDither = e.target.checked; syncUIFromState(); };

    document.getElementById("m-png").onclick = () => { closeModal(); exportStaticImage("png"); };
    document.getElementById("m-jpeg").onclick = () => { closeModal(); exportStaticImage("jpeg"); };
    document.getElementById("m-gif").onclick = () => { closeModal(); exportGifAnimation(); };
    if (document.getElementById("m-mp4")) {
      document.getElementById("m-mp4").onclick = () => { closeModal(); exportMp4Video(); };
    }
  });

  document.getElementById("btn-mobile-code").addEventListener("click", () => {
    const code = generateExportCode();
    openModal("📋 埋め込みHTML/CSS/SVGコード", `
      <textarea readonly rows="8" style="width:100%; margin-bottom:10px;">${escapeHtml(code)}</textarea>
      <button id="m-copy" class="btn btn-primary" style="width:100%;">ワンクリックコピー</button>
    `);
    document.getElementById("m-copy").onclick = async () => {
      const ok = await copyText(code);
      showToast(ok ? "📋 コードをコピーしました！" : "❌ コピーに失敗しました");
    };
  });

  document.getElementById("btn-close-modal").addEventListener("click", closeModal);
  document.getElementById("btn-cancel-export").addEventListener("click", () => { isExportCancelled = true; hideProgress(); });

  const togglePlayPause = () => {
    if (isPlaying) {
      pausedT = performance.now() - startTime;
      isPlaying = false;
    } else {
      startTime = performance.now() - pausedT;
      isPlaying = true;
    }
    document.getElementById("btn-play-pause").textContent = isPlaying ? "⏸️ 一時停止" : "▶️ 再生";
  };
  document.getElementById("btn-play-pause").addEventListener("click", togglePlayPause);

  // キーボードショートカット (Ctrl+Z / Space)
  window.addEventListener("keydown", e => {
    const tag = document.activeElement?.tagName;
    const isInput = tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT";
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !isInput) {
      e.preventDefault();
      performUndo();
    } else if (e.code === "Space" && !isInput && tag !== "BUTTON") {
      e.preventDefault();
      togglePlayPause();
    }
  });

  initViewportInteractions();
  syncUIFromState();

  // Webフォントの読み込み完了後に、実測幅(SVGモード)を含めて再描画
  if (document.fonts && document.fonts.addEventListener) {
    document.fonts.addEventListener("loadingdone", () => renderNow());
  }

  function tick() {
    if (isPlaying) renderNow();
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

init();
})();