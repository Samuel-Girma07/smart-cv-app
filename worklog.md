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
