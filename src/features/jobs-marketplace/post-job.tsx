import { useNavigate } from '@tanstack/react-router'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { OpportunityWizard } from './components/opportunity-wizard'

export function PostJobPage() {
  const navigate = useNavigate()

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

      <Main className='flex flex-1 flex-col items-center py-8'>
        <div className='w-full max-w-2xl mb-6 px-4'>
          <h1 className='text-2xl font-bold tracking-tight'>Post an Opportunity</h1>
          <p className='text-muted-foreground mt-1 text-sm'>
            Fill in the details below to publish a new opportunity on the marketplace.
          </p>
        </div>

        <div className='w-full px-4'>
          <OpportunityWizard
            mode='create'
            onSuccess={() =>
              navigate({ to: '/jobs-marketplace' })
            }
            onCancel={() =>
              navigate({ to: '/jobs-marketplace' })
            }
          />
        </div>
      </Main>
    </>
  )
}
