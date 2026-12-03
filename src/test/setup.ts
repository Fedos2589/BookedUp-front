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
