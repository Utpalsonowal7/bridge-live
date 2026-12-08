# Bridge Backend

Backend foundation for Bridge, a multilingual group-call app. This first slice creates call rooms, issues short-lived LiveKit join tokens, reports room occupancy, and exposes dependency health. PostgreSQL runs outside Docker using a local or hosted database URL. Redis runs in Docker for local development.

## Stack

- Node.js 22 and TypeScript with Express 5
- Drizzle ORM and Drizzle Kit for the PostgreSQL schema and database changes
- External PostgreSQL for durable room records
- Docker Redis for shared API rate limits
- LiveKit SFU for WebRTC audio/video transport

## Start locally

Run these commands from this `backend` folder.

1. Copy `.env.example` to `.env`. Point `DATABASE_URL` at a running local PostgreSQL database or paste in your managed PostgreSQL connection string. Set your LiveKit URL, API key, and API secret.
   - For local PostgreSQL, create a database named `bridge` and use the sample URI in `.env.example` with your local username and password.
   - For hosted PostgreSQL, use the connection URI from your provider. Add `?sslmode=require` if the provider requires TLS.
2. Start Redis:

   ```powershell
   docker compose --env-file .env up -d redis
   ```

3. Install the backend dependencies, generate and apply the initial schema migration, and start the API:

   ```powershell
   npm install
   npm run db:generate
   npm run db:migrate
   npm run dev
   ```

For later schema changes, edit `src/db/schema.ts`, then use `npm run db:generate` and `npm run db:migrate` again.

The API listens on `http://localhost:4000` by default. PostgreSQL stays at the address in `DATABASE_URL`.

## API

- `GET /health/live` — process liveness
- `GET /health/ready` — PostgreSQL and Redis readiness
- `POST /api/v1/rooms` — create a room (maximum 10 participants)
- `GET /api/v1/rooms/:roomId` — room details and current occupancy
- `POST /api/v1/rooms/:roomId/token` — issue a 10-minute participant token

Create a room:

```json
{
  "title": "Design sync",
  "maxParticipants": 10
}
```

Request a join token:

```json
{
  "displayName": "Asha"
}
```

The room limit is also configured on the LiveKit room, so the media server enforces capacity when participants actually connect. Participant identities and LiveKit room names are opaque UUID-based values; display names are passed separately for the call UI.

The browser client in `../frontend` uses these room and token endpoints to join LiveKit calls. Overlap detection, captions, and translation are planned follow-up milestones.

Async route handlers throw `ApiError` values directly. Express 5 forwards rejected route promises to the central error handler, so there is no `asyncHandler` wrapper. ([Express error handling](https://expressjs.com/guide/error-handling/))

Room access is link-based in this prototype: anyone who has a room ID can request a participant token. Add user sign-in and invite controls before exposing it as a public service.
