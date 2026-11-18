"use client";

import { useEffect, useRef } from "react";

/** Fired after a mood is logged anywhere (header, dashboard, landing) so open pages can refresh. */
export const MOOD_LOGGED = "mindscope:mood-logged";

export function announceMoodLogged(): void {
  window.dispatchEvent(new Event(MOOD_LOGGED));
}

export function useOnMoodLogged(callback: () => void): void {
  const ref = useRef(callback);
  useEffect(() => {
    ref.current = callback;
  });
  useEffect(() => {
    const handler = () => ref.current();
    window.addEventListener(MOOD_LOGGED, handler);
    return () => window.removeEventListener(MOOD_LOGGED, handler);
  }, []);
}
