"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./photobooth.module.css";
import { STRIP, downloadCanvas, drawStrip, exportStrip, loadImage } from "@/lib/render";

export default function PrintScreen({ photos, design, onDecorate, onRetake }) {
  const canvasRef = useRef(null);
  const [secs, setSecs] = useState(3);
  const [drawn, setDrawn] = useState(false);
  const [done, setDone] = useState(false);
  const [zoom, setZoom] = useState(null);
  const [saving, setSaving] = useState(false);
  const { stripColor, frame } = design;

  useEffect(() => {
    let live = true;
    Promise.all(photos.map((p) => loadImage(p))).then((imgs) => {
      const c = canvasRef.current;
      if (!live || !c) return;
      drawStrip(c.getContext("2d"), { photos: imgs, stripColor, frame });
      setDrawn(true);
    });
    return () => {
      live = false;
    };
  }, [photos, stripColor, frame]);

  // "photos delivered here in 3… 2… 1…"
  useEffect(() => {
    if (secs <= 0) return;
    const t = setTimeout(() => setSecs((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secs]);

  const sliding = secs <= 0 && drawn;
  useEffect(() => {
    if (!sliding) return;
    const t = setTimeout(() => setDone(true), 2700);
    return () => clearTimeout(t);
  }, [sliding]);

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e) => e.key === "Escape" && setZoom(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);

  async function download() {
    setSaving(true);
    try {
      const c = await exportStrip({ photos, design });
      await downloadCanvas(c, "friendzmas-strip.png");
    } finally {
      setSaving(false);
    }
  }

  const plate =
    secs > 0 ? `photos delivered here in ${secs} second${secs === 1 ? "" : "s"}` : done ? "photos delivered" : "printing";

  return (
    <section className={styles.print}>
      <div className={styles.plate} aria-live="polite">
        {plate}
        <span className={styles.plateArrow}>↓</span>
      </div>

      <div className={styles.housing}>
        <div className={styles.housingInner}>
          <button
            type="button"
            className={`${styles.printStrip} ${done ? styles.out : sliding ? styles.sliding : ""}`}
            onClick={() => done && setZoom(canvasRef.current.toDataURL("image/png"))}
            aria-label="see the strip up close"
          >
            <canvas ref={canvasRef} width={STRIP.w} height={STRIP.h} />
          </button>
        </div>
      </div>

      <p className={styles.printHint}>{done ? "click the strip to see it up close" : ""}</p>

      {done && (
        <div className={styles.printActions}>
          <div className={styles.printButtons}>
            <button type="button" className="btn rust" onClick={onDecorate}>
              decorate ✦
            </button>
            <button type="button" className="btn" onClick={download} disabled={saving}>
              {saving ? "saving…" : "download"}
            </button>
          </div>
          <button type="button" className={`textlink ${styles.monoLink}`} onClick={onRetake}>
            retake
          </button>
        </div>
      )}

      {zoom && (
        <button type="button" className={styles.lightbox} onClick={() => setZoom(null)} aria-label="close">
          <img src={zoom} alt="your photo strip" />
        </button>
      )}
    </section>
  );
}
