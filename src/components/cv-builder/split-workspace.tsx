"use client";

import { ChatInterface } from "./chat-interface";
import { PDFPreview } from "./pdf-preview";
import { ArrowLeft, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCVBuilderStore } from "@/lib/cv-store";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";

export function SplitWorkspace() {
  const { setStage, currentCVData } = useCVBuilderStore();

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
