// pure canvas drawing, shared by the live preview and the png exports.
// strip coordinates are in "units": the strip is 600 wide and 1842 tall.
import { STRIP_COLORS, STRIP_YEAR, textColorFor, resolveBackdrop } from "./brand";

export const STRIP = { w: 600, pad: 36, photoW: 528, photoH: 396, gap: 24, footer: 150 };
STRIP.h = STRIP.pad + 4 * STRIP.photoH + 3 * STRIP.gap + STRIP.footer; // 1842

export const STORY = { w: 1080, h: 1920, stripH: 1660 };

const FONT_DISPLAY = '"Iowan Old Style","Palatino","Palatino Linotype",Georgia,serif';
const FONT_MONO = 'ui-monospace,"SF Mono","Courier New",monospace';
const FRAME_RING = 14;

/* ---------- images ---------- */

const imageCache = new Map();

export function loadImage(src) {
  const cacheable = src.length < 20000;
  if (cacheable && imageCache.has(src)) return imageCache.get(src);
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`could not load image ${src.slice(0, 48)}`));
    img.src = src;
  });
  if (cacheable) {
    imageCache.set(src, p);
    p.catch(() => imageCache.delete(src));
  }
  return p;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawCover(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth || img.videoWidth || img.width;
  const ih = img.naturalHeight || img.videoHeight || img.height;
  if (!iw || !ih) return;
  const s = Math.max(w / iw, h / ih);
  const sw = w / s;
  const sh = h / s;
  ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
}

