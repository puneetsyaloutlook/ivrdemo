# ABC Insurance — IVR demo

A Next.js app that simulates an insurance IVR flow with voice prompts via ElevenLabs TTS.

## Local setup

```bash
npm install
cp .env.example .env.local
# Add your ElevenLabs API key to .env.local
npm run dev
```

Open http://localhost:3000.

## Deploying to Vercel

1. Push this repo to GitHub (or GitLab / Bitbucket).
2. Import the repo in Vercel.
3. In Vercel project settings, go to **Settings > Environment Variables** and add:
   - `ELEVENLABS_API_KEY` — your ElevenLabs API key
4. Deploy. Vercel handles the rest.

The API key is stored as a server-side environment variable and never exposed to the browser.

## ElevenLabs account

You need an ElevenLabs account with API access. The free tier (10,000 characters/month) is sufficient for demo use.

Get your API key at: https://elevenlabs.io → sign in → Profile → API Keys.

## Voice

The demo uses **Hannah** (voice ID: `M7ya1YbaeFaPXljg9BpK`), a natural Australian female voice. To change the voice, update `VOICE_ID` in `pages/api/tts.js`.

## Changing the IVR flow

All flow content is in `lib/ivrFlow.js`. Each node has:
- `id` — unique identifier
- `prompt` — the text spoken aloud
- `options` — key-press map to other node IDs
- `terminal` — if true, the node ends the flow

Button labels are mapped in `pages/index.js` in the `buttonLabel` function.
