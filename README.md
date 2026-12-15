# AstroVerse

A Telegram Mini App for astrology and tarot. One birth chart drives every screen:
today's reading, the natal chart wheel, tarot, compatibility and the question tab.

## The flow

Landing screen of life questions (marriage, business, career, study, relationships, health, money,
family) -> birth details once -> a screen of systems (Western, Vedic, Tarot, Numerology) -> that
system's reading for that question, computed from the chart on the server.

## What it actually does

- **Natal chart.** Real ephemeris positions (astronomy-engine) for Sun to Pluto, the
  Ascendant, twelve house cusps, aspects, and a Lahiri ayanamsa for the Vedic system.
  The Ascendant is solved from local sidereal time and latitude, and checked against an
  independent horizon-crossing solve in `src/lib/astrology/__tests__/ascendant.test.ts`
  for northern, southern, equatorial and high-latitude cases.
- **Birthplace matters.** The city you type is geocoded (Open-Meteo, no key), and the
  timezone offset is resolved for the *birth date* from the IANA database, so historical
  daylight saving applies. Manual latitude/longitude/timezone entry is always available.
- **Daily reading.** Built from your chart plus today's transits to your Sun, Moon and
  Ascendant, and the current moon phase. No LLM key needed. Set `GROQ_API_KEY` or
  `GEMINI_API_KEY` and the same chart facts are sent to the model instead, with the
  computed reading as the fallback on any failure.
- **Ask.** Questions are routed to the house and planet that govern the topic and answered
  from those placements plus the active transit.
- **Compatibility.** Real synastry: cross-chart aspects between the core planets of both
  charts, a score derived from them, and text written from the aspects found.
- **Tarot.** Server-side draw with `crypto.randomInt`, upright or reversed, from a 12-card
  deck (`src/lib/tarot/deck.ts`).

There is no paywall and no payment code. Birth details stay in the browser's local
storage; nothing is sent to a database unless you configure one.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

No environment variables are needed to run it. It works in a normal browser tab and
detects the Telegram client when it is opened inside one.

```bash
npm run typecheck
npm test           # 40 tests
npm run lint
npm run build
```

## Environment

Copy `.env.example` to `.env.local`. Everything is optional except `SESSION_SECRET`
in production.

| Variable | Needed for |
| --- | --- |
| `SESSION_SECRET` | Signing the session cookie. Required in production. |
| `TELEGRAM_BOT_TOKEN` | Verifying Telegram `initData` and signing users in. |
| `ADMIN_TELEGRAM_IDS` | Access to `/api/admin/overview`. |
| `DATABASE_URL` | Optional. Stores Telegram users on sign-in. |
| `GROQ_API_KEY` / `GEMINI_API_KEY` | Optional. Model-written readings instead of computed ones. |

## Deploy and open it in Telegram

1. Deploy to any Node host (Vercel is the shortest path: import the repo, add the env
   vars, deploy). The app needs HTTPS, which Telegram requires for Mini Apps.
2. In [@BotFather](https://t.me/BotFather): `/newbot`, then `/newapp` (or Bot app →
   Configure Mini App) pointing at your deployed URL.
3. Set `TELEGRAM_BOT_TOKEN` to the token BotFather gave you and redeploy, so sign-in works.
4. Open the bot and tap the menu button. The app calls `ready()`, `expand()`, applies
   `themeParams`, respects the safe areas, and wires the Back button.

Optional bot extras that are not in this repo: a `/start` handler, `setWebhook`, and a
`/paysupport` handler if you ever add payments (Telegram requires it once a bot sells
anything).

## Structure

```
src/app/                 routes and the app shell
  api/chart              birth data -> chart (timezone resolved server-side)
  api/geo/search         place lookup with an offline gazetteer fallback
  api/reading            daily reading (computed, or LLM when a key is set)
  api/astrologer         question answering
  api/compatibility      two charts -> synastry report
  api/moon               current moon phase
  api/tarot/draw         card draw
  api/auth/telegram      initData verification and session cookie
src/lib/astrology/       engine, transits, moon, geocoding and timezones
src/lib/ai/reading.ts    reading and answer generation
src/lib/compatibility/   synastry
src/lib/telegram.ts      Mini App bridge (theme, viewport, back button, haptics)
src/lib/store.ts         profile and chart state, persisted locally
src/components/          screens and UI primitives
```

`db/migrations/001_initial_schema.sql` is an optional schema for the database-backed parts
(users, birth profiles, readings, payments). The app does not require it.
