"use client";

import { useRef, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Send,
  Loader2,
  Bot,
  User,
  RotateCcw,
  Copy,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useCVBuilderStore, type ChatMessage } from "@/lib/cv-store";
import { buildSystemPrompt, getInitialMessage } from "@/lib/gemini-prompts";
import { extractTypstCode } from "@/lib/typst-utils";

function MessageContent({ content }: { content: string }) {
  const [copied, setCopied] = useState(false);

  // Split content into text and code blocks
  const parts = content.split(/(```\w*\n[\s\S]*?```)/g);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-1">
      {parts.map((part, i) => {
        if (part.startsWith("```")) {
          const match = part.match(/```(\w*)\n([\s\S]*?)```/);
          if (match) {
            const lang = match[1];
            const code = match[2].trim();
            return (
              <div key={i} className="relative group my-2">
                <div className="flex items-center justify-between px-3 py-1.5 bg-black/5 dark:bg-white/5 rounded-t-lg border-b border-border">
                  <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wide">
                    {lang || "code"}
                  </span>
                  <button
                    onClick={() => handleCopy(code)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                    title="Copy code"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <pre className="text-xs font-mono bg-black/5 dark:bg-white/5 rounded-b-lg p-3 overflow-x-auto max-h-64">
                  <code>{code}</code>
                </pre>
              </div>
            );
          }
        }
        // Regular text
        return (
          <span key={i} className="whitespace-pre-wrap break-words">
            {part}
          </span>
        );
      })}
    </div>
  );
}

