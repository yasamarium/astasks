# still

A calm, black-themed todo and focus app. It includes a task list, completed-task history, a 1-minute to 99-hour focus timer, a stopwatch, and optional Groq chat.

## Run locally

Requires Node.js 18 or newer.

```bash
cp .env.example .env
```

Put your **own** Groq key in `.env` as `GROQ_API_KEY=...` if you want AI chat. The app works without it; AI controls show a configuration message. Then run:

```bash
npm start
```

Open <http://localhost:3000>.

## Deploy on Vercel

1. Import this repository into Vercel.
2. In **Project → Settings → Environment Variables**, add `GROQ_API_KEY` with your own Groq key. Keep it as a server-side environment variable; do not add it to `index.html` or a `NEXT_PUBLIC_` variable.
3. Deploy. Vercel detects `vercel.json`; the page is static and `/api/models` and `/api/chat` run as serverless functions.
4. Redeploy after changing environment variables.

AI model options are fetched from the Groq account configured on the server, so the list reflects models currently available to that key. Groq model availability and free-tier limits can change.

## What is stored where?

Tasks, completed-task history, timer settings, and the display name are stored in browser `localStorage` on that device. The display-name menu is a local profile, **not** secure account registration or sign-in. Data does not sync across browsers/devices and can be lost when browser storage is cleared. A real multi-user account system needs an authentication provider and database (for example, Supabase or a similar service).

The Groq key is never sent to the browser: only the serverless API functions read `GROQ_API_KEY`. Chat messages are sent to Groq when you use AI chat. Do not send sensitive information in chat. Anyone can call a public serverless endpoint, so add authentication and rate limiting before sharing a production deployment to protect your Groq quota.

## Security note

If an API key was previously pasted into chat, source code, a commit, or any public place, assume it is compromised: revoke/rotate it with its provider, then set the replacement only in local `.env` or Vercel Environment Variables. Encoding or encrypting a key in browser code does not keep it secret.
