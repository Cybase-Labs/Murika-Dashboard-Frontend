import { type ReactNode } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { Badge } from '../ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import {
  type NavCollapsible,
  type NavItem,
  type NavLink,
  type NavGroup as NavGroupProps,
} from './types'

export function NavGroup({ title, items }: NavGroupProps) {
  const { state, isMobile } = useSidebar()
  const href = useLocation({ select: (location) => location.href })
  return (
    <SidebarGroup
      className={cn(
        'mt-4 border-t border-sidebar-border/90 pt-4',
        title === 'General' && 'mt-0 border-none pt-1'
      )}
    >
      {title !== 'General' && (
        <SidebarGroupLabel className='px-4 [font-family:-apple-system,system-ui,"Segoe_UI",Roboto,"Helvetica_Neue",Arial,"Apple_Color_Emoji","Segoe_UI_Emoji","Segoe_UI_Symbol",sans-serif] text-[13px] font-normal tracking-[0.12em] text-sidebar-foreground/45 uppercase antialiased'>
          {title}
        </SidebarGroupLabel>
      )}
      <SidebarMenu>
        {items.map((item) => {
          const key = `${item.title}-${item.url}`

          if (!item.items)
            return <SidebarMenuLink key={key} item={item} href={href} />

          if (state === 'collapsed' && !isMobile)
            return (
              <SidebarMenuCollapsedDropdown key={key} item={item} href={href} />
            )

          return <SidebarMenuCollapsible key={key} item={item} href={href} />
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}

function NavBadge({ children }: { children: ReactNode }) {
  return <Badge className='rounded-full px-1 py-0 text-sm'>{children}</Badge>
}

function SidebarMenuLink({ item, href }: { item: NavLink; href: string }) {
  const { setOpenMobile } = useSidebar()
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={checkIsActive(href, item)}
        tooltip={item.title}
        className='group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0'
      >
        <Link to={item.url} onClick={() => setOpenMobile(false)}>
          {item.icon && (
            <item.icon className='h-4.5! w-4.5! shrink-0 text-sidebar-foreground' />
          )}
          <span className='flex-1 truncate text-[16px] leading-6 font-normal text-sidebar-foreground/85 group-data-[collapsible=icon]:hidden'>
            {item.title}
          </span>
          {item.badge && <NavBadge>{item.badge}</NavBadge>}
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function SidebarMenuCollapsible({
  item,
  href,
}: {
  item: NavCollapsible
  href: string
}) {
  const { setOpenMobile } = useSidebar()
  return (
    <Collapsible
      asChild
      defaultOpen={checkIsActive(href, item, true)}
      className='group/collapsible'
    >
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton
            tooltip={item.title}
            className='group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0'
          >
            {item.icon && (
              <item.icon className='h-4.5! w-4.5! shrink-0 text-sidebar-foreground' />
            )}
            <span className='flex-1 truncate text-[16px] leading-6 font-normal text-sidebar-foreground/85 group-data-[collapsible=icon]:hidden'>
              {item.title}
            </span>
            {item.badge && <NavBadge>{item.badge}</NavBadge>}
            <ChevronRight className='ms-auto transition-transform duration-200 group-data-[collapsible=icon]:hidden group-data-[state=open]/collapsible:rotate-90 rtl:rotate-180' />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent className='CollapsibleContent'>
          <SidebarMenuSub>
            {item.items.map((subItem) => (
              <SidebarMenuSubItem key={subItem.title}>
                <SidebarMenuSubButton
                  asChild
                  isActive={checkIsActive(href, subItem)}
                >
                  <Link to={subItem.url} onClick={() => setOpenMobile(false)}>
                    {subItem.icon && (
                      <subItem.icon className='h-4.5! w-4.5! shrink-0 text-sidebar-foreground' />
                    )}
                    <span className='flex-1 truncate text-[15px] leading-6 font-normal text-sidebar-foreground/85'>
                      {subItem.title}
                    </span>
                    {subItem.badge && <NavBadge>{subItem.badge}</NavBadge>}
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  )
}

function SidebarMenuCollapsedDropdown({
  item,
  href,
}: {
  item: NavCollapsible
  href: string
}) {
  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton
            tooltip={item.title}
            isActive={checkIsActive(href, item)}
            className='justify-center gap-0'
          >
            {item.icon && (
              <item.icon className='h-4.5! w-4.5! text-sidebar-foreground' />
            )}
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent side='right' align='start' sideOffset={4}>
          <DropdownMenuLabel className='text-[0.94rem]'>
            {item.title} {item.badge ? `(${item.badge})` : ''}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {item.items.map((sub) => (
            <DropdownMenuItem key={`${sub.title}-${sub.url}`} asChild>
              <Link
                to={sub.url}
                className={`${checkIsActive(href, sub) ? 'bg-secondary' : ''}`}
              >
                {sub.icon && <sub.icon className='h-5! w-5!' />}
                <span className='max-w-52 text-wrap'>{sub.title}</span>
                {sub.badge && (
                  <span className='ms-auto text-xs'>{sub.badge}</span>
                )}
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}

function checkIsActive(href: string, item: NavItem, mainNav = false): boolean {
  const currentPath = href.split('?')[0]
  const itemPath = item.url?.split('?')[0]
  const itemHasSearch = item.url?.includes('?')
  const currentSearch = new URLSearchParams(href.split('?')[1] ?? '')
  const queryMatches = itemHasSearch
    ? [...new URLSearchParams(item.url?.split('?')[1] ?? '').entries()].every(
        ([key, value]) => {
          const currentValue = currentSearch.get(key)
          const routeDefault =
            currentPath === '/mailchimp-dashboard' && key === 'tab'
              ? 'home'
              : null

          return (currentValue ?? routeDefault) === value
        }
      )
    : true

  return (
    href === item.url || // /endpint?search=param
    (currentPath === itemPath && queryMatches) || // endpoint and any query-specific nav state
    (itemPath !== '/payments' && href.startsWith(item.url + '/')) || // /endpoint/sub
    !!item?.items?.some((child) => checkIsActive(href, child)) || // if child nav is active
    (mainNav &&
      href.split('/')[1] !== '' &&
      href.split('/')[1] === item?.url?.split('/')[1])
  )
}
