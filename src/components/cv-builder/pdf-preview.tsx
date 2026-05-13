"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { Download, FileText, Loader2, AlertCircle, Code } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCVBuilderStore } from "@/lib/cv-store";
import {
  compileTypstToPDFUrl,
  generatePDFFromTypst,
} from "@/lib/typst-compiler";

export function PDFPreview() {
  const { currentTypstCode, pdfBlobUrl, setPdfBlobUrl } = useCVBuilderStore();
  const [isCompiling, setIsCompiling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCode, setShowCode] = useState(false);
  const compileTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const compilePDF = useCallback(async () => {
    if (!currentTypstCode) return;

    setIsCompiling(true);
    setError(null);

    try {
      const url = await compileTypstToPDFUrl(currentTypstCode);
      if (url) {
        // Clean up previous object URL
        if (objectUrlRef.current) {
          URL.revokeObjectURL(objectUrlRef.current);
        }
        objectUrlRef.current = url;
        setPdfBlobUrl(url);
      } else {
        setError("Failed to compile PDF. The Typst code may contain errors.");
      }
    } catch (err) {
      console.error("Compilation error:", err);
      setError("An error occurred during PDF compilation.");
    } finally {
      setIsCompiling(false);
    }
  }, [currentTypstCode, setPdfBlobUrl]);

  // Debounced compilation on Typst code changes
  useEffect(() => {
    if (!currentTypstCode) return;

    if (compileTimeoutRef.current) {
      clearTimeout(compileTimeoutRef.current);
    }

    compileTimeoutRef.current = setTimeout(() => {
      compilePDF();
    }, 800);

    return () => {
      if (compileTimeoutRef.current) {
        clearTimeout(compileTimeoutRef.current);
      }
    };
  }, [currentTypstCode, compilePDF]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const handleDownload = () => {
    if (!currentTypstCode) return;

    try {
      const doc = generatePDFFromTypst(currentTypstCode);
      doc.save("professional-cv.pdf");
    } catch (err) {
      console.error("Download error:", err);
    }
  };

  const handleDownloadTypst = () => {
    if (!currentTypstCode) return;
    const blob = new Blob([currentTypstCode], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cv.typ";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium text-foreground">
            PDF Preview
          </span>
          {isCompiling && (
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
              <Loader2 className="w-3 h-3 animate-spin" />
              Compiling...
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowCode(!showCode)}
            className="h-8 text-xs text-muted-foreground hover:text-foreground"
          >
            <Code className="w-3.5 h-3.5 mr-1" />
            {showCode ? "Preview" : "Source"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDownloadTypst}
            disabled={!currentTypstCode}
            className="h-8 text-xs text-muted-foreground hover:text-foreground"
          >
            .typ
          </Button>
          <Button
            size="sm"
            onClick={handleDownload}
            disabled={!currentTypstCode || isCompiling}
            className="bg-emerald-600 hover:bg-emerald-700 text-white h-8 text-xs shadow-sm"
          >
            <Download className="w-3.5 h-3.5 mr-1" />
            PDF
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden bg-muted/20">
        {!currentTypstCode ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <div className="w-16 h-16 rounded-2xl bg-muted/30 flex items-center justify-center mb-4">
              <FileText className="w-8 h-8 text-muted-foreground/40" />
            </div>
            <p className="text-muted-foreground text-sm font-medium mb-1">
              No preview yet
            </p>
            <p className="text-muted-foreground/70 text-xs max-w-xs">
              Your CV will appear here as the AI generates it. The preview
              updates automatically.
            </p>
          </div>
        ) : showCode ? (
          <div className="h-full overflow-auto p-4">
            <pre className="text-xs font-mono text-foreground/80 whitespace-pre-wrap break-words bg-card border border-border rounded-xl p-4">
              {currentTypstCode}
            </pre>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <div className="w-16 h-16 rounded-2xl bg-destructive/10 flex items-center justify-center mb-4">
              <AlertCircle className="w-8 h-8 text-destructive" />
            </div>
            <p className="text-destructive text-sm font-medium mb-1">
              Compilation Error
            </p>
            <p className="text-muted-foreground text-xs max-w-xs">{error}</p>
          </div>
        ) : pdfBlobUrl ? (
          <iframe
            src={pdfBlobUrl}
            className="w-full h-full border-0"
            title="CV Preview"
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <Loader2 className="w-8 h-8 text-emerald-500 animate-spin mb-3" />
            <p className="text-muted-foreground text-sm">
              Compiling your CV...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
