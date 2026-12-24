// «A payment went through, the plan is not here yet», kept per business for
// the tab's life: the address alone loses it on the first click on a link to
// /billing, and a second payment would make a second subscription. It goes when
// the plan turns up, or after TTL_MS (the webhook is not coming).
const TTL_MS = 10 * 60_000
const key = (businessId: string) => `billing-paid:${businessId}`

export function markPaid(businessId: string) {
  try {
    sessionStorage.setItem(key(businessId), String(Date.now()))
  } catch {
    // No storage: the address still carries the mark across a reload.
  }
}

export function isPaid(businessId: string) {
  try {
    const at = Number(sessionStorage.getItem(key(businessId)))
    return at > 0 && Date.now() - at < TTL_MS
  } catch {
    return false
  }
}

export function clearPaid(businessId: string) {
  try {
    sessionStorage.removeItem(key(businessId))
  } catch {
    // Nothing was stored.
  }
}
