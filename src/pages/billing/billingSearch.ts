// Where Paddle's checkout sent the customer back to: `?paid=1` says a payment
// just went through and the plan will follow (the webhook may lag).
export type BillingSearch = { paid?: true }

export const billingSearchOf = (
  search: Record<string, unknown>,
): BillingSearch => ({
  // The router reads `1` as a number and writes `true` back to the address.
  paid:
    search.paid === true || search.paid === 1 || search.paid === '1'
      ? true
      : undefined,
})
