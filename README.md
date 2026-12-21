# callout
In racing it's a challenge, in the game your rival literally calls you, and you can call their bluff.

## How a callout works

1. About 18 seconds into a race (or when you press **P**), the rival closest to you rings your phone through Twilio Voice.
2. They make a claim in their own voice (Amazon Polly voices through Twilio `<Say>`), for example "I've saved my nitro, I'm passing you on the next straight".
3. You answer by voice with `<Gather input="speech dtmf">`: say **"bluff"** to call their bluff or **"bring it"** to take them on (or press 1 / 2).
4. The result lands in the race straight away:

| You say | They were | Result |
|---|---|---|
| Bluff | bluffing | **BUSTED**: full nitro for you, they lose pace for 9 s, +500 credits |
| Bluff | honest | **WRONG CALL**: they surge for 9 s, your nitro is emptied |
| Bring it | honest | **DUEL**: both get full boost |
| Bring it | bluffing | **FOOLED**: they pull away |
| No answer | either | **MISSED CALL**: they push harder |

Each rival has a tell when bluffing (a word they use, a habit of speech). The game never says what it is; you learn it race by race.

Without Twilio keys, or when the page is opened without the server, the call happens on an on-screen phone with speech synthesis, and you answer with 1 / 2 or the buttons. Choose the mode from **Rival calls** in the menu.

## Run it

```
npm start                 # builds dist/index.html and serves it on http://localhost:3000
```

For real phone calls:

1. `cp .env.example .env` and fill in your Twilio Account SID, Auth Token and a Twilio voice number. On a trial account, the number you call must be verified in the Twilio console.
2. Expose the server over https so Twilio can reach its webhooks, for example `ngrok http 3000` or `cloudflared tunnel --url http://localhost:3000`, and set `PUBLIC_URL` to that address.
3. Set `ALLOWED_NUMBERS` to your own number(s). Without it, anyone who can open the game can make your Twilio account call any number.
4. `npm start`, open the game through the public URL, choose **Rival calls → Call my phone** and enter your number.

The server keeps call state in memory, so run it as one long-lived process (your laptop with a tunnel, Render, Railway, Fly). Serverless hosts such as Vercel would need a shared store first.

`npm test` runs the server against a mock Twilio API: call placement, signed webhooks, each outcome, and the abuse limits.

## Layout

- `game/src/index.html`: Apex Run game source. Asset slots are `@ASSET_n@` placeholders.
- `game/src/additions.js`: B8 cars, 3D cockpit, nitro flames, maps. **Not merged in yet.** The header comment lists the merge steps.
- `game/assets/`: the binary assets (HDR sky, textures, car GLB, engine/SFX WAVs, car thumbnails). `manifest.json` maps each placeholder to its file.
- `game/src/callout.js`: the in-game side of rival calls (phone card, trigger, effects, on-screen phone).
- `shared/rivals.js`: the five rivals, their voices, claims and tells, answer parsing and outcomes. Used by both the server and the game.
- `server/`: zero-dependency Node server. Serves the game, places calls through the Twilio REST API, answers Twilio's webhooks with TwiML and checks their signatures.
- `tools/`: offline track generator and track layout specs (Alpine, Tokyo, Mesa). Needs `three` from npm.

## Build

```
npm run build   # -> dist/index.html, a single self-contained page (rival calls use the on-screen phone when opened without the server)
```
