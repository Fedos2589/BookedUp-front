# Questions — 2026-12-17-landing-front

## Q1 — PostHog events on the landing: plan contradicts itself

2026-12-24. Возник: `src/pages/landing/LandingPage.tsx`, decision h и апдейт от 2026-12-24.

Decision h (строки 97–99 плана): «The landing gets the conversion events (view, click on «Create an account»); this means the landing chunk loads `posthog-js`». Апдейт (строка 28): «**Decision h:** no PostHog events until J6 and J6b of `2026-12-22-e14-legal.md`; PostHog is not connected and not in the Privacy Policy.»

**Допущение:** в коде лендинга событий PostHog нет — это соответствует апдейту. Апдейт выигрывает у первоначального текста плана.

Статус: закрыт 2026-12-25 — `assets/en/01-schedule.webp` и `02-booking.webp` сняты заново на английском (Playwright на dev-сервере, API подменён: «Mint Beauty Studio», английские имена; 2880×1800 и 1170×2532, `cwebp -q 80`). Нужно явно вычеркнуть события из scope A2 или зафиксировать, что добавятся после E14/J6.

---

## Q2 — Scope прогона: A4 и A5 не выполнены

2026-12-24. Возник: строка 6 плана «Скоп прогона: A1, A2, A4, A5».

A1 и A2 смержены. A4 (pricing с Paddle PricePreview) и A5 (скриншоты) — не сделаны. Ревьюер задал вопрос: сузить scope в плане до A1, A2 или отложить мердж до A4/A5?

**Допущение:** текущий прогон (пачка 1) содержит A1 + A2 + правки ревью. A4 и A5 идут отдельной пачкой.

Статус: закрыт 2026-12-24 — A4 и A5 сделаны в этой же ветке (#132); остатки (цены Paddle, английские скриншоты) — в отметках плана.

---

## Q3 — A5 English screenshots: placeholder в `/`

2026-12-24. Возник: `src/pages/landing/assets/en/`.

Существующие скриншоты (`~/.claude/projects/…/promo-screenshots/`) сделаны при русском интерфейсе. Для `/` (English) нужны скриншоты с переключённым на английский UI. Сейчас `/` и `/ru` показывают одинаковые файлы (конвертированные из ru-скриншотов), разница только в alt-тексте.

**Допущение:** для Paddle-ревью этого достаточно — скриншоты показывают реальный продукт. Когда будут готовы английские скриншоты, заменить `src/pages/landing/assets/en/01-schedule.webp` и `02-booking.webp` на новые.

**Как переснять:** запустить `npm run dev` + бэк, переключить язык на English, открыть расписание и страницу записи клиента, сделать скриншоты, конвертировать `cwebp -q 80 input.png -o output.webp`.

Статус: закрыт 2026-12-25 — `assets/en/01-schedule.webp` и `02-booking.webp` сняты заново на английском (Playwright на dev-сервере, API подменён: «Mint Beauty Studio», английские имена; 2880×1800 и 1170×2532, `cwebp -q 80`).
