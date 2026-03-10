import { Outlet, useNavigate } from '@tanstack/react-router'
import { getCookie } from '@/lib/cookies'
import { cn } from '@/lib/utils'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { SkipToMain } from '@/components/skip-to-main'
import { useAuthStore } from '@/stores/auth-store'
import { useEffect } from 'react'
import { CreativeCategoriesProvider } from '@/context/creative-categories-provider'
import { ResourceTagsProvider } from '@/context/resource-tags-provider'
import { ResourceCategoriesProvider } from '@/context/resource-categories-provider'

type AuthenticatedLayoutProps = {
  children?: React.ReactNode
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const { auth } = useAuthStore();
  const navigate = useNavigate();
  const defaultOpen = getCookie('sidebar_state') !== 'false'

  useEffect(() => {
    if (window && (!auth || !auth.accessToken || auth.accessToken === '')) {
      navigate({ to: '/sign-in', replace: true });
    }
  }, [auth, navigate]);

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
                    // to 100svh to prevent overflow
                    'has-data-[layout=fixed]:h-svh',

                    // If layout is fixed and sidebar is inset,
                    // set the height to 100svh - spacing (total margins) to prevent overflow
                    'peer-data-[variant=inset]:has-data-[layout=fixed]:h-[calc(100svh-(var(--spacing)*4))]'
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
