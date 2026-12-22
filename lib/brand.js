// brand constants shared by the preview and the exports

// change this to reprint the year on every strip
export const STRIP_YEAR = 2026;

export const STRIP_COLORS = {
  black: "#1d1a18",
  cream: "#f3ead8",
  burgundy: "#5e1f2a",
  pink: "#f2cfd3",
};

export const STRIP_COLOR_LIST = [
  { key: "black", name: "black" },
  { key: "cream", name: "cream" },
  { key: "burgundy", name: "burgundy" },
  { key: "pink", name: "soft pink" },
];

// light text on dark strips, dark text on light strips
export function textColorFor(stripKey) {
  return stripKey === "black" || stripKey === "burgundy" ? "#f6eee0" : "#2a211c";
}

export const BACKDROPS = [
  { key: "folded-silver", name: "folded foil · silver", type: "folded", base: "#cfcfcb", seed: 5 },
  { key: "folded-blue", name: "folded paper · blue", type: "folded", base: "#a9c4e4", seed: 11 },
  { key: "folded-pink", name: "folded paper · pink", type: "folded", base: "#e9bfc3", seed: 31 },
  { key: "folded-cream", name: "folded paper · cream", type: "folded", base: "#eadfca", seed: 23 },
  { key: "cream", name: "cream", type: "solid", color: "#f4ece0" },
  { key: "beige", name: "beige", type: "solid", color: "#e8dcc8" },
  { key: "pink", name: "soft pink", type: "solid", color: "#f3d3d6" },
  { key: "butter", name: "butter", type: "solid", color: "#f6e7a8" },
  { key: "blue", name: "powder blue", type: "solid", color: "#c9dbec" },
  { key: "lavender", name: "lavender", type: "solid", color: "#dcd3ee" },
  { key: "sage", name: "sage", type: "solid", color: "#d3dfcc" },
];

// keys that start with "img:" are pictures (manifest files or ones the visitor adds)
export function resolveBackdrop(key) {
  if (typeof key === "string" && key.startsWith("img:")) {
    return { key, name: "picture", type: "image", src: key.slice(4) };
  }
  return BACKDROPS.find((b) => b.key === key) || BACKDROPS[0];
}

export const FRAMES = [
  { key: "none", name: "no frame", sub: "just the photos" },
  { key: "candy", name: "candy stripe", sub: "red, green stripes" },
  { key: "starcheck", name: "star check", sub: "butter check, tiny stars" },
  { key: "plaidstamp", name: "plaid stamp", sub: "postage perforations" },
];
