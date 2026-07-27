# PathAI Backend

> AI-powered adaptive learning platform backend — parses course syllabi into concept dependency graphs, generates diagnostic quizzes, and builds personalized remediation roadmaps.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 20+ |
| Framework | Express 4 |
| Database | PostgreSQL 16 |
| ORM/Query | Knex.js |
| AI | Anthropic Claude 3.5 Sonnet |
| Validation | Zod |
| Auth | JWT (jsonwebtoken + bcryptjs) |
| PDF Parsing | pdf-parse |
| Rate Limiting | Bottleneck (Claude) + express-rate-limit (HTTP) |
| Cache | lru-cache (in-process) |

---

## Quick Start

### 1. Prerequisites

- Node.js ≥ 18
- Docker + Docker Compose (for PostgreSQL) **OR** an existing PostgreSQL instance

### 2. Clone & install

```bash
cd backend
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env and fill in:
#   ANTHROPIC_API_KEY=sk-ant-...
#   JWT_SECRET=<long random string>
```

### 4. Start PostgreSQL

```bash
# From the project root (one directory above backend/)
docker compose up -d
# Wait ~10 seconds for the DB to be ready
```

### 5. Run migrations + seed presets

```bash
npm run setup
# Equivalent to: npm run migrate && npm run seed
```

### 6. Start the dev server

```bash
npm run dev
# Server starts at http://localhost:3001
```

Health check:
```bash
curl http://localhost:3001/health
```

---

## API Reference

### Auth

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | — | Create account, returns JWT |
| POST | `/api/auth/login` | — | Login, returns JWT |
| GET | `/api/auth/me` | Required | Current user info |

**Signup body:**
```json
{ "email": "user@example.com", "password": "secure123", "display_name": "Alice" }
```

**Login body:**
```json
{ "email": "user@example.com", "password": "secure123" }
```

**Response:**
```json
{ "token": "eyJ...", "user": { "id": "uuid", "email": "...", "display_name": "..." } }
```

Use token as `Authorization: Bearer <token>` on subsequent requests.

---

### Syllabi

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/syllabi` | Optional | List user's uploaded syllabi |
| GET | `/api/syllabi/presets` | — | List the 3 built-in sample syllabi |
| POST | `/api/syllabi/presets/:key/load` | — | Load a preset instantly (no LLM) |
| POST | `/api/syllabi/upload/pdf` | Optional | Upload PDF (multipart, ≤15MB) |
| POST | `/api/syllabi/upload/text` | Optional | Upload raw text |
| POST | `/api/syllabi/:id/parse` | Optional | Parse syllabus → concept DAG via Claude |
| GET | `/api/syllabi/:id/graph` | Optional | Get DAG (cached) |
| POST | `/api/syllabi/:id/generate-quiz` | Optional | Generate diagnostic quiz via Claude |
| POST | `/api/syllabi/:id/generate-roadmap` | Optional | Generate personalized roadmap |
| GET | `/api/roadmap/syllabi/:id` | Optional | Get current roadmap state |

**Preset keys:** `dsa`, `compiler`, `ml`

**Upload PDF:**
```bash
curl -X POST http://localhost:3001/api/syllabi/upload/pdf \
  -H "Authorization: Bearer <token>" \
  -F "file=@syllabus.pdf" \
  -F "title=My Course Syllabus"
```

**Upload raw text:**
```json
POST /api/syllabi/upload/text
{ "title": "Algorithms 101", "raw_text": "Week 1: Arrays and Strings..." }
```

**Parse (triggers Claude):**
```bash
curl -X POST http://localhost:3001/api/syllabi/<id>/parse
```

**DAG response:**
```json
{
  "syllabus": { "id": "...", "title": "...", "status": "ready" },
  "nodes": [
    { "id": "uuid", "name": "Arrays", "difficulty_level": "beginner", "in_degree": 0 }
  ],
  "edges": [
    { "from": "uuid-arrays", "to": "uuid-linked-lists" }
  ],
  "cycles_removed": 0
}
```

---

### Quiz

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/quiz/syllabus/:syllabusId` | Fetch quiz questions (no answers) |
| POST | `/api/quiz/:quizId/submit` | Submit answer, get scored |
| GET | `/api/quiz/syllabus/:syllabusId/gaps/:userId` | Get gap analysis with DAG propagation |

**Submit answer:**
```json
POST /api/quiz/<quizId>/submit
{ "selected_answer": "B) O(log n)", "user_id": "optional-uuid" }
```

**Response:**
```json
{
  "is_correct": true,
  "correct_answer": "B) O(log n)",
  "explanation": "Binary search halves the search space each iteration...",
  "concept_id": "uuid"
}
```

---

