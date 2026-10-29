import { Link } from '@tanstack/react-router'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from '@/components/ui/sidebar'

export function AppTitle() {
  const { setOpenMobile } = useSidebar()
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size='lg'
          className='gap-2 rounded-xl py-2 hover:bg-transparent active:bg-transparent'
          asChild
        >
          <div className='items-center'>
            <Link
              to='/'
              onClick={() => setOpenMobile(false)}
              className='grid flex-1 text-start text-sm leading-tight px-2 py-2'
            >
              <span className='truncate text-[2.3rem] leading-10 font-bold text-sidebar-foreground'>murika</span>
              <span className='truncate text-[11px] text-sidebar-foreground/45'>admin panel</span>
            </Link>
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
