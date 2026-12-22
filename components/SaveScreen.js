"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./photobooth.module.css";
import BackdropSwatch from "./BackdropSwatch";
import { BACKDROPS } from "@/lib/brand";
import { STORY, STRIP, STRIP_EXPORT, downloadCanvas, exportStory, exportStrip } from "@/lib/render";

// only two sizes on purpose: story and just the strip
const SIZES = {
  story: { name: "story", dims: `${STORY.w} × ${STORY.h}`, w: STORY.w, h: STORY.h, file: "friendzmas-story.png" },
  strip: {
    name: "just the strip",
    dims: "transparent png",
    w: Math.round((STRIP.w + STRIP_EXPORT.margin * 2) * STRIP_EXPORT.scale),
    h: Math.round((STRIP.h + STRIP_EXPORT.margin * 2) * STRIP_EXPORT.scale),
    file: "friendzmas-strip.png",
  },
};

export default function SaveScreen({ photos, design, manifest, patch, onBack, onRestart }) {
  const format = design.canvas === "strip" ? "strip" : "story";
  const size = SIZES[format];
  const previewRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let live = true;
    const run = format === "story" ? exportStory : exportStrip;
    run({ photos, design })
      .then((c) => {
        const p = previewRef.current;
        if (!live || !p) return;
        const h = 840;
        p.width = Math.round((c.width * h) / c.height);
        p.height = h;
        const ctx = p.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.clearRect(0, 0, p.width, p.height);
        ctx.drawImage(c, 0, 0, p.width, p.height);
      })
      .catch(() => live && setMsg("couldn't draw the preview."));
    return () => {
      live = false;
    };
  }, [photos, design, format]);

  async function save(kind) {
    setBusy(true);
    setMsg("");
    try {
      const c = await (kind === "story" ? exportStory : exportStrip)({ photos, design });
      await downloadCanvas(c, SIZES[kind].file);
      setMsg("saved ✓ check your downloads");
    } catch {
      setMsg("something went wrong, try again?");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.save}>
      <div className={styles.savePreview}>
        <canvas
          ref={previewRef}
          className={`${styles.saveCanvas} ${format === "strip" ? styles.checker : ""}`}
          data-width={size.w}
          data-height={size.h}
          data-testid="save-preview"
        />
      </div>

      <div className={styles.section}>
        <p className={`label ${styles.sectionLabel}`}>size</p>
        <div className={styles.sizeGrid}>
          {["story", "strip"].map((k) => (
            <button
              key={k}
              type="button"
              className={styles.sizeCard}
              aria-pressed={format === k}
              onClick={() => patch({ canvas: k })}
              data-width={SIZES[k].w}
              data-height={SIZES[k].h}
            >
              <span className={styles.sizeName}>{SIZES[k].name}</span>
              <span className={styles.sizeDims}>{SIZES[k].dims}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={styles.section}>
        <p className={`label ${styles.sectionLabel}`}>backdrop</p>
        <div className={styles.tileRow}>
          {BACKDROPS.map((b) => (
            <button
              key={b.key}
              type="button"
              className={styles.tile}
              aria-pressed={format === "story" && design.backdrop === b.key}
              aria-label={b.name}
              title={b.name}
              onClick={() => patch({ backdrop: b.key, canvas: "story" })}
            >
              <BackdropSwatch backdropKey={b.key} className={styles.swatchCanvas} />
            </button>
          ))}
          {manifest.backdrops.map((b) => (
            <button
              key={b.src}
              type="button"
              className={styles.tile}
              style={{ backgroundImage: `url("${b.src}")` }}
              aria-pressed={format === "story" && design.backdrop === `img:${b.src}`}
              aria-label={b.name}
              title={b.name}
              onClick={() => patch({ backdrop: `img:${b.src}`, canvas: "story" })}
            />
          ))}
          <button
            type="button"
            className={`${styles.tile} ${styles.checker}`}
            aria-pressed={format === "strip"}
            aria-label="no backdrop"
            title="no backdrop"
            onClick={() => patch({ canvas: "strip" })}
          />
        </div>
      </div>

      <div className={styles.saveButtons}>
        <button type="button" className={styles.saveBig} onClick={() => save(format)} disabled={busy}>
          {busy ? "making your png…" : "save image"}
        </button>
        <button type="button" className={`${styles.saveBig} ${styles.saveOutline}`} onClick={onBack}>
          back
        </button>
      </div>
      <p className={styles.saveMsg} aria-live="polite">
        {msg}
      </p>
      <div className={styles.saveLinks}>
        {format === "story" && (
          <button type="button" className="textlink" onClick={() => save("strip")} disabled={busy}>
            save just the strip, no backdrop
          </button>
        )}
        <button type="button" className="textlink" onClick={onRestart}>
          start over
        </button>
      </div>
    </section>
  );
}
