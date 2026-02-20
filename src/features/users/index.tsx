import { getRouteApi } from '@tanstack/react-router'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { UsersDialogs } from './components/users-dialogs'
import { UsersPrimaryButtons } from './components/users-primary-buttons'
import { UsersProvider } from './components/users-provider'
import { UsersTable } from './components/users-table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ProfilesTable } from './components/profiles-table'

const route = getRouteApi('/_authenticated/users/')

export function UsersPage() {
  const search = route.useSearch()
  const navigate = route.useNavigate()

  return (
    <UsersProvider>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <Tabs
          orientation='vertical'
          defaultValue='users'
          className='space-y-4'
        >
          <div className='w-full overflow-x-auto pb-2'>
            <TabsList>
              <TabsTrigger value='users'>Users</TabsTrigger>
              <TabsTrigger value='profiles'>Profiles</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value='users' className='space-y-4'>
            <div className='flex flex-wrap items-end justify-between gap-2'>
              <div>
                <h2 className='text-2xl font-bold tracking-tight'>Users</h2>
                <p className='text-foreground'>
                  Management of users their roles.
                </p>
              </div>
              <UsersPrimaryButtons />
            </div>
            <UsersTable search={search} navigate={navigate} />
          </TabsContent>
          <TabsContent value='profiles' className='space-y-4'>
            <div className='flex flex-wrap items-end justify-between gap-2'>
              <div>
                <h2 className='text-2xl font-bold tracking-tight'>Profiles</h2>
                <p className='text-foreground'>
                  Management of user profiles.
                </p>
              </div>
            </div>
            <ProfilesTable search={search} navigate={navigate} />
          </TabsContent>
        </Tabs>
      </Main>
      <UsersDialogs />
    </UsersProvider>
  )
}
