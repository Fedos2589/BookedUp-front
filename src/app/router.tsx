import type { QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  lazyRouteComponent,
  type RouterHistory,
} from '@tanstack/react-router'

import { getLocaleControllerChooseMutationKey } from '@/api/account/account'
import { redirectIfSignedIn, requireAccount } from '@/auth/session'
import { billingSearchOf } from '@/pages/billing/billingSearch'
import { bookingSearchOf } from '@/pages/book/bookingSearch'
import { calendarSearchOf } from '@/pages/calendar/calendarSearch'
import { scheduleSearchOf } from '@/pages/schedule/scheduleSearch'
import { clientsSearchOf } from '@/pages/clients/clientsSearch'
import { emailOf } from '@/pages/auth/emailSearch'
import { resetTokenOf } from '@/pages/auth/resetToken'
import { invitationTokenOf } from '@/pages/invite/invitationToken'
import i18n from '@/i18n'
import { isLanguage } from '@/language'
import { PagePending } from '@/pages/PagePending'
import { RootLayout } from './RootLayout'

type RouterContext = { queryClient: QueryClient }

// Every page, the cabinet's error screen included, is a chunk of its own: a
// client opening /book on a phone never downloads the cabinet or the sign-in
// forms (check:chunks). Only the routes' search and param parsers, tiny and
// pure, are imported here.
const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
})

// The business cabinet (owner, admin, master): signed-in only, checked once
// here for every page inside it. Its error screen covers a failed check.
const cabinetRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'cabinet',
  // The landing ignores the account's language; on the way in the cabinet takes
  // it back (the answer of GET /me is cached, so no refetch event does it).
  beforeLoad: async ({ context, preload, cause }) => {
    const { user } = await requireAccount(context.queryClient)
    // While PUT /locale is on its way the cached answer may still say the old
    // language: a choice just made must not be undone (as followAccountLanguage).
    const choosing = context.queryClient.isMutating({
      mutationKey: getLocaleControllerChooseMutationKey(),
    })
    if (
      !preload &&
      cause === 'enter' &&
      choosing === 0 &&
      isLanguage(user.locale) &&
      user.locale !== i18n.language
    ) {
      void i18n.changeLanguage(user.locale)
    }
  },
  component: lazyRouteComponent(
    () => import('@/pages/cabinet/CabinetLayout'),
    'CabinetLayout',
  ),
  errorComponent: lazyRouteComponent(
    () => import('@/pages/DashboardError'),
    'DashboardError',
  ),
})

const todayRoute = createRoute({
  getParentRoute: () => cabinetRoute,
  path: '/today',
  component: lazyRouteComponent(
    () => import('@/pages/today/TodayPage'),
    'TodayPage',
  ),
})

// The business's settings.
const settingsRoute = createRoute({
  getParentRoute: () => cabinetRoute,
  path: '/settings',
  component: lazyRouteComponent(
    () => import('@/pages/settings/SettingsPage'),
    'SettingsPage',
  ),
})

// The member's own notification channels: every role.
const notificationsRoute = createRoute({
  getParentRoute: () => cabinetRoute,
  path: '/notifications',
  component: lazyRouteComponent(
    () => import('@/pages/notifications/NotificationsPage'),
    'NotificationsPage',
  ),
})

// Who works in the business, and the invitations to it.
const teamRoute = createRoute({
  getParentRoute: () => cabinetRoute,
  path: '/team',
  component: lazyRouteComponent(
    () => import('@/pages/team/TeamPage'),
    'TeamPage',
  ),
})

// The owner's subscription: the plan, the checkout. `?paid=1` is Paddle's return.
const billingRoute = createRoute({
  getParentRoute: () => cabinetRoute,
  path: '/billing',
  validateSearch: billingSearchOf,
  component: lazyRouteComponent(
    () => import('@/pages/billing/BillingPage'),
    'BillingPage',
  ),
})

// A master's working hours, or their groups.
const scheduleRoute = createRoute({
  getParentRoute: () => cabinetRoute,
  path: '/schedule',
  validateSearch: scheduleSearchOf,
  component: lazyRouteComponent(
    () => import('@/pages/schedule/SchedulePage'),
    'SchedulePage',
  ),
})

// The bookings: a day or a week of them. View, day and master live in the
// address, so a link opens exactly what was looked at.
const calendarRoute = createRoute({
  getParentRoute: () => cabinetRoute,
  path: '/calendar',
  validateSearch: calendarSearchOf,
  // One screen high: only the day grid scrolls (see useFillsScreen).
  staticData: { fillsScreen: true },
  component: lazyRouteComponent(
    () => import('@/pages/calendar/CalendarPage'),
    'CalendarPage',
  ),
})

// The business's clients; the search text lives in the address.
const clientsRoute = createRoute({
  getParentRoute: () => cabinetRoute,
  path: '/clients',
  validateSearch: clientsSearchOf,
  component: lazyRouteComponent(
    () => import('@/pages/clients/ClientsPage'),
    'ClientsPage',
  ),
})

// One client's card.
const clientRoute = createRoute({
  getParentRoute: () => cabinetRoute,
  path: '/clients/$clientId',
  component: lazyRouteComponent(
    () => import('@/pages/clients/ClientPage'),
    'ClientPage',
  ),
})

