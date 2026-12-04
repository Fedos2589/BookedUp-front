import { expect, test } from 'vitest'

import { telegramLink } from './telegramLink'

test('a username opens the chat by name', () => {
  expect(
    telegramLink({ phone: '+79990001122', telegram: { username: 'anna' } }),
  ).toBe('https://t.me/anna')
})

test('on Telegram without a username the phone opens it', () => {
  expect(
    telegramLink({ phone: '+79990001122', telegram: { username: null } }),
  ).toBe('https://t.me/+79990001122')
})

test('not on Telegram — no link', () => {
  expect(telegramLink({ phone: '+79990001122', telegram: null })).toBe(
    undefined,
  )
})

test('on Telegram with neither username nor phone — no link', () => {
  expect(telegramLink({ phone: null, telegram: { username: null } })).toBe(
    undefined,
  )
})
