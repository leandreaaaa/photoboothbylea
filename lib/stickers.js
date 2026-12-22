// all stickers are original inline svg (no borrowed art, no copyrighted characters).
// each one has an explicit width/height so it can be drawn straight onto a canvas.

export const STICKER_THEMES = ["classic", "christmas", "vintage", "playful"];

const INK = "#2a211c";
const SANS = "'Arial Rounded MT Bold','Arial Black','Helvetica Neue',Arial,sans-serif";
const SERIF = "'Iowan Old Style',Palatino,'Palatino Linotype',Georgia,serif";
const MONO = "ui-monospace,'SF Mono','Courier New',monospace";

const svg = (w, h, inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`;

function starPts(cx, cy, R, r, n, rot = -90) {
  const out = [];
  for (let i = 0; i < n * 2; i++) {
    const rad = i % 2 ? r : R;
    const ang = ((rot + (i * 180) / n) * Math.PI) / 180;
    out.push(`${(cx + rad * Math.cos(ang)).toFixed(1)},${(cy + rad * Math.sin(ang)).toFixed(1)}`);
  }
  return out.join(" ");
}

const HEART = "M50 88 C10 58 4 34 22 20 C36 10 48 18 50 28 C52 18 64 10 78 20 C96 34 90 58 50 88Z";

/* ---------- faceted rhinestones ---------- */

const P = (pts) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const sample = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * Math.PI * 2));
const sparkle = (x, y, r) =>
  `<path d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z" fill="#fff" opacity=".95"/>`;

function stoneDefs(id, c) {
  return `<defs><radialGradient id="cs${id}" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="${c.light}"/><stop offset=".5" stop-color="${c.base}"/><stop offset="1" stop-color="${c.dark}"/></radialGradient>
<linearGradient id="ct${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".55" stop-color="${c.base}" stop-opacity=".3"/><stop offset="1" stop-color="${c.dark}" stop-opacity=".55"/></linearGradient></defs>`;
}

// outline points -> crown facets around a lighter table, like a cut stone
function cutStone(id, w, h, pts, cx, cy, c) {
  const n = pts.length;
  const tab = pts.map(([x, y]) => [cx + (x - cx) * c.table, cy + (y - cy) * c.table]);
  let facets = "";
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const lit = i % 2 === 0;
    const o = lit ? 0.14 + ((i * 7) % 5) * 0.07 : 0.05 + ((i * 3) % 4) * 0.05;
    facets += `<polygon points="${P([pts[i], pts[j], tab[j], tab[i]])}" fill="${lit ? "#fff" : "#000"}" opacity="${o.toFixed(2)}"/>`;
  }
  let rays = "";
  for (let i = 0; i < n; i += 2) rays += `<line x1="${cx}" y1="${cy}" x2="${tab[i][0].toFixed(1)}" y2="${tab[i][1].toFixed(1)}"/>`;
  return svg(
    w,
    h,
    `${stoneDefs(id, c)}
<polygon points="${P(pts)}" fill="url(#cs${id})"/>
${facets}
<polygon points="${P(tab)}" fill="url(#ct${id})" stroke="#fff" stroke-opacity=".7" stroke-width="1"/>
<g stroke="#fff" stroke-opacity=".35" stroke-width=".8">${rays}</g>
<polygon points="${P(pts)}" fill="none" stroke="${c.dark}" stroke-width="2" stroke-linejoin="round"/>
${sparkle(cx - w * 0.17, cy - h * 0.19, Math.min(w, h) * 0.09)}`
  );
}

// bevelled metal star: each arm split into a lit half and a shaded half
function faceStar(id, c) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 19 : 46;
    const a = ((-90 + i * 36) * Math.PI) / 180;
    pts.push([50 + r * Math.cos(a), 53 + r * Math.sin(a)]);
  }
  let tris = "";
  for (let i = 0; i < 10; i++) {
    const j = (i + 1) % 10;
    const lit = i % 2 === 0;
    tris += `<polygon points="${P([[50, 53], pts[i], pts[j]])}" fill="${lit ? "#fff" : "#000"}" opacity="${lit ? 0.38 : 0.2}"/>`;
  }
  return svg(
    100,
    100,
    `${stoneDefs(id, c)}
<polygon points="${P(pts)}" fill="url(#cs${id})"/>${tris}
<polygon points="${P(pts)}" fill="none" stroke="${c.dark}" stroke-width="2" stroke-linejoin="round"/>
${sparkle(38, 34, 7)}`
  );
}

