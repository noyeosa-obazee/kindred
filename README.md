# Kindred

Kindred is a browser-based relationship advisor built with vanilla JavaScript, Express, MongoDB, and Gemini. Accounts, conversations, and sessions are stored server-side in MongoDB. Gemini requests are made by the server, so the API key is never sent to the browser.

## Run locally

Install dependencies. Add `GEMINI_API_KEY`, your MongoDB Atlas `MONGODB_URI`, and a random `SESSION_SECRET` of at least 32 characters to your ignored `.env` file. `GEMINI_MODEL` is optional and defaults to `gemini-3.5-flash-lite`. Use `.env.example` as a reference without overwriting existing secrets.

```sh
npm ci
npm run build
```

Generate a session secret with:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Start the app:

```sh
npm start
```

Open `http://localhost:3000`. For frontend development with live reload, leave the server running and use a second terminal to run `npm run dev`; the development server proxies `/api` requests to the backend on port 3000.

## Deploy

Kindred needs a Node web service; GitHub Pages cannot run its API or authentication endpoints. For example, create a Render web service for this repository with:

- Build command: `npm ci && npm run build`
- Start command: `npm start`
- Environment variables: `GEMINI_API_KEY`, `MONGODB_URI`, and a strong `SESSION_SECRET`

Passwords are hashed with bcrypt before storage. Authentication uses HTTP-only session cookies persisted in MongoDB, and login/registration attempts are rate-limited. Conversations are private to the signed-in account and synchronize across devices. Existing conversations stored in the browser are not imported into MongoDB; starting fresh is intentional. Password reset is not available yet.

Do not add secrets to frontend code or committed files. Restrict the Gemini key to the Gemini API and configure usage limits. Revoke any Gemini key previously placed in client-side code; removing it from the current source does not invalidate copies already published or present in Git history.
