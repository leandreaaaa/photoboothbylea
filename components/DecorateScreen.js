"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import styles from "./photobooth.module.css";
import BackdropSwatch from "./BackdropSwatch";
import { BACKDROPS, FRAMES, STRIP_COLORS, STRIP_COLOR_LIST, resolveBackdrop } from "@/lib/brand";
import { BUILTIN_STICKERS, GEM_KEYS, STICKER_THEMES, builtinSrc } from "@/lib/stickers";
import { STRIP, addGrain, drawBackdrop, drawStrip, loadImage } from "@/lib/render";

const CATALOG = BUILTIN_STICKERS.map((s) => ({
  key: s.key,
  theme: s.theme,
  name: s.name,
  src: builtinSrc(s),
  ar: s.h / s.w,
  dw: s.dw,
}));
const GEMS = GEM_KEYS.map((k) => CATALOG.find((s) => s.key === k));

let uid = 0;
const nextId = () => `s${Date.now().toString(36)}${(uid++).toString(36)}`;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// randomness lives out here; it only ever runs from click handlers
const randomTilt = (deg) => Math.round(Math.random() * deg * 2 - deg);
function makeSprinkle() {
  const n = 10 + Math.floor(Math.random() * 5);
  return Array.from({ length: n }, () => {
    const g = GEMS[Math.floor(Math.random() * GEMS.length)];
    return {
      id: nextId(),
      key: g.key,
      src: g.src,
      x: 0.05 + Math.random() * 0.9,
      y: 0.03 + Math.random() * 0.86,
      w: 0.055 + Math.random() * 0.055,
      rot: randomTilt(30),
      ar: g.ar,
    };
  });
}

function Card({ num, title, sub, span, children }) {
  return (
    <section className={`${styles.card} ${span ? styles.span2 : ""}`}>
      <div className={styles.cardHead}>
        <span className={styles.cardNum}>{num}</span>
        <h2 className={styles.cardTitle}>{title}</h2>
        {sub && <span className={`label ${styles.cardSub}`}>{sub}</span>}
      </div>
      {children}
    </section>
  );
}

