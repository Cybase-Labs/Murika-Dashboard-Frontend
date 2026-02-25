import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { ResourcesTable } from './components/resources-table'
import { getRouteApi } from '@tanstack/react-router'

const route = getRouteApi('/_authenticated/content/knowledge-hub/')

export function KnowledgeHubHome() {
  const navigate = route.useNavigate()
  const search = route.useSearch()

  return (
    <>
      {/* ===== Top Heading ===== */}
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      {/* ===== Main ===== */}
      <Main>
        <div className='mb-4 flex items-center justify-between space-y-2'>
          <div>
            <h1 className='text-lg font-bold tracking-tight'>Knowledge Hub</h1>
            <p className='text-foreground mt-1 text-sm'>
              Resources management for the knowledge hub section.
            </p>
          </div>
        </div>
        <ResourcesTable search={search} navigate={navigate} />
      </Main>
    </>
  )
}
