import { NextRequest } from "next/server";
import ZAI from "z-ai-web-dev-sdk";

const MODEL = "moonshotai/Kimi-K2.6";

const MAX_BODY_SIZE = 1024 * 1024; // 1MB

let zaiInstance: ZAI | null = null;

async function getZAI(): Promise<ZAI> {
  if (!zaiInstance) {
    zaiInstance = await ZAI.create();
  }
  return zaiInstance;
}

const EXTRACTION_SYSTEM_PROMPT = `You are a precise CV data extraction system. Extract structured data from the CV text and return ONLY valid JSON (no markdown, no code fences, no explanation). Use empty strings for missing fields and empty arrays for missing sections.

JSON structure:
{"name":"","email":"","phone":"","location":"","linkedin":"","website":"","summary":"","experience":[{"title":"","company":"","dateRange":"","bullets":[]}],"education":[{"degree":"","school":"","dateRange":"","details":""}],"skills":[],"certifications":[{"name":"","issuer":"","date":""}]}`;

export async function POST(req: NextRequest) {
  try {
    const contentLength = req.headers.get("content-length");
    if (contentLength && parseInt(contentLength, 10) > MAX_BODY_SIZE) {
      return new Response(JSON.stringify({ error: "Request body too large" }), {
        status: 413,
        headers: { "Content-Type": "application/json" },
      });
    }

    const rawBody = await req.text();

    if (rawBody.length > MAX_BODY_SIZE) {
      return new Response(JSON.stringify({ error: "Request body too large" }), {
        status: 413,
        headers: { "Content-Type": "application/json" },
      });
    }

    let parsed: { cvText?: string };
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const { cvText } = parsed;
    if (!cvText || typeof cvText !== "string" || cvText.trim().length === 0) {
      return new Response(JSON.stringify({ error: "No CV text provided" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Truncate very long CV text to avoid exceeding model context window
    const truncatedCvText = cvText.length > 50000
      ? cvText.slice(0, 50000) + "\n\n[Note: CV text was truncated due to length]"
      : cvText;

    const zai = await getZAI();

    // Use streaming for reliability (same pattern as chat API)
    const stream = await zai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: EXTRACTION_SYSTEM_PROMPT },
        { role: "user", content: `Extract data from this CV:\n\n${truncatedCvText}` },
      ],
      stream: true,
      thinking: { type: "disabled" },
    }) as ReadableStream<Uint8Array>;

    // Forward the SSE stream - the client will collect and parse it
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error: unknown) {
    console.error("CV extraction API error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
