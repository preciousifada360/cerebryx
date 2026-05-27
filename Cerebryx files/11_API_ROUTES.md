# API Routes Reference — Cerebryx

> Complete endpoint reference for the Node.js Express backend.
> All protected routes require: `Authorization: Bearer {accessToken}` header.

---

## Base URL

- **Development:** `http://localhost:3000`
- **Production:** `https://your-app.onrender.com`

---

## Response Format

All responses use JSON. Error responses always follow this format:
```json
{
  "error": "Human readable message",
  "code": "ERROR_CODE"
}
```

---

## Health

### `GET /health`
No auth required.

**Response 200:**
```json
{
  "status": "ok",
  "timestamp": "2026-05-14T09:00:00.000Z",
  "uptime": 3600.5
}
```

---

## Authentication — `/auth`

### `POST /auth/register`
No auth required.

**Request body:**
```json
{
  "email": "user@example.com",
  "password": "minEightChars"
}
```

**Response 201:**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "created_at": "2026-05-14T09:00:00.000Z"
  },
  "accessToken": "eyJ...",
  "refreshToken": "eyJ..."
}
```

**Errors:**
- `409` — Email already registered
- `400` — Invalid email format or password too short

---

### `POST /auth/login`
No auth required.

**Request body:**
```json
{
  "email": "user@example.com",
  "password": "yourpassword"
}
```

**Response 200:**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com"
  },
  "accessToken": "eyJ...",
  "refreshToken": "eyJ..."
}
```

**Errors:**
- `401` — Invalid credentials (same message for wrong email OR wrong password — never reveal which)

---

### `POST /auth/refresh`
No auth required.

**Request body:**
```json
{
  "refreshToken": "eyJ..."
}
```

**Response 200:**
```json
{
  "accessToken": "eyJ...",
  "refreshToken": "eyJ..."
}
```

**Errors:**
- `401` — Invalid or expired refresh token

---

### `POST /auth/logout`
Auth required.

**Response 200:**
```json
{
  "message": "Logged out successfully"
}
```

---

## Chat — `/chat`

### `POST /chat`
Auth required. Rate limited (20 req/min per user).

**Request body:**
```json
{
  "message": "What did I decide about the pricing model?"
}
```

**Response:** Server-Sent Events stream (Content-Type: text/event-stream)

Stream events:
```
data: {"type":"token","text":"Based"}

data: {"type":"token","text":" on"}

data: {"type":"token","text":" your"}

data: {"type":"done","sources":[
  {
    "id": "uuid",
    "snippet": "First 100 characters of the memory chunk...",
    "date_stored": "2026-04-12T10:00:00.000Z",
    "similarity_score": 0.89
  }
]}
```

On error:
```
data: {"type":"error","message":"Failed to generate response"}
```

**Errors:**
- `400` — Message is empty or exceeds 2000 characters
- `429` — Rate limit exceeded
- `401` — Unauthorized

---

### `GET /messages`
Auth required.

**Query params:**
- `limit` (optional, default 50, max 100)
- `before` (optional, ISO timestamp — for pagination)

**Response 200:**
```json
{
  "messages": [
    {
      "id": "uuid",
      "role": "user",
      "content": "What did I decide about pricing?",
      "sources": null,
      "created_at": "2026-05-14T09:01:00.000Z"
    },
    {
      "id": "uuid",
      "role": "assistant",
      "content": "Based on your notes from April...",
      "sources": [
        {
          "id": "uuid",
          "snippet": "pricing model discussion...",
          "date_stored": "2026-04-12T10:00:00.000Z",
          "similarity_score": 0.89
        }
      ],
      "created_at": "2026-05-14T09:01:02.000Z"
    }
  ]
}
```

---

## Memory Upload — `/upload`

### `POST /upload`
Auth required.

**Request body:**
```json
{
  "text": "Your raw text content here. Can be long.",
  "sourceLabel": "meeting notes"
}
```

**Limits:** text max 50,000 characters.

**Response 200:**
```json
{
  "message": "Saved 4 memories.",
  "stored": 4,
  "skipped": 1
}
```

**Errors:**
- `400` — Text is empty or exceeds limit
- `422` — Text too short after cleaning (under 50 chars)

---

## Memories — `/memories`

### `GET /memories`
Auth required.

**Query params:**
- `limit` (optional, default 100)
- `offset` (optional, default 0)
- `sort` (optional: `recent` | `popular`, default `recent`)

