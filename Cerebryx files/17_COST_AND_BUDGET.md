# Cost & Budget Guide — Cerebryx

> Know exactly what you will pay before you pay it.
> All prices are approximate and based on published rates as of May 2026.

---

## Development Cost (Days 1–14)

During development you are the only user. Costs are minimal.

| Service | Dev Cost | Notes |
|---------|---------|-------|
| Supabase | **$0** | Free tier covers all development |
| OpenAI Embeddings | ~**$0.01–0.05** | A few hundred test embeddings |
| Gemini API | ~**$0.02–0.10** | ~100 test chat messages |
| Render | **$0** | Free tier, spins down when idle |
| Expo EAS Build | **$0** | Free tier: 30 builds/month |
| GitHub | **$0** | Free |
| **Total development cost** | **~$0.05–$0.15** | Essentially free |

---

## Per-User Cost Estimate (Monthly)

This is the most important number. It determines when you need to charge users.

### Assumptions per active user/month
- Sends 50 chat messages/day × 30 days = **1,500 messages**
- Uploads 10 notes/week × 4 weeks = **40 notes** (~500 words each)
- Average session: 10 messages/day

### OpenAI Embedding Cost

```
Rate: $0.02 per 1 million tokens
text-embedding-3-small: ~512 tokens per chunk average

Uploads: 40 notes × 3 chunks each = 120 chunks
Chat queries: 1,500 messages × 1 embedding each = 1,500 embeddings
Total: 1,620 embeddings × 512 tokens = ~830,000 tokens

Cost: 0.83M tokens × $0.02/1M = $0.017/user/month
```

**Embedding cost ≈ $0.02/user/month**

---

### Gemini API Cost (Chat Responses)

```
Rate: Check current pricing at ai.google.dev/pricing
gemini-3.1-flash-lite-preview is one of the cheapest models

Estimate per message:
  Input: ~2,000 tokens (context + memories + query)
  Output: ~300 tokens (AI response)

1,500 messages × 2,300 tokens = 3.45M tokens input
1,500 messages × 300 tokens = 450K tokens output

Rough estimate: ~$0.10–$0.30/user/month
(Check current rates — Flash Lite is priced aggressively low)
```

**Gemini cost ≈ $0.15/user/month** (estimate — verify current pricing)

---

### Supabase Cost

```
Free tier: 500MB storage, 2GB bandwidth, 50,000 MAU
Per user storage: ~5MB of embeddings + messages (small)

500 users: still free
5,000 users: likely need Pro plan ($25/month)
  Pro plan includes: 8GB storage, unlimited MAU, daily backups
```

**Supabase cost ≈ $0/month (up to ~2,000 users on free tier)**

---

### Render Cost

```
Free tier: spins down after 15 min inactivity (cold start ~30s)
Starter: $7/month — always on, no cold starts
Standard: $25/month — more RAM for heavier load

For MVP: Start free, upgrade to Starter ($7/month) when you have real users
```

---

## Total Cost Summary

| Users | Monthly Cost | Per-User Cost |
|-------|-------------|--------------|
| 0–10 (dev/beta) | ~$0–$5 | negligible |
| 100 users | ~$15–$30 | $0.15–$0.30 |
| 500 users | ~$90–$165 | $0.18–$0.33 |
| 1,000 users | ~$170–$330 | $0.17–$0.33 |
| 5,000 users | ~$850–$1,650 | $0.17–$0.33 |

**Target pricing for sustainability:** Charge $5–$10/month per user.
At $5/month with $0.30/user cost → **$4.70 margin per user (94%)**

---

## Free Tier Limits — When You Hit Them

### OpenAI
- No hard free tier — pay as you go
- Set a spending limit in platform.openai.com settings
- Recommended: set $10/month limit during development

### Gemini API
- Free tier exists with rate limits (check ai.google.dev for current limits)
- Paid tier starts when you add a payment method

### Supabase Free Tier Limits
| Resource | Free Limit | When Hit |
|----------|-----------|---------|
| Database storage | 500MB | ~100,000 embeddings |
| Monthly bandwidth | 2GB | ~2,000 active users |
| MAU (auth) | 50,000 | Most apps never hit this |

**Action when hitting Supabase limits:** Upgrade to Pro ($25/month)

### Render Free Tier Limits
- **Biggest issue:** spins down after 15 minutes of inactivity
- First request after sleep takes 30–60 seconds (terrible UX)
- **Fix:** Use UptimeRobot (free) to ping /health every 5 minutes
- **Proper fix:** Upgrade to Render Starter ($7/month) — always on

