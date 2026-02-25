import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { getRouteApi } from '@tanstack/react-router'
import { SkillsTable } from './components/skills-table'

const route = getRouteApi('/_authenticated/content/skills/')

export function SkillsHome() {
  const search = route.useSearch()
  const navigate = route.useNavigate()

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
              <h1 className='text-lg font-bold tracking-tight'>Skills</h1>
              <p className='text-foreground mt-1 text-sm'>
                Manage the skills that can be associated with creatives.
              </p>
            </div>
          </div>
          <SkillsTable search={search} navigate={navigate} />
        </Main>
      </>
    )
}