import { getRouteApi } from '@tanstack/react-router'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ResourceTagsTable } from './components/resource-tags-table'

const route = getRouteApi('/_authenticated/content/tags/')

export function TagsHome() {
  const search = route.useSearch()
  const navigate = route.useNavigate()

  return (
    <>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <Tabs
          orientation='vertical'
          defaultValue='resource-tags'
          className='space-y-4'
        >
          <div className='w-full overflow-x-auto pb-2'>
            <TabsList>
              <TabsTrigger value='resource-tags'>Resource Tags</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value='resource-tags' className='space-y-4'>
            <div className='flex flex-wrap items-end justify-between gap-2'>
              <div>
                <p className='text-foreground'>
                    Manage and organize knowledge hub resource tags to enhance content.
                </p>
              </div>
            </div>
            <ResourceTagsTable search={search} navigate={navigate} />
          </TabsContent>
        </Tabs>
      </Main>
    </>
  )
}
