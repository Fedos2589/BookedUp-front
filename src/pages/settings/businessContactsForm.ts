import { type CountryCode, parsePhoneNumberFromString } from 'libphonenumber-js'
import { z } from 'zod'

import type { BusinessControllerSetContactsBody } from '@/api/generated.schemas'
import { clientPhone } from '@/pages/calendar/newBooking'
import { countryOfZone } from './zoneCountry'

// The back's pattern for a Telegram username (5–32 characters, no @).
const USERNAME = /^[A-Za-z][A-Za-z0-9_]{3,30}[A-Za-z0-9]$/

// What an owner pastes — `@name`, `name`, `t.me/name`, `https://t.me/name` —
// as the bare username. Not checked: that is the schema's job.
export function telegramUsername(pasted: string): string {
  return pasted
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?(t(elegram)?\.me\/)?@?/i, '')
    .replace(/[/?#].*$/, '')
}

export const contactsSchema = z
  .object({
    country: z.custom<CountryCode>(),
    phone: z.string(),
    telegram: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.phone.trim() && !clientPhone(v.country, v.phone))
      ctx.addIssue({
        code: 'custom',
        path: ['phone'],
        message: 'validation.phone',
      })
    const username = telegramUsername(v.telegram)
    if (username && !USERNAME.test(username))
      ctx.addIssue({
        code: 'custom',
        path: ['telegram'],
        message: 'validation.telegram',
      })
  })

export type ContactsForm = z.infer<typeof contactsSchema>

// The form's start: the saved phone split into country and number (without
// one, the country of the business's time zone, else of the language), the
// username with its @.
export function contactsDefaults(
  business: {
    phone: string | null
    telegram: string | null
    timeZone?: string
  },
  language: string,
): ContactsForm {
  const parsed = business.phone
    ? parsePhoneNumberFromString(business.phone)
    : undefined
  const fallback: CountryCode = language === 'ru' ? 'RU' : 'US'
  return {
    // A number with no country (+800, +882…) is shown whole, with its +: the
    // field reads it as international whatever the country is.
    country:
      parsed?.country ?? countryOfZone(business.timeZone ?? '') ?? fallback,
    phone: parsed
      ? parsed.country
        ? parsed.nationalNumber
        : parsed.number
      : (business.phone ?? ''),
    telegram: business.telegram ? `@${business.telegram}` : '',
  }
}

// The body of `PUT /contacts` for a form that passed the schema: an empty
// field removes the contact.
export function contactsBody(
  values: ContactsForm,
): BusinessControllerSetContactsBody {
  return {
    phone: values.phone.trim()
      ? (clientPhone(values.country, values.phone) ?? null)
      : null,
    telegram: telegramUsername(values.telegram) || null,
  }
}