**Response 200:**
```json
{
  "memories": [
    {
      "id": "uuid",
      "chunk_text": "Team sync on Monday. Sarah is leading...",
      "created_at": "2026-05-14T09:00:00.000Z",
      "retrieval_count": 3,
      "source_label": "meeting notes"
    }
  ],
  "total": 47
}
```

---

### `DELETE /memories/:id`
Auth required.

Deletes a single memory. Verifies ownership before deleting.

**Response 200:**
```json
{
  "message": "Memory deleted"
}
```

**Errors:**
- `404` — Memory not found or does not belong to this user
- `403` — Attempted to delete another user's memory

---

## Account — `/account`

### `DELETE /account/memories`
Auth required.

Deletes ALL memories for the authenticated user.

**Response 200:**
```json
{
  "deleted": 47
}
```

---

### `DELETE /account`
Auth required.

Permanently deletes the user account and all associated data (CASCADE).

**Response 200:**
```json
{
  "message": "Account deleted permanently"
}
```

---

### `GET /account/export`
Auth required.

Returns all memories as a plain text file.

**Response 200:**
- Content-Type: `text/plain`
- Content-Disposition: `attachment; filename="cerebryx-export.txt"`

**File format:**
```
CEREBRYX EXPORT
Generated: 2026-05-14
Total memories: 47

---

[2026-04-12] meeting notes
Team sync on Monday. Sarah is leading the design sprint...

---

[2026-04-10] manual upload
Pricing model discussion. We decided to go with usage-based pricing...

---
```

---

## Notifications — `/notify`

### `POST /notify/register`
Auth required.

Saves the user's Expo push token.

**Request body:**
```json
{
  "token": "ExponentPushToken[xxxxxx]"
}
```

**Response 200:**
```json
{
  "message": "Push token registered"
}
```

---

### `POST /notify/test`
Auth required.

Sends a test push notification to the authenticated user immediately.

**Response 200:**
```json
{
  "message": "Test notification sent",
  "success": true
}
```

**Errors:**
- `404` — No push token registered for this user

---

## Voice Transcription — `/transcribe`

### `POST /transcribe`
Auth required. (Only needed if using OpenAI Whisper for transcription rather than on-device)

**Request:** multipart/form-data with `audio` file field.

**Response 200:**
```json
{
  "transcript": "Call Sarah tomorrow about the proposal"
}
```

**Errors:**
- `400` — No audio file provided
- `422` — Audio too short or could not be transcribed

---

## Error Codes Reference

| HTTP | Code | Meaning |
|------|------|---------|
| 400 | INVALID_INPUT | Request body missing or malformed |
| 400 | TEXT_TOO_SHORT | Text too short to process |
| 400 | TEXT_TOO_LONG | Text exceeds maximum length |
| 401 | UNAUTHORIZED | Missing or invalid token |
| 401 | TOKEN_EXPIRED | Access token has expired (try refresh) |
| 403 | FORBIDDEN | Authenticated but not allowed this action |
| 404 | NOT_FOUND | Resource does not exist |
| 409 | CONFLICT | Email already registered |
| 422 | UNPROCESSABLE | Input valid but cannot be processed |
| 429 | RATE_LIMITED | Too many requests — wait and retry |
| 500 | SERVER_ERROR | Unexpected server error |
| 503 | SERVICE_UNAVAILABLE | Upstream API (Gemini/OpenAI) unreachable |

---

## Rate Limits

| Endpoint | Limit | Window | Key |
|----------|-------|--------|-----|
| `POST /chat` | 20 requests | 1 minute | Per user ID |
| `POST /upload` | 10 requests | 1 minute | Per user ID |
| `POST /auth/register` | 5 requests | 1 hour | Per IP |
| `POST /auth/login` | 10 requests | 15 minutes | Per IP |
| All others | 100 requests | 1 minute | Per user ID |

---

## Authentication Flow Diagram

```
Mobile App                    Backend                    Supabase
    │                             │                          │
    │─── POST /auth/register ────►│                          │
    │                             │── bcrypt hash ──────────►│
    │                             │── INSERT users ─────────►│
    │◄── { accessToken, refreshToken } ──────────────────────│
    │                             │                          │
    │── Store tokens in           │                          │
    │   expo-secure-store         │                          │
    │                             │                          │
    │─── POST /chat (Bearer) ────►│                          │
    │                             │── verify JWT ────────────│
    │                             │── extract userId ────────│
    │                             │── all queries use userId─►│
    │◄── SSE stream ──────────────│                          │
    │                             │                          │
    │─── (access token expires) ──│                          │
    │─── POST /auth/refresh ─────►│                          │
    │◄── new { accessToken, refreshToken } ──────────────────│
```
