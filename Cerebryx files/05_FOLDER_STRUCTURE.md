# Folder Structure — Cerebryx

> Scaffold this exact structure on Day 1 before writing any code.

---

## Complete Monorepo Tree

```
cerebryx/
│
├── .gitignore
├── README.md
│
├── /backend
│   ├── package.json
│   ├── .env                    ← never commit
│   ├── .env.example            ← commit this
│   ├── server.js               ← Express app entry point
│   │
│   ├── /config
│   │   ├── db.js               ← Supabase client
│   │   ├── openai.js           ← OpenAI client
│   │   └── gemini.js           ← Gemini client
│   │
│   ├── /middleware
│   │   ├── auth.js             ← JWT verification middleware
│   │   ├── rateLimiter.js      ← express-rate-limit config
│   │   └── errorHandler.js     ← Global error handler
│   │
│   ├── /routes
│   │   ├── auth.routes.js      ← /auth/register, /auth/login, /auth/refresh
│   │   ├── chat.routes.js      ← /chat (POST, GET /messages)
│   │   ├── upload.routes.js    ← /upload
│   │   ├── search.routes.js    ← /search
│   │   ├── memory.routes.js    ← /memories, /memories/:id
│   │   ├── account.routes.js   ← DELETE /account, GET /export
│   │   ├── notify.routes.js    ← /notify/test, push token registration
│   │   └── health.routes.js    ← GET /health
│   │
│   ├── /services
│   │   ├── auth.service.js     ← register, login, token logic
│   │   ├── embedding.service.js ← chunking, generateEmbedding, storeEmbedding
│   │   ├── search.service.js   ← semantic search, dedup, compress
│   │   ├── ai.service.js       ← Gemini prompt builder + streaming
│   │   ├── ingest.service.js   ← text cleaning + ingestion pipeline
│   │   └── notify.service.js   ← push notification logic + cron job
│   │
│   └── /utils
│       ├── chunker.js          ← text chunking logic
│       ├── hasher.js           ← SHA256 chunk deduplication
│       ├── tokenCounter.js     ← approximate token counting
│       └── logger.js           ← Pino logger instance
│
├── /mobile
│   ├── package.json
│   ├── app.json                ← Expo config (name, icons, bundle ID)
│   ├── eas.json                ← EAS Build config
│   ├── .env                    ← never commit (EXPO_PUBLIC_ vars)
│   ├── .env.example            ← commit this
│   ├── App.js                  ← Root component, ThemeProvider, Navigator
│   │
│   ├── /src
│   │   │
│   │   ├── /config
│   │   │   ├── theme.js        ← Design system (colors, type, spacing)
│   │   │   ├── api.js          ← Axios instance with JWT interceptor
│   │   │   └── constants.js    ← App-wide constants
│   │   │
│   │   ├── /context
│   │   │   ├── ThemeContext.js ← Dark/light mode provider
│   │   │   └── AuthContext.js  ← Auth state provider
│   │   │
│   │   ├── /navigation
│   │   │   ├── RootNavigator.js    ← Auth vs App routing
│   │   │   ├── AuthNavigator.js    ← Onboarding, Login, Register stack
│   │   │   └── AppNavigator.js     ← Tab navigator (Home, Chat, Upload, Settings)
│   │   │
│   │   ├── /screens
│   │   │   ├── onboarding/
│   │   │   │   ├── OnboardingScreen.js   ← 3-slide intro
│   │   │   │   └── SeedBrainScreen.js    ← First memory entry
│   │   │   ├── auth/
│   │   │   │   ├── LoginScreen.js
│   │   │   │   └── RegisterScreen.js
│   │   │   ├── home/
│   │   │   │   └── HomeScreen.js         ← Recent memories overview
│   │   │   ├── chat/
│   │   │   │   └── ChatScreen.js         ← AI chat with streaming
│   │   │   ├── upload/
│   │   │   │   └── UploadScreen.js       ← Paste or voice note
│   │   │   ├── timeline/
│   │   │   │   └── TimelineScreen.js     ← Memory timeline
│   │   │   └── settings/
│   │   │       └── SettingsScreen.js     ← Account, data, danger zone
│   │   │
│   │   ├── /components
│   │   │   ├── ui/
│   │   │   │   ├── Button.js             ← Reusable button with haptic
│   │   │   │   ├── TextInput.js          ← Themed text input
│   │   │   │   ├── LoadingSpinner.js     ← Activity indicator
│   │   │   │   ├── EmptyState.js         ← Empty state with CTA
│   │   │   │   └── Toast.js              ← Brief notification overlay
│   │   │   ├── chat/
│   │   │   │   ├── MessageBubble.js      ← User/AI bubble component
│   │   │   │   ├── TypingIndicator.js    ← Animated 3-dot indicator
│   │   │   │   ├── SourcesAccordion.js   ← Collapsible memory citations
│   │   │   │   └── ChatInput.js          ← Text + voice input bar
│   │   │   ├── memory/
│   │   │   │   ├── MemoryCard.js         ← Single memory in timeline
│   │   │   │   └── MemoryModal.js        ← Full memory detail view
│   │   │   └── voice/
│   │   │       └── VoiceInputButton.js   ← Hold to record component
│   │   │
│   │   ├── /hooks
│   │   │   ├── useAuth.js        ← Auth state hook
│   │   │   ├── useTheme.js       ← Theme access hook
│   │   │   ├── useChat.js        ← Chat state + SSE streaming hook
│   │   │   └── useVoice.js       ← Voice recording + transcription hook
│   │   │
│   │   └── /utils
│   │       ├── storage.js        ← expo-secure-store wrappers
│   │       ├── formatting.js     ← Date, text formatting helpers
│   │       └── permissions.js    ← Mic + notification permission helpers
│   │
│   └── /assets
│       ├── icon.png              ← 1024x1024 app icon
│       ├── splash.png            ← Splash screen
│       └── adaptive-icon.png     ← Android adaptive icon
│
└── /docs
    ├── ARCHITECTURE.md
    ├── DATABASE_SCHEMA.md
    ├── API_ROUTES.md
    └── DEPLOYMENT.md
```