---

## Cost Control Measures (Built Into the Plan)

These are already in your architecture to prevent surprise bills:

| Measure | Where | Protects Against |
|---------|-------|-----------------|
| Rate limiting (20 req/min) | express-rate-limit on /chat | Runaway API costs from a single user |
| Max message length (2,000 chars) | /chat input validation | Huge prompt costs |
| Max upload length (50,000 chars) | /upload input validation | Embedding 1,000-page documents |
| Deduplication | embedding.service.js | Re-embedding the same content |
| Similarity threshold (0.75) | search.service.js | Unnecessary embedding calls for junk queries |
| Max context tokens (2,000) | search.service.js | Oversized Gemini input costs |

---

## Setting Spending Alerts

### OpenAI
1. Go to platform.openai.com → Settings → Billing
2. Set a monthly usage limit: $10 for dev, $50 for early users
3. Set an email alert at 75% of the limit

### Google AI Studio (Gemini)
1. Go to console.cloud.google.com → Billing → Budgets & Alerts
2. Create a budget alert at $20/month

### Supabase
- Free tier has no billing — you will not be charged unexpectedly
- You must manually upgrade to paid plan

---

## Monetisation Path (Post-MVP)

The plan gets you to a working app. Here is how to turn it into a business:

### Option 1 — Freemium
- **Free:** 100 memories/month, 20 questions/day
- **Pro ($5/month):** unlimited memories, unlimited questions
- **Implement:** add a `plan` field to the users table, check it before embedding/searching

### Option 2 — Usage-based
- **Free trial:** first 500 memories free
- **Pay as you go:** $1 per 500 additional memories stored
- **Implement:** count embeddings per user, gate after threshold

### Option 3 — Flat subscription
- **$8/month** for full access
- Simplest to implement and explain
- Dodo Payments + a simple paywall screen is all you need

### Dodo Payments Integration Guide (When Ready)

> Dodo Payments is built specifically for AI-first companies and acts as a Merchant of Record —
> meaning they handle global tax compliance, VAT, and cross-border payment issues for you.
> This is a major advantage over Stripe for a product like Cerebryx that will have global users.

**Why Dodo Payments over other processors:**
- Merchant of Record: they handle tax/VAT in every country automatically
- No 30% App Store fee: payments go through an external browser link, which is legal for SaaS
- Built-in subscription management with webhooks
- Official React Native SDK: `dodopayments-react-native-sdk`
- Node.js SDK: `dodopayments` (direct npm package)
- Test cards available for development (card: `4242 4242 4242 4242`)

**This is a post-MVP feature — do not build it in the 14 days. Validate with real users first.**

#### Integration Architecture for Cerebryx

```
Mobile App                    Cerebryx Backend              Dodo Payments
    │                               │                            │
    │── POST /subscription/create ─►│                            │
    │                               │── Create subscription ────►│
    │                               │   (dodopayments SDK)       │
    │                               │◄── { payment_link } ───────│
    │◄── { payment_link } ──────────│                            │
    │                               │                            │
    │── WebBrowser.openBrowserAsync(payment_link)                │
    │                               │                            │
    │   [User completes payment in browser]                      │
    │                               │                            │
    │◄── Deep link redirect ────────────────────────────────────►│
    │   cerebryx://payment-success                               │
    │                               │                            │
    │                               │◄── Webhook: subscription.active
    │                               │                            │
    │                               │── UPDATE users SET         │
    │                               │   subscription_status='active'
```

#### Step-by-Step Integration

**Step 1 — Accounts and keys:**
1. Sign up at app.dodopayments.com
2. Create a Subscription product in the Dodo dashboard (set your price)
3. Get your API key: Settings → API → Generate key
4. Get your publishable key (for frontend): Settings → API → Publishable key
5. Note your Product ID (format: `pdt_xxxxxxxx`)

**Step 2 — Backend setup:**
```bash
npm install dodopayments
```

Add to `.env`:
```env
DODO_API_KEY=key_test_your_api_key_here        # Use key_live_ in production
DODO_WEBHOOK_SECRET=your_webhook_secret_here
DODO_PRODUCT_ID=pdt_your_product_id_here
CEREBRYX_APP_SCHEME=cerebryx                    # For deep link redirect
```

**Step 3 — Backend subscription endpoint (paste into Gemini):**

