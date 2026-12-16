import { expect, test } from 'vitest'

import { clientPhone } from '@/pages/calendar/newBooking'
import {
  contactsBody,
  contactsDefaults,
  contactsSchema,
  telegramUsername,
} from './businessContactsForm'

test.each([
  ['name_1', 'name_1'],
  ['@name_1', 'name_1'],
  ['  @name_1  ', 'name_1'],
  ['t.me/name_1', 'name_1'],
  ['https://t.me/name_1', 'name_1'],
  ['http://t.me/name_1/', 'name_1'],
  ['https://telegram.me/name_1', 'name_1'],
  ['https://www.t.me/name_1', 'name_1'],
  ['https://t.me/name_1?start=x', 'name_1'],
  ['', ''],
])('a pasted %j is the bare username %j', (pasted, bare) => {
  expect(telegramUsername(pasted)).toBe(bare)
})

const values = (over: object) => ({
  country: 'RU' as const,
  phone: '',
  telegram: '',
  ...over,
})

test('empty fields are valid and are sent as null', () => {
  const parsed = contactsSchema.parse(values({}))
  expect(contactsBody(parsed)).toEqual({ phone: null, telegram: null })
})

test('a phone goes as E.164 and a pasted link as the bare username', () => {
  const parsed = contactsSchema.parse(
    values({ phone: '912 345-67-89', telegram: 'https://t.me/name_1' }),
  )
  expect(contactsBody(parsed)).toEqual({
    phone: '+79123456789',
    telegram: 'name_1',
  })
})

test.each([['abc'], ['1name_'], ['name_'], ['a'.repeat(33)], ['имя']])(
  'the username %j is refused',
  (telegram) => {
    const result = contactsSchema.safeParse(values({ telegram }))
    expect(result.error?.issues[0]).toMatchObject({
      path: ['telegram'],
      message: 'validation.telegram',
    })
  },
)

test('half a phone number is refused', () => {
  const result = contactsSchema.safeParse(values({ phone: '912' }))
  expect(result.error?.issues[0]).toMatchObject({
    path: ['phone'],
    message: 'validation.phone',
  })
})

const ZONE = 'Europe/Moscow'

test('the form starts from the saved contacts, the username with its @', () => {
  expect(
    contactsDefaults(
      { phone: '+79123456789', telegram: 'name_1', timeZone: ZONE },
      'en',
    ),
  ).toEqual({ country: 'RU', phone: '9123456789', telegram: '@name_1' })
  expect(
    contactsDefaults({ phone: null, telegram: null, timeZone: ZONE }, 'ru'),
  ).toEqual({
    country: 'RU',
    phone: '',
    telegram: '',
  })
})

test('with no saved phone the country follows the business\u2019s time zone', () => {
  const none = { phone: null, telegram: null }
  expect(
    contactsDefaults({ ...none, timeZone: 'Asia/Bangkok' }, 'en').country,
  ).toBe('TH')
  expect(
    contactsDefaults({ ...none, timeZone: 'Antarctica/Troll' }, 'ru').country,
  ).toBe('RU')
  expect(
    contactsDefaults(
      { phone: '+79123456789', telegram: null, timeZone: 'Asia/Bangkok' },
      'en',
    ).country,
  ).toBe('RU')
})

test('a number with no country is shown whole, not cut by a guessed country', () => {
  const form = contactsDefaults(
    { phone: '+883510012345678', telegram: null, timeZone: ZONE },
    'ru',
  )
  expect(clientPhone(form.country, form.phone)).toBe('+883510012345678')
})
