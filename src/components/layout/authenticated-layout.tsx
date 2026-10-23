import { useEffect } from 'react'
import { Outlet, useLocation, useNavigate } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'
import { getCookie } from '@/lib/cookies'
import { cn } from '@/lib/utils'
import { CreativeCategoriesProvider } from '@/context/creative-categories-provider'
import { LayoutProvider } from '@/context/layout-provider'
import { ResourceCategoriesProvider } from '@/context/resource-categories-provider'
import { ResourceTagsProvider } from '@/context/resource-tags-provider'
import { SearchProvider } from '@/context/search-provider'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { SkipToMain } from '@/components/skip-to-main'

type AuthenticatedLayoutProps = {
  children?: React.ReactNode
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const { auth } = useAuthStore()
  const navigate = useNavigate()
  const pathname = useLocation({ select: (location) => location.pathname })
  const defaultOpen = getCookie('sidebar_state') !== 'false'

  useEffect(() => {
    if (window && (!auth || !auth.accessToken || auth.accessToken === '')) {
      navigate({ to: '/sign-in', replace: true })
    }
  }, [auth, navigate])

  if (
    pathname === '/mailchimp-dashboard' ||
    pathname.startsWith('/mailchimp-dashboard/')
  ) {
    return children ?? <Outlet />
  }

  return (
    <SearchProvider>
      <LayoutProvider>
        <SidebarProvider defaultOpen={defaultOpen}>
          <CreativeCategoriesProvider>
            <ResourceTagsProvider>
              <ResourceCategoriesProvider>
                <SkipToMain />
                <AppSidebar />
                <SidebarInset
                  className={cn(
                    // Set content container, so we can use container queries
                    '@container/content',

                    // If layout is fixed, set the height
                    // to 100dvh to prevent overflow
                    'has-data-[layout=fixed]:h-dvh',

                    // If layout is fixed and sidebar is inset,
                    // set the height to 100dvh - spacing (total margins) to prevent overflow
                    'peer-data-[variant=inset]:has-data-[layout=fixed]:h-[calc(100dvh-(var(--spacing)*4))]'
                  )}
                >
                  {children ?? <Outlet />}
                </SidebarInset>
              </ResourceCategoriesProvider>
            </ResourceTagsProvider>
          </CreativeCategoriesProvider>
        </SidebarProvider>
      </LayoutProvider>
    </SearchProvider>
  )
}
