import { useEffect, useRef, useState, type ReactNode } from 'react'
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
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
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
              <SidebarMenuSubEntry
                key={subItem.title}
                item={subItem}
                href={href}
                siblings={item.items.map((sibling) => sibling.url)}
                onNavigate={() => setOpenMobile(false)}
              />
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  )
}

function SidebarMenuSubEntry({
  item,
  href,
  siblings,
  onNavigate,
}: {
  item: NavItem
  href: string
  siblings?: Array<string | undefined>
  onNavigate: () => void
}) {
  if (!item.items) {
    return (
      <SidebarMenuSubItem>
        <SidebarMenuSubButton
          asChild
          isActive={checkIsActive(href, item, false, true, siblings)}
        >
          <Link to={item.url} onClick={onNavigate}>
            {item.icon && (
              <item.icon className='h-4.5! w-4.5! shrink-0 text-sidebar-foreground' />
            )}
            <span className='flex-1 truncate text-[15px] leading-6 font-normal text-sidebar-foreground/85'>
              {item.title}
            </span>
            {item.badge && <NavBadge>{item.badge}</NavBadge>}
          </Link>
        </SidebarMenuSubButton>
      </SidebarMenuSubItem>
    )
  }

  return (
    <SidebarNestedCollapsibleEntry
      item={item}
      href={href}
      siblings={siblings}
      onNavigate={onNavigate}
    />
  )
}