### Roadmap

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/syllabi/:id/generate-roadmap` | Generate personalized roadmap (Claude) |
| GET | `/api/roadmap/syllabi/:id?user_id=` | Get roadmap with node statuses |
| PATCH | `/api/roadmap/:nodeId/progress` | Update node status |

**Node statuses:** `locked` → `available` → `in_progress` → `completed`

**Update progress:**
```json
PATCH /api/roadmap/<nodeId>/progress
{ "status": "completed" }
```

---

## Data Model

```
users
  id (uuid PK), email, password_hash, display_name, created_at

syllabi
  id (uuid PK), user_id (FK), title, source_type (pdf|raw_text|preset),
  raw_text, status (pending|parsing|ready|error), category,
  is_preset, preset_key, parse_error, created_at

concepts
  id (uuid PK), syllabus_id (FK), name, description, difficulty_level, order_index

dependencies
  id (uuid PK), syllabus_id (FK), from_concept_id (FK), to_concept_id (FK)

diagnostic_quizzes
  id (uuid PK), syllabus_id (FK), concept_id (FK),
  question, options (jsonb), correct_answer, explanation, difficulty

quiz_attempts
  id (uuid PK), quiz_id (FK), user_id (FK), selected_answer, is_correct, attempted_at

learning_gaps
  id (uuid PK), syllabus_id (FK), concept_id (FK), user_id (FK),
  status (gap|mastered), detected_at
  UNIQUE (syllabus_id, concept_id, user_id)

roadmap_nodes
  id (uuid PK), syllabus_id (FK), concept_id (FK), user_id (FK),
  status (locked|available|in_progress|completed), order_index, remediation_notes
  UNIQUE (syllabus_id, concept_id, user_id)
```

---

## Error Codes

| Code | HTTP | Meaning |
|---|---|---|
| `PDF_PARSE_ERROR` | 400 | Corrupt PDF or image-based PDF with no text |
| `FILE_TOO_LARGE` | 413 | PDF exceeds 15 MB |
| `INVALID_FILE_TYPE` | 415 | Non-PDF uploaded |
| `LLM_INVALID_JSON` | 502 | Claude returned non-JSON after 3 retries |
| `CYCLIC_GRAPH` | 422 | Unresolvable cycle in extracted DAG |
| `PARSE_IN_PROGRESS` | 409 | Parse already running for this syllabus |
| `SYLLABUS_NOT_READY` | 409 | Syllabus must be parsed first |
| `UNAUTHORIZED` | 401 | Missing or invalid JWT |
| `TOKEN_EXPIRED` | 401 | JWT has expired |
| `RATE_LIMITED` | 429 | Too many HTTP requests |
| `LLM_RATE_LIMITED` | 429 | Too many LLM-heavy requests |

---

## Project Structure

```
backend/
├── src/
│   ├── app.js                    # Express app + route mounts
│   ├── config/
│   │   ├── env.js                # Env validation + export
│   │   └── database.js           # Knex singleton
│   ├── db/
│   │   ├── migrations/           # 001–006 migration files
│   │   └── seeds/
│   │       └── 001_presets.js    # DSA, Compiler, ML seed data
│   ├── middleware/
│   │   ├── auth.js               # requireAuth / optionalAuth
│   │   ├── errorHandler.js       # Central error mapping
│   │   └── upload.js             # Multer PDF config
│   ├── modules/
│   │   ├── auth/                 # Signup, login, /me
│   │   ├── syllabi/              # Upload, parse, graph, presets
│   │   ├── quiz/                 # Generate, submit, gap analysis
│   │   └── roadmap/              # Generate, fetch, update progress
│   ├── services/
│   │   ├── claude.js             # Anthropic API + Bottleneck rate limiter
│   │   ├── dagValidator.js       # Kahn's algorithm cycle detection
│   │   ├── pdfParser.js          # pdf-parse wrapper
│   │   └── cache.js              # LRU cache for graphs + quizzes
│   └── validation/
│       └── schemas.js            # Zod schemas for all LLM outputs
├── .env.example
├── docker-compose.yml            # PostgreSQL 16
├── knexfile.js
└── package.json
```

---

## Development Notes

- **Re-parsing**: calling `/parse` again will clear old concepts/edges and re-run Claude. The graph is cached after parsing; invalidated on re-parse.
- **Presets**: the 3 sample syllabi are seeded at DB level. `POST /api/syllabi/presets/dsa/load` returns the full graph instantly — no LLM call.
- **Claude retries**: all LLM calls retry up to 3 times with Zod validation on each attempt.
- **Cycle handling**: Kahn's algorithm validates the DAG; edge-dropping fallback removes cycles automatically before persisting.
- **Anonymous users**: most endpoints work without auth (`optionalAuth`). Quiz attempts and roadmap progress require a `user_id` (either from JWT or request body).
