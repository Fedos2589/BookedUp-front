import { expect, test } from 'vitest'

import { billingSearchOf } from './billingSearch'

test('?paid is read as typed, as the router rewrites it, or as a string', () => {
  for (const paid of [1, '1', true])
    expect(billingSearchOf({ paid })).toEqual({ paid: true })
})

test('anything else is no ?paid', () => {
  for (const paid of [undefined, 0, '0', 'yes', false])
    expect(billingSearchOf({ paid })).toEqual({ paid: undefined })
})
