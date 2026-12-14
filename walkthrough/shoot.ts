import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page, TestInfo } from '@playwright/test'

// `shoot` takes three files of the current screen into
// walkthrough/shots/<project>/<flow>/ (not committed):
//   NN-name.png            the page as it is;
//   NN-name.scrambled.png  the same with every letter turned into a Georgian one,
//                          so «is it clear without words» can be judged from the shot;
//   NN-name.json           url, targets smaller than 44×44, sideways overflow.
// The page has no DOM types here: the in-page code is passed as text.

const scramble = `(() => {
  const letter = /\\p{L}/gu
  const georgian = (ch) =>
    String.fromCharCode(0x10d0 + (ch.codePointAt(0) % 33))
  const swap = (text) => text.replace(letter, georgian)
  const undo = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const tag = node.parentElement?.tagName
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') continue
    const before = node.nodeValue
    node.nodeValue = swap(before)
    undo.push(() => { node.nodeValue = before })
  }
  for (const field of document.querySelectorAll('input, textarea')) {
    const placeholder = field.getAttribute('placeholder')
    if (placeholder) {
      field.setAttribute('placeholder', swap(placeholder))
      undo.push(() => field.setAttribute('placeholder', placeholder))
    }
    if (field.type !== 'password' && field.value) {
      const value = field.value
      field.value = swap(value)
      undo.push(() => { field.value = value })
    }
  }
  window.__unscramble = () => undo.forEach((restore) => restore())
})()`

const unscramble = `window.__unscramble()`

const measure = `(() => {
  const selector = [
    'button', 'a[href]', '[role=button]', 'input', 'textarea', 'select',
    '[role=option]', '[role=tab]', '[role=checkbox]', '[role=radio]', '[role=switch]',
  ].join(',')
  const small = []
  for (const el of document.querySelectorAll(selector)) {
    const box = el.getBoundingClientRect()
    const style = getComputedStyle(el)
    if (box.width === 0 || box.height === 0) continue
    if (style.visibility === 'hidden' || style.display === 'none') continue
    if (el.type === 'hidden') continue
    if (box.width >= 44 && box.height >= 44) continue
    small.push({
      role: el.getAttribute('role') ?? el.tagName.toLowerCase(),
      name: (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 60),
      width: Math.round(box.width),
      height: Math.round(box.height),
    })
  }
  return {
    url: location.pathname + location.search,
    small,
    overflowX: document.documentElement.scrollWidth > window.innerWidth,
  }
})()`

const counters = new Map<string, number>()

export async function shoot(
  page: Page,
  testInfo: TestInfo,
  flow: string,
  name: string,
  // A popup (the language list) is not in a full-page capture: shoot the screen.
  options: { fullPage?: boolean } = {},
) {
  const dir = join('walkthrough', 'shots', testInfo.project.name, flow)
  mkdirSync(dir, { recursive: true })
  const key = `${dir}`
  const n = String((counters.get(key) ?? 0) + 1).padStart(2, '0')
  counters.set(key, Number(n))
  const base = join(dir, `${n}-${name}`)

  // A sheet or dialog is not part of the full-page capture: shoot what is on screen.
  const fullPage =
    options.fullPage ?? (await page.getByRole('dialog').count()) === 0
  // A sheet slides in: let it settle before the shot.
  if (!fullPage) await page.waitForTimeout(500)
  await page.screenshot({ path: `${base}.png`, fullPage })
  writeFileSync(
    `${base}.json`,
    JSON.stringify(await page.evaluate(measure), null, 2),
  )

  await page.evaluate(scramble)
  try {
    await page.screenshot({ path: `${base}.scrambled.png`, fullPage })
  } finally {
    await page.evaluate(unscramble)
  }
}
