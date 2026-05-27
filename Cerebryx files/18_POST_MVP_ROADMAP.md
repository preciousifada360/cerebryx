# Post-MVP Roadmap — Cerebryx

> What to build after Day 14 once you have real users and feedback.
> All prompts that were previously listed as "missing" have been integrated
> directly into `08_GEMINI_PROMPTS.md` and `06_DAY_BY_DAY_PLAN.md`.

---

### Week 3–4 — Monetisation & Growth Foundation

**Priority: Get your first paying user before building new features**

```
[ ] Add Dodo Payments subscription integration
    - Full guide in 17_COST_AND_BUDGET.md — Dodo Payments Integration Guide section
    - Backend: npm install dodopayments
    - Mobile: npx expo install expo-web-browser expo-linking
    - Add "scheme": "cerebryx" to app.json for deep link payment return
    - Dodo acts as Merchant of Record: handles tax/VAT globally automatically
    - No 30% App Store fee — payment happens in browser (legal for SaaS)
    - Test card: 4242 4242 4242 4242
    - Docs: https://docs.dodopayments.com
    - Add a Subscription screen (accessible from Settings)
    - Free plan: 100 memories max, 10 questions/day
    - Pro plan ($5-8/month): unlimited everything
    - Gate memory operations in backend middleware

[ ] Add an invite/referral system
    - Each user gets a unique referral link
    - Referred users get 2 weeks free Pro
    - Referrer gets 1 month free Pro when their referral subscribes
    - Simple implementation: referral_code column on users table

[ ] Add basic analytics (privacy-respecting)
    - Use PostHog (open source, self-hostable) or Mixpanel free tier
    - Track: daily active users, messages per session, memories added per user
    - This data tells you what to build next
```

---

### Month 2 — Core Feature Expansion

**Build based on what users actually ask for, not what you assume they want**

```
[ ] Multi-modal memory capture
    - Image capture: take a photo of a whiteboard, business card, handwritten note
    - Use OpenAI Vision API to extract text from images
    - Store extracted text as embeddings (same pipeline as text)

[ ] Conversation memory
    - Automatically store every chat conversation as memories
    - So the AI remembers what it told the user in previous sessions
    - Implementation: after each chat, processAndStoreText the conversation summary

[ ] Collections / tags
    - Allow users to organise memories into named collections
    - "Work", "Personal", "Ideas", "Books"
    - Add collection_id column to embeddings
    - Filter search by collection

[ ] Web clipper (browser extension)
    - Chrome/Safari extension that saves the current web page to the brain
    - Simpler than it sounds: a button that sends selected text to POST /upload
    - Use the Plasmo framework for cross-browser extension development

[ ] Collaborative brains (Team plan)
    - Allow multiple users to share a brain workspace
    - Useful for teams, couples, co-founders
    - Implementation: add workspace_id to embeddings, users can join workspaces
    - Price point: $15/month for up to 5 users
```

---

### Month 3 — Power User Features

```
[ ] Memory graph visualisation
    - Show connections between related memories as a visual graph
    - Use D3.js (web) or react-native-svg for mobile
    - Memories with high cosine similarity are connected with edges

[ ] Smart daily digest
    - Every morning: generate a brief AI summary of recent memories
    - "Yesterday you added 3 memories about your project timeline and 2 about Sarah's feedback"
    - Sent as a push notification with a tap-to-read CTA

[ ] Calendar integration
    - Connect to Google Calendar or Apple Calendar
    - Automatically create memories from calendar events
    - "Meeting with Sarah at 2pm — automatically remembered"

[ ] Export to Notion/Obsidian
    - Let users export their brain to Notion pages or Obsidian markdown
    - Good for users who have existing knowledge management systems
    - Builds trust: "you can always get your data out"

[ ] AI-generated memory summaries
    - Once a week: AI generates a 3-sentence summary of everything learned that week
    - Stored as a special "weekly digest" memory type
    - Helps users see their own growth and learning over time
```

---

### Technical Debt to Address (Month 2)

These were deferred for MVP speed but should be fixed as you grow:

```
[ ] Replace ivfflat with hnsw index (when > 500,000 embeddings)
    DROP INDEX idx_embeddings_vector;
    CREATE INDEX idx_embeddings_vector ON embeddings
    USING hnsw (vector vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);

[ ] Add request ID tracing
    - Generate a unique request ID for each API call
    - Include it in all logs for that request
    - Return it in error responses so users can report it

[ ] Add database connection pooling
    - Enable PgBouncer in Supabase settings
    - Prevents connection exhaustion under load

[ ] Add API response caching
    - Cache frequent identical search queries (Redis or in-memory LRU)
    - Same user asking the same question twice should not hit OpenAI twice

[ ] Add end-to-end tests
    - Use Detox for React Native E2E testing
    - Test the critical path: register → upload → ask → get correct answer

[ ] Add input sanitisation library
    - Replace manual regex with a proper sanitisation library (DOMPurify for HTML, validator.js for inputs)

[ ] Restrict CORS to your actual domain
    - Currently allows all origins (*)
    - In production: allow only your Expo app's origin
```

---

### App Store Submission (Month 2)

When you are ready to publish publicly:

**Google Play Store:**
```
[ ] Create Google Play developer account ($25 one-time fee)
[ ] Build production AAB: eas build --platform android --profile production
[ ] Prepare store listing:
    - App name, short description (80 chars), full description
    - Screenshots: at least 2, ideally 4-8 showing key features
    - Feature graphic: 1024x500 banner
    - Privacy policy URL (required — host a simple one on GitHub Pages)
[ ] Submit for review (usually 1-3 days)
```

**Apple App Store:**
```
[ ] Create Apple Developer account ($99/year)
[ ] Build production IPA: eas build --platform ios --profile production
[ ] Prepare store listing (same requirements as Google)
[ ] Submit for review via App Store Connect (usually 1-2 days)
[ ] Privacy policy required
[ ] If app collects personal data: complete App Privacy labels
```

**Privacy Policy (Required for Both Stores):**
At minimum, it must state:
- What data you collect (email, memories/notes, usage data)
- How you store it (Supabase — hosted by Supabase Inc.)
- Whether you share it with third parties (OpenAI for embeddings, Google for AI responses)
- How users can delete their data (Settings → Delete account)
- How to contact you

Use a free privacy policy generator: app-privacy-policy-generator.firebaseapp.com
