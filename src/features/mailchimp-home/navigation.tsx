import { createContext, useContext, useState, type ReactNode } from 'react'

type DashboardView = 'Home' | 'Campaigns' | 'Analytics'
type NavigationState = {
  view: DashboardView
  setView: (view: DashboardView) => void
  search: string
  setSearch: (search: string) => void
}
const NavigationContext = createContext<NavigationState | null>(null)

export function MailchimpNavigationProvider({
  children,
}: {
  children: ReactNode
}) {
  const [view, setView] = useState<DashboardView>('Home')
  const [search, setSearch] = useState('')
  return (
    <NavigationContext.Provider value={{ view, setView, search, setSearch }}>
      {children}
    </NavigationContext.Provider>
  )
}

export function useMailchimpNavigation() {
  const navigation = useContext(NavigationContext)
  if (!navigation) throw new Error('Mailchimp navigation requires its provider')
  return navigation
}
