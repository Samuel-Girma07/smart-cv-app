import { create } from "zustand";

export type AppStage = "dashboard" | "actions" | "workspace";

export type ActionType =
  | "rewrite"
  | "target-job"
  | "edit-sections"
  | "format-only";

export type CVTemplate = "classic" | "modern" | "executive" | "creative";

export type CVTheme =
  | "emerald"
  | "navy"
  | "burgundy"
  | "slate"
  | "coral"
  | "violet";

export type CVSource = "upload" | "scratch";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  detailOptions?: DetailOptionGroup[];
}

export interface DetailOptionChoice {
  id: string;
  title: string;
  description: string;
  preview: string;
}

export interface DetailOptionGroup {
  id: string;
  section: string;
  label: string;
  choices: DetailOptionChoice[];
}

export interface CVData {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  website: string;
  summary: string;
  experience: Array<{
    title: string;
    company: string;
    dateRange: string;
    bullets: string[];
  }>;
  education: Array<{
    degree: string;
    school: string;
    dateRange: string;
    details?: string;
  }>;
  skills: string[];
  certifications: Array<{
    name: string;
    issuer?: string;
    date?: string;
  }>;
}

interface CVBuilderState {
  stage: AppStage;
  actionType: ActionType | null;
  cvText: string;
  referenceCvText: string;
  chatMessages: ChatMessage[];
  isStreaming: boolean;
  currentCVData: CVData | null;
  pdfBlobUrl: string | null;
  jobDescription: string;
  editInstruction: string;
  selectedOptions: Record<string, string>;
  iterationCount: number;
  selectedTemplate: CVTemplate;
  selectedTheme: CVTheme;
  cvSource: CVSource;
  extractedCVData: CVData | null;
  isExtractingCVData: boolean;

  setStage: (stage: AppStage) => void;
  setActionType: (type: ActionType) => void;
  setCvText: (text: string) => void;
  setReferenceCvText: (text: string) => void;
  addChatMessage: (message: ChatMessage) => void;
  updateLastAssistantMessage: (content: string, detailOptions?: DetailOptionGroup[]) => void;
  setIsStreaming: (streaming: boolean) => void;
  setCurrentCVData: (data: CVData | null) => void;
  setPdfBlobUrl: (url: string | null) => void;
  setJobDescription: (desc: string) => void;
  setEditInstruction: (instruction: string) => void;
  setSelectedOptions: (options: Record<string, string>) => void;
  addSelectedOption: (groupId: string, choiceId: string) => void;
  incrementIteration: () => void;
  setSelectedTemplate: (template: CVTemplate) => void;
  setSelectedTheme: (theme: CVTheme) => void;
  setCvSource: (source: CVSource) => void;
  setExtractedCVData: (data: CVData | null) => void;
  setIsExtractingCVData: (extracting: boolean) => void;
  resetWorkspace: () => void;
  reset: () => void;
}

const initialWorkspaceState = {
  chatMessages: [] as ChatMessage[],
  isStreaming: false,
  currentCVData: null as CVData | null,
  pdfBlobUrl: null as string | null,
  selectedOptions: {} as Record<string, string>,
  iterationCount: 0,
};

// State that persists across workspace resets (template, theme, source, extracted data)
const persistentState = {
  selectedTemplate: "classic" as CVTemplate,
  selectedTheme: "emerald" as CVTheme,
  cvSource: "scratch" as CVSource,
  extractedCVData: null as CVData | null,
  isExtractingCVData: false,
};

const initialState = {
  stage: "dashboard" as AppStage,
  actionType: null as ActionType | null,
  cvText: "",
  referenceCvText: "",
  jobDescription: "",
  editInstruction: "",
  ...persistentState,
  ...initialWorkspaceState,
};

export const useCVBuilderStore = create<CVBuilderState>((set) => ({
  ...initialState,

  setStage: (stage) => set({ stage }),
  setActionType: (type) => set({ actionType: type }),
  setCvText: (text) => set({ cvText: text }),
  setReferenceCvText: (text) => set({ referenceCvText: text }),
  addChatMessage: (message) =>
    set((state) => ({ chatMessages: [...state.chatMessages, message] })),
  updateLastAssistantMessage: (content, detailOptions) =>
    set((state) => {
      const messages = [...state.chatMessages];
      const lastIdx = messages.length - 1;
      if (lastIdx >= 0 && messages[lastIdx].role === "assistant") {
        messages[lastIdx] = {
          ...messages[lastIdx],
          content,
          ...(detailOptions !== undefined ? { detailOptions } : {}),
        };
      }
      return { chatMessages: messages };
    }),
  setIsStreaming: (streaming) => set({ isStreaming: streaming }),
  setCurrentCVData: (data) => set({ currentCVData: data }),
  setPdfBlobUrl: (url) => set((state) => {
    // BUG-01 fix: Revoke previous blob URL to prevent memory leak
    if (state.pdfBlobUrl && state.pdfBlobUrl !== url) {
      try { URL.revokeObjectURL(state.pdfBlobUrl); } catch { /* ignore */ }
    }
    return { pdfBlobUrl: url };
  }),
  setJobDescription: (desc) => set({ jobDescription: desc }),
  setEditInstruction: (instruction) => set({ editInstruction: instruction }),
  setSelectedOptions: (options) => set({ selectedOptions: options }),
  addSelectedOption: (groupId, choiceId) =>
    set((state) => ({
      selectedOptions: { ...state.selectedOptions, [groupId]: choiceId },
    })),
  incrementIteration: () =>
    set((state) => ({ iterationCount: state.iterationCount + 1 })),
  setSelectedTemplate: (template) => set({ selectedTemplate: template }),
  setSelectedTheme: (theme) => set({ selectedTheme: theme }),
  setCvSource: (source) => set({ cvSource: source }),
  setExtractedCVData: (data) => set({ extractedCVData: data }),
  setIsExtractingCVData: (extracting) => set({ isExtractingCVData: extracting }),
  resetWorkspace: () => set(initialWorkspaceState),
  reset: () => set(initialState),
}));

