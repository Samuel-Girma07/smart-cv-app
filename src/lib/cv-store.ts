import { create } from "zustand";

export type AppStage = "dashboard" | "actions" | "workspace";

export type ActionType =
  | "rewrite"
  | "target-job"
  | "edit-sections"
  | "format-only";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface CVBuilderState {
  stage: AppStage;
  actionType: ActionType | null;
  cvText: string;
  referenceCvText: string;
  chatMessages: ChatMessage[];
  isStreaming: boolean;
  currentTypstCode: string;
  pdfBlobUrl: string | null;
  jobDescription: string;
  editInstruction: string;

  setStage: (stage: AppStage) => void;
  setActionType: (type: ActionType) => void;
  setCvText: (text: string) => void;
  setReferenceCvText: (text: string) => void;
  addChatMessage: (message: ChatMessage) => void;
  updateLastAssistantMessage: (content: string) => void;
  setIsStreaming: (streaming: boolean) => void;
  setCurrentTypstCode: (code: string) => void;
  setPdfBlobUrl: (url: string | null) => void;
  setJobDescription: (desc: string) => void;
  setEditInstruction: (instruction: string) => void;
  reset: () => void;
}

const initialState = {
  stage: "dashboard" as AppStage,
  actionType: null as ActionType | null,
  cvText: "",
  referenceCvText: "",
  chatMessages: [],
  isStreaming: false,
  currentTypstCode: "",
  pdfBlobUrl: null,
  jobDescription: "",
  editInstruction: "",
};

export const useCVBuilderStore = create<CVBuilderState>((set) => ({
  ...initialState,

  setStage: (stage) => set({ stage }),
  setActionType: (type) => set({ actionType: type }),
  setCvText: (text) => set({ cvText: text }),
  setReferenceCvText: (text) => set({ referenceCvText: text }),
  addChatMessage: (message) =>
    set((state) => ({ chatMessages: [...state.chatMessages, message] })),
  updateLastAssistantMessage: (content) =>
    set((state) => {
      const messages = [...state.chatMessages];
      const lastIdx = messages.length - 1;
      if (lastIdx >= 0 && messages[lastIdx].role === "assistant") {
        messages[lastIdx] = { ...messages[lastIdx], content };
      }
      return { chatMessages: messages };
    }),
  setIsStreaming: (streaming) => set({ isStreaming: streaming }),
  setCurrentTypstCode: (code) => set({ currentTypstCode: code }),
  setPdfBlobUrl: (url) => set({ pdfBlobUrl: url }),
  setJobDescription: (desc) => set({ jobDescription: desc }),
  setEditInstruction: (instruction) => set({ editInstruction: instruction }),
  reset: () => set(initialState),
}));
