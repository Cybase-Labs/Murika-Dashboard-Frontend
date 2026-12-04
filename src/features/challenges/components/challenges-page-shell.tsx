import type { ReactNode } from 'react'
import { AxiosError } from 'axios'
import { ShieldAlert } from 'lucide-react'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'

type ChallengesPageShellProps = {
  title: string
  description?: string
  action?: ReactNode
  toolbar?: ReactNode
  children: ReactNode
}

export function ChallengesPageShell({
  title,
  description,
  action,
  toolbar,
  children,
}: ChallengesPageShellProps) {
  return (
    <>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <div className='flex flex-col gap-4 rounded-2xl border border-border/70 bg-background px-5 py-5 shadow-sm'>
          <div className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
            <div>
              <h1 className='text-xl font-semibold tracking-tight text-foreground'>
                {title}
              </h1>
              {description ? (
                <p className='mt-1 text-sm text-muted-foreground'>
                  {description}
                </p>
              ) : null}
            </div>
            {action}
          </div>
          {toolbar}
        </div>

        {children}
      </Main>
    </>
  )
}

export function ChallengesErrorState({ error }: { error: unknown }) {
  const status =
    error instanceof AxiosError ? error.response?.status : undefined

  const isForbidden = status === 401 || status === 403

  return (
    <div className='flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-border/70 bg-background px-6 py-16 text-center shadow-sm'>
      <div className='flex h-12 w-12 items-center justify-center rounded-full bg-muted'>
        <ShieldAlert className='h-6 w-6 text-muted-foreground' />
      </div>
      <div>
        <h2 className='text-base font-semibold'>
          {isForbidden
            ? "You don't have permission to view this page"
            : 'Something went wrong'}
        </h2>
        <p className='mt-1 text-sm text-muted-foreground'>
          {isForbidden
            ? 'Please contact an administrator if you believe this is a mistake.'
            : 'Failed to load data. Please try again later.'}
        </p>
      </div>
    </div>
  )
}