const SILVER = { base: "#d6dae0", light: "#ffffff", dark: "#868d97", table: 0.56 };
const gemClear = cutStone("cl", 100, 100, sample(16, (t) => [50 + 44 * Math.cos(t), 50 + 44 * Math.sin(t)]), 50, 50, SILVER);
const gemLavender = cutStone("lv", 100, 100, sample(16, (t) => [50 + 44 * Math.cos(t), 50 + 44 * Math.sin(t)]), 50, 50, {
  base: "#bdb7ee",
  light: "#f1eeff",
  dark: "#6a63b3",
  table: 0.56,
});
const gemChampagne = cutStone("ch", 80, 100, sample(16, (t) => [40 + 32 * Math.cos(t), 50 + 44 * Math.sin(t)]), 40, 50, {
  base: "#e7cf9b",
  light: "#fff5da",
  dark: "#a5824a",
  table: 0.5,
});
const gemHeart = cutStone(
  "ht",
  100,
  90,
  sample(24, (t) => [
    50 + 2.75 * 16 * Math.sin(t) ** 3,
    44 - 2.75 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5),
  ]),
  50,
  40,
  { base: "#f3b4c3", light: "#fff1f5", dark: "#c46f88", table: 0.5 }
);
const gemDrop = cutStone("dr", 80, 104, sample(20, (t) => [40 + 32 * Math.sin(t) * Math.sin(t / 2), 52 - 44 * Math.cos(t)]), 40, 64, {
  base: "#c9d18f",
  light: "#f6f8dc",
  dark: "#7b873a",
  table: 0.5,
});
const gemMarquise = cutStone(
  "mq",
  100,
  64,
  sample(20, (t) => [50 + 46 * Math.cos(t), 32 + 21 * Math.sin(t) * Math.abs(Math.sin(t))]),
  50,
  32,
  { base: "#a83340", light: "#f29aa3", dark: "#55101a", table: 0.5 }
);
const starSilver = faceStar("ss", { base: "#cdd1d7", light: "#ffffff", dark: "#7b818a" });
const starGold = faceStar("sg", { base: "#d8b75c", light: "#fff1bf", dark: "#8d6b22" });

const pearl = svg(
  80,
  80,
  `<defs><radialGradient id="pg" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#f5ede4"/><stop offset="1" stop-color="#cdbfb2"/></radialGradient></defs>
<circle cx="40" cy="40" r="36" fill="url(#pg)" stroke="#d8cabb" stroke-width="1.5"/>
<ellipse cx="28" cy="26" rx="10" ry="6" fill="#fff" opacity=".85" transform="rotate(-30 28 26)"/>`
);

const star = svg(
  100,
  100,
  `<polygon points="${starPts(50, 53, 44, 19, 5)}" fill="#f6e7a8" stroke="#d9b94f" stroke-width="3" stroke-linejoin="round"/>
<polygon points="${starPts(50, 53, 24, 10, 5)}" fill="#fff6c9" opacity=".7"/>`
);

const heart = svg(
  100,
  92,
  `<path d="${HEART}" fill="#f2b6c1" stroke="#d98799" stroke-width="3" stroke-linejoin="round"/>
<path d="M24 30 C26 22 34 20 38 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>`
);

