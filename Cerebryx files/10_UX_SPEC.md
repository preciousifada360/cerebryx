# UX Specification — Cerebryx

> This document defines every user-facing experience decision in the app.
> Reference this when building screens and when reviewing Gemini's output.

---

## Design Philosophy

**Three words that must describe every screen:** Calm. Intelligent. Personal.

- **Calm** — no aggressive colors, no panic-inducing empty states, no jarring transitions
- **Intelligent** — the UI anticipates what the user needs next, surfaces the right actions
- **Personal** — this app holds someone's private thoughts. It must feel safe and trusted.

---

## Onboarding Flow

### Purpose
Give users enough context to trust the app before asking them to put anything into it.
The "seed your brain" step is the most important moment in the entire onboarding.
If their first AI response uses their own data, they will immediately understand the app's value.

### Screen 1 — Welcome
- Headline: "Meet Cerebryx"
- Subtitle: "Everything you think, say, or discover — remembered forever."
- Icon: 🧠 (or a custom SVG brain icon from your icon set)
- CTA: "Next →"

### Screen 2 — The Power
- Headline: "Just ask"
- Subtitle: "Search your memory using natural language. No folders, no tags, no searching."
- Icon: 💬
- Show a small UI mock of a chat bubble: "What did I decide about the pricing model?"
- CTA: "Next →"

### Screen 3 — Low Friction
- Headline: "Start small"
- Subtitle: "Paste a few notes to get started. Your brain grows with you."
- Icon: ✨
- CTA: "Get started →"

### Seed Brain Screen
- Headline: "Add your first memory"
- Subtitle: "Paste anything — a meeting note, an idea, something you don't want to forget."
- Input placeholder (pre-filled, disappears on tap):
  > "Example: Weekly sync with the team. Key decisions: launch pushed to Q3, Sarah is leading the design sprint. Budget approved for new tools — need to decide by end of month."
- Primary CTA: "Save to my brain →"
- Secondary: "Skip for now" (small, below button, in textSecondary)

**Behaviour:** The input should feel large and generous. minHeight: 160. The user should feel like they're being invited to write, not filling in a form.

---

## Navigation Architecture

```
Root
 ├── Onboarding (shown once, flag stored in secure storage)
 │    ├── OnboardingScreen (3 slides)
 │    └── SeedBrainScreen
 │
 ├── Auth (shown when no valid token)
 │    ├── LoginScreen
 │    └── RegisterScreen
 │
 └── App (shown when authenticated)
      ├── Tab: Home      (house icon)
      ├── Tab: Chat      (message icon)
      ├── Tab: Upload    (upload icon)
      └── Tab: Settings  (settings icon)
```

**Tab bar rules:**
- Active tab: primary color icon + label
- Inactive tabs: textTertiary icon, no label
- Tab bar background: surface color (adapts to dark mode)
- Thin top border (0.5px, border color) to visually separate from content

---

## Screen Specifications

### Home Screen
**Purpose:** Give the user a quick sense of how their brain is growing.

Content:
- Header: "Good morning, [first name if available, else just "Good morning"]"
- Subheader: "Your brain has X memories"
- Section: "Recent memories" — last 3 MemoryCard components
- Section: "Ask your brain" — large tappable input that navigates to Chat
- Empty state: if no memories, show onboarding-style prompt to add first memory

### Chat Screen
**Purpose:** The core interaction. Ask → retrieve → answer.

Layout (bottom to top):
- ChatInput bar (fixed at bottom, above keyboard)
- FlatList of messages (inverted — newest at bottom)
- Empty state when no messages

Empty state:
- Icon: 💬
- Title: "Ask your brain anything"
- Subtitle: "Add some notes first so your brain has something to remember."
- CTA: "Add my first memory" → navigates to Upload tab

Message bubble rules:
- User: right-aligned, primary color bg, white text
- AI: left-aligned, surface bg, textPrimary text
- Border radius: theme.borderRadius.lg on all corners
- User bubbles: top-right corner is square (visual convention)
- AI bubbles: top-left corner is square
- Timestamp: textTertiary, typography.xs, below bubble, right-aligned

TypingIndicator:
- Show immediately when user sends message (before first token arrives)
- 3 dots, left-aligned (same position as AI bubble)
- Dots animate: dot 1 fades in (0→1 opacity, 200ms), then dot 2 (200ms delay), then dot 3 (400ms delay), then all fade out, repeat
- Disappear the moment the first token arrives (replace with streaming bubble)

Streaming:
- Text appears character by character in the AI bubble
- No loading spinner during streaming (TypingIndicator handles pre-stream wait)
- Cursor blink at end of streaming text (optional but nice)

SourcesAccordion (below AI message):
- Default: collapsed → "Based on 3 memories ›" in textSecondary, typography.sm
- Tapped: expands to show source cards
- Each source card: snippet (80 chars), date in muted text, similarity % as a subtle badge
- Tapping a source: navigates to Chat with that snippet pre-filled (so user can ask follow-up)

ChatInput:
- Text input: multiline, maxHeight 120 (grows with content, then scrolls)
- Send button: right side, primary color, disabled/greyed when empty
- Voice button: left side, mic icon
- The bar has a top border and surface background

### Upload Screen
**Purpose:** The primary memory input method.

Layout:
- Large TextInput (scrollable, minHeight 200)
- Character counter: "X / 50,000" (right-aligned, textTertiary)
- Voice button: below the input, centered — "or record a voice note"
- "Save to brain" primary button
- Loading state: button shows spinner + "Saving..." text
- Success: Toast slides in from top: "✓ Saved! X memories added"
- Error: inline error below button

