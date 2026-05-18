"use client";

import { motion } from "framer-motion";
import { Check, Palette, LayoutTemplate } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CVTemplate, CVTheme } from "@/lib/cv-store";
import { THEME_COLORS, TEMPLATE_INFO } from "@/lib/cv-store";

interface TemplatePickerProps {
  selectedTemplate: CVTemplate;
  onSelect: (template: CVTemplate) => void;
}

const templateIcons: Record<CVTemplate, string> = {
  classic: "▤",
  modern: "☰",
  executive: "▨",
  creative: "✦",
};

const templateDescriptions: Record<CVTemplate, { layout: string; bestFor: string }> = {
  classic: { layout: "Sidebar + Main", bestFor: "Corporate & Traditional" },
  modern: { layout: "Single Column", bestFor: "Tech & Startups" },
  executive: { layout: "Banner + 2-Column", bestFor: "Senior & Leadership" },
  creative: { layout: "Accent Bars + Bold", bestFor: "Design & Creative" },
};

export function TemplatePicker({ selectedTemplate, onSelect }: TemplatePickerProps) {
  const templates: CVTemplate[] = ["classic", "modern", "executive", "creative"];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
        <LayoutTemplate className="w-4 h-4 text-muted-foreground" />
        Choose a Template
      </div>

      <div className="grid grid-cols-2 gap-3">
        {templates.map((template) => {
          const info = TEMPLATE_INFO[template];
          const desc = templateDescriptions[template];
          const isSelected = selectedTemplate === template;

          return (
            <motion.button
              key={template}
              onClick={() => onSelect(template)}
              className={`relative text-left rounded-xl border-2 p-4 transition-all duration-200 ${
                isSelected
                  ? "border-emerald-500 bg-emerald-500/5 shadow-sm"
                  : "border-border hover:border-foreground/20 hover:shadow-sm"
              }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {isSelected && (
                <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                  <Check className="w-3 h-3" />
                </div>
              )}

              {/* Template preview icon */}
              <div className={`w-full h-16 rounded-lg mb-3 flex items-center justify-center text-2xl ${
                isSelected ? "bg-emerald-500/10" : "bg-muted/30"
              }`}>
                {templateIcons[template]}
              </div>

              <p className="text-sm font-semibold text-foreground">{info.name}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{desc.layout}</p>
              <Badge variant="secondary" className="text-[10px] mt-1.5 px-1.5 py-0">
                {desc.bestFor}
              </Badge>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

// ============ Theme Picker ============

interface ThemePickerProps {
  selectedTheme: CVTheme;
  onSelect: (theme: CVTheme) => void;
}

export function ThemePicker({ selectedTheme, onSelect }: ThemePickerProps) {
  const themes: CVTheme[] = ["emerald", "navy", "burgundy", "slate", "coral", "violet"];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
        <Palette className="w-4 h-4 text-muted-foreground" />
        Choose a Color Theme
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {themes.map((theme) => {
          const colors = THEME_COLORS[theme];
          const isSelected = selectedTheme === theme;

          return (
            <motion.button
              key={theme}
              onClick={() => onSelect(theme)}
              className={`relative text-left rounded-lg border-2 p-3 transition-all duration-200 ${
                isSelected
                  ? "border-current shadow-sm"
                  : "border-border hover:border-foreground/20"
              } ${isSelected ? colors.uiBorder : ""}`}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
            >
              {isSelected && (
                <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-white shadow flex items-center justify-center">
                  <Check className={`w-2.5 h-2.5 ${colors.uiText}`} />
                </div>
              )}

              <div className="flex items-center gap-2 mb-1.5">
                <div className={`w-5 h-5 rounded-full ${colors.uiClass}`} />
                <span className="text-xs font-medium text-foreground capitalize">{colors.name}</span>
              </div>

              <div className="flex gap-1">
                <div className={`h-1.5 flex-1 rounded-full ${colors.uiClass}`} />
                <div className="h-1.5 w-3 rounded-full bg-muted" />
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