function smallStar(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = (-90 + i * 36) * (Math.PI / 180);
    const px = cx + rad * Math.cos(a);
    const py = cy + rad * Math.sin(a);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/* ---------- frames (seasonal, optional) ---------- */

function drawFrame(ctx, frame, x, y, w, h, stripBg) {
  const R = FRAME_RING;
  ctx.save();
  if (frame === "candy") {
    roundRectPath(ctx, x, y, w, h, 6);
    ctx.fillStyle = "#b83a45";
    ctx.fill();
    // green striped border on the outside edge
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.rect(x + 6, y + 6, w - 12, h - 12);
    ctx.clip("evenodd");
    ctx.fillStyle = "#f6efe0";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#2f6b4a";
    ctx.lineWidth = 5;
    for (let k = -h; k < w; k += 12) {
      ctx.beginPath();
      ctx.moveTo(x + k, y + h);
      ctx.lineTo(x + k + h, y);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(246,239,224,.75)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 10, y + 10, w - 20, h - 20);
  } else if (frame === "starcheck") {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.rect(x + R, y + R, w - 2 * R, h - 2 * R);
    ctx.clip("evenodd");
    const c = 7;
    for (let j = 0; j < Math.ceil(h / c); j++) {
      for (let i = 0; i < Math.ceil(w / c); i++) {
        const even = (i + j) % 2 === 0;
        ctx.fillStyle = even ? "#f6e7a8" : "#fffaf0";
        ctx.fillRect(x + i * c, y + j * c, c, c);
        if (!even && (i * 3 + j * 5) % 3 === 0) smallStar(ctx, x + i * c + c / 2, y + j * c + c / 2, 2.8, "#e08fa0");
      }
    }
  } else if (frame === "plaidstamp") {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, 4);
    ctx.clip();
    ctx.fillStyle = "#e8b4ba";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(122,36,56,.34)";
    for (let i = x + 4; i < x + w; i += 22) ctx.fillRect(i, y, 8, h);
    for (let j = y + 4; j < y + h; j += 22) ctx.fillRect(x, j, w, 8);
    ctx.fillStyle = "rgba(255,250,240,.55)";
    for (let i = x + 15; i < x + w; i += 22) ctx.fillRect(i, y, 1.5, h);
    for (let j = y + 15; j < y + h; j += 22) ctx.fillRect(x, j, w, 1.5);
    ctx.restore();
    // postage-stamp perforation punched out in the strip colour
    ctx.fillStyle = stripBg;
    for (let px = x + 4.5; px < x + w; px += 9) {
      ctx.beginPath();
      ctx.arc(px, y, 3.2, 0, Math.PI * 2);
      ctx.arc(px, y + h, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let py = y + 4.5; py < y + h; py += 9) {
      ctx.beginPath();
      ctx.arc(x, py, 3.2, 0, Math.PI * 2);
      ctx.arc(x + w, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(255,250,240,.8)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + R - 1.5, y + R - 1.5, w - 2 * R + 3, h - 2 * R + 3);
  }
  ctx.restore();
}

function drawPhotoSlot(ctx, img, x, y, w, h, frame, stripBg) {
  const inset = frame === "none" ? 0 : FRAME_RING;
  if (inset) drawFrame(ctx, frame, x, y, w, h, stripBg);
  const px = x + inset;
  const py = y + inset;
  const pw = w - inset * 2;
  const ph = h - inset * 2;
  ctx.save();
  roundRectPath(ctx, px, py, pw, ph, inset ? 2 : 4);
  ctx.clip();
  if (img) {
    if ("filter" in ctx) ctx.filter = "contrast(1.04) saturate(.92) sepia(.06)";
    drawCover(ctx, img, px, py, pw, ph);
  } else {
    ctx.fillStyle = "#d9cdb8";
    ctx.fillRect(px, py, pw, ph);
  }
  ctx.restore();
}

/* ---------- the strip ---------- */

export function drawStrip(
  ctx,
  { photos = [], stripColor = "cream", frame = "none", stickers = [], stickerImgs = {}, scale = 1, offsetX = 0, offsetY = 0 }
) {
  const bg = STRIP_COLORS[stripColor] || STRIP_COLORS.cream;
  const fg = textColorFor(stripColor);
  const { w, pad, photoW, photoH, gap } = STRIP;
  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  roundRectPath(ctx, 0, 0, w, STRIP.h, 10);
  ctx.fillStyle = bg;
  ctx.fill();

  for (let i = 0; i < 4; i++) {
    drawPhotoSlot(ctx, photos[i], pad, pad + i * (photoH + gap), photoW, photoH, frame, bg);
  }

  // printed straight on the strip, no band behind it
  const fy = pad + 4 * photoH + 3 * gap;
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `italic 48px ${FONT_DISPLAY}`;
  ctx.fillText(`friendzmas ${STRIP_YEAR}`, w / 2, fy + 72);
  ctx.font = `italic 26px ${FONT_DISPLAY}`;
  ctx.fillText("by lea", w / 2, fy + 112);

  for (const s of stickers) {
    const img = stickerImgs[s.src];
    if (!img) continue;
    const sw = s.w * w;
    const sh = sw * s.ar;
    ctx.save();
    ctx.translate(s.x * w, s.y * STRIP.h);
    ctx.rotate((s.rot * Math.PI) / 180);
    ctx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
    ctx.restore();
  }
  ctx.restore();
}

/* ---------- backdrop ---------- */

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function crease(ctx, x0, y0, x1, y1, k) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const half = 16 * k;
  const g = ctx.createLinearGradient(x0 - nx * half, y0 - ny * half, x0 + nx * half, y0 + ny * half);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.4, "rgba(0,0,0,.07)");
  g.addColorStop(0.49, "rgba(0,0,0,.16)");
  g.addColorStop(0.51, "rgba(255,255,255,.4)");
  g.addColorStop(0.62, "rgba(255,255,255,.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x0 - nx * half, y0 - ny * half);
  ctx.lineTo(x1 - nx * half, y1 - ny * half);
  ctx.lineTo(x1 + nx * half, y1 + ny * half);
  ctx.lineTo(x0 + nx * half, y0 + ny * half);
  ctx.closePath();
  ctx.fill();
}

function drawFolded(ctx, w, h, base, seed) {
  const rnd = mulberry32(seed);
  const k = w / 540;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  // 2 x 3 panels, each catches the light a little differently
  const xs = [0, w * (0.46 + rnd() * 0.08), w];
  const ys = [0, h * (0.31 + rnd() * 0.04), h * (0.64 + rnd() * 0.04), h];
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 2; i++) {
      const lift = rnd() - 0.5;
      ctx.fillStyle = lift > 0 ? `rgba(255,255,255,${(lift * 0.16).toFixed(3)})` : `rgba(0,0,0,${(-lift * 0.1).toFixed(3)})`;
      ctx.fillRect(xs[i], ys[j], xs[i + 1] - xs[i], ys[j + 1] - ys[j]);
    }
  }
  // soft overall light falloff
  const lg = ctx.createLinearGradient(0, 0, w, h);
  lg.addColorStop(0, "rgba(255,255,255,.18)");
  lg.addColorStop(1, "rgba(0,0,0,.08)");
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, w, h);
  // creases: one vertical, two horizontal, slightly off-square
  crease(ctx, xs[1] + (rnd() - 0.5) * 10 * k, -10, xs[1] + (rnd() - 0.5) * 24 * k, h + 10, k);
  crease(ctx, -10, ys[1] + (rnd() - 0.5) * 10 * k, w + 10, ys[1] + (rnd() - 0.5) * 24 * k, k);
  crease(ctx, -10, ys[2] + (rnd() - 0.5) * 10 * k, w + 10, ys[2] + (rnd() - 0.5) * 24 * k, k);
  // a few soft wrinkles
  for (let n = 0; n < 16; n++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const ang = rnd() * Math.PI;
    const len = (40 + rnd() * 120) * k;
    const x2 = x + Math.cos(ang) * len;
    const y2 = y + Math.sin(ang) * len;
    ctx.lineWidth = 1.2 * k;
    ctx.lineCap = "round";
    ctx.strokeStyle = `rgba(0,0,0,${(0.04 + rnd() * 0.05).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${(0.1 + rnd() * 0.12).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(x + 1.5 * k, y + 1.5 * k);
    ctx.lineTo(x2 + 1.5 * k, y2 + 1.5 * k);
    ctx.stroke();
  }
}

export function drawBackdrop(ctx, w, h, backdrop, img) {
  ctx.save();
  if (backdrop.type === "folded") {
    drawFolded(ctx, w, h, backdrop.base, backdrop.seed || 1);
  } else if (backdrop.type === "image" && img) {
    drawCover(ctx, img, 0, 0, w, h);
  } else {
    ctx.fillStyle = backdrop.color || "#f4ece0";
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

let grainTile = null;
export function addGrain(ctx, w, h, alpha = 0.05) {
  if (!grainTile) {
    grainTile = document.createElement("canvas");
    grainTile.width = 128;
    grainTile.height = 128;
    const g = grainTile.getContext("2d");
    const data = g.createImageData(128, 128);
    for (let i = 0; i < data.data.length; i += 4) {
      const v = Math.random() * 255;
      data.data[i] = v;
      data.data[i + 1] = v;
      data.data[i + 2] = v;
      data.data[i + 3] = 255;
    }
    g.putImageData(data, 0, 0);
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = ctx.createPattern(grainTile, "repeat");
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/* ---------- assets + exports ---------- */

export async function loadAssets({ photos, design }) {
  const photoImgs = await Promise.all(photos.map((p) => loadImage(p)));
  const stickerImgs = {};
  const srcs = [...new Set(design.stickers.map((s) => s.src))];
  const loaded = await Promise.allSettled(srcs.map((s) => loadImage(s)));
  srcs.forEach((s, i) => {
    if (loaded[i].status === "fulfilled") stickerImgs[s] = loaded[i].value;
  });
  const backdrop = resolveBackdrop(design.backdrop);
  let backdropImg = null;
  if (backdrop.type === "image") {
    try {
      backdropImg = await loadImage(backdrop.src);
    } catch {
      backdropImg = null;
    }
  }
  return { photoImgs, stickerImgs, backdrop, backdropImg };
}

function stripOptions(design, assets) {
  return {
    photos: assets.photoImgs,
    stripColor: design.stripColor,
    frame: design.frame,
    stickers: design.stickers,
    stickerImgs: assets.stickerImgs,
  };
}

// 1080 x 1920 story: backdrop + grain, strip centred with a soft shadow
export async function exportStory({ photos, design }) {
  const assets = await loadAssets({ photos, design });
  const c = document.createElement("canvas");
  c.width = STORY.w;
  c.height = STORY.h;
  const ctx = c.getContext("2d");
  drawBackdrop(ctx, STORY.w, STORY.h, assets.backdrop, assets.backdropImg);
  addGrain(ctx, STORY.w, STORY.h, 0.05);
  const sc = STORY.stripH / STRIP.h;
  const ox = (STORY.w - STRIP.w * sc) / 2;
  const oy = (STORY.h - STORY.stripH) / 2;
  ctx.save();
  ctx.shadowColor = "rgba(60,40,30,.35)";
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 18;
  roundRectPath(ctx, ox, oy, STRIP.w * sc, STORY.stripH, 10 * sc);
  ctx.fillStyle = STRIP_COLORS[design.stripColor] || STRIP_COLORS.cream;
  ctx.fill();
  ctx.restore();
  drawStrip(ctx, { ...stripOptions(design, assets), scale: sc, offsetX: ox, offsetY: oy });
  return c;
}

// transparent png of just the strip (2x, with a margin so stickers that overhang survive)
export const STRIP_EXPORT = { scale: 2, margin: 60 };
export async function exportStrip({ photos, design }) {
  const assets = await loadAssets({ photos, design });
  const { scale, margin } = STRIP_EXPORT;
  const c = document.createElement("canvas");
  c.width = Math.round((STRIP.w + margin * 2) * scale);
  c.height = Math.round((STRIP.h + margin * 2) * scale);
  const ctx = c.getContext("2d");
  drawStrip(ctx, { ...stripOptions(design, assets), scale, offsetX: margin * scale, offsetY: margin * scale });
  return c;
}

export function downloadCanvas(canvas, filename) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("could not make the png"));
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      resolve();
    }, "image/png");
  });
}

/* ---------- turning camera frames / uploads into 4:3 photos ---------- */

export const PHOTO_SIZE = { w: 1024, h: 768 };

// source: <video>, <img> or <canvas>; returns a 4:3 cover-cropped jpeg data url
export function toPhotoDataUrl(source, { mirror = false } = {}) {
  const c = document.createElement("canvas");
  c.width = PHOTO_SIZE.w;
  c.height = PHOTO_SIZE.h;
  const g = c.getContext("2d");
  if (mirror) {
    g.translate(c.width, 0);
    g.scale(-1, 1);
  }
  drawCover(g, source, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.92);
}

export function fileToPhoto(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        resolve(toPhotoDataUrl(img));
      } catch (e) {
        reject(e);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("could not read that picture"));
    };
    img.src = url;
  });
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error("could not read that picture"));
    r.readAsDataURL(file);
  });
}

/* ---------- placeholder photos for the welcome sample strip ---------- */

export function makePlaceholderPhotos() {
  const pairs = [
    ["#f7d9dc", "#f3c1c9"],
    ["#fbefb8", "#f6e08a"],
    ["#d6e6f5", "#b9d2ea"],
    ["#e5dcf4", "#cdbfe8"],
  ];
  return pairs.map(([a, b], i) => {
    const c = document.createElement("canvas");
    c.width = 528;
    c.height = 396;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 528, 396);
    grad.addColorStop(0, a);
    grad.addColorStop(1, b);
    g.fillStyle = grad;
    g.fillRect(0, 0, 528, 396);
    // shoulders
    g.fillStyle = "rgba(42,33,28,.16)";
    g.beginPath();
    g.ellipse(264, 430, 190, 120, 0, 0, Math.PI * 2);
    g.fill();
    // face
    g.fillStyle = "#fff3e4";
    g.strokeStyle = "#2a211c";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(264, 195, 92, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = "rgba(240,150,165,.6)";
    g.beginPath();
    g.arc(214, 218, 16, 0, Math.PI * 2);
    g.arc(314, 218, 16, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#2a211c";
    g.fillStyle = "#2a211c";
    g.lineCap = "round";
    if (i === 1) {
      g.beginPath();
      g.arc(232, 182, 12, Math.PI, 0);
      g.arc(296, 182, 12, Math.PI, 0);
      g.stroke();
    } else {
      g.beginPath();
      g.ellipse(232, 182, 7, 11, 0, 0, Math.PI * 2);
      g.ellipse(296, 182, 7, 11, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.beginPath();
    if (i === 2) {
      g.arc(264, 226, 22, 0, Math.PI);
      g.closePath();
      g.fillStyle = "#e58a9a";
      g.fill();
    } else {
      g.arc(264, 216, 30, 0.15 * Math.PI, 0.85 * Math.PI);
    }
    g.stroke();
    return c;
  });
}