export function ChatInterface() {
  const {
    chatMessages,
    addChatMessage,
    updateLastAssistantMessage,
    isStreaming,
    setIsStreaming,
    actionType,
    cvText,
    referenceCvText,
    jobDescription,
    editInstruction,
    setCurrentTypstCode,
  } = useCVBuilderStore();

  const [inputValue, setInputValue] = useState("");
  const [hasInitialized, setHasInitialized] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Send initial message when workspace loads
  useEffect(() => {
    if (hasInitialized || !actionType) return;
    setHasInitialized(true);

    const initialMsg = getInitialMessage(actionType);
    handleSendMessage(initialMsg, true);
  }, [actionType, hasInitialized]);

  const handleSendMessage = async (
    messageContent?: string,
    isAutoInit = false
  ) => {
    const content = messageContent || inputValue.trim();
    if (!content || isStreaming) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content,
      timestamp: new Date(),
    };

    addChatMessage(userMessage);
    if (!isAutoInit) setInputValue("");
    setIsStreaming(true);

    // Add placeholder for assistant response
    const assistantMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: "assistant",
      content: "",
      timestamp: new Date(),
    };
    addChatMessage(assistantMessage);

    // Cancel any existing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      const systemPrompt = buildSystemPrompt(
        actionType || "rewrite",
        cvText,
        referenceCvText,
        jobDescription,
        editInstruction
      );

      const previousMessages = useCVBuilderStore.getState().chatMessages
        .filter((msg) => msg.content !== "") // skip empty placeholder
        .map((msg) => ({
          role: msg.role,
          content: msg.content,
        }));

      // Add the current user message if not already in the list
      const lastMsg = previousMessages[previousMessages.length - 1];
      if (!lastMsg || lastMsg.content !== content) {
        previousMessages.push({ role: "user", content });
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: previousMessages,
          systemPrompt,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: `API error: ${response.status}` }));
        throw new Error(errorData.error || `API error: ${response.status}`);
      }

      const contentType = response.headers.get("content-type") || "";

      if (contentType.includes("text/event-stream") || contentType.includes("text/plain")) {
        // Handle streaming response
        const reader = response.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        let fullContent = "";
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          // Parse SSE lines
          const lines = buffer.split("\n");
          buffer = lines.pop() || ""; // Keep incomplete line in buffer

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith(":")) continue; // skip empty/comments

            if (trimmed.startsWith("data:")) {
              const dataStr = trimmed.slice(5).trim();
              if (dataStr === "[DONE]") continue;

              try {
                const data = JSON.parse(dataStr);
                const delta = data.choices?.[0]?.delta?.content;
                if (delta) {
                  fullContent += delta;
                  updateLastAssistantMessage(fullContent);
                }
              } catch {
                // Non-JSON line, might be partial - skip
              }
            }
          }
        }

        // If no content was streamed, check for the full response
        if (!fullContent) {
          updateLastAssistantMessage("No response received from AI. Please try again.");
        }
      } else {
        // Handle non-streaming JSON response
        const result = await response.json();
        const fullContent = result.text || result.choices?.[0]?.message?.content || result.error || "No response received";
        updateLastAssistantMessage(fullContent);
      }

      // Check for Typst code and update preview
      const finalContent = useCVBuilderStore.getState().chatMessages;
      const lastAssistant = [...finalContent].reverse().find((m) => m.role === "assistant");
      if (lastAssistant?.content) {
        const typstCode = extractTypstCode(lastAssistant.content);
        if (typstCode) {
          setCurrentTypstCode(typstCode);
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        // Request was cancelled, don't show error
        return;
      }
      console.error("Chat error:", error);
      updateLastAssistantMessage(
        "I'm sorry, I encountered an error connecting to the AI service. Please try again."
      );
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleRestart = () => {
    if (isStreaming) return;
    useCVBuilderStore.getState().reset();
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Chat Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-background/80 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
            <Bot className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">
              CV Assistant
            </p>
            <p className="text-[11px] text-muted-foreground">
              {isStreaming ? "✍️ Typing..." : "● Online"}
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleRestart}
          className="text-muted-foreground hover:text-foreground h-8 w-8"
          title="Start over"
        >
          <RotateCcw className="w-4 h-4" />
        </Button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {chatMessages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center mb-3">
              <Bot className="w-7 h-7 text-emerald-500" />
            </div>
            <p className="text-muted-foreground text-sm font-medium mb-1">
              AI-Powered CV Assistant
            </p>
            <p className="text-muted-foreground/70 text-xs max-w-xs">
              I&apos;ll help you create a professional, ATS-friendly CV. Just
              tell me about your experience and I&apos;ll handle the rest.
            </p>
          </div>
        )}

        {chatMessages.map((message) => (
          <motion.div
            key={message.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className={`flex gap-2.5 ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {message.role === "assistant" && (
              <div className="w-6 h-6 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0 mt-1">
                <Bot className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              </div>
            )}
            <div className="max-w-[85%] min-w-0">
              <div
                className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  message.role === "user"
                    ? "bg-emerald-600 text-white rounded-br-sm"
                    : "bg-muted/40 text-foreground rounded-bl-sm border border-border/50"
                }`}
              >
                {message.role === "assistant" &&
                message.content === "" &&
                isStreaming ? (
                  <div className="flex items-center gap-1.5 py-0.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:-0.3s]" />
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:-0.15s]" />
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" />
                  </div>
                ) : message.role === "assistant" ? (
                  <MessageContent content={message.content} />
                ) : (
                  <div className="whitespace-pre-wrap break-words">
                    {message.content}
                  </div>
                )}
              </div>
              <p
                className={`text-[10px] text-muted-foreground/50 mt-1 ${
                  message.role === "user" ? "text-right" : "text-left"
                }`}
              >
                {formatTime(message.timestamp)}
              </p>
            </div>
            {message.role === "user" && (
              <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center shrink-0 mt-1">
                <User className="w-3 h-3 text-muted-foreground" />
              </div>
            )}
          </motion.div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t border-border p-3 bg-background/80 backdrop-blur-sm">
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isStreaming ? "Waiting for response..." : "Type your message..."}
              disabled={isStreaming}
              className="min-h-[42px] max-h-[120px] resize-none bg-muted/20 border-border/50 rounded-xl text-sm"
              rows={1}
            />
          </div>
          <Button
            onClick={() => handleSendMessage()}
            disabled={isStreaming || !inputValue.trim()}
            size="icon"
            className="bg-emerald-600 hover:bg-emerald-700 text-white h-[42px] w-[42px] rounded-xl shrink-0 shadow-sm"
          >
            {isStreaming ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
