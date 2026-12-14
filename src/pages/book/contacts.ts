// How a client reaches the business (the public business answer's fields).
export type Contacts = {
  phone: string | null
  telegramUsername: string | null
}

// Whether there is anyone to call or write to.
export const hasContacts = (contacts?: Contacts) =>
  Boolean(contacts?.phone || contacts?.telegramUsername)
