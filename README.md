# Cerebryx

> Your open-source personal AI memory system: a second brain that actually remembers.

## What is Cerebryx?

A mobile-first, open-source personal AI memory system. Store notes, conversations, and documents. Ask questions and get AI-powered answers grounded in *your own data*, with citations you can check.

## Tech Stack

- **Mobile:** React Native + Expo
- **Backend:** Node.js + Express
- **Database:** Supabase (PostgreSQL + pgvector)
- **Embeddings:** OpenAI text-embedding-3-small (1536 dims)
- **AI Chat:** Gemini API (streaming)
- **Hosting:** Render.com + Expo EAS Build

## Getting Started

You'll need Node.js, a Supabase project, an OpenAI API key and a Gemini API key.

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

## Contributing

Issues and pull requests are welcome. For major changes, please open an issue first.

## Security

Please report vulnerabilities privately to the maintainer, not in public issues.

## License

Copyright © 2026 Lighthouse Tech Solutions.

Licensed under the [GNU Affero General Public License v3.0](LICENSE).
