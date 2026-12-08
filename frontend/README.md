# Bridge Web

The React client for Bridge. It creates rooms through the Bridge API, joins an existing room from its ID or invite link, and connects participants to the LiveKit call.

## Run locally

Start the backend and its dependencies first. Follow [the backend setup guide](../backend/README.md), then run these commands from this `frontend` folder:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`. `VITE_API_BASE_URL` defaults to `http://localhost:4000/api/v1`; set it in `.env` if the API uses another address. Frontend environment values are public, so keep LiveKit and database secrets in the backend only.

## Call flow

- **New call** creates a room with a 2–10 participant limit and requests a short-lived LiveKit token.
- **Join a call** accepts a room ID or a Bridge invite link, reads the room details, and requests a token.
- Choose voice to join with the camera off, or video to publish camera video on entry. Camera controls remain available in the call.
- The invite link keeps only the room ID. Each participant receives their own time-limited token from the backend.