const bow = svg(
  120,
  92,
  `<path d="M54 46 C38 8 4 10 6 42 C8 72 38 68 54 46Z" fill="#f2b6c1" stroke="#d98799" stroke-width="3" stroke-linejoin="round"/>
<path d="M66 46 C82 8 116 10 114 42 C112 72 82 68 66 46Z" fill="#f2b6c1" stroke="#d98799" stroke-width="3" stroke-linejoin="round"/>
<path d="M52 54 L34 86 L50 80 L56 90 L64 58Z" fill="#e79fae" stroke="#d98799" stroke-width="3" stroke-linejoin="round"/>
<path d="M68 54 L86 86 L70 80 L64 90 L56 58Z" fill="#e79fae" stroke="#d98799" stroke-width="3" stroke-linejoin="round"/>
<rect x="49" y="33" width="22" height="26" rx="8" fill="#f7c7d0" stroke="#d98799" stroke-width="3"/>
<path d="M18 30 C24 24 32 26 36 32" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>`
);

const snowflake = (() => {
  const arm = `<line x1="50" y1="50" x2="50" y2="8"/><line x1="50" y1="24" x2="40" y2="13"/><line x1="50" y1="24" x2="60" y2="13"/><line x1="50" y1="37" x2="42" y2="30"/><line x1="50" y1="37" x2="58" y2="30"/>`;
  const arms = [0, 60, 120, 180, 240, 300].map((a) => `<g transform="rotate(${a} 50 50)">${arm}</g>`).join("");
  return svg(
    100,
    100,
    `<g stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity=".9">${arms}</g>
<g stroke="#6fa0c8" stroke-width="4" stroke-linecap="round" fill="none">${arms}</g>
<circle cx="50" cy="50" r="5" fill="#6fa0c8"/>`
  );
})();

const candyCane = (() => {
  const d = "M20 104 L20 42 C20 8 64 8 64 42";
  return svg(
    84,
    112,
    `<path d="${d}" fill="none" stroke="#b83542" stroke-width="24" stroke-linecap="round"/>
<path d="${d}" fill="none" stroke="#f8f1e4" stroke-width="18" stroke-linecap="round"/>
<path d="${d}" fill="none" stroke="#d64550" stroke-width="18" stroke-dasharray="9 10" stroke-dashoffset="2"/>`
  );
})();

const ornament = svg(
  90,
  116,
  `<defs><radialGradient id="og" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#e98a8f"/><stop offset="1" stop-color="#b8343f"/></radialGradient></defs>
<path d="M45 20 C45 8 58 6 58 14" fill="none" stroke="#c9a54a" stroke-width="3" stroke-linecap="round"/>
<rect x="34" y="20" width="22" height="14" rx="3" fill="#d9b657" stroke="#a88835" stroke-width="2"/>
<circle cx="45" cy="72" r="38" fill="url(#og)" stroke="#8e2630" stroke-width="2.5"/>
<path d="M9 68 Q27 58 45 68 T81 68" fill="none" stroke="#f6efe0" stroke-width="5" stroke-linecap="round" opacity=".9"/>
<path d="M11 84 Q28 74 45 84 T79 84" fill="none" stroke="#f6efe0" stroke-width="3" stroke-linecap="round" opacity=".6"/>
<ellipse cx="30" cy="52" rx="8" ry="5" fill="#fff" opacity=".6" transform="rotate(-30 30 52)"/>`
);

const hohoho = svg(
  360,
  130,
  `<text x="180" y="96" text-anchor="middle" font-family="${SANS}" font-weight="900" font-size="82" textLength="330" lengthAdjust="spacingAndGlyphs" fill="#7a2a33" stroke="#7a2a33" stroke-width="16" stroke-linejoin="round" paint-order="stroke">ho ho ho</text>
<text x="180" y="90" text-anchor="middle" font-family="${SANS}" font-weight="900" font-size="82" textLength="330" lengthAdjust="spacingAndGlyphs" fill="#c8454f" stroke="#fdf5e6" stroke-width="14" stroke-linejoin="round" paint-order="stroke">ho ho ho</text>`
);

const merry = svg(
  360,
  150,
  `<defs><path id="arc" d="M20 124 Q180 6 340 124"/></defs>
<text font-family="${SANS}" font-weight="900" font-size="50" fill="#c8454f" stroke="#fdf5e6" stroke-width="11" stroke-linejoin="round" paint-order="stroke"><textPath href="#arc" startOffset="14" textLength="326" lengthAdjust="spacingAndGlyphs">it's merryyyyy</textPath></text>`
);

