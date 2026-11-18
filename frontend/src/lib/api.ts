/**
 * The one place the frontend talks to the backend. Every call goes to /api/*,
 * which Next.js forwards to Express (see next.config.ts), with the session cookie.
 */

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface Options {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const hasBody = options.body !== undefined;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: options.method ?? (hasBody ? "POST" : "GET"),
      headers: hasBody ? { "Content-Type": "application/json" } : undefined,
      body: hasBody ? JSON.stringify(options.body) : undefined,
      credentials: "same-origin",
      cache: "no-store",
      signal: options.signal,
    });
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new ApiError(0, "NETWORK", "Can't reach MindScope right now. Check your connection and try again.");
  }

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const fallback =
      response.status >= 500
        ? "The MindScope server isn't responding. Please try again in a moment."
        : "Something went wrong. Please try again.";
    throw new ApiError(response.status, data?.error?.code ?? "UNKNOWN", data?.error?.message ?? fallback, data?.error?.details);
  }
  return data as T;
}

/** Anonymous resource-click counter (SDG impact metrics). Never blocks navigation. */
export function trackResourceClick(resourceId: string): void {
  try {
    const body = JSON.stringify({ resourceId });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/metrics/resource-click", new Blob([body], { type: "application/json" }));
    } else {
      void fetch("/api/metrics/resource-click", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true });
    }
  } catch {
    /* metrics are best-effort */
  }
}

export function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
  } catch {
    return "Asia/Kolkata";
  }
}
