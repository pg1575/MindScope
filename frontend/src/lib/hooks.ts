"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "./api";
import { isUnauthenticated, useAuth } from "./auth";

/**
 * Loads data from the API for a page or component.
 * Pass `null` as the path to skip loading (e.g. until something is chosen).
 * A 401 sends the student to the login page automatically.
 */
export function useApi<T>(path: string | null) {
  const { handleUnauthenticated } = useAuth();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState<boolean>(path !== null);
  const [version, setVersion] = useState(0);
  const unauthenticatedRef = useRef(handleUnauthenticated);
  unauthenticatedRef.current = handleUnauthenticated;

  useEffect(() => {
    if (path === null) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    api<T>(path, { signal: controller.signal })
      .then((result) => setData(result))
      .catch((err) => {
        if ((err as Error).name === "AbortError") return;
        if (isUnauthenticated(err)) unauthenticatedRef.current();
        setError(err instanceof ApiError ? err : new ApiError(0, "UNKNOWN", "Something went wrong."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [path, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, error, loading, reload, setData };
}

/** Respects the operating system's "reduce motion" setting. */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = () => setReduced(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return reduced;
}