const robin = svg(
  130,
  124,
  `<path d="M26 82 L6 74 L10 92 L8 104 L30 98Z" fill="#6f4529" stroke="#4a2c18" stroke-width="2.5" stroke-linejoin="round"/>
<line x1="56" y1="106" x2="54" y2="119" stroke="#d98a3d" stroke-width="3.5" stroke-linecap="round"/>
<line x1="72" y1="106" x2="74" y2="119" stroke="#d98a3d" stroke-width="3.5" stroke-linecap="round"/>
<circle cx="62" cy="72" r="38" fill="#8a5a3c" stroke="#4a2c18" stroke-width="2.5"/>
<ellipse cx="72" cy="84" rx="25" ry="26" fill="#e2603f"/>
<ellipse cx="74" cy="92" rx="14" ry="13" fill="#f0926a" opacity=".7"/>
<ellipse cx="38" cy="78" rx="12" ry="18" fill="#6f4529" transform="rotate(12 38 78)"/>
<path d="M92 62 L110 67 L92 73Z" fill="#f2b84b" stroke="#a9742a" stroke-width="2" stroke-linejoin="round"/>
<circle cx="80" cy="62" r="4.2" fill="${INK}"/>
<circle cx="81.4" cy="60.6" r="1.4" fill="#fff"/>
<path d="M33 46 C32 14 90 10 90 46Z" fill="#a53b4a" stroke="#6d2230" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M44 44 C42 28 46 22 50 18 M58 44 C57 28 58 20 60 14 M72 44 C73 28 70 22 68 17" fill="none" stroke="#7d2a38" stroke-width="2" stroke-linecap="round"/>
<rect x="30" y="42" width="64" height="12" rx="6" fill="#f6efe0" stroke="#c9b9a0" stroke-width="2"/>
<circle cx="61" cy="12" r="8" fill="#f6efe0" stroke="#c9b9a0" stroke-width="2"/>`
);

const stamp = (() => {
  const W = 100;
  const H = 124;
  let holes = "";
  for (let i = 0; i < 10; i++) holes += `<circle cx="${5 + i * 10}" cy="0" r="3.6"/><circle cx="${5 + i * 10}" cy="${H}" r="3.6"/>`;
  for (let i = 0; i < 12; i++) holes += `<circle cx="0" cy="${(6.2 + i * 10.33).toFixed(1)}" r="3.6"/><circle cx="${W}" cy="${(6.2 + i * 10.33).toFixed(1)}" r="3.6"/>`;
  return svg(
    W,
    H,
    `<defs><mask id="sm"><rect width="${W}" height="${H}" fill="#fff"/><g fill="#000">${holes}</g></mask></defs>
<g mask="url(#sm)"><rect width="${W}" height="${H}" fill="#fbf5e8"/>
<rect x="10" y="10" width="80" height="88" fill="#f3d3d6" stroke="${INK}" stroke-opacity=".5" stroke-width="1.5"/>
<g transform="translate(22,22) scale(.56)"><path d="${HEART}" fill="#c9606f"/></g>
<text x="50" y="22" text-anchor="middle" font-family="${MONO}" font-size="8" fill="${INK}" opacity=".7">post</text>
<text x="50" y="112" text-anchor="middle" font-family="${MONO}" font-size="10" fill="${INK}">by lea</text></g>`
  );
})();

