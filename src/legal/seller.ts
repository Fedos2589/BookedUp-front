import { SUPPORT_EMAIL } from '@/support'

// Who sells the service, as the legal texts and the footer name them.
export const SELLER = {
  name: 'Individual Entrepreneur Fedor Gromov',
  registry: 'Registry of Entrepreneurs of Georgia, ID 345653312',
  // The registry's legal address, in English as the extract spells it.
  address: 'Zhiuli Shartava Avenue 32, Apartment 87, Floor 6, Batumi, Georgia',
  email: SUPPORT_EMAIL,
} as const
