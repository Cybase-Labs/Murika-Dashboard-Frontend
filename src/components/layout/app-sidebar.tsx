import { useLayout } from '@/context/layout-provider'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from '@/components/ui/sidebar'
import { AppTitle } from './app-title'
import { mailchimpSidebarData, sidebarData } from './data/sidebar-data'
import { NavGroup } from './nav-group'
import { NavUser } from './nav-user'
import { useAuthStore } from '@/stores/auth-store'
import { useLocation } from '@tanstack/react-router'
// import { TeamSwitcher } from './team-switcher'

export function AppSidebar() {
  const { collapsible } = useLayout()
  const { auth } = useAuthStore()
  const location = useLocation()
  const currentSidebarData = location.pathname.startsWith('/mailchimp-dashboard') ? mailchimpSidebarData : sidebarData

  // If user is not authenticated, do not render the sidebar
  if (!auth.accessToken || !auth.user) {
    return null
  }

  return (
    <Sidebar collapsible={collapsible} variant='sidebar' className='font-inter'>
      <SidebarHeader className='border-b border-sidebar-border/80 px-4 pb-3 pt-4'>
        {/* <TeamSwitcher teams={sidebarData.teams} /> */}
        {/* Replace <TeamSwitcher /> with the following <AppTitle />
         /* if you want to use the normal app title instead of TeamSwitch dropdown */}
        <AppTitle />
      </SidebarHeader>
      <SidebarContent className='px-3 pb-3 pt-2'>
        {currentSidebarData.navGroups.map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter className='px-4 pb-3 pt-2'>
        <NavUser user={{...auth.user, avatar: '/avatars/shadcn.jpg'}} />
      </SidebarFooter>
    </Sidebar>
  )
}
