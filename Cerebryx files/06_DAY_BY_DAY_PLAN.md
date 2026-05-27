# 14-Day Execution Plan — Cerebryx

> The master daily plan. Every step references the appropriate prompt file.
> See `07_CLAUDE_PROMPTS.md` and `08_GEMINI_PROMPTS.md` for the exact text to paste.

---

## System Rule (Never Break This)

```
CLAUDE     = Decide WHAT and WHY  (architecture, design, audit)
GEMINI     = Build HOW            (code generation)
ANTIGRAVITY = Run, test, fix      (execution and verification)
```

Never mix roles. Never ask Gemini to architect. Never ask Claude to write boilerplate.

---

## Phase 0 — Before Day 1

- [ ] Create accounts: Supabase, OpenAI, Google AI Studio, Render, Expo, GitHub
- [ ] Enable pgvector in Supabase: `CREATE EXTENSION IF NOT EXISTS vector;`
- [ ] Confirm your embedding model: `text-embedding-3-small` (1536 dims) — locked forever
- [ ] Confirm your Gemini model string: `gemini-3.1-flash-lite-preview`
- [ ] Read `01_PRE_START.md` fully before continuing

---

## Phase 1 — Foundation (Days 1–2)

---

### Day 1 — Project scaffold + design system + secrets

**Goal:** Repo ready, theme defined, secrets protected, app boots

**Morning — Before any code:**
- [ ] Create GitHub repo
- [ ] Add `.gitignore` immediately (see `05_FOLDER_STRUCTURE.md`)
- [ ] Create empty `.env` files with placeholder keys (see `04_ENV_TEMPLATE.md`)
- [ ] Verify `.env` does NOT appear in `git status`

**Step 1 — Claude (Architecture):**
- Use prompt: `CLAUDE-01` from `07_CLAUDE_PROMPTS.md`
- Save output as `docs/ARCHITECTURE.md`

**Step 2 — Gemini (Backend server — run this first):**
- Use prompt: `GEMINI-00` from `08_GEMINI_PROMPTS.md`
- Output: `/backend/server.js` — the backbone all other backend files plug into
- Do this before scaffolding so the server structure is clear

**Step 3 — Gemini (Error handler + 404 middleware):**
- Use prompt: `GEMINI-29` from `08_GEMINI_PROMPTS.md`
- Outputs: `/backend/middleware/errorHandler.js`, `/backend/middleware/notFound.js`
- These must exist before server.js can import them

**Step 4 — Gemini (Project scaffold):**
- Use prompt: `GEMINI-01` from `08_GEMINI_PROMPTS.md`
- Create the folder structure from `05_FOLDER_STRUCTURE.md`

**Step 5 — Gemini (Design system):**
- Use prompt: `GEMINI-02` from `08_GEMINI_PROMPTS.md`
- Save output as `/mobile/src/config/theme.js`

**Antigravity:**
- See checklist: `DAY-01` in `09_ANTIGRAVITY_CHECKLIST.md`

**End of day commit:** `"Day 1: project scaffold + theme system"`

---

### Day 2 — Database schema + Supabase setup

**Goal:** DB live with pgvector enabled, schema deployed, connection tested

**Step 1 — Setup (Supabase):**
- Enable pgvector: `CREATE EXTENSION IF NOT EXISTS vector;`
- Confirm success before any schema work

**Step 2 — Claude (Schema design):**
- Use prompt: `CLAUDE-02` from `07_CLAUDE_PROMPTS.md`

**Step 3 — Gemini (Implementation):**
- Use prompt: `GEMINI-03` from `08_GEMINI_PROMPTS.md`
- Run the SQL in Supabase SQL Editor
- Run all SQL blocks from `03_DATABASE_SCHEMA.md` in order

**Step 4 — Gemini (DB connection):**
- Use prompt: `GEMINI-04` from `08_GEMINI_PROMPTS.md`
- Output: `/backend/config/db.js`

**Antigravity:**
- See checklist: `DAY-02` in `09_ANTIGRAVITY_CHECKLIST.md`

