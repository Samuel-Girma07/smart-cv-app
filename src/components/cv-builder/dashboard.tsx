"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import {
  Upload,
  FilePlus2,
  FileText,
  Sparkles,
  ArrowRight,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCVBuilderStore } from "@/lib/cv-store";
import { extractTextFromPDF } from "@/lib/pdf-parser";

export function Dashboard() {
  const { setCvText, setReferenceCvText, setStage, setCvSource, setExtractedCVData } = useCVBuilderStore();
  const [isUploading, setIsUploading] = useState(false);
  const [isRefUploading, setIsRefUploading] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [refFileName, setRefFileName] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  // BUG-09, BUG-10: Add error state for upload feedback
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [refUploadError, setRefUploadError] = useState<string | null>(null);

  const handleFileUpload = useCallback(
    async (file: File) => {
      // BUG-09: Show error for non-PDF files
      if (file.type !== "application/pdf") {
        setUploadError("Please upload a PDF file. Other formats are not supported.");
        setTimeout(() => setUploadError(null), 4000);
        return;
      }
      setIsUploading(true);
      setUploadError(null);
      try {
        const text = await extractTextFromPDF(file);
        setCvText(text);
        setCvSource("upload");
        setExtractedCVData(null); // Will be extracted when reaching details step
        setUploadedFileName(file.name);
      } catch (error) {
        console.error("PDF extraction error:", error);
        // BUG-10: Show error to user instead of silently swallowing
        setUploadError("Could not read this PDF. It may be encrypted or corrupted.");
        setTimeout(() => setUploadError(null), 6000);
      } finally {
        setIsUploading(false);
      }
    },
    [setCvText, setCvSource, setExtractedCVData]
  );

  const handleRefFileUpload = useCallback(
    async (file: File) => {
      if (file.type !== "application/pdf") {
        setRefUploadError("Please upload a PDF file. Other formats are not supported.");
        setTimeout(() => setRefUploadError(null), 4000);
        return;
      }
      setIsRefUploading(true);
      setRefUploadError(null);
      try {
        const text = await extractTextFromPDF(file);
        setReferenceCvText(text);
        setRefFileName(file.name);
      } catch (error) {
        console.error("PDF extraction error:", error);
        setRefUploadError("Could not read this PDF. It may be encrypted or corrupted.");
        setTimeout(() => setRefUploadError(null), 6000);
      } finally {
        setIsRefUploading(false);
      }
    },
    [setReferenceCvText]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFileUpload(file);
    },
    [handleFileUpload]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setDragOver(false);
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-background">
      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="text-center mb-12 max-w-2xl"
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-sm font-medium mb-6">
          <Sparkles className="w-4 h-4" />
          AI-Powered CV Builder
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground mb-4">
          Craft Your Perfect{" "}
          <span className="bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">
            Professional CV
          </span>
        </h1>
        <p className="text-lg text-muted-foreground leading-relaxed">
          Upload your existing CV or start from scratch. Our AI will help you
          create an ATS-optimized, professionally formatted resume that stands
          out.
        </p>
      </motion.div>

      {/* Main CTAs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
        className="grid sm:grid-cols-2 gap-5 w-full max-w-2xl mb-8"
      >
        {/* Upload CV Card */}
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`relative group cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all duration-300 ${
            uploadError
              ? "border-destructive bg-destructive/5"
              : dragOver
              ? "border-emerald-500 bg-emerald-500/5 scale-[1.02]"
              : "border-border hover:border-emerald-500/50 hover:bg-emerald-500/5"
          } ${uploadedFileName ? "border-emerald-500/70 bg-emerald-500/5" : ""}`}
        >
          <input
            type="file"
            accept=".pdf"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            aria-label="Upload your main CV"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileUpload(file);
            }}
          />
          <div className="flex flex-col items-center gap-4">
            {isUploading ? (
              <Loader2 className="w-10 h-10 text-emerald-500 animate-spin" />
            ) : uploadError ? (
              <div className="w-14 h-14 rounded-xl bg-destructive/10 flex items-center justify-center">
                <AlertCircle className="w-7 h-7 text-destructive" />
              </div>
            ) : uploadedFileName ? (
              <div className="w-14 h-14 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <FileText className="w-7 h-7 text-emerald-500" />
              </div>
            ) : (
              <div className="w-14 h-14 rounded-xl bg-muted/50 flex items-center justify-center group-hover:bg-emerald-500/10 transition-colors">
                <Upload className="w-7 h-7 text-muted-foreground group-hover:text-emerald-500 transition-colors" />
              </div>
            )}
            <div>
              <p className="font-semibold text-foreground text-base">
                Upload Existing CV
              </p>
              <p className={`text-sm mt-1 ${
                uploadError ? "text-destructive" : "text-muted-foreground"
              }`}>
                {uploadError
                  ? uploadError
                  : uploadedFileName
                  ? uploadedFileName
                  : "Drag & drop or click to upload PDF"}
              </p>
            </div>
          </div>
        </div>

        {/* Build from Scratch Card */}
        <button
          onClick={() => {
            // BUG-16: Clear uploaded file state when building from scratch
            setCvText("");
            setCvSource("scratch");
            setExtractedCVData(null);
            setUploadedFileName(null);
            setUploadError(null);
            setStage("actions");
          }}
          className="group rounded-2xl border-2 border-border hover:border-teal-500/50 hover:bg-teal-500/5 p-8 text-center transition-all duration-300"
        >
          <div className="flex flex-col items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-muted/50 flex items-center justify-center group-hover:bg-teal-500/10 transition-colors">
              <FilePlus2 className="w-7 h-7 text-muted-foreground group-hover:text-teal-500 transition-colors" />
            </div>
            <div>
              <p className="font-semibold text-foreground text-base">
                Build from Scratch
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Start with a blank canvas
              </p>
            </div>
          </div>
        </button>
      </motion.div>

      {/* Reference CV Upload */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
        className="w-full max-w-2xl"
      >
        <div
          className={`rounded-xl border border-border hover:border-amber-500/40 p-5 transition-all duration-300 ${
            refUploadError ? "border-destructive/50" :
            refFileName ? "border-amber-500/50 bg-amber-500/5" : ""
          }`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                Reference CV{" "}
                <span className="text-muted-foreground font-normal">
                  (optional)
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                Upload a CV whose style you&apos;d like to reference
              </p>
            </div>
          </div>
          <div className="relative">
            <input
              type="file"
              accept=".pdf"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              aria-label="Upload reference CV (optional)"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleRefFileUpload(file);
              }}
            />
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/30 border border-border text-sm">
              {isRefUploading ? (
                <Loader2 className="w-4 h-4 text-amber-500 animate-spin" />
              ) : refUploadError ? (
                <>
                  <AlertCircle className="w-4 h-4 text-destructive" />
                  <span className="text-destructive">{refUploadError}</span>
                </>
              ) : refFileName ? (
                <>
                  <FileText className="w-4 h-4 text-amber-500" />
                  <span className="text-foreground">{refFileName}</span>
                </>
              ) : (
                <span className="text-muted-foreground">
                  Click to upload reference PDF
                </span>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Continue Button */}
      {uploadedFileName && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mt-8"
        >
          <Button
            size="lg"
            onClick={() => setStage("actions")}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-6 text-base rounded-xl shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 transition-all duration-300"
          >
            Continue to Actions
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </motion.div>
      )}
    </div>
  );
}
