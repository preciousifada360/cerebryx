# Cerebryx — Complete Build System

> A 14-day execution plan to build a production-ready Cerebryx using Claude, Gemini, and Antigravity.

---

## How to Use These Files

Load every file into Antigravity. Work through them in numbered order. Do not skip files — each one builds on the previous.

**The system rule that must never break:**
- **Claude** = Decide what to build and why (architecture, design, audit)
- **Gemini** = Generate the code (paste prompts exactly as written)
- **Antigravity** = Run, test, and fix (never move forward broken)

---

## File Index

| # | File | Purpose | When to Use |
|---|------|---------|-------------|
| 00 | `00_README.md` | This file | Start here |
| 01 | `01_PRE_START.md` | Lock decisions before Day 1 | Before writing any code |
| 02 | `02_ARCHITECTURE.md` | Full system architecture | Day 1 — give to Claude |
| 03 | `03_DATABASE_SCHEMA.md` | PostgreSQL + pgvector schema | Day 2 — run in Supabase |
| 04 | `04_ENV_TEMPLATE.md` | All environment variables | Day 1 — create .env from this |
| 05 | `05_FOLDER_STRUCTURE.md` | Complete monorepo structure | Day 1 — scaffold from this |
| 06 | `06_DAY_BY_DAY_PLAN.md` | Full 14-day execution plan | Open every morning |
| 07 | `07_CLAUDE_PROMPTS.md` | Every Claude prompt in order | Use when plan says CLAUDE |
| 08 | `08_GEMINI_PROMPTS.md` | Every Gemini prompt in order (31 prompts) | Use when plan says GEMINI |
| 09 | `09_ANTIGRAVITY_CHECKLIST.md` | Every test checklist per day | Use when plan says ANTIGRAVITY |
| 10 | `10_UX_SPEC.md` | Full UX/UI specification | Days 4, 9, 12 |
| 11 | `11_API_ROUTES.md` | Complete API endpoint reference | Days 3–13 |
| 12 | `12_THEME_SPEC.md` | Design system — colors, type, spacing | Day 1 |
| 13 | `13_DEPLOYMENT_GUIDE.md` | Backend + mobile deployment | Days 13–14 |
| 14 | `14_SECURITY_CHECKLIST.md` | Security rules and audit checklist | Days 5, 13 |
| 15 | `15_TECH_STACK.md` | Stack reference, versions, commands | Throughout |
| 16 | `16_DEBUGGING_GUIDE.md` | Error fixing prompts by error type | When things break |
| 17 | `17_COST_AND_BUDGET.md` | API costs, spending limits, monetisation | Before launch |
| 18 | `18_POST_MVP_ROADMAP.md` | Post-MVP roadmap — what to build after launch | After Day 14 |

---

## What You Will Have After 14 Days

- Mobile app (React Native + Expo) with polished UI, dark mode, onboarding
- Node.js + Express backend with auth, rate limiting, streaming, and logging
- Supabase PostgreSQL + pgvector memory system
- AI chat with streaming responses and memory citations (shows its sources)
- Voice input for hands-free memory capture
- Share sheet — save from any other app into your brain
- Memory timeline showing your brain growing over time
- Push notifications for weekly memory surfacing
- Production deployment on Render + Expo APK/IPA build

---

## Quick Start Order

```
Day 0:  Read 01_PRE_START.md → create accounts → enable pgvector in Supabase
Day 1:  Open 06_DAY_BY_DAY_PLAN.md → follow Day 1 steps
        Use prompts from 07_CLAUDE_PROMPTS.md and 08_GEMINI_PROMPTS.md
        Run checks from 09_ANTIGRAVITY_CHECKLIST.md
...     Repeat for each day
Day 14: Follow 13_DEPLOYMENT_GUIDE.md for final build
```

---

## When Things Break

Open `16_DEBUGGING_GUIDE.md`. Find your error type. Paste the matching prompt into Claude or Gemini. Fix it. Move on.

The three most common reasons builds fail:
1. Carrying a broken feature forward instead of fixing it immediately
2. Not testing on a real physical device (emulator hides many bugs)
3. Skipping the Claude architecture step and asking Gemini to design instead of build