**End of day commit:** `"Day 2: database schema + Supabase connection"`

---

## Phase 2 — Auth + Mobile Shell (Days 3–5)

---

### Day 3 — Authentication system

**Goal:** Users can register and log in securely with JWT

**Step 1 — Claude (Auth design):**
- Use prompt: `CLAUDE-03` from `07_CLAUDE_PROMPTS.md`

**Step 2 — Gemini (Backend auth):**
- Use prompt: `GEMINI-05` from `08_GEMINI_PROMPTS.md`
- Outputs: `auth.routes.js`, `auth.service.js`, `auth.js` middleware

**Step 3 — Gemini (Mobile auth UI):**
- Use prompt: `GEMINI-06` from `08_GEMINI_PROMPTS.md`
- Outputs: `LoginScreen.js`, `RegisterScreen.js`

**Antigravity:**
- See checklist: `DAY-03` in `09_ANTIGRAVITY_CHECKLIST.md`

**End of day commit:** `"Day 3: auth working end-to-end"`

---

### Day 4 — Onboarding + mobile app skeleton

**Goal:** All screens navigate cleanly, onboarding flow complete

> **UX note:** Onboarding is not cosmetic. A blank screen loses users permanently. The "seed your brain" step ensures the first AI response feels magical.

**Step 1 — Gemini (Onboarding flow):**
- Use prompt: `GEMINI-07` from `08_GEMINI_PROMPTS.md`
- Outputs: `OnboardingScreen.js`, `SeedBrainScreen.js`

**Step 2 — Gemini (App navigation + skeleton):**
- Use prompt: `GEMINI-08` from `08_GEMINI_PROMPTS.md`
- Outputs: All navigator files, all placeholder screens, axios instance

**Step 3 — Gemini (HomeScreen):**
- Use prompt: `GEMINI-28` from `08_GEMINI_PROMPTS.md`
- Output: `/mobile/src/screens/home/HomeScreen.js`
- This is the first screen users see after login — it must be built, not left as a placeholder

**Antigravity:**
- See checklist: `DAY-04` in `09_ANTIGRAVITY_CHECKLIST.md`
- **Must test on real physical device — not just emulator**

**End of day commit:** `"Day 4: onboarding + navigation + HomeScreen"`

---

### Day 5 — Basic chat API + rate limiting

**Goal:** Messages stored, endpoint secured, rate limiting active

> **Security note:** Without rate limiting, a single bug or bad actor drains your entire API budget in minutes.

**Step 1 — Gemini (Chat API + rate limiter):**
- Use prompt: `GEMINI-09` from `08_GEMINI_PROMPTS.md`
- Outputs: `chat.routes.js`, `rateLimiter.js`

**Antigravity:**
- See checklist: `DAY-05` in `09_ANTIGRAVITY_CHECKLIST.md`

**End of day commit:** `"Day 5: chat API + rate limiting"`

---

## Phase 3 — Memory Engine (Days 6–8)

> This is the most critical phase. The memory engine is what makes this app unique. Go slowly here.

---

### Day 6 — Embeddings system

**Goal:** Messages are converted to searchable vectors

**Step 1 — Claude (Chunking strategy):**
- Use prompt: `CLAUDE-04` from `07_CLAUDE_PROMPTS.md`
- Save the output — you will paste it into the Gemini prompt