```
Create a subscription endpoint for Cerebryx using Dodo Payments Node.js SDK.

Install: npm install dodopayments

Files to create:
- /backend/routes/subscription.routes.js
- /backend/services/subscription.service.js

POST /subscription/create (auth required):
- Import DodoPayments from 'dodopayments'
- Initialize: const dodo = new DodoPayments({ bearerToken: process.env.DODO_API_KEY })
- Create a subscription:
  const subscription = await dodo.subscriptions.create({
    billing: { city: '', country: 'US', state: '', street: '', zipcode: '' },
    customer: { email: req.user.email, name: req.user.email },
    payment_link: true,
    product_id: process.env.DODO_PRODUCT_ID,
    quantity: 1,
    return_url: `${process.env.CEREBRYX_APP_SCHEME}://payment-success`,
  })
- Return: { payment_link: subscription.payment_link }

POST /subscription/webhook (NO auth — Dodo calls this):
- Verify webhook signature using DODO_WEBHOOK_SECRET
- Handle event type 'subscription.active':
  UPDATE users SET subscription_status = 'active', subscription_id = event.data.subscription_id
  WHERE email = event.data.customer.email
- Handle event type 'subscription.cancelled':
  UPDATE users SET subscription_status = 'cancelled' WHERE subscription_id = event.data.subscription_id
- Return 200 immediately to acknowledge receipt

GET /subscription/status (auth required):
- Return: { status: user.subscription_status, plan: user.plan }

Add to Supabase users table:
ALTER TABLE users ADD COLUMN subscription_status TEXT DEFAULT 'free';
ALTER TABLE users ADD COLUMN subscription_id TEXT;
ALTER TABLE users ADD COLUMN plan TEXT DEFAULT 'free';
```

**Step 4 — Mobile payment screen (paste into Gemini):**

```
Add Dodo Payments subscription flow to the Cerebryx React Native app.

Install: npx expo install expo-web-browser expo-linking

Files to create:
- /mobile/src/screens/settings/SubscriptionScreen.js

SubscriptionScreen layout:
- Header: "Upgrade to Cerebryx Pro"
- Feature list showing what Pro unlocks:
  ✓ Unlimited memories
  ✓ Unlimited questions
  ✓ Voice input
  ✓ Share sheet capture
  ✓ Priority AI responses
- Price: "$8/month" (large, centered)
- "Start Pro →" primary button
- "Already subscribed? Restore" text link below

Subscribe flow:
1. Tap "Start Pro →"
2. Show loading state on button
3. POST to /subscription/create with JWT
4. Receive { payment_link } from backend
5. Open payment link: await WebBrowser.openBrowserAsync(payment_link)
6. User completes payment in browser (Dodo's secure checkout)
7. User is redirected back via deep link: cerebryx://payment-success
8. On deep link receipt: call GET /subscription/status
9. If status === 'active': show success screen, update AuthContext, navigate to Chat

Deep link setup in App.js:
- Use expo-linking to listen for cerebryx://payment-success
- When received: call /subscription/status and update the user's plan in state

Also add to app.json:
"scheme": "cerebryx"

Add a subscription gate in the backend auth middleware:
- For POST /chat: if user.subscription_status !== 'active' AND user.message_count_today > 10, return 402
- For POST /upload: if user.subscription_status !== 'active' AND user.memory_count > 100, return 402
- Return clear messages so the mobile app can show the upgrade prompt
```

**Step 5 — Free tier limits to enforce:**
```javascript
// In backend middleware — check before processing
const FREE_TIER_LIMITS = {
  memories_max: 100,           // Total stored memories
  questions_per_day: 10,       // Chat messages per day
};

// Add daily message counter to users table
ALTER TABLE users ADD COLUMN messages_today INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN messages_reset_date DATE DEFAULT CURRENT_DATE;

// In /chat route — before processing:
// If reset_date < today: reset counter
// If free user AND messages_today >= 10: return 402 with upgrade prompt
```

**Step 6 — Test the integration:**
```bash
# Test card number: 4242 4242 4242 4242
# Any future expiry date, any 3-digit CVV
# Use test API key (key_test_) during development
# Switch to live API key (key_live_) before launch

# Test webhook locally using Dodo's webhook testing tool
# Or use ngrok to expose localhost:3000 to Dodo's servers
```

**Dodo Payments docs:** https://docs.dodopayments.com
**React Native guide:** https://dodopayments.com/blogs/add-payments-react-native-expo
