import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { ResourcesTable } from './components/resources-table'
import { getRouteApi } from '@tanstack/react-router'
import { ResourcesProvider } from './data/resources-provider'
import { Button } from '@/components/ui/button'
import { ResourceDialogs } from './components/resources/resource-dialogs'

const route = getRouteApi('/_authenticated/content/resources/')

const AddResourceButton = () => {
  const navigate = route.useNavigate()
  
  return (
    <div className='flex gap-2'>
      <Button
        className='space-x-1'
        onClick={() => navigate({ href: 'new-resource', replace: true })}
      >
        <span>New resource</span>
      </Button>
    </div>
  )
}

export function KnowledgeHubHome() {
  const navigate = route.useNavigate()
  const search = route.useSearch()

  return (
    <ResourcesProvider>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>
      <Main>
        <div className='mb-4 flex items-center justify-between space-y-2'>
          <div>
            <h1 className='text-lg font-semibold tracking-tight'>Knowledge Hub</h1>
            <p className='text-foreground mt-1 text-12'>
              Resources management for the knowledge hub section.
            </p>
          </div>
          <AddResourceButton />
        </div>
        <ResourcesTable search={search} navigate={navigate} />
      </Main>
      <ResourceDialogs />
    </ResourcesProvider>
  )
}
