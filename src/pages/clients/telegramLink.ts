// Where «Написать в Telegram» leads: the username if the person has one, else
// their phone; undefined when they are not on Telegram or there is no way in.
export function telegramLink(card: {
  phone: string | null
  telegram: { username: string | null } | null
}): string | undefined {
  if (!card.telegram) return undefined
  if (card.telegram.username) return `https://t.me/${card.telegram.username}`
  const digits = card.phone?.replace(/\D/g, '')
  return digits ? `https://t.me/+${digits}` : undefined
}
