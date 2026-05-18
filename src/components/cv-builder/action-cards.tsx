"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Wand2,
  Target,
  PenLine,
  LayoutTemplate,
  ArrowLeft,
  Send,
  ArrowRight,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useCVBuilderStore, type ActionType, type CVData } from "@/lib/cv-store";
import { normalizeExtractedCVData } from "@/lib/cv-extract";
import { TemplatePicker, ThemePicker } from "./template-theme-picker";
import { InfoInputCards } from "./info-input-cards";

interface ActionCard {
  id: ActionType;
  title: string;
  subtitle: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  hoverBg: string;
  iconBg: string;
  borderHover: string;
}

const cards: ActionCard[] = [
  {
    id: "rewrite",
    title: "Rewrite Entire CV",
    subtitle: "Full AI Enhancement",
    description:
      "Comprehensively enhance and professionalize all content, restructure sections, and optimize for ATS compliance.",
    icon: <Wand2 className="w-6 h-6" />,
    color: "text-violet-600 dark:text-violet-400",
    hoverBg: "hover:bg-violet-500/5",
    iconBg: "bg-violet-500/10",
    borderHover: "hover:border-violet-500/50",
  },
  {
    id: "target-job",
    title: "Target Specific Job",
    subtitle: "Job-Tailored CV",
    description:
      "Paste a job description and let the AI tailor your entire CV to match the role requirements and keywords.",
    icon: <Target className="w-6 h-6" />,
    color: "text-amber-600 dark:text-amber-400",
    hoverBg: "hover:bg-amber-500/5",
    iconBg: "bg-amber-500/10",
    borderHover: "hover:border-amber-500/50",
  },
  {
    id: "edit-sections",
    title: "Edit Specific Sections",
    subtitle: "Surgical Edits",
    description:
      "Make targeted changes to specific parts of your CV — shorten summaries, add new roles, or refine bullet points.",
    icon: <PenLine className="w-6 h-6" />,
    color: "text-cyan-600 dark:text-cyan-400",
    hoverBg: "hover:bg-cyan-500/5",
    iconBg: "bg-cyan-500/10",
    borderHover: "hover:border-cyan-500/50",
  },
  {
    id: "format-only",
    title: "Just Format, Don't Rewrite",
    subtitle: "Format Only",
    description:
      "Extract your exact text without modification and apply it to a professional template as-is.",
    icon: <LayoutTemplate className="w-6 h-6" />,
    color: "text-rose-600 dark:text-rose-400",
    hoverBg: "hover:bg-rose-500/5",
    iconBg: "bg-rose-500/10",
    borderHover: "hover:border-rose-500/50",
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.1 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 30, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

type SetupStep = "action" | "customize" | "details";

export function ActionCards() {
  const {
    setActionType,
    setStage,
    jobDescription,
    setJobDescription,
    editInstruction,
    setEditInstruction,
    resetWorkspace,
    selectedTemplate,
    setSelectedTemplate,
    selectedTheme,
    setSelectedTheme,
    setCvText,
    currentCVData,
    cvSource,
    cvText,
    extractedCVData,
    setExtractedCVData,
    isExtractingCVData,
    setIsExtractingCVData,
  } = useCVBuilderStore();

  const [selectedCard, setSelectedCard] = useState<ActionType | null>(null);
  const [step, setStep] = useState<SetupStep>("action");
  const [showInput, setShowInput] = useState(false);
  const [extractionError, setExtractionError] = useState<string | null>(null);

  const handleCardSelect = (card: ActionCard) => {
    setSelectedCard(card.id);
    if (card.id === "target-job" || card.id === "edit-sections") {
      setShowInput(true);
    } else {
      setShowInput(false);
    }
  };

  const goToCustomize = () => {
    if (!selectedCard) return;
    setStep("customize");
  };

  const goToDetails = () => {
    setStep("details");
  };

  // Extract CV data when reaching details step with an uploaded CV
  const extractCVData = useCallback(async () => {
    // Only extract if user uploaded a CV and we haven't extracted yet
    if (cvSource !== "upload" || !cvText || extractedCVData) return;

    setIsExtractingCVData(true);
    setExtractionError(null);

    try {
      const response = await fetch("/api/extract-cv-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvText }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Extraction failed" }));
        throw new Error(errorData.error || "Extraction failed");
      }

      const result = await response.json();
      if (result.data) {
        const normalized = normalizeExtractedCVData(result.data);
        setExtractedCVData(normalized);
      } else {
        throw new Error("No data returned from extraction");
      }
    } catch (error) {
      console.error("CV extraction error:", error);
      setExtractionError("Could not auto-extract your CV data. Please fill in the details manually.");
      // Don't block the user - they can still fill in manually
    } finally {
      setIsExtractingCVData(false);
    }
  }, [cvSource, cvText, extractedCVData, setExtractedCVData, setIsExtractingCVData]);

  useEffect(() => {
    if (step === "details" && cvSource === "upload" && !extractedCVData && !isExtractingCVData) {
      extractCVData();
    }
  }, [step, cvSource, extractedCVData, isExtractingCVData, extractCVData]);

  const proceedToWorkspace = (actionType: ActionType) => {
    // Save template/theme/source before resetting workspace (read directly from store)
    const currentTemplate = useCVBuilderStore.getState().selectedTemplate;
    const currentTheme = useCVBuilderStore.getState().selectedTheme;
    const currentSource = useCVBuilderStore.getState().cvSource;
    const currentExtractedData = useCVBuilderStore.getState().extractedCVData;
    resetWorkspace();
    // Restore persistent state using store directly (not from hook, to avoid stale closures)
    useCVBuilderStore.getState().setSelectedTemplate(currentTemplate);
    useCVBuilderStore.getState().setSelectedTheme(currentTheme);
    useCVBuilderStore.getState().setCvSource(currentSource);
    useCVBuilderStore.getState().setExtractedCVData(currentExtractedData);
    setActionType(actionType);
    setStage("workspace");
  };

  const handleProceed = () => {
    if (selectedCard) {
      proceedToWorkspace(selectedCard);
    }
  };

  const handleInfoSubmit = (data: CVData) => {
    // Convert the user's input to text form for the AI
    const lines: string[] = [];
    if (data.name) lines.push(`Name: ${data.name}`);
    if (data.email) lines.push(`Email: ${data.email}`);
    if (data.phone) lines.push(`Phone: ${data.phone}`);
    if (data.location) lines.push(`Location: ${data.location}`);
    if (data.linkedin) lines.push(`LinkedIn: ${data.linkedin}`);
    if (data.website) lines.push(`Website: ${data.website}`);
    if (data.summary) lines.push(`\nProfessional Summary:\n${data.summary}`);
    if (data.experience.length > 0) {
      lines.push("\nExperience:");
      for (const exp of data.experience) {
        lines.push(`- ${exp.title} at ${exp.company} (${exp.dateRange})`);
        for (const b of exp.bullets) {
          lines.push(`  • ${b}`);
        }
      }
    }
    if (data.education.length > 0) {
      lines.push("\nEducation:");
      for (const edu of data.education) {
        lines.push(`- ${edu.degree} from ${edu.school} (${edu.dateRange})`);
        if (edu.details) lines.push(`  ${edu.details}`);
      }
    }
    if (data.skills.length > 0) {
      lines.push(`\nSkills: ${data.skills.join(", ")}`);
    }
    if (data.certifications.length > 0) {
      lines.push("\nCertifications:");
      for (const cert of data.certifications) {
        lines.push(`- ${cert.name}${cert.issuer ? ` (${cert.issuer})` : ""}${cert.date ? ` - ${cert.date}` : ""}`);
      }
    }

    setCvText(lines.join("\n"));
    if (selectedCard) {
      proceedToWorkspace(selectedCard);
    }
  };

  // Determine which data to pass to info-input-cards
  const infoCardsInitialData = cvSource === "upload" && extractedCVData
    ? extractedCVData
    : currentCVData;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-background">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex items-center gap-3 mb-6 self-start max-w-4xl w-full"
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            if (step === "action") {
              setStage("dashboard");
            } else if (step === "customize") {
              setStep("action");
            } else {
              setStep("customize");
            }
          }}
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>

        {/* Step indicator */}
        <div className="flex items-center gap-2 ml-4">
          {(["action", "customize", "details"] as SetupStep[]).map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  step === s
                    ? "bg-emerald-500 text-white"
                    : i < ["action", "customize", "details"].indexOf(step)
                    ? "bg-emerald-500/20 text-emerald-600"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {i < ["action", "customize", "details"].indexOf(step) ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  i + 1
                )}
              </div>
              <span className={`text-xs font-medium hidden sm:inline ${
                step === s ? "text-foreground" : "text-muted-foreground"
              }`}>
                {s === "action" ? "Choose Action" : s === "customize" ? "Customize" : "Your Details"}
              </span>
              {i < 2 && <div className="w-8 h-px bg-border" />}
            </div>
          ))}
        </div>
      </motion.div>

      <AnimatePresence mode="wait">
        {/* Step 1: Choose Action */}
        {step === "action" && (
          <motion.div
            key="action"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-4xl"
          >
            <div className="text-center mb-10">
              <h2 className="text-3xl font-bold tracking-tight text-foreground mb-3">
                How would you like to improve your CV?
              </h2>
              <p className="text-muted-foreground">
                Choose an action and our AI will guide you through the process.
              </p>
            </div>

            <div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid sm:grid-cols-2 gap-4 w-full max-w-4xl mb-8"
            >
              {cards.map((card) => (
                <motion.button
                  key={card.id}
                  variants={cardVariants}
                  onClick={() => handleCardSelect(card)}
                  className={`group relative text-left rounded-2xl border p-6 transition-all duration-300 ${card.hoverBg} ${card.borderHover} ${
                    selectedCard === card.id
                      ? `border-current ${card.hoverBg.replace("hover:", "")} ring-2 ring-current/20`
                      : "border-border"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-12 h-12 rounded-xl ${card.iconBg} flex items-center justify-center shrink-0 ${card.color} transition-transform duration-300 group-hover:scale-110`}
                    >
                      {card.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground text-base mb-0.5">
                        {card.title}
                      </h3>
                      <p className={`text-xs font-medium ${card.color} mb-2`}>
                        {card.subtitle}
                      </p>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {card.description}
                      </p>
                    </div>
                  </div>
                  {selectedCard === card.id && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className={`absolute top-3 right-3 w-6 h-6 rounded-full ${card.iconBg} ${card.color} flex items-center justify-center`}
                    >
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={3}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </motion.div>
                  )}
                </motion.button>
              ))}
            </div>

            {/* Conditional Input Areas */}
            {showInput && selectedCard === "target-job" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-4xl mb-6"
              >
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Paste the Job Description
                  </label>
                  <Textarea
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste the full job description here..."
                    className="min-h-[140px] bg-background border-border resize-none"
                  />
                </div>
              </motion.div>
            )}

            {showInput && selectedCard === "edit-sections" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-4xl mb-6"
              >
                <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-5">
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    What would you like to change?
                  </label>
                  <Input
                    value={editInstruction}
                    onChange={(e) => setEditInstruction(e.target.value)}
                    placeholder='e.g., "Make my summary shorter" or "Add my new role at Google"'
                    className="bg-background border-border"
                  />
                </div>
              </motion.div>
            )}

            {/* Next Button */}
            {selectedCard && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center"
              >
                <Button
                  size="lg"
                  onClick={goToCustomize}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-6 text-base rounded-xl shadow-lg shadow-emerald-500/20 transition-all duration-300"
                >
                  Next: Customize
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Step 2: Choose Template & Theme */}
        {step === "customize" && (
          <motion.div
            key="customize"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-3xl"
          >
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold tracking-tight text-foreground mb-2">
                Customize Your CV Look
              </h2>
              <p className="text-muted-foreground text-sm">
                Choose a template layout and color theme that fits your style.
              </p>
            </div>

            <div className="space-y-8">
              <TemplatePicker
                selectedTemplate={selectedTemplate}
                onSelect={setSelectedTemplate}
              />
              <ThemePicker
                selectedTheme={selectedTheme}
                onSelect={setSelectedTheme}
              />
            </div>

            <div className="text-center mt-8">
              <Button
                size="lg"
                onClick={goToDetails}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-6 text-base rounded-xl shadow-lg shadow-emerald-500/20 transition-all duration-300"
              >
                Next: Enter Your Details
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* Step 3: Enter Details */}
        {step === "details" && (
          <motion.div
            key="details"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-2xl"
          >
            {/* Extraction loading state */}
            {isExtractingCVData && (
              <div className="flex items-center gap-3 p-4 mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5">
                <Loader2 className="w-5 h-5 text-emerald-500 animate-spin" />
                <div>
                  <p className="text-sm font-medium text-foreground">Reading your CV...</p>
                  <p className="text-xs text-muted-foreground">Extracting your information from the uploaded CV so you don&apos;t have to re-enter it.</p>
                </div>
              </div>
            )}

            {/* Extraction error */}
            {extractionError && !isExtractingCVData && (
              <div className="flex items-center gap-3 p-4 mb-4 rounded-xl border border-amber-500/30 bg-amber-500/5">
                <span className="text-amber-500 text-sm">⚠️</span>
                <p className="text-xs text-amber-700 dark:text-amber-400">{extractionError}</p>
              </div>
            )}

            <InfoInputCards
              onSubmit={handleInfoSubmit}
              onCancel={() => setStep("customize")}
              initialData={infoCardsInitialData}
              isFromUpload={cvSource === "upload"}
              isExtracting={isExtractingCVData}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