export default function DecorateScreen({
  photos,
  design,
  manifest,
  patch,
  commitStickers,
  liveStickers,
  pushHistory,
  undo,
  canUndo,
  onBack,
  onSave,
}) {
  const [photoImgs, setPhotoImgs] = useState(null);
  const [selected, setSelected] = useState(null);
  const [placeGem, setPlaceGem] = useState(null);
  const [theme, setTheme] = useState("classic"); // classic first, whatever the month
  const stripRef = useRef(null);
  const bgRef = useRef(null);
  const boxRef = useRef(null);
  const dragRef = useRef(null);
  const keyRef = useRef(null);

  const isStory = design.canvas !== "strip";
  const { stripColor, frame, backdrop: backdropKey, stickers } = design;

  const catalog = useMemo(
    () => [
      ...CATALOG,
      ...manifest.stickers.map((m) => ({ key: `file:${m.src}`, theme: m.theme || "classic", name: m.name, src: m.src, ar: null, dw: 0.3 })),
    ],
    [manifest.stickers]
  );

  useEffect(() => {
    let live = true;
    Promise.all(photos.map((p) => loadImage(p)))
      .then((imgs) => live && setPhotoImgs(imgs))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [photos]);

  // the strip itself (stickers sit on top as movable elements)
  useEffect(() => {
    const c = stripRef.current;
    if (!c || !photoImgs) return;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    drawStrip(ctx, { photos: photoImgs, stripColor, frame });
  }, [photoImgs, stripColor, frame]);

  useEffect(() => {
    const c = bgRef.current;
    if (!c) return;
    let live = true;
    const bd = resolveBackdrop(backdropKey);
    const paint = (img) => {
      if (!live) return;
      const ctx = c.getContext("2d");
      drawBackdrop(ctx, c.width, c.height, bd, img);
      addGrain(ctx, c.width, c.height, 0.06);
    };
    if (bd.type === "image") loadImage(bd.src).then(paint, () => paint(null));
    else paint(null);
    return () => {
      live = false;
    };
  }, [backdropKey, isStory]);

  /* ---------- sticker actions ---------- */

  function addSticker(item, x = 0.5, y = 0.45, extra = {}) {
    const make = (ar) => ({ id: nextId(), key: item.key, src: item.src, x, y, w: item.dw, rot: 0, ar, ...extra });
    if (item.ar) {
      const s = make(item.ar);
      commitStickers((list) => [...list, s]);
      setSelected(s.id);
    } else {
      loadImage(item.src)
        .then((img) => {
          const s = make((img.naturalHeight || 1) / (img.naturalWidth || 1));
          commitStickers((list) => [...list, s]);
          setSelected(s.id);
        })
        .catch(() => {});
    }
  }

  function remove(id) {
    commitStickers((list) => list.filter((s) => s.id !== id));
    setSelected(null);
  }

  function sprinkle() {
    const add = makeSprinkle();
    commitStickers((list) => [...list, ...add]);
  }

  const gemCount = stickers.filter((s) => GEM_KEYS.includes(s.key)).length;
  const clearGems = () => {
    commitStickers((list) => list.filter((s) => !GEM_KEYS.includes(s.key)));
    setSelected(null);
  };

  /* ---------- pointer handling on the preview ---------- */

  function stripPoint(e) {
    const r = boxRef.current.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  }

  function onPanelDown(e) {
    if (e.target.closest("[data-sticker]")) return;
    if (placeGem) {
      const g = GEMS.find((x) => x.key === placeGem);
      const p = stripPoint(e);
      addSticker(g, p.x, p.y, { rot: randomTilt(20) });
      return;
    }
    setSelected(null);
  }

  function onStickerDown(e, s) {
    e.stopPropagation();
    e.preventDefault();
    setSelected(s.id);
    dragRef.current = { mode: "move", id: s.id, start: stripPoint(e), orig: s, snapshot: stickers, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onHandleDown(e, s) {
    e.stopPropagation();
    e.preventDefault();
    const r = e.currentTarget.parentElement.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    dragRef.current = {
      mode: "scale",
      id: s.id,
      cx,
      cy,
      d0: Math.hypot(e.clientX - cx, e.clientY - cy) || 1,
      a0: Math.atan2(e.clientY - cy, e.clientX - cx),
      orig: s,
      snapshot: stickers,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e) {
    const d = dragRef.current;
    if (!d) return;
    if (!d.moved) {
      d.moved = true;
      pushHistory();
    }
    let change;
    if (d.mode === "move") {
      const p = stripPoint(e);
      change = { x: d.orig.x + (p.x - d.start.x), y: d.orig.y + (p.y - d.start.y) };
    } else {
      const dist = Math.hypot(e.clientX - d.cx, e.clientY - d.cy);
      const ang = Math.atan2(e.clientY - d.cy, e.clientX - d.cx);
      change = { w: clamp((d.orig.w * dist) / d.d0, 0.03, 1.6), rot: d.orig.rot + ((ang - d.a0) * 180) / Math.PI };
    }
    liveStickers(d.snapshot.map((s) => (s.id === d.id ? { ...s, ...change } : s)));
  }

  function onPointerUp() {
    dragRef.current = null;
  }

  // keyboard: delete removes the selected sticker, cmd/ctrl+z undoes
  useEffect(() => {
    keyRef.current = (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo();
      } else if ((e.key === "Delete" || e.key === "Backspace") && selected) {
        e.preventDefault();
        remove(selected);
      } else if (e.key === "Escape") {
        setPlaceGem(null);
        setSelected(null);
      }
    };
  });
  useEffect(() => {
    const h = (e) => keyRef.current && keyRef.current(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const themed = catalog.filter((s) => s.theme === theme);

  return (
    <div className={styles.decorate}>
      <header className={styles.decoHeader}>
        <button type="button" className={styles.backLink} onClick={onBack}>
          ← back to the print
        </button>
        <div className={styles.decoTitle}>
          <h1>final touches !!</h1>
          <span className="label">make it yours</span>
        </div>
        <div className={styles.headActions}>
          <button type="button" className="btn ghost small" onClick={undo} disabled={!canUndo}>
            ↶ undo
          </button>
          <button type="button" className="btn small" onClick={onSave}>
            save image
          </button>
        </div>
      </header>

      <div className={styles.decoBody}>
        <div className={styles.stage}>
          <div
            className={`${styles.panel} ${isStory ? "" : styles.checker} ${placeGem ? styles.placing : ""}`}
            onPointerDown={onPanelDown}
            data-testid="preview"
          >
            {isStory && <canvas ref={bgRef} width={540} height={960} className={styles.panelBg} />}
            <div ref={boxRef} className={styles.stripBox}>
              <canvas ref={stripRef} width={STRIP.w} height={STRIP.h} className={styles.stripCanvas} />
              {stickers.map((s) => (
                <div
                  key={s.id}
                  data-sticker={s.id}
                  className={`${styles.sticker} ${selected === s.id ? styles.stickerSel : ""}`}
                  style={{
                    left: `${s.x * 100}%`,
                    top: `${s.y * 100}%`,
                    width: `${s.w * 100}%`,
                    aspectRatio: `${1 / s.ar}`,
                    transform: `translate(-50%, -50%) rotate(${s.rot}deg)`,
                  }}
                  onPointerDown={(e) => onStickerDown(e, s)}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                >
                  <img src={s.src} alt="" className={styles.stickerImg} draggable={false} />
                  {selected === s.id && (
                    <>
                      <button
                        type="button"
                        className={styles.removeBtn}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => remove(s.id)}
                        aria-label="remove sticker"
                      >
                        ×
                      </button>
                      <span className={styles.handle} onPointerDown={(e) => onHandleDown(e, s)} aria-label="resize and rotate" role="button">
                        ↻
                      </span>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
          <p className={styles.stageHint}>
            {placeGem
              ? "tap anywhere to place a gem. tap the gem again to stop."
              : "drag stickers to move · corner to resize + rotate · × to remove"}
          </p>
        </div>

        <div className={styles.options}>
          <Card num="01" title="choose the canvas" span>
            <div className={styles.optGrid}>
              <button
                type="button"
                className={`${styles.opt} ${styles.optRust}`}
                aria-pressed={!isStory}
                onClick={() => patch({ canvas: "strip" })}
              >
                <span className={styles.optName}>just the strip</span>
                <span className={styles.optSub}>transparent png</span>
              </button>
              <button
                type="button"
                className={`${styles.opt} ${styles.optRust}`}
                aria-pressed={isStory}
                onClick={() => patch({ canvas: "story" })}
              >
                <span className={styles.optName}>story</span>
                <span className={styles.optSub}>1080 × 1920</span>
              </button>
            </div>
          </Card>

          <Card num="02" title="strip colour" span>
            <div className={styles.optGrid}>
              {STRIP_COLOR_LIST.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  className={`${styles.opt} ${styles.optRust} ${styles.colorOpt}`}
                  aria-pressed={stripColor === c.key}
                  onClick={() => patch({ stripColor: c.key })}
                >
                  <span className={styles.dot} style={{ background: STRIP_COLORS[c.key] }} />
                  <span className={styles.optName}>{c.name}</span>
                </button>
              ))}
            </div>
          </Card>

          <Card num="03" title="frame the strip" sub="seasonal · optional" span>
            <div className={styles.optGrid}>
              {FRAMES.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`${styles.opt} ${styles.optInk}`}
                  aria-pressed={frame === f.key}
                  onClick={() => patch({ frame: f.key })}
                >
                  <span className={styles.optName}>{f.name}</span>
                  <span className={styles.optSub}>{f.sub}</span>
                </button>
              ))}
            </div>
          </Card>

          <Card num="04" title="pick some paper" span>
            {!isStory && <p className={styles.cardText}>paper shows on the story. the strip-only png stays see-through.</p>}
            <div className={styles.swatches}>
              {BACKDROPS.map((b) => (
                <button
                  key={b.key}
                  type="button"
                  className={styles.swatch}
                  aria-pressed={backdropKey === b.key}
                  aria-label={b.name}
                  title={b.name}
                  onClick={() => patch({ backdrop: b.key, canvas: "story" })}
                >
                  <BackdropSwatch backdropKey={b.key} className={styles.swatchCanvas} />
                </button>
              ))}
            </div>
            {manifest.backdrops.length > 0 && (
              <>
                <p className={`label ${styles.subLabel}`}>lea&apos;s pictures</p>
                <div className={styles.swatches}>
                  {manifest.backdrops.map((b) => (
                    <button
                      key={b.src}
                      type="button"
                      className={styles.swatch}
                      style={{ backgroundImage: `url("${b.src}")` }}
                      aria-pressed={backdropKey === `img:${b.src}`}
                      aria-label={b.name}
                      title={b.name}
                      onClick={() => patch({ backdrop: `img:${b.src}`, canvas: "story" })}
                    />
                  ))}
                </div>
              </>
            )}
          </Card>

          <Card num="05" title="stickers" sub="mix + match" span>
            <div className={styles.chips}>
              {STICKER_THEMES.map((t) => (
                <button key={t} type="button" className="chip" aria-pressed={theme === t} onClick={() => setTheme(t)}>
                  {t}
                </button>
              ))}
            </div>
            <div className={styles.stickerGrid}>
              {themed.map((s) => (
                <button key={s.key} type="button" className={styles.stickerBtn} onClick={() => addSticker(s)} title={s.name} aria-label={`add ${s.name}`}>
                  <img src={s.src} alt="" />
                </button>
              ))}
            </div>
          </Card>

          <Card num="06" title="gems" span>
            <p className={styles.cardText}>pick a gem, tap anywhere. tap a gem to edit it.</p>
            <div className={styles.gemGrid}>
              {GEMS.map((g) => (
                <button
                  key={g.key}
                  type="button"
                  className={styles.gemTile}
                  aria-pressed={placeGem === g.key}
                  onClick={() => setPlaceGem((cur) => (cur === g.key ? null : g.key))}
                  title={g.name}
                  aria-label={g.name}
                >
                  <img src={g.src} alt="" />
                </button>
              ))}
            </div>
            <div className={styles.outlineRow}>
              <button type="button" className={styles.outlineBtn} onClick={sprinkle}>
                sprinkle
              </button>
              <button type="button" className={styles.outlineBtn} onClick={undo} disabled={!canUndo}>
                undo
              </button>
              <button type="button" className={styles.outlineBtn} onClick={clearGems} disabled={!gemCount}>
                clear
              </button>
            </div>
          </Card>

          <div className={styles.span2}>
            <button type="button" className={styles.bigBtn} onClick={onSave}>
              save image
            </button>
            <p className={`label ${styles.decoFoot}`}>made privately in your browser</p>
          </div>
        </div>
      </div>
    </div>
  );
}
