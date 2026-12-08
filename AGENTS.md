# Bridge project instructions

## Project structure

- The Node.js backend is in `backend/`.
- The React browser app is in `frontend/`.
- Keep Express route files focused on URL, middleware, and controller wiring. Put request handling in `backend/src/controllers/`.
- Put reusable integration logic in `backend/src/services/`, database code in `backend/src/db/`, and request middleware in `backend/src/middleware/`.

## Backend conventions

- Use Express 5 with TypeScript and ES module imports ending in `.js`.
- Let Express 5 forward rejected async controller promises to `backend/src/middleware/error-handler.ts`; do not add an `asyncHandler` wrapper.
- Use `ApiError` for expected HTTP errors and keep the shared response shape in the utilities.
- Load `.env` with `dotenv/config` only from `backend/src/server.ts`. Read settings from `process.env` in other modules.
- PostgreSQL is external and configured with `DATABASE_URL`. Redis runs through `backend/docker-compose.yml`.
- Keep LiveKit credentials on the backend. Never commit `.env` files, tokens, or other secrets; `.env.example` is safe to commit.
- Frontend `VITE_` variables are public browser settings. Never put LiveKit secrets or database credentials in frontend configuration.

## Local development

Run backend commands from `backend/`:

```powershell
docker compose --env-file .env up -d redis
npm install
npm run db:generate
npm run db:migrate
npm run dev
```

Run the browser client from `frontend/`:

```powershell
npm install
npm run dev
```