const ticket = (() => {
  return svg(
    170,
    84,
    `<defs><mask id="tm"><rect width="170" height="84" fill="#fff"/><circle cx="0" cy="42" r="10" fill="#000"/><circle cx="170" cy="42" r="10" fill="#000"/></mask></defs>
<g mask="url(#tm)"><rect width="170" height="84" rx="8" fill="#f6e7a8"/>
<rect x="6" y="6" width="158" height="72" rx="5" fill="none" stroke="${INK}" stroke-opacity=".4" stroke-width="1.5" stroke-dasharray="3 3"/>
<line x1="128" y1="10" x2="128" y2="74" stroke="${INK}" stroke-opacity=".5" stroke-width="2" stroke-dasharray="4 4"/>
<text x="66" y="46" text-anchor="middle" font-family="${MONO}" font-weight="700" font-size="21" fill="${INK}">admit one</text>
<text x="66" y="64" text-anchor="middle" font-family="${MONO}" font-size="9" fill="${INK}" opacity=".7">no. 0026</text>
<text x="148" y="52" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="30" fill="${INK}">1</text></g>`
  );
})();

const negative = (() => {
  let holes = "";
  for (let i = 0; i < 11; i++) holes += `<rect x="${8 + i * 14}" y="5" width="7" height="8" rx="1.5"/><rect x="${8 + i * 14}" y="51" width="7" height="8" rx="1.5"/>`;
  const fills = ["#f3d3d6", "#c9dbec", "#f6e7a8"];
  const frames = fills
    .map((f, i) => `<rect x="${10 + i * 49}" y="17" width="44" height="30" rx="3" fill="${f}"/><circle cx="${32 + i * 49}" cy="32" r="7" fill="#fff" opacity=".6"/>`)
    .join("");
  return svg(160, 64, `<rect width="160" height="64" rx="6" fill="${INK}"/><g fill="#f4ece0">${holes}</g>${frames}`);
})();

const waxSeal = (() => {
  let bumps = "";
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    bumps += `<circle cx="${(48 + 36 * Math.cos(a)).toFixed(1)}" cy="${(48 + 36 * Math.sin(a)).toFixed(1)}" r="9"/>`;
  }
  return svg(
    96,
    96,
    `<g fill="#8d2f3d">${bumps}<circle cx="48" cy="48" r="36"/></g>
<circle cx="48" cy="48" r="28" fill="none" stroke="#a8485a" stroke-width="2.5"/>
<g transform="translate(30,31) scale(.36)"><path d="${HEART}" fill="#6d2230" transform="translate(2,3)"/><path d="${HEART}" fill="#b8566a"/></g>
<ellipse cx="32" cy="26" rx="9" ry="4" fill="#fff" opacity=".25" transform="rotate(-35 32 26)"/>`
  );
})();

const xoxo = svg(
  220,
  80,
  `<polygon points="10,24 52,24 52,60 10,60 26,42" fill="#e6a9b3"/>
<polygon points="210,24 168,24 168,60 210,60 194,42" fill="#e6a9b3"/>
<polygon points="34,58 52,58 52,70" fill="#c98593"/>
<polygon points="186,58 168,58 168,70" fill="#c98593"/>
<rect x="34" y="14" width="152" height="44" fill="#f3c0c8"/>
<text x="110" y="47" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-weight="700" font-size="34" fill="#7a2a3a" letter-spacing="3">xoxo</text>`
);

const smiley = svg(
  90,
  90,
  `<circle cx="45" cy="45" r="40" fill="#f6e7a8" stroke="${INK}" stroke-width="3"/>
<ellipse cx="32" cy="38" rx="4" ry="6.5" fill="${INK}"/><ellipse cx="58" cy="38" rx="4" ry="6.5" fill="${INK}"/>
<path d="M26 54 Q45 76 64 54" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
<circle cx="21" cy="53" r="6" fill="#f3a8b4" opacity=".65"/><circle cx="69" cy="53" r="6" fill="#f3a8b4" opacity=".65"/>`
);

const yay = svg(
  120,
  120,
  `<polygon points="${starPts(60, 60, 57, 43, 12)}" fill="#f4a3b5" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
<text x="60" y="71" text-anchor="middle" font-family="${SANS}" font-weight="900" font-size="34" fill="${INK}" transform="rotate(-8 60 60)">yay!</text>`
);

const doodleHeart = svg(
  100,
  92,
  `<path d="M50 86 C14 60 2 38 20 20 C34 8 47 16 51 28 C55 14 70 8 82 20 C98 36 88 60 50 86Z" fill="#f7b5c4" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>
<path d="M22 32 C24 26 30 22 36 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/>`
);

