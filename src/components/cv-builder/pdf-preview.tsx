"use client";

import { useEffect, useState, useRef } from "react";
import { Download, FileText, Loader2, AlertCircle, Code, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCVBuilderStore } from "@/lib/cv-store";
import { generatePDFFromCVData, compileCVToPDFUrl } from "@/lib/cv-pdf-generator";

export function PDFPreview() {
  const { currentCVData, pdfBlobUrl, setPdfBlobUrl, iterationCount, selectedTemplate, selectedTheme } = useCVBuilderStore();
  const [isCompiling, setIsCompiling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [hasDownloaded, setHasDownloaded] = useState(false);
  const compileTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const lastCompiledHashRef = useRef<string>("");
  const isCompilingRef = useRef(false);

  // Single compile function - reads state from store to avoid stale closures
  const compilePDF = async () => {
    const state = useCVBuilderStore.getState();
    const cvData = state.currentCVData;
    const template = state.selectedTemplate;
    const theme = state.selectedTheme;
    const currentBlobUrl = state.pdfBlobUrl;

    if (!cvData) return;
    if (isCompilingRef.current) return; // Prevent double-compile

    const dataHash = JSON.stringify({ data: cvData, template, theme });
    if (dataHash === lastCompiledHashRef.current && currentBlobUrl) return;

    isCompilingRef.current = true;
    setIsCompiling(true);
    setError(null);

    try {
      const url = await compileCVToPDFUrl(cvData, template, theme);
      if (url) {
        // Revoke previous URL to prevent memory leak (BUG-01 fix)
        if (objectUrlRef.current && objectUrlRef.current !== url) {
          URL.revokeObjectURL(objectUrlRef.current);
        }
        objectUrlRef.current = url;
        lastCompiledHashRef.current = dataHash;
        setPdfBlobUrl(url);
      } else {
        setError("Failed to generate PDF. The CV data may be incomplete.");
      }
    } catch (err) {
      console.error("Compilation error:", err);
      setError("An error occurred during PDF generation. Please try regenerating your CV.");
    } finally {
      isCompilingRef.current = false;
      setIsCompiling(false);
    }
  };

  // Merged single effect for all compile triggers (BUG-15 fix)
  useEffect(() => {
    if (!currentCVData) return;

    if (compileTimeoutRef.current) {
      clearTimeout(compileTimeoutRef.current);
    }

    // Debounce: short delay for data changes, immediate for template/theme changes
    compileTimeoutRef.current = setTimeout(() => {
      compilePDF();
    }, 400);

    return () => {
      if (compileTimeoutRef.current) {
        clearTimeout(compileTimeoutRef.current);
      }
    };
  }, [currentCVData, selectedTemplate, selectedTheme]);

  // Cleanup on unmount (BUG-01 fix)
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const handleDownload = async () => {
    if (!currentCVData) return;

    try {
      const doc = await generatePDFFromCVData(currentCVData, selectedTemplate, selectedTheme);
      doc.save(`${currentCVData.name ? currentCVData.name.replace(/\s+/g, "-").toLowerCase() : "professional"}-cv.pdf`);
      setHasDownloaded(true);
      setTimeout(() => setHasDownloaded(false), 3000);
    } catch (err) {
      console.error("Download error:", err);
    }
  };

  const handleDownloadJSON = () => {
    if (!currentCVData) return;
    const blob = new Blob([JSON.stringify(currentCVData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cv-data.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium text-foreground">PDF Preview</span>
          {isCompiling && (
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
              <Loader2 className="w-3 h-3 animate-spin" />
              Updating...
            </div>
          )}
          {iterationCount > 0 && !isCompiling && (
            <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
              v{iterationCount + 1}
            </span>
          )}
          <span className="text-[10px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded capitalize">
            {selectedTemplate}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowCode(!showCode)}
            className="h-7 text-xs text-muted-foreground hover:text-foreground px-2"
          >
            <Code className="w-3 h-3 mr-1" />
            {showCode ? "Preview" : "Data"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDownloadJSON}
            disabled={!currentCVData}
            className="h-7 text-xs text-muted-foreground hover:text-foreground px-2"
          >
            JSON
          </Button>
          <Button
            size="sm"
            onClick={handleDownload}
            disabled={!currentCVData || isCompiling}
            className="bg-emerald-600 hover:bg-emerald-700 text-white h-7 text-xs shadow-sm px-3"
          >
            {hasDownloaded ? (
              <>
                <CheckCircle2 className="w-3 h-3 mr-1" />
                Saved!
              </>
            ) : (
              <>
                <Download className="w-3 h-3 mr-1" />
                PDF
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden bg-muted/20">
        {!currentCVData ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <div className="w-16 h-16 rounded-2xl bg-muted/30 flex items-center justify-center mb-4">
              <FileText className="w-8 h-8 text-muted-foreground/40" />
            </div>
            <p className="text-muted-foreground text-sm font-medium mb-1">
              No preview yet
            </p>
            <p className="text-muted-foreground/70 text-xs max-w-xs">
              Your CV will appear here as you interact with the AI. Choose
              options to refine it step by step.
            </p>
          </div>
        ) : showCode ? (
          <div className="h-full overflow-auto p-4">
            <pre className="text-xs font-mono text-foreground/80 whitespace-pre-wrap break-words bg-card border border-border rounded-xl p-4">
              {JSON.stringify(currentCVData, null, 2)}
            </pre>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <div className="w-16 h-16 rounded-2xl bg-destructive/10 flex items-center justify-center mb-4">
              <AlertCircle className="w-8 h-8 text-destructive" />
            </div>
            <p className="text-destructive text-sm font-medium mb-1">
              Generation Error
            </p>
            <p className="text-muted-foreground text-xs max-w-xs">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={compilePDF}
              className="mt-3 text-xs"
            >
              Retry
            </Button>
          </div>
        ) : pdfBlobUrl ? (
          <iframe
            key={pdfBlobUrl}
            src={pdfBlobUrl}
            className="w-full h-full border-0"
            title="CV Preview"
          >
            <p className="text-muted-foreground text-sm p-4">
              Your browser does not support inline PDF preview.{" "}
              <button onClick={handleDownload} className="text-emerald-600 underline">
                Download the PDF
              </button>{" "}
              instead.
            </p>
          </iframe>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <Loader2 className="w-8 h-8 text-emerald-500 animate-spin mb-3" />
            <p className="text-muted-foreground text-sm">
              Generating your CV...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
