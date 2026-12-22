"use client";

import { useEffect, useRef } from "react";
import { drawBackdrop } from "@/lib/render";
import { resolveBackdrop } from "@/lib/brand";

// a tiny live render of a built-in backdrop (solid or folded paper)
export default function BackdropSwatch({ backdropKey, className }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    drawBackdrop(c.getContext("2d"), c.width, c.height, resolveBackdrop(backdropKey), null);
  }, [backdropKey]);
  return <canvas ref={ref} width={220} height={220} className={className} aria-hidden="true" />;
}
