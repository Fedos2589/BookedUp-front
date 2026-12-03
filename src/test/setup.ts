import { beforeEach } from 'vitest'
import { configure } from '@testing-library/react'

// Первый тест файла грузит страницу lazy-чанком; на медленном CI это дольше
// 1 с по умолчанию (PR #46: calendar.test.tsx).
configure({ asyncUtilTimeout: 5000 })

// Base UI says a kit component is used wrongly (a button rendered as a link
// without nativeButton={false}, …) only through console.error: make it a failure.
const reportError = console.error
console.error = (...args: unknown[]) => {
  if (typeof args[0] === 'string' && args[0].startsWith('Base UI:'))
    throw new Error(args[0])
  reportError(...args)
}

// The cabinet's header folds its navigation into a burger below 1280px, and
// happy-dom's window is 1024 wide: tests start on a desktop, the ones about a
// tablet or a phone set their own size (and put this one back).
beforeEach(() => {
  if (typeof window === 'undefined') return
  const happyDOM = (
    window as unknown as {
      happyDOM?: { setViewport: (size: object) => void }
    }
  ).happyDOM
  happyDOM?.setViewport({ width: 1440, height: 900 })
})