**Step 2 — Gemini (Embedding implementation):**
- Use prompt: `GEMINI-10` from `08_GEMINI_PROMPTS.md` (paste Claude's chunking strategy where indicated)
- Outputs: `embedding.service.js`, `chunker.js`, `hasher.js`

**Antigravity:**
- See checklist: `DAY-06` in `09_ANTIGRAVITY_CHECKLIST.md`

**End of day commit:** `"Day 6: embeddings system"`

---

### Day 7 — Semantic search (user-scoped)

**Goal:** App can retrieve memories accurately and privately

> **Privacy critical:** Every pgvector query MUST filter by `user_id`. Without this, users can access each other's memories.

**Step 1 — Gemini (Search implementation):**
- Use prompt: `GEMINI-11` from `08_GEMINI_PROMPTS.md`
- Outputs: `search.service.js`, Supabase SQL function
- Run the `search_memories` SQL function in Supabase (already in `03_DATABASE_SCHEMA.md`)

**Antigravity:**
- See checklist: `DAY-07` in `09_ANTIGRAVITY_CHECKLIST.md`
- Must test cross-user isolation with two fake accounts

**End of day commit:** `"Day 7: semantic search user-scoped"`

---

### Day 8 — AI response engine + memory citations

**Goal:** Chat is intelligent, cites its sources, refuses to hallucinate

**Step 1 — Gemini (AI response engine):**
- Use prompt: `GEMINI-12` from `08_GEMINI_PROMPTS.md`
- Outputs: `ai.service.js`, updated `chat.routes.js`

**Step 2 — Claude (Prompt refinement):**
- Use prompt: `CLAUDE-05` from `07_CLAUDE_PROMPTS.md` (paste Gemini's prompt template where indicated)
- Replace the prompt template in `ai.service.js` with Claude's improved version

**Antigravity:**
- See checklist: `DAY-08` in `09_ANTIGRAVITY_CHECKLIST.md`

**End of day commit:** `"Day 8: AI response engine + citations"`

---

## Phase 4 — Mobile Integration + Ingestion (Days 9–11)

---

### Day 9 — Streaming chat + full mobile connection

**Goal:** Chat feels alive with streaming, sources visible in UI

> **UX note:** Streaming is the single biggest quality improvement. Tokens appearing word-by-word makes the app feel dramatically faster and more intelligent.

**Step 1 — Gemini (Streaming backend):**
- Use prompt: `GEMINI-13` from `08_GEMINI_PROMPTS.md`
- Updates: `chat.routes.js`, `ai.service.js`

**Step 2 — Gemini (Mobile chat UI):**
- Use prompt: `GEMINI-14` from `08_GEMINI_PROMPTS.md`
- Outputs: `ChatScreen.js`, `MessageBubble.js`, `TypingIndicator.js`, `SourcesAccordion.js`, `ChatInput.js`

**Step 3 — Gemini (Offline/network error handling):**
- Use prompt: `GEMINI-30` from `08_GEMINI_PROMPTS.md`
- Updates: `api.js`, `useChat.js`, `ChatScreen.js`
- Installs: `@react-native-community/netinfo`
- Users must see a clear offline state — not a cryptic crash

**Antigravity:**
- See checklist: `DAY-09` in `09_ANTIGRAVITY_CHECKLIST.md`

**End of day commit:** `"Day 9: streaming chat + offline handling"`

---

### Day 10 — Memory ingestion + memory timeline

**Goal:** External notes enter the brain; timeline shows growth over time

**Step 1 — Claude (Ingestion design):**
- Use prompt: `CLAUDE-06` from `07_CLAUDE_PROMPTS.md`

**Step 2 — Gemini (Ingestion system):**
- Use prompt: `GEMINI-15` from `08_GEMINI_PROMPTS.md` (paste Claude's pipeline where indicated)
- Outputs: `ingest.service.js`, `upload.routes.js`, `UploadScreen.js`

**Step 3 — Gemini (Memory timeline):**
- Use prompt: `GEMINI-16` from `08_GEMINI_PROMPTS.md`
- Output: `TimelineScreen.js`, `MemoryCard.js`, `MemoryModal.js`

**Antigravity:**
- See checklist: `DAY-10` in `09_ANTIGRAVITY_CHECKLIST.md`

**End of day commit:** `"Day 10: ingestion + memory timeline"`

---

### Day 11 — Voice input + retrieval quality

**Goal:** Hands-free capture, smarter search results

**Step 1 — Claude (Retrieval improvements):**
- Use prompt: `CLAUDE-07` from `07_CLAUDE_PROMPTS.md`

**Step 2 — Gemini (Voice input):**
- Use prompt: `GEMINI-17` from `08_GEMINI_PROMPTS.md`
- Outputs: `VoiceInputButton.js`, `useVoice.js`, updated `ChatInput.js` and `UploadScreen.js`

**Step 3 — Gemini (Retrieval improvements):**
- Use prompt: `GEMINI-18` from `08_GEMINI_PROMPTS.md` (paste Claude's recommendations + your Day 7 search code)
- Updates: `search.service.js`

**Antigravity:**
- See checklist: `DAY-11` in `09_ANTIGRAVITY_CHECKLIST.md`

**End of day commit:** `"Day 11: voice input + retrieval improvements"`

---

## Phase 5 — Polish + Stability (Days 12–13)

---

### Day 12 — UI polish, dark mode, empty states, settings

**Goal:** App feels crafted. Every edge case has a graceful design response.

**Step 1 — Gemini (Dark mode):**
- Use prompt: `GEMINI-19` from `08_GEMINI_PROMPTS.md`
- Outputs: `ThemeContext.js`, updated `theme.js`

**Step 2 — Gemini (Empty states):**
- Use prompt: `GEMINI-20` from `08_GEMINI_PROMPTS.md`
- Outputs: `EmptyState.js`, updated `ChatScreen.js`, `TimelineScreen.js`

**Step 3 — Gemini (Micro-interactions):**
- Use prompt: `GEMINI-21` from `08_GEMINI_PROMPTS.md`
- Updates: `Button.js`, `MessageBubble.js`, `ChatInput.js`

**Step 4 — Gemini (Settings screen):**
- Use prompt: `GEMINI-22` from `08_GEMINI_PROMPTS.md`
- Outputs: `SettingsScreen.js`, `account.routes.js`

**Antigravity:**
- See checklist: `DAY-12` in `09_ANTIGRAVITY_CHECKLIST.md`
- **Must test on real physical device**

**End of day commit:** `"Day 12: UI polish + dark mode + settings"`

---

### Day 13 — Notifications, logging, production deploy

**Goal:** Backend live, observable, notifications working

**Step 1 — Claude (System audit):**
- Use prompt: `CLAUDE-08` from `07_CLAUDE_PROMPTS.md`
- Save findings — paste into Gemini prompt below

**Step 2 — Gemini (Logging + audit fixes):**
- Use prompt: `GEMINI-23` from `08_GEMINI_PROMPTS.md` (paste Claude's findings where indicated)
- Updates: `logger.js`, `server.js`, `errorHandler.js`

**Step 3 — Gemini (Push notifications):**
- Use prompt: `GEMINI-24` from `08_GEMINI_PROMPTS.md`
- Outputs: `notify.service.js`, `notify.routes.js`, updated `App.js`

**Step 4 — Gemini (Backend deployment):**
- Use prompt: `GEMINI-25` from `08_GEMINI_PROMPTS.md`
- Also follow `13_DEPLOYMENT_GUIDE.md` step by step

**Antigravity:**
- See checklist: `DAY-13` in `09_ANTIGRAVITY_CHECKLIST.md`

**End of day commit:** `"Day 13: backend deployed, notifications, logging"`

---

## Phase 6 — Mobile Build + Launch (Day 14)

---

### Day 14 — App icon, share sheet, production build

**Goal:** APK/IPA built, fully live, share-ready

**Step 1 — Claude (App icon concept):**
- Use prompt: `CLAUDE-09` from `07_CLAUDE_PROMPTS.md`
- Use Canva or Recraft.ai to produce the 1024x1024 PNG
- Place in `/mobile/assets/icon.png`

**Step 2 — Gemini (Share sheet):**
- Use prompt: `GEMINI-26` from `08_GEMINI_PROMPTS.md`
- Updates: `App.js`, `UploadScreen.js`, `Toast.js`

**Step 3 — Gemini (Mobile production build):**
- Use prompt: `GEMINI-27` from `08_GEMINI_PROMPTS.md`
- Also follow `13_DEPLOYMENT_GUIDE.md` mobile section

**Antigravity:**
- See checklist: `DAY-14` in `09_ANTIGRAVITY_CHECKLIST.md`

**Final commit:** `"Day 14: MVP complete — v1.0.0"`
