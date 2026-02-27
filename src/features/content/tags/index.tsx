import { getRouteApi } from '@tanstack/react-router'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ResourceTagsTable } from './components/resource-tags-table'
import { ResourceTagProvider, useResourceTags } from './data/tags-provider'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { TagsDialogs } from './components/tags-dialogs'

const route = getRouteApi('/_authenticated/content/tags/')

const ResourceTagButtons = () => {
  const { setOpen } = useResourceTags()

  return (
    <div className='flex gap-2'>
      <Button
        className='space-x-1'
        onClick={() => setOpen('add')}
      >
        <Plus size={18} /> <span>Add Tag</span>
      </Button>
    </div>
  )
}

export function TagsHome() {
  const search = route.useSearch()
  const navigate = route.useNavigate()

  return (
    <ResourceTagProvider>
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
              <ResourceTagButtons />
            </div>
            <ResourceTagsTable search={search} navigate={navigate} />
          </TabsContent>
        </Tabs>
      </Main>
      <TagsDialogs />
    </ResourceTagProvider>
  )
}
