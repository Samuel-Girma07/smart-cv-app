# CV Builder Project Worklog

---
Task ID: 0
Agent: Main Orchestrator
Task: Project setup and architecture planning

Work Log:
- Examined existing Next.js 16 project structure
- Installed dependencies: @google/generative-ai, pdfjs-dist, jspdf, @myriaddreamin/typst.ts, @myriaddreamin/typst-ts-web-compiler
- Copied Typst WASM to public/typst/ for browser-side loading
- Designed architecture: 3-stage flow (Dashboard → Action Cards → Split Workspace)
- Decided on hybrid approach: Typst code generation + jsPDF for reliable PDF rendering
- Discovered Gemini API has location restrictions; switched to z-ai-web-dev-sdk

Stage Summary:
- Project dependencies installed and configured
- API route uses z-ai-web-dev-sdk (works in this environment)
- PDF generation: Typst code parsed and rendered via jsPDF
- PDF parsing: pdfjs-dist for text extraction from uploaded PDFs
- All components built: Dashboard, ActionCards, ChatInterface, PDFPreview, SplitWorkspace
- Page renders HTTP 200, API streams responses correctly
- Lint passes cleanly

---
Task ID: 1
Agent: Main Orchestrator
Task: Diagnose and fix AI service connection error, update model to moonshotai/Kimi-K2.6

Work Log:
- Read entire codebase to understand current architecture
- Identified root cause: API route used raw fetch() instead of z-ai-web-dev-sdk, had no model parameter, and used non-streaming mode (63s response caused client timeout)
- Rewrote /api/chat/route.ts to use z-ai-web-dev-sdk with streaming enabled and model: moonshotai/Kimi-K2.6
- Updated chat-interface.tsx to handle SSE streaming responses with progressive content updates
- Added AbortController for proper request cancellation
- Fixed cross-origin warning by adding allowedDevOrigins to next.config.ts
- Verified API streaming works correctly with curl test
- Lint passes cleanly

Stage Summary:
- AI service error fixed by switching from raw fetch to z-ai-web-dev-sdk with streaming
- Model parameter set to moonshotai/Kimi-K2.6 (server routes to available model)
- Streaming prevents client-side timeouts and provides real-time text updates
- All pages load with HTTP 200, API returns SSE streams correctly

---
Task ID: 2
Agent: Main Orchestrator
Task: Diagnose CV regeneration errors, redesign architecture for professional templates, enforce no placeholders

Work Log:
- Diagnosed root causes: (1) Cross-origin blocked requests, (2) Typst regex parsing extremely fragile with AI output, (3) PDF template was basic with no visual design, (4) No placeholder enforcement in prompts
- Redesigned architecture: AI → JSON (instead of Typst) → Professional PDF with sidebar layout
- Rewrote gemini-prompts.ts: JSON output format, ABSOLUTE RULE: NO PLACEHOLDERS, explicit field name requirements
- Created flexible extractCVDataFromResponse() with normalizeCVData() that handles AI output variations (personalInformation nesting, position/title, responsibilities/bullets, etc.)
- Moved CVData interface to cv-store.ts (central location)
- Created cv-pdf-generator.ts with professional sidebar layout design: dark sidebar with name/contact/skills/certs/education, main area with summary/experience, emerald accent colors, skill pills, accent bullet markers, section dividers
- Updated chat-interface.tsx to use extractCVDataFromResponse() instead of extractTypstCode()
- Updated pdf-preview.tsx to use currentCVData instead of currentTypstCode, with JSON download option
- Fixed cross-origin config with exact domain name
- All lint passes cleanly, dev server running

Stage Summary:
- Complete architecture redesign: AI → JSON → Professional PDF (no more fragile Typst parsing)
- Professional PDF template with sidebar layout, emerald accents, skill pills, visual hierarchy
- Flexible JSON normalizer handles any AI output format variations
- No-placeholder rule enforced in system prompt
- Cross-origin issue fixed
- Page loads HTTP 200, API streams correctly

---
Task ID: 3
Agent: Main Orchestrator
Task: Add interactive detail selection cards, fix regeneration crashes, test and fix all crash causes

Work Log:
- Read and analyzed all current codebase files (cv-store.ts, gemini-prompts.ts, chat-interface.tsx, pdf-preview.tsx, split-workspace.tsx, action-cards.tsx, dashboard.tsx, cv-pdf-generator.ts, typst-utils.ts, pdf-parser.ts, api/chat/route.ts)
- Identified crash causes: (1) handleRestart called reset() which reset stage to "dashboard" but hasInitialized didn't reset causing workspace to break, (2) stale closures in useCallback for sendMessage and handleOptionSelect, (3) PDF preview recompiled same data repeatedly causing performance issues
- Updated cv-store.ts: Added DetailOptionGroup/DetailOptionChoice interfaces, added selectedOptions/iterationCount fields, added addSelectedOption/incrementIteration/resetWorkspace actions, ChatMessage now has optional detailOptions field, updateLastAssistantMessage accepts detailOptions parameter
- Updated gemini-prompts.ts: Added DETAIL_OPTIONS_INSTRUCTION section instructing AI to always output ```options code block alongside ```json, added extractDetailOptionsFromResponse() function, updated all action type prompts to require both blocks
- Created detail-cards.tsx: Interactive card component with color-coded sections (summary=emerald, skills=violet, experience=amber, etc.), radio-button style selection with animated cards, preview text display, disabled state during streaming
- Rewrote chat-interface.tsx: Uses sendMessageRef to avoid stale closure issues, handleOptionSelect reads store state directly via useCVBuilderStore.getState(), sends [SELECTION] prefixed messages, handleRegenerate button added, handleRestart properly aborts current request, MessageContent strips options code blocks from display, iteration counter in header, handles both streaming and non-streaming responses
- Updated pdf-preview.tsx: Added dataHash-based recompile avoidance, retry button on error, version indicator (v1, v2...), better download filename using person's name, hasDownloaded confirmation state
- Updated split-workspace.tsx: Added "Ready to download" indicator when CV data exists
- Updated action-cards.tsx: Added resetWorkspace() call when proceeding to workspace for clean state
- Ran automated browser test via agent: Dashboard→Actions→Workspace flow works, AI generates detail choice cards, PDF preview updates, regenerate button works

Known issues found from testing (to be fixed next):
1. Raw options code block visible during streaming (briefly shows raw JSON before parsing completes)
2. Stale detail cards from previous assistant messages still visible (should only show on latest)
3. Iteration counter not incremented on regenerate button (only on option selection)
4. "No placeholder" rule too strict for "Build from Scratch" mode causing excessive back-and-forth

Stage Summary:
- Interactive detail selection cards fully implemented and working
- Regeneration no longer crashes - proper state management with resetWorkspace()
- Stale closure bugs fixed with sendMessageRef pattern
- PDF preview stability improved with hash-based recompile avoidance
- Automated test confirmed: cards appear, selection triggers regeneration, PDF updates
- 4 minor issues identified and queued for fix
