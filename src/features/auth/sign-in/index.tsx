import { useMemo } from 'react'
import { useSearch } from '@tanstack/react-router'
import { Logo } from '@/assets/logo'
import { cn } from '@/lib/utils'
import dashboardPreview from './assets/murika-site-1.png'
import { UserAuthForm } from './components/user-auth-form'

const DEFAULT_REDIRECT = '/'

function normalizeRedirect(value: unknown) {
  if (Array.isArray(value)) {
    return normalizeRedirect(value[0])
  }

  if (typeof value !== 'string') {
    return DEFAULT_REDIRECT
  }

  const trimmed = value.trim()

  if (!trimmed) {
    return DEFAULT_REDIRECT
  }

  try {
    const decoded = decodeURIComponent(trimmed)

    if (
      decoded.startsWith('/') &&
      !decoded.startsWith('//') &&
      !decoded.includes('://')
    ) {
      return decoded
    }

    return DEFAULT_REDIRECT
  } catch {
    if (
      trimmed.startsWith('/') &&
      !trimmed.startsWith('//') &&
      !trimmed.includes('://')
    ) {
      return trimmed
    }

    return DEFAULT_REDIRECT
  }
}

export function SignIn() {
  const search = useSearch({
    from: '/(auth)/sign-in',
  }) as { redirect?: string | string[] }

  const redirectTo = useMemo(() => {
    return normalizeRedirect(search.redirect)
  }, [search.redirect])

  return (
    <div className='relative container grid min-h-dvh flex-col items-center justify-center overflow-y-auto lg:max-w-none lg:grid-cols-2 lg:px-0'>
      <div className='lg:p-8'>
        <div className='mx-auto flex w-full flex-col justify-center space-y-2 py-8 sm:w-[480px] sm:p-8'>
          <div className='mb-4 flex items-center justify-center'>
            <Logo className='me-2' />
            <h1 className='text-xl font-medium'>Murika Admin</h1>
          </div>
        </div>

        <div className='mx-auto flex w-full max-w-sm flex-col justify-center space-y-2'>
          <div className='mb-4 flex flex-col space-y-2 text-start'>
            <h2 className='text-lg font-semibold tracking-tight'>Sign in</h2>
            <p className='text-sm text-muted-foreground'>
              Enter your administration email and password below to log into your
              account
            </p>
          </div>

          <UserAuthForm redirectTo={redirectTo} />

          <p className='px-8 text-center text-sm text-muted-foreground'>
            By clicking sign in, you agree to our{' '}
            <a
              href='/terms'
              className='underline underline-offset-4 hover:text-primary'
            >
              Terms of Service
            </a>{' '}
            and{' '}
            <a
              href='/privacy'
              className='underline underline-offset-4 hover:text-primary'
            >
              Privacy Policy
            </a>
            .
          </p>
        </div>
      </div>

      <div
        className={cn(
          'relative hidden h-full overflow-hidden bg-muted lg:flex lg:items-center lg:justify-center dark:bg-neutral-950'
        )}
      >
        <div className='relative z-10 w-full max-w-2xl rounded-2xl border border-border/70 bg-background/70 p-3 shadow-2xl backdrop-blur-sm dark:border-white/10 dark:bg-white/5'>
          <div className='overflow-y-auto rounded-xl border border-border/60 dark:border-white/10'>
            <img
              src={dashboardPreview}
              className='h-auto w-full object-contain object-top dark:brightness-75 dark:contrast-110 dark:saturate-75'
              width={1024}
              height={1151}
              alt='Murika dashboard preview'
            />
          </div>
          <div className='pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-black/5 dark:ring-white/10' />
        </div>
      </div>
    </div>
  )
}