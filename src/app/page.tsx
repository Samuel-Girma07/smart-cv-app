"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCVBuilderStore } from "@/lib/cv-store";
import { Dashboard } from "@/components/cv-builder/dashboard";
import { ActionCards } from "@/components/cv-builder/action-cards";
import { SplitWorkspace } from "@/components/cv-builder/split-workspace";

const pageVariants = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
};

export default function Home() {
  const { stage } = useCVBuilderStore();

  return (
    <main className="min-h-screen bg-background">
      <AnimatePresence mode="wait">
        {stage === "dashboard" && (
          <motion.div
            key="dashboard"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.35, ease: "easeInOut" }}
          >
            <Dashboard />
          </motion.div>
        )}
        {stage === "actions" && (
          <motion.div
            key="actions"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.35, ease: "easeInOut" }}
          >
            <ActionCards />
          </motion.div>
        )}
        {stage === "workspace" && (
          <motion.div
            key="workspace"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.35, ease: "easeInOut" }}
            className="h-screen"
          >
            <SplitWorkspace />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
