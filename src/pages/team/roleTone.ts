import type { TagColorScheme } from 'ted-ui/Tag'

// The colour of a person's role tag: the owner stands out, the admin is a
// step down, the master is the plain one.
export const ROLE_TONE = {
  OWNER: 'blue',
  ADMIN: 'emerald',
  MASTER: 'grey',
} as const satisfies Record<'OWNER' | 'ADMIN' | 'MASTER', TagColorScheme>