---

## Key Files to Create on Day 1

These are the minimum files needed before Gemini starts generating code:

```
cerebryx/
├── .gitignore
├── /backend/.env.example
├── /backend/package.json
├── /mobile/.env.example
├── /mobile/package.json
├── /mobile/app.json
```

---

## package.json — Backend

```json
{
  "name": "cerebryx-backend",
  "version": "1.0.0",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "test": "jest"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.x",
    "@google/generative-ai": "^0.x",
    "openai": "^4.x",
    "express": "^4.x",
    "express-rate-limit": "^7.x",
    "jsonwebtoken": "^9.x",
    "bcrypt": "^5.x",
    "pino": "^8.x",
    "pino-http": "^9.x",
    "node-cron": "^3.x",
    "dodopayments": "^latest",
    "dotenv": "^16.x",
      },
  "devDependencies": {
    "nodemon": "^3.x"
  }
}
```

---

## package.json — Mobile

```json
{
  "name": "cerebryx-mobile",
  "version": "1.0.0",
  "main": "App.js",
  "scripts": {
    "start": "expo start",
    "android": "expo start --android",
    "ios": "expo start --ios",
    "build:android": "eas build --platform android --profile preview"
  },
  "dependencies": {
    "expo": "~53.0.0",
    "expo-status-bar": "~2.0.0",
    "expo-secure-store": "~14.0.0",
    "expo-notifications": "~0.29.0",
    "expo-haptics": "~14.0.0",
    "expo-av": "~15.0.0",
    "expo-share-intent",
      "expo-web-browser": "~2.x",
    "expo-linking": "~7.0.0",
    "react": "18.3.x",
    "react-native": "0.76.x",
    "react-native-reanimated": "~3.x",
    "@react-navigation/native": "^6.x",
    "@react-navigation/stack": "^6.x",
    "@react-navigation/bottom-tabs": "^6.x",
    "axios": "^1.x"
  }
}
```

---

## app.json — Mobile (Expo Config)

```json
{
  "expo": {
    "name": "Cerebryx",
    "slug": "cerebryx",
    "scheme": "cerebryx",
    "newArchEnabled": true,
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#1B2B4B"
    },
    "ios": {
      "bundleIdentifier": "com.yourname.cerebryx",
      "supportsTablet": false
    },
    "android": {
      "package": "com.yourname.cerebryx",
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#1B2B4B"
      },
      "permissions": [
        "RECORD_AUDIO",
        "RECEIVE_BOOT_COMPLETED",
        "VIBRATE"
      ]
    },
    "plugins": [
      "expo-secure-store",
      "expo-notifications",
      [
        "expo-av",
        { "microphonePermission": "Allow Cerebryx to record your voice notes." }
      ],
      "expo-share-intent",
    ]
  }
}
```

---

## .gitignore (Root)

```
# Environment
.env
.env.local
.env.production
.env.development

# Dependencies
node_modules/
.npm

# Expo / React Native
.expo/
dist/
web-build/
*.jks
*.p8
*.p12
*.key
*.mobileprovision
*.orig.*

# Build artifacts
/backend/build
/mobile/build

# Logs
*.log
npm-debug.log*

# OS
.DS_Store
Thumbs.db

# IDE
.vscode/
.idea/
```
