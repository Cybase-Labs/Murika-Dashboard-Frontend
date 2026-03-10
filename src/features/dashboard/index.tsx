import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { TopNav } from '@/components/layout/top-nav'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Analytics } from './components/analytics'
import { Overview } from './components/overview'
import { RecentSales } from './components/recent-sales'
import { getRouteApi } from '@tanstack/react-router'
import { StatCard, StatCardProps } from './components/stat-card'

const route = getRouteApi("/_authenticated")

export function Dashboard() {
  const search: Record<string, any> = route.useSearch()

  const topNav = [
    {
      title: 'Today',
      href: '/?period=today',
      isActive: search.period === 'today' || !search.period,
      disabled: false,
    },
    {
      title: 'Week',
      href: '/?period=week',
      isActive: search.period === 'week',
      disabled: false,
    },
    {
      title: 'Month',
      href: '/?period=month',
      isActive: search.period === 'month',
      disabled: false,
    },
    {
      title: 'Custom',
      href: '/?period=custom',
      isActive: search.period === 'custom',
      disabled: false,
    },
  ]

  return (
    <>
      {/* ===== Top Heading ===== */}
      <Header fixed>
        <TopNav links={topNav} />
        <div className='ms-auto flex items-center space-x-4'>
          <Search />
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      {/* ===== Main ===== */}
      <Main>
        <div className='mb-2 flex items-center justify-between space-y-2'>
          <h1 className='text-2xl font-bold tracking-tight'>Dashboard</h1>
          <div className='flex items-center space-x-2'>
            <Button>Download</Button>
          </div>
        </div>
        <Tabs
          orientation='vertical'
          defaultValue='overview'
          className='space-y-4'
        >
          <div className='w-full overflow-x-auto pb-2'>
            <TabsList>
              <TabsTrigger value='overview'>Overview</TabsTrigger>
              <TabsTrigger value='action-center'>Action Center</TabsTrigger>
              <TabsTrigger value='activity-feed'>Activity Feed</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value='overview' className='space-y-4'>
            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              {
                ([
                  {
                    title: 'New Signups - Creatives',
                    value: 1200,
                    change: '+15.5% from last month',
                  },
                  {
                    title: 'New Signups - Supporters',
                    value: 800,
                    change: '+10.2% from last month',
                  },
                  {
                    title: 'New Signups - Clients',
                    value: 10,
                    change: '+20.1% from last month',
                  },
                  {
                    title: 'New Signups - Hubs',
                    value: 3500,
                    change: '+5.8% from last month',
                  },
                  {
                    title: 'Active Users',
                    value: 5000,
                    change: '+8.3% from last month',
                  },
                  {
                    title: 'Completed profiles',
                    value: 4500,
                    change: '+12.4% from last month',
                  },
                  {
                    title: 'New Jobs Posted',
                    value: 120,
                    change: '+5.2% from last month',
                  },
                  {
                    title: 'Applications Submitted',
                    value: 300,
                    change: '+18.7% from last month',
                  },
                  // {
                  //   title: 'New Portfolio Items',
                  //   value: 200,
                  //   change: '+22.3% from last month',
                  // },
                  {
                    title: 'Submitted Applications',
                    value: 300,
                    change: '+18.7% from last month',
                  },
                  {
                    title: 'KnowledgeHub Resources',
                    value: 150,
                    change: '+10.5% from last month',
                  },
                  {
                    title: 'Verified Accounts - Creatives',
                    value: 900,
                    change: '+25.4% from last month',
                  },
                  {
                    title: 'Pending Job Approvals',
                    value: 5,
                    change: '+2.1% from last month',
                  }
                ] as StatCardProps[]).map((stat, index) => (
                  <StatCard key={index} {...stat} />
                ))
              }
            </div>
            <div className='grid grid-cols-1 gap-4 lg:grid-cols-7'>
              <Card className='col-span-1 lg:col-span-4'>
                <CardHeader>
                  <CardTitle>Overview</CardTitle>
                </CardHeader>
                <CardContent className='ps-2'>
                  <Overview />
                </CardContent>
              </Card>
              <Card className='col-span-1 lg:col-span-3'>
                <CardHeader>
                  <CardTitle>Recent Sales</CardTitle>
                  <CardDescription>
                    You made 265 sales this month.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <RecentSales />
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          <TabsContent value='action-center' className='space-y-4'>
            <Analytics />
          </TabsContent>
          <TabsContent value='activity-feed' className='space-y-4'>
            <h1>Activity Feed</h1>
          </TabsContent>
        </Tabs>
      </Main>
    </>
  )
}
