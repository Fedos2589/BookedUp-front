import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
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
  const isGeorgian = (ch) => ch >= '\\u10a0' && ch <= '\\u10ff'
  const georgian = (ch) =>
    isGeorgian(ch) ? ch : String.fromCharCode(0x10d0 + (ch.codePointAt(0) % 33))
  const swap = (text) => text.replace(letter, georgian)
  const undo = []
  // The app goes on rendering (a countdown ticks): what React writes while the
  // shot is taken is scrambled too, and the latest real text is what comes back.
  const real = new Map()
  const hide = (node) => {
    const tag = node.parentElement?.tagName
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return
    const text = node.nodeValue
    const swapped = swap(text)
    if (swapped === text) return
    real.set(node, text)
    node.nodeValue = swapped
  }
  const hideIn = (root) => {
    if (root.nodeType === Node.TEXT_NODE) return hide(root)
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) hide(node)
  }
  hideIn(document.body)
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'characterData') hide(record.target)
      record.addedNodes.forEach(hideIn)
    }
  })
  observer.observe(document.body, {
    characterData: true,
    childList: true,
    subtree: true,
  })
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
  window.__unscramble = () => {
    observer.disconnect()
    real.forEach((text, node) => { node.nodeValue = text })
    undo.forEach((restore) => restore())
  }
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

// A run (the config sets WALKTHROUGH_RUN once, for every worker) starts a flow's
// folder afresh; a worker restarted after a failure goes on from the next number.
const runId = process.env.WALKTHROUGH_RUN ?? ''

function nextNumber(dir: string) {
  const marker = join(dir, '.run')
  const known = readdirSync(dir).includes('.run')
  if (!known || readFileSync(marker, 'utf8') !== runId) {
    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    writeFileSync(marker, runId)
  }
  const taken = readdirSync(dir).filter((f) => /^\d+-.*\.json$/.test(f)).length
  return String(taken + 1).padStart(2, '0')
}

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
  const base = join(dir, `${nextNumber(dir)}-${name}`)

  // A sheet or dialog is not part of the full-page capture: shoot what is on screen.
  const fullPage =
    options.fullPage ??
    (await page
      .getByRole('dialog')
      .or(page.getByRole('alertdialog'))
      .count()) === 0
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
