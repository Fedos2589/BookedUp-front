import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  type FormEvent,
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { Combobox } from 'ted-ui/Combobox'
import { Input } from 'ted-ui/Input'
import { Typography } from 'ted-ui/Typography'

import { useSignUpControllerSignUp } from '@/api/auth/auth'
import { zoneNameIn } from '@/dates'
import { fieldErrorText } from '@/forms/fieldError'
import { TERMS_VERSION } from '@/legal/documents'
import { TermsConsent } from '@/legal/TermsConsent'
import { currentLanguage } from '@/language'
import { PasswordInput } from '@/forms/PasswordInput'
import { authErrorText } from '@/pages/auth/authErrorText'
import { useUnsavedInput } from '@/pwa/unsavedInput'
import { AuthLayout } from '@/pages/auth/AuthLayout'
import authStyles from '@/pages/auth/AuthLayout.module.scss'
import { AuthSwitch } from '@/pages/auth/AuthSwitch'
import { fieldsOfSignUpError, type SignUpField } from './badRequest'
import {
  ACCOUNT_FIELDS,
  type SignUpFormInput,
  type SignUpFormValues,
  signUpSchema,
} from './signUpSchema'
import { slugFromName } from './slug'
import {
  browserTimeZone,
  supportedTimeZones,
  timeZoneOptions,
  zoneMatches,
  zoneText,
} from './timeZones'

type Step = 'account' | 'business'

const isAccountField = (field: SignUpField) =>
  (ACCOUNT_FIELDS as readonly string[]).includes(field)