function SidebarNestedCollapsibleEntry({
  item,
  href,
  siblings,
  onNavigate,
}: {
  item: NavCollapsible
  href: string
  siblings?: Array<string | undefined>
  onNavigate: () => void
}) {
  const childUrls = item.items.map((child) => child.url)
  const hasActiveChild = item.items.some((child) =>
    checkIsActive(href, child, false, true, childUrls)
  )
  const [manualOpen, setManualOpen] = useState<{
    href: string
    open: boolean
  } | null>(null)
  const [hoverOpen, setHoverOpen] = useState(false)
  const hoverOpenTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hoverCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const focusWithin = useRef(false)
  const clickOpen = manualOpen?.href === href ? manualOpen.open : hasActiveChild
  const open = clickOpen || hoverOpen

  const clearHoverOpenTimer = () => {
    if (hoverOpenTimer.current === null) return
    clearTimeout(hoverOpenTimer.current)
    hoverOpenTimer.current = null
  }

  const clearHoverCloseTimer = () => {
    if (hoverCloseTimer.current === null) return
    clearTimeout(hoverCloseTimer.current)
    hoverCloseTimer.current = null
  }

  const scheduleHoverOpen = () => {
    clearHoverCloseTimer()
    if (clickOpen || hoverOpen) return
    clearHoverOpenTimer()
    hoverOpenTimer.current = setTimeout(() => {
      setHoverOpen(true)
      hoverOpenTimer.current = null
    }, 140)
  }

  const scheduleHoverClose = () => {
    clearHoverOpenTimer()
    clearHoverCloseTimer()
    hoverCloseTimer.current = setTimeout(() => {
      if (!focusWithin.current) setHoverOpen(false)
      hoverCloseTimer.current = null
    }, 320)
  }

  const handleOpenChange = (nextOpen: boolean) => {
    clearHoverOpenTimer()
    clearHoverCloseTimer()
    setManualOpen({ href, open: nextOpen })
    if (!nextOpen) setHoverOpen(false)
  }

  useEffect(
    () => () => {
      if (hoverOpenTimer.current !== null) clearTimeout(hoverOpenTimer.current)
      if (hoverCloseTimer.current !== null)
        clearTimeout(hoverCloseTimer.current)
    },
    []
  )

  return (
    <Collapsible
      asChild
      open={open}
      onOpenChange={handleOpenChange}
      className='group/nested-collapsible'
    >
      <SidebarMenuSubItem
        onPointerEnter={(event) => {
          if (event.pointerType !== 'touch') scheduleHoverOpen()
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch') scheduleHoverClose()
        }}
        onFocusCapture={() => {
          focusWithin.current = true
          clearHoverCloseTimer()
        }}
        onBlurCapture={(event) => {
          if (event.currentTarget.contains(event.relatedTarget as Node | null))
            return
          focusWithin.current = false
          scheduleHoverClose()
        }}
      >
        {item.url ? (
          <div className='relative flex items-center'>
            <SidebarMenuSubButton
              asChild
              isActive={checkIsActive(href, item, false, false, siblings)}
              className='pe-10'
            >
              <Link to={item.url} onClick={onNavigate}>
                {item.icon && (
                  <item.icon className='h-4.5! w-4.5! shrink-0 text-sidebar-foreground' />
                )}
                <span className='flex-1 truncate text-[15px] leading-6 font-normal text-sidebar-foreground/85'>
                  {item.title}
                </span>
                {item.badge && <NavBadge>{item.badge}</NavBadge>}
              </Link>
            </SidebarMenuSubButton>
            <CollapsibleTrigger asChild>
              <button
                type='button'
                className='absolute end-1.5 flex size-8 items-center justify-center rounded-md text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none'
                aria-label={`${open ? 'Collapse' : 'Expand'} ${item.title}`}
              >
                <ChevronRight className='size-4 transition-transform duration-200 group-data-[state=open]/nested-collapsible:rotate-90 rtl:rotate-180' />
              </button>
            </CollapsibleTrigger>
          </div>
        ) : (
          <CollapsibleTrigger asChild>
            <SidebarMenuSubButton
              asChild
              isActive={checkIsActive(href, item, false, true, siblings)}
            >
              <button type='button'>
                {item.icon && (
                  <item.icon className='h-4.5! w-4.5! shrink-0 text-sidebar-foreground' />
                )}
                <span className='flex-1 truncate text-[15px] leading-6 font-normal text-sidebar-foreground/85'>
                  {item.title}
                </span>
                {item.badge && <NavBadge>{item.badge}</NavBadge>}
                <ChevronRight className='ms-auto transition-transform duration-200 group-data-[state=open]/nested-collapsible:rotate-90 rtl:rotate-180' />
              </button>
            </SidebarMenuSubButton>
          </CollapsibleTrigger>
        )}
        <CollapsibleContent className='CollapsibleContent'>
          <SidebarMenuSub className='mx-2.5 me-0 border-sidebar-border/60 pe-0'>
            {item.items.map((child) => (
              <SidebarMenuSubEntry
                key={child.title}
                item={child}
                href={href}
                siblings={childUrls}
                onNavigate={onNavigate}
              />
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuSubItem>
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
            <CollapsedDropdownEntry
              key={sub.title}
              item={sub}
              href={href}
              siblings={item.items.map((sibling) => sibling.url)}
            />
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}

function CollapsedDropdownEntry({
  item,
  href,
  siblings,
}: {
  item: NavItem
  href: string
  siblings?: Array<string | undefined>
}) {
  if (!item.items) {
    return (
      <DropdownMenuItem asChild>
        <Link
          to={item.url}
          className={`${
            checkIsActive(href, item, false, true, siblings)
              ? 'bg-secondary'
              : ''
          }`}
        >
          {item.icon && <item.icon className='h-5! w-5!' />}
          <span className='max-w-52 text-wrap'>{item.title}</span>
          {item.badge && <span className='ms-auto text-xs'>{item.badge}</span>}
        </Link>
      </DropdownMenuItem>
    )
  }

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        {item.icon && <item.icon className='me-2 h-5! w-5!' />}
        {item.url ? (
          <Link to={item.url} className='max-w-52 flex-1 text-wrap'>
            {item.title}
          </Link>
        ) : (
          <span className='max-w-52 text-wrap'>{item.title}</span>
        )}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        {item.items.map((child) => (
          <CollapsedDropdownEntry
            key={child.title}
            item={child}
            href={href}
            siblings={item.items.map((sibling) => sibling.url)}
          />
        ))}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

function checkIsActive(
  href: string,
  item: NavItem,
  mainNav = false,
  includeChildren = true,
  siblings: Array<string | undefined> = []
): boolean {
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
  const isCampaignsWorkspaceLink =
    item.url === '/mailchimp-dashboard?tab=campaigns&page=overview' &&
    currentPath === itemPath &&
    (currentSearch.get('tab') ?? 'home') === 'campaigns' &&
    (currentSearch.get('page') ?? 'overview') !== 'templates'
  // A server-side/query-level nav entry can be a prefix of its siblings
  // (e.g. /challenges and /challenges/applications). Only treat it as a
  // prefix match when no more specific sibling route exists.
  const hasDeeperSiblingRoute =
    !!itemPath &&
    siblings.some((url) => {
      const siblingPath = url?.split('?')[0]
      return (
        !!siblingPath &&
        siblingPath !== itemPath &&
        siblingPath.startsWith(itemPath + '/')
      )
    })

  return (
    href === item.url || // /endpint?search=param
    isCampaignsWorkspaceLink || // keep Campaigns active across its workflow, except Templates
    (currentPath === itemPath && queryMatches) || // endpoint and any query-specific nav state
    (!hasDeeperSiblingRoute &&
      itemPath !== '/payments' &&
      !!item.url &&
      href.startsWith(item.url + '/')) || // /endpoint/sub
    (includeChildren &&
      !!item?.items?.some((child) => checkIsActive(href, child))) || // if child nav is active
    (mainNav &&
      href.split('/')[1] !== '' &&
      href.split('/')[1] === item?.url?.split('/')[1])
  )
}
