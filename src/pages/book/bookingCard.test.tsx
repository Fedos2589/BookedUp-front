// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { BookingCard } from './BookingCard'

afterEach(cleanup)

test('with an address the whole card is a link', () => {
  render(
    <BookingCard
      title="чт, 3 декабря · 14:00"
      subtitle="Anna"
      href="/book/judo/my/b1"
    />,
  )

  expect(
    screen.getByRole('link', { name: /чт, 3 декабря/ }).getAttribute('href'),
  ).toBe('/book/judo/my/b1')
})

test('without an address it is plain text, not a link', () => {
  render(<BookingCard title="чт, 3 декабря · 14:00" subtitle="Anna" />)

  expect(screen.queryByRole('link')).toBeNull()
  expect(screen.getByText('Anna')).toBeTruthy()
})
