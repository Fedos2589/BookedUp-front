# Landing page on `bookedup.live` (SEO, prerendered) — front — Plan (draft)

> **Status:** draft, updated 2026-12-21. **Not ready for execution:** the questions in «Still open» must be
> answered first. After that the plan is split into small tasks (one Sonnet session each, with a check per task).
>
> **Companion:** `~/Downloads/BookedUp — SEO-бриф для лендинга.md` (2026-12-21, written with another agent):
> target queries, URL structure, competitor pages, the ka/th epic. This plan takes its phase 1 (landing in
> en + ru); the rest are separate plans.

## Why

A visitor who lands on `bookedup.live` learns what functionality they get and goes to sign-up
(`/sign-up`). The one goal of the page is **creating an account**. Payment inside the cabinet comes
later and is a separate conversation. Another goal is a good place in Google for the product's queries.

**Non-goals:** pricing / plans section, payment, a blog, a demo account, a waiting list.
**Anti-goals:** a flash of the landing on `/sign-in` and other app routes; cabinet code in the
landing's chunk (the page must stay light, like `/book`); different content for bots and for people;
claims the product can't back (the brief's «Чего нет» list: service prices, payments, LINE, own booking bot,
marketplace).

## What is there today (found 2026-12-17)

- `/` is the cabinet's «Today» (`todayRoute` in `src/app/router.tsx`); a guest is redirected to `/sign-in`.
- The front is a built SPA served by Caddy (`Dockerfile`); no Node server. The back's
  `deploy/Caddyfile` serves every unknown path as `/index.html` (`try_files {path} /index.html`).
- `index.html` is an empty shell: `<title>BookedUp</title>` and `<div id="root">`, no meta, no OG.
- The app is bilingual (en/ru, `src/locales`); the language is kept by the back and the `lang` cookie.
- PostHog and Sentry exist in `src/monitoring.ts` (on only when `VITE_POSTHOG_KEY` / `VITE_SENTRY_DSN` are set;
  URLs are scrubbed of tokens and emails).

## Decisions (owner, 2026-12-21)

- **a. Languages = URLs.** Each language has its own URL: `/` (en, `x-default`), `/ru`; ka and th later
  (`/ka`, `/th`). No language by cookie or browser. **Adding a language must be quick:** the landing's
  languages are a list (code, URL prefix, strings file, `hreflang`), and the prerender script, the sitemap
  and the `hreflang` set are generated from it — a new language is a new strings file plus one list entry.
  Phase 1 ships en + ru. ka and th wait for the app's own interface in those languages (separate epic in
  the brief) — the landing must not promise a product in a language it doesn't speak.
- **b. A signed-in owner on `/`:** the landing with the button «Open the cabinet» instead of «Create an
  account». No redirect. The HTML for bots doesn't change.
- **c. The cabinet's «Today» moves to `/today`.** Bookmarks and PWA shortcuts to `/` open the landing.
- **d. «Free to start» wording is allowed.** (Keep in mind: if payment makes it untrue, the wording and
  the «бесплатная онлайн запись» query cluster have to go.)
- **e. Target queries:** from the brief. Title and H1 of `/` come from its level **A** rows, subheadings and
  text from level **B**; geo, niche and competitor pages are phases 2–4 (separate plans).
- **h. Analytics:** the project already has **PostHog** (`src/monitoring.ts`), not Amplitude — use it, no
  second tool. The landing gets the conversion events (view, click on «Create an account»); this means the
  landing chunk loads `posthog-js` (check it stays light — load after first paint).
- **i. Canonical domain, Search Console, OG image:** decided when work starts.

## Approach (chosen in conversation)

**Build-time prerender, a separate file per language.** No SSR server: for static pages it gives Google the
same HTML and adds no service to the deploy.

1. After `vite build` a script renders the landing (React + TedUI, `react-dom/server`) once per language from
   the language list into `dist/landing/<lang>.html` (en for `/`): real text, `<title>`, description,
   canonical, `hreflang` to every language + `x-default`, Open Graph, JSON-LD. Plus `sitemap.xml` and
   `robots.txt`.
2. `index.html` stays the app shell. The back's `deploy/Caddyfile` gets rules: `/` and `/ru` (the list's
   prefixes) → their prerendered file. This is a change in the **back repo**, deployed with it.
3. «Today» moves to `/today`; sign-in, sign-up and the invitation flow go there after success; the PWA
   `start_url` becomes `/today`.
4. On the landing the client reads `GET /me` for the button (decision b).
5. `check:chunks` also fails if the landing chunk loads the cabinet or sign-in code.

Rejected: a real SSR service (an extra service in the deploy and Caddy for no SEO gain); plain HTML
without React (breaks the «UI is TedUI» rule and drifts from the product).

## Content (draft, from the brief's «Что продукт умеет» — nothing invented)

First screen: the promise + «Create an account» (`/sign-up`). Then «what you get»: two schedule modes
(individual clients; groups with a seat limit, «2 of 4 free»), the public booking page by link, Telegram /
WhatsApp / email / web-push notifications (booking, move, cancel, reminder), client sign-in with phone
confirmed through Telegram, team with roles and several locations, the client base, PWA. Closing block:
the same button. Separate texts per language, not a word-for-word translation.

## Still open

1. **f. Names and proof.** Brand wording, real numbers, reviews, screenshots — there are none yet; the page
   ships without them (no invented ones). Screenshots from the real cabinet when ready.
2. **g. Two repos.** The Caddy rules live in the back: a separate small PR there, and the order of
   deploys (front without the rules is harmless; rules without the files give a 404 on `/`).
3. **i. Canonical domain** (`bookedup.live` without `www`?), Search Console, OG image — at the start of work.
4. **«Free» after payment.** Wording is allowed now (d); who revisits it when payment arrives?
5. From the brief's «Решения, которые нужны от владельца» — they don't block phase 1, they block
   later phases: LINE for `/th`; Buddhist or Gregorian year for th; who proofreads ka and th; the order of
   phases 2→3→4 or groups above geo.
6. **Keyword check** (brief, last chapter): frequencies from Google Keyword Planner before the final
   Title/H1; a manual look at the top-10 for each level-A query. Not done.

## Rough task outline (to be split after the answers)

- L1 — `/today`: move the cabinet's «Today» off `/`, redirects after sign-in/sign-up, PWA `start_url`, tests.
- L2 — language list as data + landing page component in `src/pages/landing/` (sections, strings per
  language, lazy route), en + ru.
- L3 — prerender script (one file per language), meta / `hreflang` / OG / JSON-LD, `sitemap.xml`,
  `robots.txt`, `check:chunks`.
- L4 — back repo: Caddy rules for `/` and `/ru`, deploy notes in `docs/deploy.md`.
- L5 — signed-in button state, PostHog events, e2e (`npm run test:e2e`), mobile check at 390×844.

## Separate plans (from the brief, not here)

- ka + th in the app: locales, TedUI translations (kit release), fonts, no-uppercase for ka, plurals,
  dates, phones, back notifications and WhatsApp templates.
- Geo pages (Tbilisi, Batumi, Phuket), niche pages (barbers, groups…), competitor pages (every claim with
  a source and a checked date).