// Two steps, one request: POST /auth/sign-up takes the owner and the business
// together, so nothing is created until the second step is submitted.
export function SignUpPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>('account')
  // The address follows the business name until the owner types one.
  const [slugEdited, setSlugEdited] = useState(false)
  // A zone reads in words («Moscow Standard Time (UTC+3) · Kirov»); its id is
  // still the value. Built once per language: the list holds ~400 zones and the
  // field asks for every one on each key.
  const [today] = useState(() => new Date())
  const { zones, zoneLabel } = useMemo(() => {
    const texts = new Map(
      timeZoneOptions(supportedTimeZones(), browserTimeZone()).map((zone) => [
        zone,
        zoneText(zone, zoneNameIn(zone, i18n.language, today) ?? zone),
      ]),
    )
    return {
      zones: [...texts.keys()].sort((a, b) =>
        texts.get(a)!.localeCompare(texts.get(b)!, i18n.language),
      ),
      zoneLabel: (zone: string) => texts.get(zone) ?? zone,
    }
  }, [i18n.language, today])
  const form = useForm<SignUpFormInput, unknown, SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      businessName: '',
      slug: '',
      timeZone: browserTimeZone(),
    },
  })
  const { errors } = form.formState
  // Typed input holds back a new app version's reload (src/pwa).
  useUnsavedInput(form.formState.isDirty)
  const headingRef = useRef<HTMLHeadingElement>(null)

  // A step change moves focus to the new step's first invalid field (a 409 on
  // the email sends the owner back to it) or else to its heading — it never
  // drops to <body>. Not on the first render: no step has changed yet.
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    const invalid =
      step === 'account'
        ? ACCOUNT_FIELDS.find((name) => form.getFieldState(name).error)
        : undefined
    if (invalid) form.setFocus(invalid)
    else headingRef.current?.focus()
  }, [step, form])

  const signUp = useSignUpControllerSignUp({
    mutation: {
      // The cookie is set unless the back's sign-in failed after creating the
      // account; the cabinet's own GET /me tells which (401 → sign in). It does
      // ask again: this page is only reachable when GET /me failed, and a failed
      // query with no data is fetched anew.
      onSuccess: () => navigate({ to: '/today' }),
      onError: (error) => {
        const fields = fieldsOfSignUpError(error)
        if (fields.length === 0) return
        for (const field of fields) {
          form.setError(
            field,
            {
              message:
                error.status === 409
                  ? field === 'email'
                    ? 'validation.emailTaken'
                    : 'validation.slugTaken'
                  : 'validation.invalid',
            },
            // A field on this step is mounted and takes focus now; one on the
            // first step gets it from the step change above.
            { shouldFocus: true },
          )
        }
        if (fields.some(isAccountField)) setStep('account')
      },
    },
  })

  // Step 1 submits like any form (Enter, the keyboard's "Go") but checks only
  // its own fields and moves on.
  const next = async (event: FormEvent) => {
    event.preventDefault()
    if (await form.trigger(ACCOUNT_FIELDS, { shouldFocus: true }))
      setStep('business')
  }

  const submit = form.handleSubmit((values) =>
    signUp.mutate({
      data: {
        name: values.name,
        email: values.email,
        password: values.password,
        locale: currentLanguage(i18n.language),
        termsVersion: TERMS_VERSION,
        business: {
          name: values.businessName,
          slug: values.slug,
          timeZone: values.timeZone,
        },
      },
    }),
  )

  const slug = useWatch({ control: form.control, name: 'slug' })
  // A form-level message only for failures no field explains.
  const unexplained =
    signUp.isError && fieldsOfSignUpError(signUp.error).length === 0

  return (
    <AuthLayout
      headingRef={headingRef}
      title={
        step === 'account'
          ? t('auth.signUp.accountTitle')
          : t('auth.signUp.businessTitle')
      }
    >
      <Typography variant="t4" color="grey-400">
        {t('auth.signUp.step', { step: step === 'account' ? 1 : 2 })}
      </Typography>
      <form
        className={authStyles.form}
        noValidate
        onSubmit={step === 'account' ? (event) => void next(event) : submit}
      >
        {/* Keyed: without it React reuses step 1's inputs for step 2 at the same
            positions, and going back shows step 2's values in them. */}
        {step === 'account' ? (
          <Fragment key="account">
            <Input
              label={t('auth.name')}
              autoComplete="name"
              fullWidth
              error={!!errors.name}
              errorText={fieldErrorText(t, errors.name)}
              {...form.register('name')}
            />
            <Input
              label={t('auth.email')}
              type="email"
              autoComplete="email"
              fullWidth
              error={!!errors.email}
              errorText={fieldErrorText(t, errors.email)}
              {...form.register('email')}
            />
            <PasswordInput
              label={t('auth.password')}
              autoComplete="new-password"
              helperText={t('validation.passwordMin')}
              fullWidth
              error={!!errors.password}
              errorText={fieldErrorText(t, errors.password)}
              {...form.register('password')}
            />
            <ActionBar className={authStyles.actions}>
              <Button
                type="submit"
                variant="solid"
                colorScheme="blue"
                fullWidth
              >
                {t('auth.signUp.continue')}
              </Button>
            </ActionBar>
          </Fragment>
        ) : (
          <Fragment key="business">
            <Input
              label={t('auth.signUp.businessName')}
              autoComplete="organization"
              fullWidth
              error={!!errors.businessName}
              errorText={fieldErrorText(t, errors.businessName)}
              {...form.register('businessName', {
                onChange: (event: { target: { value: string } }) => {
                  if (!slugEdited)
                    form.setValue('slug', slugFromName(event.target.value), {
                      // After a submit, check it again: a 409 "taken" must
                      // not outlive the address it was about.
                      shouldValidate: form.formState.isSubmitted,
                    })
                },
              })}
            />
            <Input
              label={t('auth.signUp.slug')}
              autoCapitalize="none"
              spellCheck={false}
              fullWidth
              error={!!errors.slug}
              errorText={fieldErrorText(t, errors.slug)}
              helperText={t('auth.signUp.slugHelper', {
                url: `${window.location.host}/book/${slug || '…'}`,
              })}
              {...form.register('slug', {
                // Cleared by hand: follow the name again.
                onChange: (event: { target: { value: string } }) =>
                  setSlugEdited(event.target.value !== ''),
              })}
            />
            <Controller
              control={form.control}
              name="timeZone"
              render={({ field, fieldState }) => (
                <Combobox
                  label={t('auth.signUp.timeZone')}
                  options={zones}
                  itemToStringLabel={zoneLabel}
                  filter={(zone, query) =>
                    zoneMatches(zone, query, zoneLabel(zone))
                  }
                  value={field.value || null}
                  onValueChange={(zone) => field.onChange(zone ?? '')}
                  error={!!fieldState.error}
                  errorText={fieldErrorText(t, fieldState.error)}
                  helperText={t('auth.signUp.timeZoneHelper')}
                  openOnFocus
                />
              )}
            />
            {unexplained && (
              <Typography variant="t4" color="red-300" role="alert">
                {authErrorText(t, signUp.error)}
              </Typography>
            )}
            <ActionBar className={authStyles.actions}>
              <TermsConsent />
              <Button
                type="submit"
                variant="solid"
                colorScheme="blue"
                fullWidth
                loading={signUp.isPending}
              >
                {t('auth.signUp.submit')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                colorScheme="grey"
                fullWidth
                onClick={() => setStep('account')}
              >
                {t('auth.signUp.back')}
              </Button>
            </ActionBar>
          </Fragment>
        )}
      </form>
      <AuthSwitch
        question={t('auth.signUp.hasAccount')}
        link={<Link to="/sign-in" />}
      >
        {t('auth.signUp.toSignIn')}
      </AuthSwitch>
    </AuthLayout>
  )
}
