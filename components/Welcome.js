"use client";

import { useEffect, useRef } from "react";
import styles from "./photobooth.module.css";
import { STRIP, drawStrip, loadImage, makePlaceholderPhotos } from "@/lib/render";
import { BUILTIN_STICKERS, builtinSrc } from "@/lib/stickers";

const M = 40; // room for stickers that hang off the edge

const SAMPLE = [
  { key: "bow", x: 0.84, y: 0.035, w: 0.3, rot: 14 },
  { key: "gem-heart", x: 0.1, y: 0.27, w: 0.13, rot: -12 },
  { key: "pearl", x: 0.93, y: 0.47, w: 0.08, rot: 0 },
  { key: "gem-clear", x: 0.88, y: 0.52, w: 0.1, rot: 0 },
  { key: "star-gold", x: 0.1, y: 0.74, w: 0.13, rot: -8 },
].map((s, i) => {
  const def = BUILTIN_STICKERS.find((b) => b.key === s.key);
  return { ...s, id: `sample${i}`, src: builtinSrc(def), ar: def.h / def.w };
});

export default function Welcome({ onStart }) {
  const ref = useRef(null);

  useEffect(() => {
    let live = true;
    const c = ref.current;
    const photos = makePlaceholderPhotos();
    const paint = (stickerImgs) => {
      if (!live || !c) return;
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, c.width, c.height);
      drawStrip(ctx, { photos, stripColor: "black", stickers: SAMPLE, stickerImgs, offsetX: M, offsetY: M });
    };
    paint({});
    Promise.all(SAMPLE.map((s) => loadImage(s.src)))
      .then((imgs) => {
        const map = {};
        SAMPLE.forEach((s, i) => (map[s.src] = imgs[i]));
        paint(map);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  return (
    <section className={styles.welcome}>
      <div className={styles.welcomeText}>
        <span className="label">a little photobooth</span>
        <h1 className={styles.wordmark}>
          friendzmas
          <span className={styles.wordBy}>by lea</span>
        </h1>
        <p className={styles.tagline}>little moments, printed memories.</p>
        <button type="button" className="btn" onClick={onStart}>
          step in
        </button>
        <span className="label">four poses · one strip · yours to keep</span>
      </div>
      <div className={styles.sampleWrap}>
        <canvas
          ref={ref}
          width={STRIP.w + M * 2}
          height={STRIP.h + M * 2}
          className={styles.sampleStrip}
          role="img"
          aria-label="a sample photo strip"
        />
      </div>
    </section>
  );
}
