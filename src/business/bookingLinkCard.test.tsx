// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import '@/i18n'

import { BookingLinkCard } from './BookingLinkCard'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('shows the address of the booking page and a copy button', () => {
  render(<BookingLinkCard slug="judo" />)

  expect(
    screen.getByRole('heading', { name: 'Your booking page' }),
  ).toBeTruthy()
  expect(screen.getByText(`${location.host}/book/judo`)).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Copy link' })).toBeTruthy()
})

test('copies the full address', async () => {
  const writeText = vi.fn(async () => {})
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
  render(<BookingLinkCard slug="judo" />)

  fireEvent.click(screen.getByRole('button', { name: 'Copy link' }))

  expect(await screen.findByRole('button', { name: 'Copied' })).toBeTruthy()
  expect(writeText).toHaveBeenCalledWith(`${location.origin}/book/judo`)
})

test.each([
  ['is missing', undefined],
  [
    'refuses to write',
    {
      writeText: vi.fn(async () => {
        throw new Error('denied')
      }),
    },
  ],
])(
  'when the clipboard %s the link is shown to copy by hand',
  async (_, clipboard) => {
    vi.stubGlobal('navigator', { ...navigator, clipboard })
    render(<BookingLinkCard slug="judo" />)

    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }))

    const field = (await screen.findByLabelText(
      'Your booking page',
    )) as HTMLInputElement
    expect(field.value).toBe(`${location.origin}/book/judo`)
    expect(field.readOnly).toBe(true)
  },
)
