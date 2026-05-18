"use client";

import { useRef, useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Send,
  Loader2,
  Bot,
  User,
  RotateCcw,
  Copy,
  Check,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useCVBuilderStore, type ChatMessage, type DetailOptionGroup } from "@/lib/cv-store";
import {
  buildSystemPrompt,
  getInitialMessage,
  extractCVDataFromResponse,
  extractDetailOptionsFromResponse,
} from "@/lib/gemini-prompts";
import { DetailCards } from "./detail-cards";

// Maximum chat history sent to AI to avoid slowdown on regeneration
const MAX_HISTORY_MESSAGES = 20;

// Monotonic counter for unique message IDs (BUG-04 fix)
let messageIdCounter = 0;
function nextId(): string {
  return `msg-${Date.now()}-${++messageIdCounter}`;
}

function MessageContent({
  content,
  detailOptions,
  selectedOptions,
  onOptionSelect,
  isStreaming,
  isLatestAssistant,
}: {
  content: string;
  detailOptions?: DetailOptionGroup[];
  selectedOptions: Record<string, string>;
  onOptionSelect: (groupId: string, choiceId: string) => void;
  isStreaming: boolean;
  isLatestAssistant: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const displayContent = content
    .replace(/```options\s*\n[\s\S]*?```/g, "")
    .replace(/```options\s*\n[\s\S]*$/g, "")
    .replace(/```options\s*$/g, "")
    .trim();

  const parts = displayContent.split(/(```\w*\n[\s\S]*?```)/g);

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
            if (lang === "options") return null;

            if (lang === "json") {
              return (
                <div key={i} className="relative group my-2">
                  <div className="flex items-center justify-between px-3 py-1.5 bg-black/5 dark:bg-white/5 rounded-t-lg border-b border-border">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wide">
                      CV Data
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
                  <pre className="text-xs font-mono bg-black/5 dark:bg-white/5 rounded-b-lg p-3 overflow-x-auto max-h-32">
                    <code>{code.length > 500 ? code.slice(0, 500) + "\n..." : code}</code>
                  </pre>
                </div>
              );
            }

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
        if (!part.trim()) return null;
        return (
          <span key={i} className="whitespace-pre-wrap break-words">
            {part}
          </span>
        );
      })}

      {isLatestAssistant && detailOptions && detailOptions.length > 0 && (
        <DetailCards
          optionGroups={detailOptions}
          selectedOptions={selectedOptions}
          onSelect={onOptionSelect}
          disabled={isStreaming}
        />
      )}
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
    setCurrentCVData,
    selectedOptions,
    addSelectedOption,
    incrementIteration,
    iterationCount,
    pdfBlobUrl,
    selectedTemplate,
    selectedTheme,
  } = useCVBuilderStore();

  const [inputValue, setInputValue] = useState("");
  const [hasInitialized, setHasInitialized] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const sendMessageRef = useRef<((content: string, isAutoInit?: boolean, isOptionSelection?: boolean) => Promise<void>) | null>(null);
  // Track last options extraction time to throttle during streaming (BUG-05 fix)
  const lastOptionsExtractionRef = useRef(0);

  const latestAssistantId = useMemo(() => {
    const assistantMsgs = chatMessages.filter(m => m.role === "assistant");
    return assistantMsgs.length > 0 ? assistantMsgs[assistantMsgs.length - 1].id : null;
  }, [chatMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const sendMessage = async (
    messageContent?: string,
    isAutoInit = false,
    isOptionSelection = false
  ) => {
    const content = messageContent || inputValue.trim();
    if (!content) return;

    const currentStreaming = useCVBuilderStore.getState().isStreaming;
    if (currentStreaming) return;

    const userMessage: ChatMessage = {
      id: nextId(), // BUG-04 fix: unique IDs
      role: "user",
      content,
      timestamp: new Date(),
    };

    addChatMessage(userMessage);
    if (!isAutoInit && !isOptionSelection) setInputValue("");
    setIsStreaming(true);

    const assistantMessage: ChatMessage = {
      id: nextId(),
      role: "assistant",
      content: "",
      timestamp: new Date(),
    };
    addChatMessage(assistantMessage);

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      const state = useCVBuilderStore.getState();
      const systemPrompt = buildSystemPrompt(
        state.actionType || "rewrite",
        state.cvText,
        state.referenceCvText,
        state.jobDescription,
        state.editInstruction,
        state.selectedTemplate,
        state.selectedTheme
      );

      // Trim message history to avoid slowdown on regeneration
      const allMessages = state.chatMessages
        .filter((msg) => msg.content !== "")
        .map((msg) => ({
          role: msg.role,
          content: msg.content,
        }));

      // Keep only last N messages to avoid context getting too large
      const previousMessages = allMessages.slice(-MAX_HISTORY_MESSAGES);

      // Make sure the current user message is included
      const lastMsg = previousMessages[previousMessages.length - 1];
      if (!lastMsg || lastMsg.content !== content) {
        previousMessages.push({ role: "user", content });
      }

      // BUG-12 fix: Convert system context to user message to avoid model compatibility issues
      if (Object.keys(state.selectedOptions).length > 0 && isOptionSelection) {
        const optionsSummary = Object.entries(state.selectedOptions)
          .map(([groupId, choiceId]) => `  - ${groupId}: ${choiceId}`)
          .join("\n");
        // Append to the last user message instead of injecting a system message
        const lastIdx = previousMessages.length - 1;
        if (lastIdx >= 0 && previousMessages[lastIdx].role === "user") {
          previousMessages[lastIdx].content += `\n\n[CONTEXT] My selected options:\n${optionsSummary}\nPlease incorporate ALL selected choices into the regenerated CV.`;
        } else {
          previousMessages.push({
            role: "user",
            content: `[CONTEXT] My selected options:\n${optionsSummary}\nPlease incorporate ALL selected choices into the regenerated CV.`,
          });
        }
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
        const reader = response.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        let fullContent = "";
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith(":")) continue;

            if (trimmed.startsWith("data:")) {
              const dataStr = trimmed.slice(5).trim();
              if (dataStr === "[DONE]") continue;

              try {
                const data = JSON.parse(dataStr);
                const delta = data.choices?.[0]?.delta?.content;
                if (delta) {
                  fullContent += delta;

                  // BUG-05 fix: Throttle options extraction to max once per 500ms
                  const now = Date.now();
                  const shouldExtract = now - lastOptionsExtractionRef.current > 500;
                  // Also extract if options block closing fence is detected
                  const hasClosingFence = fullContent.includes("```options") && fullContent.lastIndexOf("```") > fullContent.indexOf("```options") + 10;

                  if (shouldExtract || hasClosingFence) {
                    lastOptionsExtractionRef.current = now;
                    const currentOptions = extractDetailOptionsFromResponse(fullContent);
                    updateLastAssistantMessage(fullContent, currentOptions || undefined);
                  } else {
                    // Just update text content without extracting options
                    updateLastAssistantMessage(fullContent);
                  }
                }
              } catch {
                // Non-JSON line, partial data - skip
              }
            }
          }
        }

        // Process remaining buffer
        if (buffer.trim()) {
          const remainingLines = buffer.split("\n");
          for (const line of remainingLines) {
            const trimmed = line.trim();
            if (trimmed.startsWith("data:")) {
              const dataStr = trimmed.slice(5).trim();
              if (dataStr === "[DONE]") continue;
              try {
                const data = JSON.parse(dataStr);
                const delta = data.choices?.[0]?.delta?.content;
                if (delta) {
                  fullContent += delta;
                }
              } catch {
                // skip
              }
            }
          }
        }

        // Final extraction
        const finalOptions = extractDetailOptionsFromResponse(fullContent);
        updateLastAssistantMessage(fullContent, finalOptions || undefined);

        if (!fullContent) {
          updateLastAssistantMessage("No response received from AI. Please try again.");
        }
      } else {
        const result = await response.json();
        const fullContent = result.text || result.choices?.[0]?.message?.content || result.error || "No response received";
        const finalOptions = extractDetailOptionsFromResponse(fullContent);
        updateLastAssistantMessage(fullContent, finalOptions || undefined);
      }

      // Extract CV data from the AI response and update preview
      const finalMessages = useCVBuilderStore.getState().chatMessages;
      const lastAssistant = [...finalMessages].reverse().find((m) => m.role === "assistant");
      if (lastAssistant?.content) {
        const cvData = extractCVDataFromResponse(lastAssistant.content);
        if (cvData) {
          setCurrentCVData(cvData);
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        // BUG-06 fix: Ensure isStreaming is reset after abort
        setIsStreaming(false);
        return;
      }
      console.error("Chat error:", error);
      updateLastAssistantMessage(
        "I encountered an error. Please try again or click the regenerate button."
      );
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  // BUG-21 fix: Assign ref inside useEffect
  useEffect(() => {
    sendMessageRef.current = sendMessage;
  });

  useEffect(() => {
    if (hasInitialized || !actionType) return;
    setHasInitialized(true);
    const state = useCVBuilderStore.getState();
    const initialMsg = getInitialMessage(actionType, !!state.cvText);
    sendMessage(initialMsg, true);
  }, [actionType, hasInitialized]);

  const handleOptionSelect = (groupId: string, choiceId: string) => {
    const state = useCVBuilderStore.getState();
    const lastAssistant = [...state.chatMessages].reverse().find((m) => m.role === "assistant");
    const choiceGroup = lastAssistant?.detailOptions?.find((g) => g.id === groupId);
    const choice = choiceGroup?.choices.find((c) => c.id === choiceId);

    addSelectedOption(groupId, choiceId);
    incrementIteration();

    const selectionMessage = choice
      ? `[SELECTION] I chose "${choice.title}" for "${choiceGroup?.label}". ${choice.description}. Please regenerate my CV with this choice applied.`
      : `[SELECTION] Selected option for ${groupId}: ${choiceId}. Please regenerate my CV with this choice applied.`;

    sendMessageRef.current?.(selectionMessage, false, true);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleRegenerate = () => {
    if (isStreaming) return;
    incrementIteration();
    sendMessage("Please regenerate my CV with different variations for the options.", false, false);
  };

  const handleRestart = () => {
    if (isStreaming) {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      // BUG-06 fix: Explicitly stop streaming before reset
      setIsStreaming(false);
    }
    useCVBuilderStore.getState().reset();
  };

  const formatTime = (date: Date) => {
    const d = date instanceof Date ? date : new Date(date);
    return d.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Chat Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-background/80 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
            <Bot className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">CV Assistant</p>
            <p className="text-[11px] text-muted-foreground">
              {isStreaming ? "✍️ Typing..." : iterationCount > 0 ? `Refined ${iterationCount}x` : "● Online"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleRegenerate}
            disabled={isStreaming || !pdfBlobUrl}
            className="text-muted-foreground hover:text-foreground h-8 w-8"
            title="Regenerate with variations"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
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
              I&apos;ll help you create a professional, ATS-friendly CV. Choose from
              AI-generated options to refine your resume step by step.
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
                  <MessageContent
                    content={message.content}
                    detailOptions={message.detailOptions}
                    selectedOptions={selectedOptions}
                    onOptionSelect={handleOptionSelect}
                    isStreaming={isStreaming}
                    isLatestAssistant={message.id === latestAssistantId}
                  />
                ) : (
                  <div className="whitespace-pre-wrap break-words">
                    {message.content.startsWith("[SELECTION]")
                      ? message.content.replace(/^\[SELECTION\]\s*/, "✓ ")
                      : message.content}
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
              placeholder={
                isStreaming
                  ? "Waiting for response..."
                  : "Type your message or choose an option above..."
              }
              disabled={isStreaming}
              className="min-h-[42px] max-h-[120px] resize-none bg-muted/20 border-border/50 rounded-xl text-sm"
              rows={1}
            />
          </div>
          <Button
            onClick={() => sendMessage()}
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
