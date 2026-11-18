import type { AiClient, AiRequest, AiResponse } from "../../src/services/ai/client";
import { AiUnavailableError } from "../../src/services/ai/client";

/** A stand-in for Gemini that records requests and returns canned replies. */
export class FakeAi implements AiClient {
  readonly requests: AiRequest[] = [];
  constructor(
    private readonly reply: string | ((req: AiRequest) => string) = "- Try box breathing for two minutes.",
    public configured = true,
    private readonly fail = false,
  ) {}

  async generate(req: AiRequest): Promise<AiResponse> {
    this.requests.push(req);
    if (this.fail) throw new AiUnavailableError("HTTP 503: model overloaded");
    return { text: typeof this.reply === "function" ? this.reply(req) : this.reply, model: "fake-gemini" };
  }
}