const squiggleStar = svg(
  110,
  105,
  `<polygon points="${starPts(55, 56, 50, 22, 5)}" fill="#d9cdf2" stroke="#4b3b7a" stroke-width="4" stroke-linejoin="round"/>
<path d="M38 56 q6 -9 12 0 t12 0 t12 0" fill="none" stroke="#4b3b7a" stroke-width="3" stroke-linecap="round"/>`
);

const besties = svg(
  160,
  106,
  `<path d="M20 8 H140 a12 12 0 0 1 12 12 V64 a12 12 0 0 1 -12 12 H74 L50 98 L54 76 H20 a12 12 0 0 1 -12 -12 V20 a12 12 0 0 1 12 -12Z" fill="#c9dbec" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
<text x="80" y="52" text-anchor="middle" font-family="${SANS}" font-weight="900" font-size="30" fill="${INK}">besties</text>`
);

// dw = default width as a fraction of the strip width
const def = (key, theme, name, w, h, dw, markup) => ({ key, theme, name, w, h, dw, svg: markup });

export const BUILTIN_STICKERS = [
  def("gem-clear", "classic", "clear rhinestone", 100, 100, 0.11, gemClear),
  def("pearl", "classic", "pearl", 80, 80, 0.09, pearl),
  def("gem-champagne", "classic", "champagne oval", 80, 100, 0.09, gemChampagne),
  def("gem-heart", "classic", "pink heart gem", 100, 90, 0.12, gemHeart),
  def("gem-lavender", "classic", "lavender rhinestone", 100, 100, 0.11, gemLavender),
  def("gem-drop", "classic", "green drop", 80, 104, 0.09, gemDrop),
  def("gem-marquise", "classic", "red marquise", 100, 64, 0.13, gemMarquise),
  def("star-silver", "classic", "silver star", 100, 100, 0.12, starSilver),
  def("star-gold", "classic", "gold star", 100, 100, 0.12, starGold),
  def("star", "classic", "star", 100, 100, 0.2, star),
  def("heart", "classic", "heart", 100, 92, 0.22, heart),
  def("bow", "classic", "bow", 120, 92, 0.3, bow),

  def("snowflake", "christmas", "snowflake", 100, 100, 0.24, snowflake),
  def("candy-cane", "christmas", "candy cane", 84, 112, 0.2, candyCane),
  def("ornament", "christmas", "ornament", 90, 116, 0.22, ornament),
  def("hohoho", "christmas", "ho ho ho", 360, 130, 0.6, hohoho),
  def("merry", "christmas", "it's merryyyyy", 360, 150, 0.62, merry),
  def("robin", "christmas", "robin", 130, 124, 0.34, robin),

  def("stamp", "vintage", "stamp", 100, 124, 0.24, stamp),
  def("ticket", "vintage", "admit one", 170, 84, 0.4, ticket),
  def("negative", "vintage", "film negative", 160, 64, 0.42, negative),
  def("wax-seal", "vintage", "wax seal", 96, 96, 0.2, waxSeal),
  def("xoxo", "vintage", "xoxo ribbon", 220, 80, 0.46, xoxo),

  def("smiley", "playful", "smiley", 90, 90, 0.22, smiley),
  def("yay", "playful", "yay!", 120, 120, 0.28, yay),
  def("doodle-heart", "playful", "doodle heart", 100, 92, 0.22, doodleHeart),
  def("squiggle-star", "playful", "squiggle star", 110, 105, 0.24, squiggleStar),
  def("besties", "playful", "besties", 160, 106, 0.4, besties),
];

// stickers that "tap to place" and "sprinkle" use
export const GEM_KEYS = [
  "gem-clear",
  "pearl",
  "gem-champagne",
  "gem-heart",
  "gem-lavender",
  "gem-drop",
  "gem-marquise",
  "star-silver",
  "star-gold",
];

export function toDataUrl(markup) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
}

export function builtinSrc(s) {
  return toDataUrl(s.svg);
}
