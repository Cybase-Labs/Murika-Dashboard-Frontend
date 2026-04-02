import { useLayout } from '@/context/layout-provider'
import { Menu } from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from '@/components/ui/sidebar'
import { AppTitle } from './app-title'
import { sidebarData } from './data/sidebar-data'
import { NavGroup } from './nav-group'
import { NavUser } from './nav-user'
import { useAuthStore } from '@/stores/auth-store'
import { Button } from '../ui/button'
// import { TeamSwitcher } from './team-switcher'

export function AppSidebar() {
  const { collapsible } = useLayout()
  const { auth } = useAuthStore()
  const { toggleSidebar } = useSidebar()

  // If user is not authenticated, do not render the sidebar
  if (!auth.accessToken || !auth.user) {
    return null
  }

  return (
    <Sidebar collapsible={collapsible} variant='sidebar' className='relative font-inter'>
      <SidebarHeader className='border-b border-sidebar-border/80 px-4 pb-3 pt-4'>
        {/* <TeamSwitcher teams={sidebarData.teams} /> */}
        {/* Replace <TeamSwitcher /> with the following <AppTitle />
         /* if you want to use the normal app title instead of TeamSwitch dropdown */}
        <AppTitle />
      </SidebarHeader>
      <SidebarContent className='px-3 pb-3 pt-2'>
        {sidebarData.navGroups.map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter className='px-4 pb-3 pt-2'>
        <NavUser user={{...auth.user, avatar: '/avatars/shadcn.jpg'}} />
      </SidebarFooter>
      <Button
        type='button'
        onClick={toggleSidebar}
        className='absolute right-0 top-24 z-40 hidden h-10 w-10 translate-x-[62%] rounded-full border border-border bg-background text-foreground shadow-[0_6px_18px_rgba(0,0,0,0.18)] ring-1 ring-border dark:border-neutral-500 dark:bg-neutral-900 dark:text-white dark:shadow-[0_6px_18px_rgba(0,0,0,0.45)] dark:ring-neutral-700 md:inline-flex'
        variant='ghost'
        size='icon'
      >
        <Menu className='h-6 w-6' />
        <span className='sr-only'>Toggle Sidebar</span>
      </Button>
    </Sidebar>
  )
}
