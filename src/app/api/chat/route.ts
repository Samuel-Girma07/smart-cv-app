import { NextRequest } from "next/server";
import ZAI from "z-ai-web-dev-sdk";

const MODEL = "moonshotai/Kimi-K2.6";

// BUG-13 fix: Limit request body size
const MAX_BODY_SIZE = 1024 * 1024; // 1MB

// Create a singleton ZAI instance
let zaiInstance: ZAI | null = null;

async function getZAI(): Promise<ZAI> {
  if (!zaiInstance) {
    zaiInstance = await ZAI.create();
  }
  return zaiInstance;
}

export async function POST(req: NextRequest) {
  try {
    // BUG-13 fix: Check content length before parsing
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

    const { messages, systemPrompt } = JSON.parse(rawBody);
    if (!messages || messages.length === 0) {
      return new Response(JSON.stringify({ error: "No messages" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const zai = await getZAI();

    const fullMessages = [
      { role: "system" as const, content: systemPrompt },
      ...messages.map((msg: { role: string; content: string }) => ({
        role: (msg.role === "assistant" ? "assistant" : msg.role === "system" ? "system" : "user") as "system" | "user" | "assistant",
        content: msg.content,
      })),
    ];

    // Use streaming for better UX
    const stream = await zai.chat.completions.create({
      model: MODEL,
      messages: fullMessages,
      stream: true,
      thinking: { type: "disabled" },
    }) as ReadableStream<Uint8Array>;

    // Forward the SSE stream to the client
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error: unknown) {
    console.error("Chat API error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
