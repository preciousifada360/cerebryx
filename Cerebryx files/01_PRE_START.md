# Pre-Start — Lock These Before Writing Any Code

> These three decisions must be made before Day 1 begins. Changing any of them mid-build costs days of work and potentially requires wiping your database.

---

## Decision 1 — Embedding Model

**Use: `text-embedding-3-small` by OpenAI**

- Vector dimensions: **1536**
- Cost: ~$0.02 per million tokens (very cheap)
- Why: Widely supported, well-documented with pgvector, consistent quality

**Why you cannot switch later:**
pgvector stores vectors at a fixed dimension. If you start with 1536-dim vectors and switch to a model that produces 768-dim vectors, every existing embedding in your database becomes incompatible. You would need to:
1. Drop the entire embeddings table
2. Re-embed every piece of content from scratch
3. Rebuild all indexes

Lock this on Day 1. Never change it.

---

## Decision 2 — Database Host

**Use: Supabase (free tier)**
Sign up at: https://supabase.com

**Why Supabase instead of raw Postgres:**
- pgvector is built-in — enabled with one SQL command
- Visual table editor so you can inspect your data as you build
- Built-in auth you can use as a fallback
- Free tier is generous enough for the full MVP
- Managed backups, no server to configure

**First thing to do after creating your Supabase project:**
```sql
CREATE EXTENSION IF NOT EXISTS vector;
```
Run this in the SQL Editor before writing any schema. Confirm it succeeds.

---

## Decision 3 — Gemini Model Name

**Two separate things — do not confuse them:**

| Context | What to use |
|--------|------------|
| Writing prompts and ideation | Free chat at gemini.google.com |
| Your app's backend API calls | Model string: `gemini-3.1-flash-lite-preview` |

The free Gemini chat is what you use day-to-day to generate code. When your app's Node.js backend calls the Gemini API to answer user queries, use the model string above. Using the wrong string will cause an API error.

---

## Before Day 1 — Accounts to Create

- [ ] Supabase account — supabase.com (free)
- [ ] OpenAI account — platform.openai.com (pay-as-you-go, small budget)
- [ ] Google AI Studio account — aistudio.google.com (for Gemini API key)
- [ ] Render account — render.com (free tier for backend hosting)
- [ ] Expo account — expo.dev (free, for EAS Build)
- [ ] GitHub account — github.com (free, for version control)

---

## Git Commit Rule

Commit at the end of **every single day** with a clear message:

```
Day 1: project scaffold + theme system
Day 2: database schema + Supabase connection
Day 3: authentication working
...
Day 14: MVP complete v1.0.0
```

If Day 8 breaks something from Day 5, you need a clean rollback. Without daily commits, you have no safety net.

---

## The Rule You Must Never Break

> **Never move forward with a broken feature.**

Every Antigravity checklist item must pass before you continue to the next step. Carrying a broken system forward doubles your debugging time.
