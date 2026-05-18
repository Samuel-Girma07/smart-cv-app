"use client";

import { motion } from "framer-motion";
import { Check, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { DetailOptionGroup, DetailOptionChoice } from "@/lib/cv-store";

interface DetailCardsProps {
  optionGroups: DetailOptionGroup[];
  selectedOptions: Record<string, string>;
  onSelect: (groupId: string, choiceId: string) => void;
  disabled?: boolean;
}

const sectionColors: Record<string, { bg: string; border: string; text: string; badge: string }> = {
  summary: { bg: "bg-emerald-500/5", border: "border-emerald-500/30", text: "text-emerald-600 dark:text-emerald-400", badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  skills: { bg: "bg-violet-500/5", border: "border-violet-500/30", text: "text-violet-600 dark:text-violet-400", badge: "bg-violet-500/10 text-violet-700 dark:text-violet-300" },
  experience: { bg: "bg-amber-500/5", border: "border-amber-500/30", text: "text-amber-600 dark:text-amber-400", badge: "bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  education: { bg: "bg-cyan-500/5", border: "border-cyan-500/30", text: "text-cyan-600 dark:text-cyan-400", badge: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300" },
  certifications: { bg: "bg-rose-500/5", border: "border-rose-500/30", text: "text-rose-600 dark:text-rose-400", badge: "bg-rose-500/10 text-rose-700 dark:text-rose-300" },
  layout: { bg: "bg-blue-500/5", border: "border-blue-500/30", text: "text-blue-600 dark:text-blue-400", badge: "bg-blue-500/10 text-blue-700 dark:text-blue-300" },
  tone: { bg: "bg-orange-500/5", border: "border-orange-500/30", text: "text-orange-600 dark:text-orange-400", badge: "bg-orange-500/10 text-orange-700 dark:text-orange-300" },
  general: { bg: "bg-slate-500/5", border: "border-slate-500/30", text: "text-slate-600 dark:text-slate-400", badge: "bg-slate-500/10 text-slate-700 dark:text-slate-300" },
};

function getColors(section: string) {
  return sectionColors[section] || sectionColors.general;
}

export function DetailCards({ optionGroups, selectedOptions, onSelect, disabled }: DetailCardsProps) {
  if (!optionGroups || optionGroups.length === 0) return null;

  return (
    <div className="space-y-4 mt-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
        <span className="font-medium">Choose an option to refine your CV</span>
      </div>

      {optionGroups.map((group, groupIdx) => {
        const colors = getColors(group.section);
        const selectedChoiceId = selectedOptions[group.id];

        return (
          <motion.div
            key={group.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: groupIdx * 0.1 }}
          >
            <div className="mb-2">
              <Badge variant="secondary" className={`text-[10px] px-2 py-0.5 ${colors.badge} border-0`}>
                {group.section}
              </Badge>
              <p className="text-sm font-medium text-foreground mt-1">{group.label}</p>
            </div>

            <div className="grid gap-2">
              {group.choices.map((choice) => {
                const isSelected = selectedChoiceId === choice.id;
                return (
                  <ChoiceCard
                    key={choice.id}
                    choice={choice}
                    colors={colors}
                    isSelected={isSelected}
                    disabled={disabled}
                    onSelect={() => onSelect(group.id, choice.id)}
                  />
                );
              })}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

function ChoiceCard({
  choice,
  colors,
  isSelected,
  disabled,
  onSelect,
}: {
  choice: DetailOptionChoice;
  colors: { bg: string; border: string; text: string };
  isSelected: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <motion.button
      onClick={onSelect}
      disabled={disabled}
      className={`w-full text-left transition-all duration-200 ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
      }`}
      whileHover={!disabled ? { scale: 1.01 } : undefined}
      whileTap={!disabled ? { scale: 0.99 } : undefined}
    >
      <Card
        className={`transition-all duration-200 overflow-hidden ${
          isSelected
            ? `${colors.border} ${colors.bg} ring-1 ring-current/20 shadow-sm`
            : "border-border hover:border-foreground/20 hover:shadow-sm"
        }`}
      >
        <CardContent className="p-3">
          <div className="flex items-start gap-2.5">
            <div
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                isSelected
                  ? `${colors.text} border-current`
                  : "border-muted-foreground/30"
              }`}
            >
              {isSelected && <Check className="w-3 h-3" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className={`text-sm font-semibold ${isSelected ? colors.text : "text-foreground"}`}>
                  {choice.title}
                </p>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {choice.description}
              </p>
              {choice.preview && (
                <p className="text-[11px] text-muted-foreground/70 mt-1.5 italic line-clamp-2 leading-relaxed">
                  &ldquo;{choice.preview}&rdquo;
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.button>
  );
}