Placeholder text (visible before user types, disappears on focus):
> "Paste anything — meeting notes, ideas, a message you want to remember, a conversation you had. Your brain will learn from it."

### Memory Timeline Screen
**Purpose:** Show the user their brain growing over time. Make them feel the value accumulating.

Layout:
- Header: "Your Brain"
- Subheader: "X memories" — this number should update in real time
- SectionList grouped by: Today | Yesterday | This Week | This Month | Older
- Each section header: textSecondary, typography.sm, uppercase with letter-spacing
- Pull-to-refresh

MemoryCard:
- First 120 characters of chunk_text, truncated with "..."
- Footer: date (formatted "Apr 12") | source_label badge | "Retrieved X times"
- source_label badge: small pill with background tint (different color per source type)
- Tap: opens MemoryModal
- Long press: shows action sheet with "Copy text" and "Delete memory"

MemoryModal (bottom sheet):
- Slide up from bottom with spring animation
- Drag handle at top
- Full chunk_text — scrollable if long
- Metadata row: date, source_label, retrieval count
- CTA: "Ask about this →" (pre-fills Chat input with a question about this memory)
- Danger: "Delete memory" in error color, with confirmation

### Settings Screen
**Purpose:** Give the user control and transparency over their data.

Sections:
1. **Account** — email (non-tappable), Logout
2. **My Brain** — total memories, last memory date, storage estimate
3. **Data** — Export data, Clear all memories
4. **Danger Zone** — Delete account
5. **About** — App version, Privacy note

Privacy note text:
> "Your memories are stored securely in your personal database. They are only used to answer your questions and are never shared or used for training."

Delete account confirmation:
- Step 1: "This will permanently delete your account and all your memories. This cannot be undone."
- Step 2: TextInput — "Type DELETE to confirm"
- The delete button is disabled until the user types exactly "DELETE"

---

## Empty States

Every list or content area must have a designed empty state. Never show a blank screen.

| Screen | Icon | Title | Subtitle | CTA |
|--------|------|-------|---------|-----|
| Chat | 💬 | Ask your brain anything | Add some notes first so your brain has something to remember | Add my first memory |
| Timeline | 🧠 | Your brain is empty | Start by uploading some notes, or just have a conversation | Add your first memory |
| Home (no recent) | ✨ | Nothing yet | Your recent memories will appear here | Add a memory |

---

## Toast Notifications

Used for brief confirmations. Never block the UI — these appear at the top and disappear.

| Trigger | Message | Type | Duration |
|---------|---------|------|----------|
| Upload success | "✓ Saved! X memories added" | success | 3s |
| Share sheet save | "✓ Added to your brain" | success | 2s |
| Upload error | "Failed to save. Try again." | error | 4s |
| Memory deleted | "Memory deleted" | info | 2s |
| All memories cleared | "All memories cleared" | info | 3s |
| Voice transcription error | "Couldn't hear that. Try again." | error | 3s |

Toast position: top of screen, below status bar
Animation: slide in from top (spring), auto-dismiss after duration (fade out)

---

## Voice Input UX

### VoiceInputButton States

| State | Visual | Haptic |
|-------|--------|--------|
| Idle | Mic icon, border | None |
| Recording | Pulsing red dot + mic, "Recording..." | Light on start |
| Transcribing | Spinner + "Transcribing..." | None |
| Error | Brief error state | Error haptic |

### Permissions
- First use: system permission dialog appears automatically
- If denied: show an explanation card (not an alert):
  > "Voice input needs microphone access. Go to Settings → Cerebryx → Microphone to enable it."
- Never ask for permission more than once per session after a denial

---

## Haptic Feedback Map

| Action | Haptic type |
|--------|-------------|
| Send chat message | Light impact |
| Memory saved successfully | Success notification |
| Upload completed | Success notification |
| Memory deleted | Warning notification |
| Account deleted | Heavy impact |
| Voice recording starts | Light impact |
| Button press | Light impact |
| Error | Error notification |

---

## Animation Principles

**All animations must feel native, not gamified.**

| Element | Animation | Duration | Easing |
|---------|-----------|----------|--------|
| New chat bubble | Translate Y +16 → 0, Opacity 0 → 1 | 200ms | Ease out quad |
| Button press | Scale 1 → 0.92 → 1 | Spring (stiff 300, damp 20) | Spring |
| Toast slide in | Translate Y -60 → 0 | 280ms | Spring |
| Modal sheet | Translate Y screen → 0 | Spring (stiff 200, damp 25) | Spring |
| Tab switch | Opacity cross-fade | 150ms | Ease in out |
| TypingIndicator | Staggered opacity 0 → 1 | 200ms each, 200ms stagger | Ease in out |

**Rules:**
- No bouncy animations on destructive actions (delete, clear)
- No animations longer than 350ms
- Every animation has a reduced-motion fallback (check AccessibilityInfo.isReduceMotionEnabled)

---

## Dark Mode Rules

- Never use pure black (#000000) as background. Use #0F0F12.
- All colors come from theme.js — if something looks wrong in dark mode, a color is hardcoded somewhere
- Primary brand color stays the same in dark mode (don't change it)
- Accent color may be slightly lightened for visibility on dark backgrounds
- Shadows become less opaque in dark mode (they're barely visible anyway)
- Status bar: light-content in dark mode, dark-content in light mode (expo-status-bar)

---

## Accessibility

- All interactive elements must have accessibilityLabel
- Color is never the only way to convey meaning (pair with icons or text)
- Minimum touch target: 44x44 points (Apple HIG standard)
- Text inputs must have labels (visible or accessibilityLabel)
- All animations respect the system's reduce motion setting
