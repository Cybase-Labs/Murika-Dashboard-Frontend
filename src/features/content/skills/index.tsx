import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { getRouteApi } from '@tanstack/react-router'
import { SkillsTable } from './components/skills-table'
import { SkillProvider, useSkills } from './data/skills-provider'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { SkillsDialogs } from './components/skills-dialogs'

const route = getRouteApi('/_authenticated/content/skills/')

const SkillsButtons = () => {
  const { setOpen } = useSkills()

  return (
    <div className='flex gap-2'>
      <Button
        className='space-x-1'
        onClick={() => setOpen('add')}
      >
        <Plus size={18} /> <span>Add Skill</span>
      </Button>
    </div>
  )
}

export function SkillsHome() {
  const search = route.useSearch()
  const navigate = route.useNavigate()

  return (
      <SkillProvider>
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
              <h1 className='text-lg font-bold tracking-tight'>Skills</h1>
              <p className='text-foreground mt-1 text-sm'>
                Manage the skills that can be associated with creatives.
              </p>
            </div>
            <SkillsButtons />
          </div>
          <SkillsTable search={search} navigate={navigate} />
        </Main>
        <SkillsDialogs />
      </SkillProvider>
    )
}