// Theme color definitions for use in components and PDF generator
export const THEME_COLORS: Record<CVTheme, {
  name: string;
  primary: [number, number, number];
  primaryDark: [number, number, number];
  primaryLight: [number, number, number];
  accent: [number, number, number];
  sidebar: [number, number, number];
  sidebarMuted: [number, number, number];
  uiClass: string; // Tailwind class for UI preview
  uiBg: string; // Tailwind bg class
  uiBorder: string; // Tailwind border class
  uiText: string; // Tailwind text class
}> = {
  emerald: {
    name: "Emerald",
    primary: [16, 185, 129],
    primaryDark: [5, 150, 105],
    primaryLight: [52, 211, 153],
    accent: [16, 185, 129],
    sidebar: [30, 41, 59],
    sidebarMuted: [148, 163, 184],
    uiClass: "bg-emerald-500",
    uiBg: "bg-emerald-500/10",
    uiBorder: "border-emerald-500/40",
    uiText: "text-emerald-600 dark:text-emerald-400",
  },
  navy: {
    name: "Navy",
    primary: [59, 130, 246],
    primaryDark: [37, 99, 235],
    primaryLight: [96, 165, 250],
    accent: [59, 130, 246],
    sidebar: [15, 23, 42],
    sidebarMuted: [148, 163, 184],
    uiClass: "bg-blue-600",
    uiBg: "bg-blue-500/10",
    uiBorder: "border-blue-500/40",
    uiText: "text-blue-600 dark:text-blue-400",
  },
  burgundy: {
    name: "Burgundy",
    primary: [159, 18, 57],
    primaryDark: [136, 19, 55],
    primaryLight: [190, 18, 60],
    accent: [159, 18, 57],
    sidebar: [45, 20, 20],
    sidebarMuted: [180, 160, 160],
    uiClass: "bg-rose-800",
    uiBg: "bg-rose-800/10",
    uiBorder: "border-rose-800/40",
    uiText: "text-rose-700 dark:text-rose-400",
  },
  slate: {
    name: "Slate",
    primary: [71, 85, 105],
    primaryDark: [51, 65, 85],
    primaryLight: [100, 116, 139],
    accent: [71, 85, 105],
    sidebar: [15, 23, 42],
    sidebarMuted: [148, 163, 184],
    uiClass: "bg-slate-600",
    uiBg: "bg-slate-500/10",
    uiBorder: "border-slate-500/40",
    uiText: "text-slate-600 dark:text-slate-400",
  },
  coral: {
    name: "Coral",
    primary: [249, 115, 22],
    primaryDark: [234, 88, 12],
    primaryLight: [251, 146, 60],
    accent: [249, 115, 22],
    sidebar: [41, 30, 20],
    sidebarMuted: [180, 160, 150],
    uiClass: "bg-orange-500",
    uiBg: "bg-orange-500/10",
    uiBorder: "border-orange-500/40",
    uiText: "text-orange-600 dark:text-orange-400",
  },
  violet: {
    name: "Violet",
    primary: [139, 92, 246],
    primaryDark: [124, 58, 237],
    primaryLight: [167, 139, 250],
    accent: [139, 92, 246],
    sidebar: [30, 20, 50],
    sidebarMuted: [170, 160, 190],
    uiClass: "bg-violet-500",
    uiBg: "bg-violet-500/10",
    uiBorder: "border-violet-500/40",
    uiText: "text-violet-600 dark:text-violet-400",
  },
};

export const TEMPLATE_INFO: Record<CVTemplate, {
  name: string;
  description: string;
  preview: string;
}> = {
  classic: {
    name: "Classic Professional",
    description: "Two-column layout with sidebar for contact & skills, main area for experience",
    preview: "Traditional sidebar design, ideal for corporate roles",
  },
  modern: {
    name: "Modern Clean",
    description: "Full-width single column with bold header and clean sections",
    preview: "Minimalist single-column, great for tech & startups",
  },
  executive: {
    name: "Executive",
    description: "Top banner with name, balanced two-column layout below",
    preview: "Premium look for senior & leadership positions",
  },
  creative: {
    name: "Creative Bold",
    description: "Accent bars, visual sections, and bold typography",
    preview: "Stand-out design for creative & design roles",
  },
};
