"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./photobooth.module.css";
import { fileToPhoto, toPhotoDataUrl } from "@/lib/render";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function StarButton() {
  return (
    <svg width="64" height="62" viewBox="0 0 100 96" aria-hidden="true">
      <polygon
        points="50,4 62,36 96,37 69,58 79,92 50,72 21,92 31,58 4,37 38,36"
        fill="#f2cf5b"
        stroke="#1d1814"
        strokeWidth="5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function BoothScreen({ photos, onPhotos, onDone, onBack }) {
  const videoRef = useRef(null);
  const fileRef = useRef(null);
  const aliveRef = useRef(false);
  const photosRef = useRef(photos);
  const startRef = useRef(null);
  const [cam, setCam] = useState("starting"); // starting | ready | blocked | none
  const [flash, setFlash] = useState(true);
  const [count, setCount] = useState(0);
  const [flashKey, setFlashKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pose, setPose] = useState(0);
  const [note, setNote] = useState("");

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  // camera on while this screen is open, off the moment it closes
  useEffect(() => {
    aliveRef.current = true;
    let cancelled = false;
    let stream = null;
    const md = navigator.mediaDevices;
    const ask = md && md.getUserMedia
      ? md.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false })
      : Promise.reject(Object.assign(new Error("no camera"), { name: "NotFoundError" }));
    ask
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        const v = videoRef.current;
        if (v) {
          v.srcObject = s;
          v.play().catch(() => {});
        }
        setCam("ready");
      })
      .catch((err) => {
        if (!cancelled) setCam(err && err.name === "NotAllowedError" ? "blocked" : "none");
      });
    return () => {
      cancelled = true;
      aliveRef.current = false;
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function start() {
    if (busy || cam !== "ready") return;
    let current = [...photosRef.current];
    if (current.every(Boolean)) return;
    setBusy(true);
    setNote("");
    for (let i = 0; i < 4; i++) {
      if (current[i]) continue;
      setPose(i + 1);
      for (let n = 3; n > 0; n--) {
        setCount(n);
        await sleep(1000);
        if (!aliveRef.current) return;
      }
      setCount(0);
      const v = videoRef.current;
      if (!v || !v.videoWidth) {
        setNote("the camera isn't sending a picture yet. try again in a sec.");
        break;
      }
      if (flash) setFlashKey((k) => k + 1);
      current = [...current];
      current[i] = toPhotoDataUrl(v, { mirror: true });
      onPhotos(current);
      await sleep(700);
      if (!aliveRef.current) return;
    }
    setBusy(false);
    setPose(0);
    if (current.every(Boolean)) onDone();
  }

  useEffect(() => {
    startRef.current = start;
  });

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === "Space" && (e.target === document.body || e.target === document.documentElement)) {
        e.preventDefault();
        if (startRef.current) startRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function onFiles(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    let current = [...photosRef.current];
    for (const f of files) {
      const i = current.findIndex((p) => !p);
      if (i < 0) break;
      try {
        current = [...current];
        current[i] = await fileToPhoto(f);
      } catch {
        setNote("couldn't read one of those pictures.");
      }
    }
    if (!aliveRef.current) return;
    onPhotos(current);
    if (current.every(Boolean)) setTimeout(() => aliveRef.current && onDone(), 500);
  }

  function clearSlot(i) {
    const next = [...photos];
    next[i] = null;
    onPhotos(next);
  }

  const msg =
    cam === "starting"
      ? "waking up the camera…"
      : cam === "blocked"
        ? "the camera is switched off for this page. allow it in your browser, or upload photos instead."
        : cam === "none"
          ? "no camera here. you can still upload four photos below."
          : "";

  return (
    <section className={styles.booth}>
      <div className={styles.boothCard}>
        <div className={styles.lookHere} aria-hidden="true">
          <span>look here</span>
          <span className={styles.lens} />
          <span>smile</span>
        </div>

        <div className={styles.viewfinder}>
          <video ref={videoRef} className={`${styles.video} ${cam === "ready" ? "" : styles.hidden}`} playsInline muted />
          {msg && <div className={styles.camMsg}>{msg}</div>}
          {count > 0 && (
            <div key={count} className={styles.countdown} aria-live="assertive">
              {count}
            </div>
          )}
        </div>

        <p className={styles.poseLabel} aria-live="polite">
          {pose ? `pose ${pose} of 4` : "four poses, one strip"}
        </p>

        <div className={styles.tray}>
          {photos.map((p, i) => (
            <div key={i} className={`${styles.slot} ${p ? styles.slotFilled : ""}`}>
              {p ? (
                <>
                  <img src={p} alt={`photo ${i + 1}`} className={styles.slotImg} />
                  {!busy && (
                    <button type="button" className={styles.slotX} onClick={() => clearSlot(i)} aria-label={`remove photo ${i + 1}`}>
                      ×
                    </button>
                  )}
                </>
              ) : (
                i + 1
              )}
            </div>
          ))}
        </div>

        {note && <p className={styles.boothNote}>{note}</p>}

        <div className={styles.shutterRow}>
          <button type="button" className={styles.shutter} onClick={start} disabled={busy || cam !== "ready"}>
            <StarButton />
            <span>{busy ? "hold that pose" : "press to start"}</span>
          </button>
          <button
            type="button"
            className={`chip ${styles.flashChip}`}
            aria-pressed={flash}
            onClick={() => setFlash((f) => !f)}
          >
            {flash ? "flash on" : "flash off"}
          </button>
        </div>
      </div>

      <div className={styles.boothLinks}>
        <button type="button" className={styles.boothLink} onClick={onBack} disabled={busy}>
          ← sneak back out
        </button>
        <button type="button" className={styles.boothLink} onClick={() => fileRef.current && fileRef.current.click()} disabled={busy}>
          upload photos →
        </button>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={onFiles} />
      </div>

      {flashKey > 0 && <div key={flashKey} className={styles.flashOverlay} />}
    </section>
  );
}
