// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { account, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const businessId = account.businesses[0].id
const day = '2026-11-17' // 19:00 in Bangkok at the time set below
const staffUrl = `GET /api/businesses/${businessId}/staff`
const listUrl = `GET /api/businesses/${businessId}/appointments?from=${day}&to=${day}&includePast=true`

const vera = {
  id: '00000000-0000-4000-8000-000000000021',
  name: 'Vera',
  userId: account.user.id,
  archived: false,
  scheduleMode: 'HOURS',
}
const petr = {
  ...vera,
  id: '00000000-0000-4000-8000-000000000022',
  name: 'Petr',
  userId: null,
}
const booking = (
  id: string,
  staffId: string,
  startsAt: string,
  name: string,
) => ({
  id,
  staffId,
  clientId: '00000000-0000-4000-8000-000000000041',
  startsAt,
  endsAt: new Date(Date.parse(startsAt) + 3_600_000).toISOString(),
  status: 'BOOKED',
  clientName: name,
  clientPhone: '+66000000',
  note: null,
  groupId: null,
  oneOffSessionId: null,
})
const veras = booking('b1', vera.id, '2026-11-17T03:00:00Z', 'Olga') // 10:00
const petrs = booking('b2', petr.id, '2026-11-17T05:00:00Z', 'Ivan') // 12:00

const asMaster = {
  ...account,
  businesses: [{ ...account.businesses[0], role: 'MASTER' }],
}

const open = () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-17T12:00:00Z'))
  return renderApp('/')
}

test("the owner sees the booking-link card and today's bookings with their time, client and master", async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [staffUrl]: [200, [vera, petr]],
    [listUrl]: [200, [petrs, veras]],
  })
  open()

  expect(
    await screen.findByRole('heading', { name: 'Today, Tue, November 17' }),
  ).toBeTruthy()
  expect(
    screen.getByRole('heading', { name: 'Your booking page' }),
  ).toBeTruthy()
  const links = await screen.findAllByRole('link', { name: /Olga|Ivan/ })
  expect(links.map((l) => l.textContent)).toEqual([
    '10:00–11:00Olga · Vera',
    '12:00–13:00Ivan · Petr',
  ])
  expect(links[0].getAttribute('href')).toBe(`/calendar?view=day&date=${day}`)
})

test('a master sees only their own bookings and no booking-link card', async () => {
  fakeApi({
    'GET /api/me': [200, asMaster],
    [staffUrl]: [200, [vera, petr]],
    [listUrl]: [200, [veras, petrs]],
  })
  open()

  await screen.findByText('Olga', { exact: false })
  expect(screen.queryByText('Ivan', { exact: false })).toBeNull()
  expect(
    screen.queryByRole('heading', { name: 'Your booking page' }),
  ).toBeNull()
})

test('a day without bookings says so; the owner can go to the link, a master cannot', async () => {
  const routes = (me: typeof account) => ({
    'GET /api/me': [200, me] as [number, unknown],
    [staffUrl]: [200, [vera]] as [number, unknown],
    [listUrl]: [200, [{ ...veras, status: 'CANCELLED' }]] as [number, unknown],
  })
  fakeApi(routes(account))
  open()

  const empty = await screen.findByRole('heading', {
    name: 'No bookings today',
  })
  expect(empty).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Share the link' })).toBeTruthy()

  cleanup()
  fakeApi(routes(asMaster))
  open()
  await screen.findByRole('heading', { name: 'No bookings today' })
  expect(screen.queryByRole('button', { name: 'Share the link' })).toBeNull()
})

test('«Share the link» on an empty day takes the eye to the card’s «Copy link»', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [staffUrl]: [200, [vera]],
    [listUrl]: [200, []],
  })
  open()

  fireEvent.click(await screen.findByRole('button', { name: 'Share the link' }))

  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Copy link' }),
  )
})

test('a failed list of masters says so and can be asked again', async () => {
  const api = fakeApi({
    'GET /api/me': [200, account],
    [staffUrl]: [500],
    [listUrl]: [200, [veras]],
  })
  open()

  expect(await screen.findByRole('alert')).toBeTruthy()
  api.set(staffUrl, [200, [vera]])
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  await waitFor(() => expect(screen.getByText(/Olga/)).toBeTruthy())
})
