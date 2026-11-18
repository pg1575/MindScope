/**
 * Gemini client (architecture: "Gemini AI (Coping Strategies)").
 *
 * Mirrors the official quickstart (`new GoogleGenAI(...)`, `ai.models.generateContent`)
 * and adds what a real app needs: a timeout, a fallback model when the primary is
 * busy (429/5xx), and detection of safety-blocked replies. Callers catch
 * AiUnavailableError and fall back to the curated strategy library.
 */
import { GoogleGenAI, HarmBlockThreshold, HarmCategory } from "@google/genai";
import { env } from "../../config/env";
import { logger } from "../../utils/logger";

export interface AiMessage {
  role: "user" | "model";
  text: string;
}

export interface AiRequest {
  systemInstruction: string;
  messages: AiMessage[];
  /** Ask for JSON output matching this (Gemini) schema. */
  jsonSchema?: Record<string, unknown>;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface AiResponse {
  text: string;
  model: string;
}

export interface AiClient {
  readonly configured: boolean;
  generate(request: AiRequest): Promise<AiResponse>;
}

export class AiUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiUnavailableError";
  }
}

export class AiBlockedError extends AiUnavailableError {
  constructor(message: string) {
    super(message);
    this.name = "AiBlockedError";
  }
}

const BLOCKED_FINISH = new Set(["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"]);

function statusOf(error: unknown): number | undefined {
  const status = (error as { status?: unknown })?.status;
  return typeof status === "number" ? status : undefined;
}

/** Busy, rate-limited, timed-out or unknown-model errors are worth retrying on the fallback model. */
function worthTryingFallback(error: unknown): boolean {
  if (error instanceof AiBlockedError) return false;
  const status = statusOf(error);
  return status === undefined || status === 404 || status === 408 || status === 429 || status >= 500;
}

function isTransient(error: unknown): boolean {
  const status = statusOf(error);
  return error instanceof AiUnavailableError || status === undefined || status === 429 || status >= 500;
}

export class GeminiClient implements AiClient {
  private readonly ai: GoogleGenAI | null;

  constructor(
    apiKey: string,
    private readonly models: string[],
    private readonly timeoutMs: number,
  ) {
    this.ai = apiKey ? new GoogleGenAI({ apiKey }) : null;
  }

  get configured(): boolean {
    return this.ai !== null;
  }

  async generate(request: AiRequest): Promise<AiResponse> {
    if (!this.ai) throw new AiUnavailableError("Gemini is not configured (GEMINI_API_KEY is empty).");
    // Primary model, then the fallback, then one short-delayed retry of the fallback
    // for transient "high demand" (503) or rate-limit (429) errors.
    const attempts = [...this.models.map((model) => ({ model, delayMs: 0 })), { model: this.models[this.models.length - 1], delayMs: 1500 }];
    let lastError: unknown;
    for (const [index, attempt] of attempts.entries()) {
      if (attempt.delayMs) {
        if (!isTransient(lastError)) break;
        await new Promise((resolve) => setTimeout(resolve, attempt.delayMs));
      }
      try {
        return await this.call(this.ai, attempt.model, request);
      } catch (error) {
        lastError = error;
        if (!worthTryingFallback(error)) break;
        if (index < attempts.length - 1) {
          logger.warn(`Gemini model "${attempt.model}" failed (${describe(error)}); trying again with "${attempts[index + 1].model}".`);
        }
      }
    }
    if (lastError instanceof AiBlockedError) throw lastError;
    throw new AiUnavailableError(describe(lastError));
  }

  private async call(ai: GoogleGenAI, model: string, request: AiRequest): Promise<AiResponse> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await ai.models.generateContent({
        model,
        contents: request.messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
        config: {
          systemInstruction: request.systemInstruction,
          temperature: request.temperature ?? 0.6,
          maxOutputTokens: request.maxOutputTokens ?? 1500,
          abortSignal: controller.signal,
          safetySettings: [
            { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE },
            { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
            { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
            { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
          ],
          ...(request.jsonSchema ? { responseMimeType: "application/json", responseSchema: request.jsonSchema } : {}),
        },
      });
      const finish = response.candidates?.[0]?.finishReason;
      if (response.promptFeedback?.blockReason || (finish && BLOCKED_FINISH.has(String(finish)))) {
        throw new AiBlockedError(`Reply blocked by safety filters (${response.promptFeedback?.blockReason ?? finish}).`);
      }
      const text = response.text?.trim();
      if (!text) throw new AiUnavailableError(`Empty reply (finish reason: ${finish ?? "unknown"}).`);
      return { text, model: response.modelVersion ?? model };
    } catch (error) {
      if (controller.signal.aborted) throw new AiUnavailableError(`Timed out after ${this.timeoutMs} ms`);
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }
}

function describe(error: unknown): string {
  const status = statusOf(error);
  const message = error instanceof Error ? error.message : String(error);
  return `${status ? `HTTP ${status}: ` : ""}${message.slice(0, 160)}`;
}

let client: AiClient = new GeminiClient(
  env.GEMINI_API_KEY.trim(),
  [env.GEMINI_MODEL, env.GEMINI_FALLBACK_MODEL].filter((m, i, all) => m && all.indexOf(m) === i),
  env.GEMINI_TIMEOUT_MS,
);

export function getAiClient(): AiClient {
  return client;
}

/** Tests swap in a fake client so they never call the real API. */
export function setAiClient(replacement: AiClient): void {
  client = replacement;
}