// `?invitation=<token>`: signed in, go back to that invitation, not the cabinet.
// `?reset=1`: the password was just changed, say so.
const signInRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/sign-in',
  validateSearch: (search): { invitation?: string; reset?: 1 } => ({
    invitation: invitationTokenOf(search.invitation),
    reset: search.reset === 1 || search.reset === '1' ? 1 : undefined,
  }),
  beforeLoad: ({ context, search }) =>
    redirectIfSignedIn(context.queryClient, search.invitation),
  component: lazyRouteComponent(
    () => import('@/pages/auth/SignInPage'),
    'SignInPage',
  ),
})

// Asks for a password reset link; `?email=` is what was typed on sign-in.
const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/forgot-password',
  validateSearch: (search): { email?: string } => ({
    email: emailOf(search.email),
  }),
  // Not behind redirectIfSignedIn: «ask for a new link» on an expired reset
  // link is open to someone signed in, and so is this page.
  component: lazyRouteComponent(
    () => import('@/pages/auth/ForgotPasswordPage'),
    'ForgotPasswordPage',
  ),
})

// The page the reset letter opens: `?token=` is the link's secret. Not behind
// redirectIfSignedIn: someone signed in may reset a password too.
const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/reset-password',
  validateSearch: (search): { token?: string } => ({
    token: resetTokenOf(search.token),
  }),
  component: lazyRouteComponent(
    () => import('@/pages/auth/ResetPasswordPage'),
    'ResetPasswordPage',
  ),
})

// The page the confirmation letter opens: a guest and a signed-in user alike.
const verifyEmailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/verify-email',
  validateSearch: (search): { token?: string } => ({
    token: resetTokenOf(search.token),
  }),
  component: lazyRouteComponent(
    () => import('@/pages/auth/VerifyEmailPage'),
    'VerifyEmailPage',
  ),
})

// An owner registers with their business.
const signUpRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/sign-up',
  beforeLoad: ({ context }) => redirectIfSignedIn(context.queryClient),
  component: lazyRouteComponent(
    () => import('@/pages/signUp/SignUpPage'),
    'SignUpPage',
  ),
})

// The page an invitation link opens: join the team, signed in or by signing up.
const inviteRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/invite/$token',
  // Only a token of the back's shape gets through; any other is a dead link.
  params: {
    parse: ({ token }) => ({ token: invitationTokenOf(token) }),
    stringify: ({ token }) => ({ token: token ?? '' }),
  },
  component: lazyRouteComponent(
    () => import('@/pages/invite/InviteRoute'),
    'InviteRoute',
  ),
})

// Public booking page of a business, for its clients.
const bookingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/book/$businessSlug',
  validateSearch: bookingSearchOf,
  component: lazyRouteComponent(
    () => import('@/pages/book/BookingPage'),
    'BookingPage',
  ),
})

// A client's private link to see their booking.
const manageRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/book/$businessSlug/manage/$token',
  component: lazyRouteComponent(
    () => import('@/pages/book/ManagePage'),
    'ManagePage',
  ),
})

// A signed-in client's own booking, from the list on step 1.
const myBookingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/book/$businessSlug/my/$bookingId',
  component: lazyRouteComponent(
    () => import('@/pages/book/MyBookingPage'),
    'MyBookingPage',
  ),
})

// The public landing page: product overview, sign-up CTA, pricing (A4), footer.
// Served at / (English) and /ru (Russian). No auth check: guests and owners
// both see it, the button adapts to sign-in state via GET /me.
const landingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  // A preload (hovering a link) runs beforeLoad without navigating: it must not
  // switch the language of the page the person is still on.
  beforeLoad: ({ preload }) => {
    if (!preload) void i18n.changeLanguage('en')
  },
  component: lazyRouteComponent(
    () => import('@/pages/landing/LandingPage'),
    'LandingPage',
  ),
})

const landingRuRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/ru',
  beforeLoad: ({ preload }) => {
    if (!preload) void i18n.changeLanguage('ru')
  },
  component: lazyRouteComponent(
    () => import('@/pages/landing/LandingPage'),
    'LandingPage',
  ),
})

// Terms, privacy and the like: open to anyone, signed in or not.
const legalRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/legal/$doc',
  component: lazyRouteComponent(
    () => import('@/pages/legal/LegalPage'),
    'LegalPage',
  ),
})

// Paddle's default payment link: a bare page, no sign-in (the customer comes from an email).
const payRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/pay',
  // Paddle reads `_ptxn` itself; the page needs to know there is one.
  validateSearch: (search: Record<string, unknown>) => ({
    _ptxn: typeof search._ptxn === 'string' ? search._ptxn : undefined,
  }),
  component: lazyRouteComponent(
    () => import('@/pages/billing/PayPage'),
    'PayPage',
  ),
})

export const routeTree = rootRoute.addChildren([
  cabinetRoute.addChildren([
    todayRoute,
    calendarRoute,
    clientsRoute,
    clientRoute,
    scheduleRoute,
    settingsRoute,
    notificationsRoute,
    teamRoute,
    billingRoute,
  ]),
  landingRoute,
  landingRuRoute,
  signInRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  verifyEmailRoute,
  signUpRoute,
  inviteRoute,
  bookingRoute,
  manageRoute,
  myBookingRoute,
  legalRoute,
  payRoute,
])

export function createAppRouter(
  queryClient: QueryClient,
  history?: RouterHistory,
) {
  return createRouter({
    routeTree,
    context: { queryClient },
    history,
    defaultPendingComponent: PagePending,
    // A link's chunk loads while the pointer is still on it.
    defaultPreload: 'intent',
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
  interface StaticDataRouteOption {
    fillsScreen?: boolean
  }
}
