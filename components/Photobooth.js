"use client";

import { useEffect, useReducer, useState } from "react";
import styles from "./photobooth.module.css";
import Welcome from "./Welcome";
import BoothScreen from "./BoothScreen";
import PrintScreen from "./PrintScreen";
import DecorateScreen from "./DecorateScreen";
import SaveScreen from "./SaveScreen";

const SCREENS = ["welcome", "booth", "print", "decorate", "save"];
const EMPTY = [null, null, null, null];

const START = {
  design: { stripColor: "black", backdrop: "folded-blue", frame: "none", canvas: "story", stickers: [] },
  history: [],
};

// sticker edits go through here so every committed change can be undone
function reducer(state, a) {
  switch (a.type) {
    case "patch":
      return { ...state, design: { ...state.design, ...a.patch } };
    case "commit": {
      const next = typeof a.next === "function" ? a.next(state.design.stickers) : a.next;
      return {
        design: { ...state.design, stickers: next },
        history: [...state.history.slice(-49), state.design.stickers],
      };
    }
    case "live":
      return { ...state, design: { ...state.design, stickers: a.next } };
    case "push":
      return { ...state, history: [...state.history.slice(-49), state.design.stickers] };
    case "undo":
      if (!state.history.length) return state;
      return {
        design: { ...state.design, stickers: state.history[state.history.length - 1] },
        history: state.history.slice(0, -1),
      };
    case "reset":
      return START;
    default:
      return state;
  }
}

export default function Photobooth() {
  const [screen, setScreen] = useState("welcome");
  const [photos, setPhotos] = useState(EMPTY);
  const [state, dispatch] = useReducer(reducer, START);
  const [manifest, setManifest] = useState({ backdrops: [], stickers: [] });

  useEffect(() => {
    let live = true;
    const get = (url) =>
      fetch(url)
        .then((r) => (r.ok ? r.json() : []))
        .then((d) => (Array.isArray(d) ? d : []))
        .catch(() => []);
    Promise.all([get("/backdrops/manifest.json"), get("/stickers/manifest.json")]).then(([backdrops, stickers]) => {
      if (live) setManifest({ backdrops, stickers });
    });
    return () => {
      live = false;
    };
  }, []);

  const go = (s) => {
    setScreen(s);
    window.scrollTo(0, 0);
  };

  const design = state.design;
  const actions = {
    patch: (patch) => dispatch({ type: "patch", patch }),
    commitStickers: (next) => dispatch({ type: "commit", next }),
    liveStickers: (next) => dispatch({ type: "live", next }),
    pushHistory: () => dispatch({ type: "push" }),
    undo: () => dispatch({ type: "undo" }),
    canUndo: state.history.length > 0,
  };

  const retake = () => {
    setPhotos(EMPTY);
    go("booth");
  };
  const restart = () => {
    setPhotos(EMPTY);
    dispatch({ type: "reset" });
    go("welcome");
  };

  const ready = photos.every(Boolean);
  const chrome = screen !== "decorate";

  return (
    <div className={`${styles.shell} bg-${screen}`}>
      {chrome && (
        <header className={styles.top}>
          <button type="button" className={styles.brand} onClick={restart} aria-label="friendzmas by lea, start over">
            friendzmas <span className={styles.brandBy}>by lea</span>
          </button>
          <div className={styles.steps} aria-hidden="true">
            {SCREENS.map((s) => (
              <span key={s} className={`${styles.step} ${s === screen ? styles.stepOn : ""}`} />
            ))}
          </div>
        </header>
      )}

      <main key={screen} className={chrome ? styles.screen : styles.screenFlush}>
        {screen === "welcome" && <Welcome onStart={() => go("booth")} />}
        {screen === "booth" && (
          <BoothScreen photos={photos} onPhotos={setPhotos} onDone={() => go("print")} onBack={() => go("welcome")} />
        )}
        {screen === "print" && ready && (
          <PrintScreen photos={photos} design={design} onDecorate={() => go("decorate")} onRetake={retake} />
        )}
        {screen === "decorate" && ready && (
          <DecorateScreen
            photos={photos}
            design={design}
            manifest={manifest}
            {...actions}
            onBack={() => go("print")}
            onSave={() => go("save")}
          />
        )}
        {screen === "save" && ready && (
          <SaveScreen
            photos={photos}
            design={design}
            manifest={manifest}
            patch={actions.patch}
            onBack={() => go("decorate")}
            onRestart={restart}
          />
        )}
      </main>

      {chrome && <footer className={styles.foot}>made privately in your browser</footer>}
    </div>
  );
}
