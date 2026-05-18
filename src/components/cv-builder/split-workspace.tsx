"use client";

import { ChatInterface } from "./chat-interface";
import { PDFPreview } from "./pdf-preview";
import { ArrowLeft, Download, Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useCVBuilderStore, type CVTemplate, type CVTheme, THEME_COLORS, TEMPLATE_INFO } from "@/lib/cv-store";
import { TemplatePicker, ThemePicker } from "./template-theme-picker";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";

export function SplitWorkspace() {
  const { setStage, currentCVData, selectedTemplate, setSelectedTemplate, selectedTheme, setSelectedTheme } = useCVBuilderStore();

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Top Bar */}
      <div className="flex items-center gap-3 px-4 py-2.5 border-b border-border shrink-0">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setStage("actions")}
          className="text-muted-foreground hover:text-foreground h-8"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
        <div className="h-4 w-px bg-border" />
        <span className="text-sm font-medium text-foreground">
          CV Workspace
        </span>

        {/* Template/Theme Quick Switcher */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs text-muted-foreground hover:text-foreground ml-1"
            >
              <Palette className="w-3.5 h-3.5 mr-1.5" />
              {TEMPLATE_INFO[selectedTemplate].name} · {THEME_COLORS[selectedTheme].name}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-4" align="start">
            <div className="space-y-4">
              <TemplatePicker selectedTemplate={selectedTemplate} onSelect={setSelectedTemplate} />
              <ThemePicker selectedTheme={selectedTheme} onSelect={setSelectedTheme} />
            </div>
          </PopoverContent>
        </Popover>

        {currentCVData && (
          <>
            <div className="h-4 w-px bg-border ml-auto" />
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
              <Download className="w-3 h-3" />
              <span>Ready to download</span>
            </div>
          </>
        )}
      </div>

      {/* Split Panels */}
      <div className="flex-1 overflow-hidden">
        <ResizablePanelGroup direction="horizontal" className="h-full">
          <ResizablePanel defaultSize={45} minSize={30}>
            <ChatInterface />
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={55} minSize={35}>
            <PDFPreview />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}
