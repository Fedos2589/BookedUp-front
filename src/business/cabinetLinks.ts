import {
  type RemixiconComponentType,
  RiBankCardLine,
  RiCalendarLine,
  RiHomeLine,
  RiNotification3Line,
  RiSettings3Line,
  RiTeamLine,
  RiTimeLine,
  RiUserLine,
} from '@remixicon/react'

import { type Ability, type Role, roleCan } from './roles'

// The cabinet's navigation: where each link goes, its text, icon, group
// (daily work, then setup) and what a role needs to see it. The one list
// the header and the burger menu both read.
const links = [
  { to: '/today', label: 'cabinet.today', icon: RiHomeLine, group: 'daily' },
  {
    to: '/calendar',
    label: 'cabinet.calendar',
    icon: RiCalendarLine,
    group: 'daily',
  },
  {
    to: '/clients',
    label: 'cabinet.clients',
    icon: RiUserLine,
    group: 'daily',
  },
  {
    to: '/schedule',
    label: 'cabinet.schedule',
    icon: RiTimeLine,
    group: 'setup',
  },
  {
    to: '/team',
    label: 'cabinet.team',
    icon: RiTeamLine,
    group: 'setup',
    needs: 'viewTeam',
  },
  {
    to: '/notifications',
    label: 'cabinet.notifications',
    icon: RiNotification3Line,
    group: 'setup',
  },
  {
    to: '/billing',
    label: 'cabinet.billing',
    icon: RiBankCardLine,
    group: 'setup',
    needs: 'manageBilling',
    // Only where there is something to pay: not for a free-forever business.
    billing: true,
  },
  {
    to: '/settings',
    label: 'cabinet.settings',
    icon: RiSettings3Line,
    group: 'setup',
    needs: 'viewSettings',
  },
] as const satisfies readonly {
  to: string
  label: string
  icon: RemixiconComponentType
  group: 'daily' | 'setup'
  needs?: Ability
  billing?: true
}[]

export type CabinetLink = (typeof links)[number]

// `billingOn`: the business has a subscription to manage (GET …/billing says
// it is not exempt); the link to it waits for that answer.
export const cabinetLinksFor = (role: Role, billingOn = false): CabinetLink[] =>
  links.filter(
    (link) =>
      (!('needs' in link) || roleCan(role, link.needs)) &&
      (!('billing' in link) || billingOn),
  )
