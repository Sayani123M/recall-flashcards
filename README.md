# RECALL — Adaptive Learning System

A full-stack MERN spaced-repetition platform with a dark editorial interface, JWT authentication, MongoDB persistence, review scheduling, study sessions and analytics.

## Stack
- React + Vite + JavaScript
- Node.js + Express
- MongoDB + Mongoose
- JWT + bcrypt
- Recharts + Framer Motion

## Run locally
1. Install Node.js 20+ and MongoDB (local or Atlas).
2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_ORIGIN`.
3. From the repository root run `npm install`.
4. Run `npm run dev`.
5. Client: http://localhost:5173 · API: http://localhost:4000

## Demo data
After registering, use **Load sample workspace** from the empty dashboard to create an example deck and cards for your own account. This uses the real API and database.

## Architecture
`client/` contains the React SPA. `server/` contains Express routes, Mongoose models, auth middleware, analytics and the scheduling service. Review scheduling is calculated on the server and each answer is stored as an immutable ReviewLog before the card's scheduling state is updated.

## Scheduling model
RECALL uses an SM-2-inspired four-grade scheduler (Again / Hard / Good / Easy). It stores interval, ease factor, repetition count, due date, lapse count and review history. The implementation is intentionally transparent and configurable; it is not a claim of clinical or scientifically validated optimality.

## API overview
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET|POST /api/decks`, `GET|PUT|DELETE /api/decks/:id`
- `GET|POST /api/decks/:id/cards`, `PUT|DELETE /api/cards/:id`
- `GET /api/study/queue`, `POST /api/study/review`, `POST /api/study/sessions`, `POST /api/study/sessions/:id/complete`
- `GET /api/analytics/overview`, `/activity`, `/decks`, `/retention`

## Production checklist
Set strong secrets, use MongoDB Atlas with network access restricted, configure HTTPS and an allowed client origin, add rate limiting/monitoring, and deploy client and API. No cloud credentials are included. A live public URL requires your hosting and database accounts.
Link: https://recall-flashcards-ruddy.vercel.app/
