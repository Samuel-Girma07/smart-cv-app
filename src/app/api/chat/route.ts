import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";

export async function POST(req: NextRequest) {
  try {
    const { messages, systemPrompt } = await req.json();

    let zai: InstanceType<typeof ZAI>;
    try {
      zai = await ZAI.create();
    } catch {
      return NextResponse.json(
        { error: "Failed to initialize AI service. Please try again." },
        { status: 500 }
      );
    }

    // Build the full messages array with system prompt
    const fullMessages = [
      { role: "system" as const, content: systemPrompt },
      ...(messages || []).map((msg: { role: string; content: string }) => ({
        role: msg.role === "assistant" ? ("assistant" as const) : ("user" as const),
        content: msg.content,
      })),
    ];

    const lastMessage = messages?.[messages.length - 1]?.content;
    if (!lastMessage) {
      return NextResponse.json(
        { error: "No message provided" },
        { status: 400 }
      );
    }

    const response = await zai.chat.completions.create({
      messages: fullMessages,
      stream: true,
    });

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          // Handle both streaming and non-streaming responses
          if (response && typeof response === "object") {
            // Check if it's a readable stream (Web API)
            if ("getReader" in response) {
              const reader = (response as ReadableStream<Uint8Array>).getReader();
              const decoder = new TextDecoder();

              while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                // Parse SSE format from the upstream
                const lines = chunk.split("\n");
                for (const line of lines) {
                  if (line.startsWith("data: ")) {
                    const data = line.slice(6).trim();
                    if (data === "[DONE]") {
                      controller.enqueue(
                        encoder.encode(`data: [DONE]\n\n`)
                      );
                      continue;
                    }
                    try {
                      const parsed = JSON.parse(data);
                      const text =
                        parsed.choices?.[0]?.delta?.content ||
                        parsed.choices?.[0]?.message?.content ||
                        "";
                      if (text) {
                        controller.enqueue(
                          encoder.encode(`data: ${JSON.stringify({ text })}\n\n`)
                        );
                      }
                    } catch {
                      // Try to pass raw text if it's not JSON
                      if (data && data !== "[DONE]") {
                        controller.enqueue(
                          encoder.encode(`data: ${JSON.stringify({ text: data })}\n\n`)
                        );
                      }
                    }
                  }
                }
              }
            } else if (typeof response === "string") {
              // Direct string response
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({ text: response })}\n\n`
                )
              );
            } else if (Array.isArray(response)) {
              // Array of chunks
              for (const chunk of response) {
                const text =
                  typeof chunk === "string"
                    ? chunk
                    : chunk.choices?.[0]?.delta?.content ||
                      chunk.choices?.[0]?.message?.content ||
                      "";
                if (text) {
                  controller.enqueue(
                    encoder.encode(`data: ${JSON.stringify({ text })}\n\n`)
                  );
                }
              }
            } else {
              // Single object response
              const text =
                response.choices?.[0]?.message?.content ||
                response.content ||
                JSON.stringify(response);
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({ text })}\n\n`
                )
              );
            }
          }
          controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
          controller.close();
        } catch (error) {
          console.error("Streaming error:", error);
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ error: "Stream interrupted" })}\n\n`
            )
          );
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error: unknown) {
    console.error("Chat API error:", error);
    const message =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
