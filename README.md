# Cerebryx

> Your personal AI memory system — a second brain that actually remembers.

## What is Cerebryx?

A mobile-first personal AI memory system. Store notes, conversations, and documents. Ask questions and get AI-powered answers grounded in *your own data* — with citations, not hallucinations.

## Tech Stack

- **Mobile:** React Native + Expo
- **Backend:** Node.js + Express
- **Database:** Supabase (PostgreSQL + pgvector)
- **Embeddings:** OpenAI text-embedding-3-small (1536 dims)
- **AI Chat:** Gemini API (streaming)
- **Hosting:** Render.com + Expo EAS Build

## Getting Started

### Backend

```bash
cd backend
cp .env.example .env
# Fill in your API keys in .env
npm install
npm run dev
```

### Mobile

```bash
cd mobile
cp .env.example .env
# Set your API base URL in .env
npm install
npx expo start
```

## Project Structure

```
cerebryx/
├── backend/     # Node.js + Express API
├── mobile/      # React Native + Expo app
└── docs/        # Architecture documentation
```

## License

Private — All rights reserved.
