"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "./hooks";

/**
 * Smoothly animates a number towards `target` (ease-out). Powers the mood face,
 * gauges and count-ups. Jumps straight to the target when the operating system
 * asks for reduced motion. Pass `initial` (e.g. 0) to animate in on first render.
 */
export function useTween(target: number, duration = 450, initial?: number): number {
  const reduced = usePrefersReducedMotion();
  const [value, setValue] = useState(initial ?? target);
  const current = useRef(initial ?? target);

  useEffect(() => {
    if (reduced || duration <= 0) {
      current.current = target;
      setValue(target);
      return;
    }
    const from = current.current;
    if (from === target) return;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      const next = from + (target - from) * eased;
      current.current = next;
      setValue(next);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduced]);

  return value;
}
