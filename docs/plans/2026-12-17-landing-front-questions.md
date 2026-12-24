# Questions — 2026-12-17-landing-front

## Q1 — PostHog events on the landing: plan contradicts itself

2026-12-24. Возник: `src/pages/landing/LandingPage.tsx`, decision h и апдейт от 2026-12-24.

Decision h (строки 97–99 плана): «The landing gets the conversion events (view, click on «Create an account»); this means the landing chunk loads `posthog-js`». Апдейт (строка 28): «**Decision h:** no PostHog events until J6 and J6b of `2026-12-22-e14-legal.md`; PostHog is not connected and not in the Privacy Policy.»

**Допущение:** в коде лендинга событий PostHog нет — это соответствует апдейту. Апдейт выигрывает у первоначального текста плана.

Статус: open. Нужно явно вычеркнуть события из scope A2 или зафиксировать, что добавятся после E14/J6.

---

## Q2 — Scope прогона: A4 и A5 не выполнены

2026-12-24. Возник: строка 6 плана «Скоп прогона: A1, A2, A4, A5».

A1 и A2 смержены. A4 (pricing с Paddle PricePreview) и A5 (скриншоты) — не сделаны. Ревьюер задал вопрос: сузить scope в плане до A1, A2 или отложить мердж до A4/A5?

**Допущение:** текущий прогон (пачка 1) содержит A1 + A2 + правки ревью. A4 и A5 идут отдельной пачкой.

Статус: open. Нужно решение владельца: скорректировать строку `Скоп прогона` или подтвердить, что A4/A5 будут следующей пачкой.
