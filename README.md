# MYCal 2027

Malaysia 2027 public holidays, KPM school calendar, smart leave planner, print studio and a live calendar feed — React + Vite + TypeScript, deployed on Vercel.

## Features
- **State-aware data** — 16 states/territories, KPM Group A (Fri–Sat weekend) and Group B (Sat–Sun).
- **Leave planner** — dynamic-programming optimiser: pick a leave budget, get the best bridge days. Tips are *computed* per state, not hard-coded. Includes a year ribbon and a 🎲 "Surprise me" getaway roulette.
- **Live countdown** to the next holiday (Malaysia time) plus at-a-glance stats.
- **Live calendar feed** — `/api/calendar.ics?state=Selangor&cats=public,school` is a Vercel Function; subscribe once in Google / Apple / Outlook.
- **Guided calendar sync** — one click per event opens a pre-filled Google / Outlook / M365 form (reliable; pop-up-safe), plus an optional timed auto mode.
- **Standards-compliant `.ics` export** — RFC 5545 escaping and line folding.
- **Print studio** — 4 templates, A4 print CSS, always-light output.
- **Always-visible Light · Auto · Dark switch** in the header (saved, applied before first paint — no flash; Auto follows the device).
- **First-visit guided tour** in plain language: 9 steps with a spotlight on each part of the page, a state picker, keyboard + mobile friendly, replay any time from **❓ Quick tour**.
- Friendly touches: Bahasa Malaysia greeting by time of day, holiday emoji, hover animations, confetti when the tour finishes (respects reduced-motion).
- Shareable links (`?s=Kedah&t=heritage`), settings persisted in `localStorage`, keyboard `/` to search.

## Folder structure
```
mycalendar-sync/
├── .github/workflows/ci.yml      # typecheck + tests + build on every push/PR
├── api/
│   └── calendar.ts               # Vercel Function: subscribable .ics feed
├── legacy/                       # original single-file HTML prototype
├── public/                       # favicon, manifest, robots.txt
├── src/
│   ├── components/               # Header, ThemeToggle, Tour, Controls, Countdown, Stats, MonthGrid,
│   │                             # EventPanel, SyncBar, SubscribeCard, LeavePlanner,
│   │                             # PrintSheet, Toast
│   ├── data/                     # events.ts (2027 dataset), states.ts
│   ├── hooks/                    # useSettings, useSyncQueue, useNow, useToast
│   ├── lib/                      # dates, events, planner, ics, feed, syncUrls,
│   │                             # settings, trips  (pure, unit-tested)
│   ├── styles/                   # app.css (themes), print.css (4 templates)
│   ├── App.tsx
│   ├── main.tsx
│   └── types.ts
├── tests/lib.test.ts             # Vitest: dates, dataset, ICS, planner, feed, settings
├── index.html
├── package.json
├── tsconfig.json
├── vercel.json                   # framework, /api/calendar.ics rewrite, security + cache headers
└── vite.config.ts
```

## Run locally
```bash
npm install
npm run dev          # http://localhost:5173
npm test             # unit tests
npm run build        # typecheck + production build → dist/
npx vercel dev       # optional: also serves /api/calendar.ics locally
```

## Deploy
1. Push this repo to GitHub.
2. Vercel → **Add New → Project** → import the repo. Framework preset **Vite** is picked up from `vercel.json`; no environment variables needed.
3. Deploy. Every push to `main` redeploys; PRs get preview URLs.

## Updating data
Edit `src/data/events.ts` (and bump `DATA_UPDATED`). Religious and replacement holidays are tentative until gazetted. Leave tips, stats and the feed update automatically.
