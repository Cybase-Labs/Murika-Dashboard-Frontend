import { useMemo, useState } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import {
  Bar,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { toast } from 'sonner'
import { DatePicker } from '@/components/date-picker'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { TopNav } from '@/components/layout/top-nav'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  BookOpen,
  BriefcaseBusiness,
  CheckCheck,
  Clock3,
  FileText,
  Flag,
  ShieldCheck,
  UserPlus2,
  Users,
} from 'lucide-react'

const route = getRouteApi('/_authenticated/')

type Trend = 'up' | 'down'

type MetricCard = {
  title: string
  value: string
  delta: string
  trend: Trend
  accent: string
  icon: React.ElementType
}

const PALETTE = ['#f71849', '#f98d21', '#fed41e', '#aee50b', '#9867f6', '#582898'] as const

const metrics: MetricCard[] = [
  { title: 'New Signups - Creatives', value: '1,208', delta: '+12.4%', trend: 'up', accent: PALETTE[0], icon: UserPlus2 },
  { title: 'New Signups - Supporters', value: '674', delta: '+6.1%', trend: 'up', accent: PALETTE[1], icon: UserPlus2 },
  { title: 'New Signups - Clients', value: '224', delta: '+4.0%', trend: 'up', accent: PALETTE[2], icon: UserPlus2 },
  { title: 'New Signups - Hubs', value: '96', delta: '+3.8%', trend: 'up', accent: PALETTE[3], icon: UserPlus2 },
  { title: 'Active Users', value: '8,391', delta: '+8.2%', trend: 'up', accent: PALETTE[4], icon: Users },
  { title: 'Profiles Completed - Creatives', value: '4,532', delta: '+5.3%', trend: 'up', accent: PALETTE[5], icon: CheckCheck },
  { title: 'New Jobs Posted', value: '318', delta: '+11.9%', trend: 'up', accent: PALETTE[0], icon: BriefcaseBusiness },
  { title: 'Applications Submitted', value: '1,924', delta: '+14.7%', trend: 'up', accent: PALETTE[1], icon: FileText },
  { title: 'Content Activity (Portfolio + Knowledge Hub)', value: '1,382', delta: '+8.1%', trend: 'up', accent: PALETTE[2], icon: BookOpen },
  { title: 'Verified Accounts - Creatives', value: '752', delta: '+16.5%', trend: 'up', accent: PALETTE[3], icon: ShieldCheck },
  { title: 'Jobs Pending Approval', value: '39', delta: '-6.4%', trend: 'down', accent: PALETTE[4], icon: Clock3 },
  { title: 'Trust: Reports Opened + % Resolved', value: '42 / 71%', delta: '+2.0%', trend: 'up', accent: PALETTE[5], icon: Flag },
]

const accountCreationData = [
  { period: 'Mon', creatives: 40, hubs: 8, supporters: 26, clients: 12 },
  { period: 'Tue', creatives: 52, hubs: 7, supporters: 22, clients: 15 },
  { period: 'Wed', creatives: 48, hubs: 11, supporters: 28, clients: 13 },
  { period: 'Thu', creatives: 60, hubs: 9, supporters: 31, clients: 16 },
  { period: 'Fri', creatives: 57, hubs: 10, supporters: 35, clients: 19 },
  { period: 'Sat', creatives: 44, hubs: 6, supporters: 20, clients: 9 },
  { period: 'Sun', creatives: 38, hubs: 5, supporters: 18, clients: 8 },
]

const jobsApplicationsData = [
  { period: 'Mon', totalJobs: 42, pendingJobs: 8, approvedJobs: 34, applications: 190 },
  { period: 'Tue', totalJobs: 51, pendingJobs: 10, approvedJobs: 41, applications: 236 },
  { period: 'Wed', totalJobs: 47, pendingJobs: 9, approvedJobs: 38, applications: 220 },
  { period: 'Thu', totalJobs: 55, pendingJobs: 12, approvedJobs: 43, applications: 278 },
  { period: 'Fri', totalJobs: 63, pendingJobs: 14, approvedJobs: 49, applications: 321 },
  { period: 'Sat', totalJobs: 36, pendingJobs: 7, approvedJobs: 29, applications: 162 },
  { period: 'Sun', totalJobs: 30, pendingJobs: 6, approvedJobs: 24, applications: 140 },
]

const actionCenterItems = [
  { title: 'Verifications Pending', count: 27, priority: 'High' },
  { title: 'Jobs Pending Approval', count: 39, priority: 'High' },
  { title: 'Events Pending Approval', count: 14, priority: 'Medium' },
  { title: 'Reports Pending Review', count: 9, priority: 'High' },
  { title: 'Flagged Accounts', count: 5, priority: 'Critical' },
]

const recentAccounts = [
  { name: 'Alice Mukamana', email: 'alice@example.com', role: 'Creative', createdAt: '10:45 AM', status: 'Pending verification' },
  { name: 'BK Events Hub', email: 'hello@bkevents.rw', role: 'Hub', createdAt: '10:12 AM', status: 'Active' },
  { name: 'Jean Uwase', email: 'jean.uwase@gmail.com', role: 'Client', createdAt: '9:53 AM', status: 'Active' },
  { name: 'Niyo Studio', email: 'support@niyostudio.rw', role: 'Supporter', createdAt: '9:10 AM', status: 'Pending review' },
]

const recentJobs = [
  { title: 'Senior React Engineer', company: 'Murika Labs', budget: 'RWF 1.2M - 1.6M', status: 'Pending Approval', postedAt: '10:32 AM' },
  { title: 'Live Event Videographer', company: 'Kigali Events Co.', budget: 'RWF 450K - 650K', status: 'Approved', postedAt: '9:47 AM' },
  { title: 'Brand Photographer', company: 'Nile Agency', budget: 'RWF 300K - 500K', status: 'Approved', postedAt: '8:19 AM' },
  { title: 'Creative Copywriter', company: 'Spark Media', budget: 'RWF 550K - 900K', status: 'Pending Approval', postedAt: 'Yesterday' },
]

const activityFeed = [
  { type: 'Admin action', message: 'Moderator approved verification request for Alice Mukamana', time: '2 min ago' },
  { type: 'Platform event', message: 'New job posted: Senior React Engineer (Murika Labs)', time: '5 min ago' },
  { type: 'Admin action', message: 'Content Editor published resource: Portfolio Pricing Guide', time: '13 min ago' },
  { type: 'Platform event', message: 'Supporter account created: Niyo Studio', time: '20 min ago' },
]

export function Dashboard() {
  const search: Record<string, unknown> = route.useSearch()
  const [customStartDate, setCustomStartDate] = useState<Date | undefined>()
  const [customEndDate, setCustomEndDate] = useState<Date | undefined>()

  const topNav = useMemo(
    () => [
      { title: 'Today', href: '/?period=today', isActive: search.period === 'today' || !search.period, disabled: false },
      { title: '7 days', href: '/?period=7d', isActive: search.period === '7d', disabled: false },
      { title: '30 days', href: '/?period=30d', isActive: search.period === '30d', disabled: false },
      { title: 'Custom', href: '/?period=custom', isActive: search.period === 'custom', disabled: false },
    ],
    [search.period]
  )

  return (
    <>
      <Header fixed>
        <TopNav links={topNav} />
        <div className='ms-auto flex items-center space-x-4'>
          <Search />
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-4 bg-gradient-to-b from-background to-muted/20 sm:gap-6'>
        <div className='flex flex-wrap items-start justify-between gap-3'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>Operations Dashboard</h1>
            <p className='text-muted-foreground text-sm'>Friendly, action-focused overview for users, marketplace, moderation, and trust.</p>
          </div>
          {search.period === 'custom' && (
            <div className='flex flex-wrap gap-2'>
              <DatePicker selected={customStartDate} onSelect={setCustomStartDate} placeholder='Start date' />
              <DatePicker selected={customEndDate} onSelect={setCustomEndDate} placeholder='End date' />
            </div>
          )}
        </div>

        <Tabs defaultValue='overview' className='space-y-4'>
          <TabsList className='rounded-xl border bg-background/80 shadow-sm backdrop-blur'>
            <TabsTrigger value='overview'>Overview</TabsTrigger>
            <TabsTrigger value='action-center'>Action Center</TabsTrigger>
            <TabsTrigger value='activity-feed'>Activity Feed</TabsTrigger>
          </TabsList>

          <TabsContent value='overview' className='space-y-4'>
            <div className='grid gap-3 md:grid-cols-2 xl:grid-cols-4'>
              {metrics.map((metric) => {
                const Icon = metric.icon
                const isUp = metric.trend === 'up'
                return (
                  <Card
                    key={metric.title}
                    className='group cursor-pointer overflow-hidden border-border/60 bg-gradient-to-b from-background to-muted/20 transition-all hover:-translate-y-0.5 hover:shadow-lg'
                    onClick={() => toast.info(`Drill-down: ${metric.title}. Connect route/filter here.`)}
                  >
                    <CardContent className='relative flex items-start justify-between gap-3 pt-5'>
                      <div className='absolute top-0 left-0 h-1 w-full' style={{ backgroundColor: metric.accent }} />
                      <div>
                        <p className='text-muted-foreground text-xs'>{metric.title}</p>
                        <p className='mt-2 text-2xl font-semibold tracking-tight'>{metric.value}</p>
                        <p className='mt-1 text-xs' style={{ color: isUp ? PALETTE[3] : PALETTE[0] }}>
                          {isUp ? '↑' : '↓'} {metric.delta} vs previous period
                        </p>
                      </div>
                      <div className='rounded-xl p-2 text-white shadow-sm transition group-hover:scale-105' style={{ backgroundColor: metric.accent }}>
                        <Icon size={16} />
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            <div className='grid gap-4 xl:grid-cols-2'>
              <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm'>
                <CardHeader className='border-b bg-background/60'>
                  <CardTitle>Account Creation Overview</CardTitle>
                  <CardDescription>Creatives, hubs, supporters, and clients over time.</CardDescription>
                </CardHeader>
                <CardContent className='h-[320px]'>
                  <ResponsiveContainer width='100%' height='100%'>
                    <LineChart data={accountCreationData}>
                      <XAxis dataKey='period' />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type='monotone' dataKey='creatives' stroke={PALETTE[0]} strokeWidth={3} name='Creatives (Artists)' dot={false} />
                      <Line type='monotone' dataKey='hubs' stroke={PALETTE[4]} strokeWidth={3} name='Creative Hubs' dot={false} />
                      <Line type='monotone' dataKey='supporters' stroke={PALETTE[1]} strokeWidth={3} name='Supporters (Individual + Company)' dot={false} />
                      <Line type='monotone' dataKey='clients' stroke={PALETTE[5]} strokeWidth={3} name='Clients' dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm'>
                <CardHeader className='border-b bg-background/60'>
                  <CardTitle>Jobs & Applications Overview</CardTitle>
                  <CardDescription>Marketplace health with jobs bars and applications trend.</CardDescription>
                </CardHeader>
                <CardContent className='h-[320px]'>
                  <ResponsiveContainer width='100%' height='100%'>
                    <ComposedChart data={jobsApplicationsData}>
                      <XAxis dataKey='period' />
                      <YAxis yAxisId='left' />
                      <YAxis yAxisId='right' orientation='right' />
                      <Tooltip />
                      <Legend />
                      <Bar yAxisId='left' dataKey='totalJobs' fill={PALETTE[3]} name='Total Jobs Posted' />
                      <Bar yAxisId='left' dataKey='pendingJobs' fill={PALETTE[2]} name='Pending Jobs' />
                      <Bar yAxisId='left' dataKey='approvedJobs' fill={PALETTE[4]} name='Approved Jobs' />
                      <Line yAxisId='right' type='monotone' dataKey='applications' stroke={PALETTE[0]} strokeWidth={3} name='Applications' />
                    </ComposedChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            <div className='grid gap-4 xl:grid-cols-2'>
              <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm'>
                <CardHeader className='border-b bg-background/60'>
                  <CardTitle>Recent Accounts</CardTitle>
                  <CardDescription>Latest 10 account creations with quick context.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table className='rounded-md overflow-hidden'>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentAccounts.map((row) => (
                        <TableRow key={`${row.email}-${row.createdAt}`} className='hover:bg-muted/40'>
                          <TableCell className='font-medium'>{row.name}</TableCell>
                          <TableCell>{row.email}</TableCell>
                          <TableCell>{row.role}</TableCell>
                          <TableCell>
                            <Badge
                              variant='outline'
                              className='border-transparent text-white'
                              style={{ backgroundColor: row.status.includes('Pending') ? PALETTE[1] : PALETTE[3] }}
                            >
                              {row.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{row.createdAt}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm'>
                <CardHeader className='border-b bg-background/60'>
                  <CardTitle>Recent Jobs</CardTitle>
                  <CardDescription>Latest marketplace jobs to monitor risk and throughput.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table className='rounded-md overflow-hidden'>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Job</TableHead>
                        <TableHead>Company</TableHead>
                        <TableHead>Budget</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Posted</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentJobs.map((row) => (
                        <TableRow key={`${row.title}-${row.postedAt}`} className='hover:bg-muted/40'>
                          <TableCell className='font-medium'>{row.title}</TableCell>
                          <TableCell>{row.company}</TableCell>
                          <TableCell>{row.budget}</TableCell>
                          <TableCell>
                            <Badge
                              variant='outline'
                              className='border-transparent text-white'
                              style={{ backgroundColor: row.status.includes('Pending') ? PALETTE[2] : PALETTE[4] }}
                            >
                              {row.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{row.postedAt}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value='action-center'>
            <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm'>
              <CardHeader className='border-b bg-background/60'>
                <CardTitle>Action Center</CardTitle>
                <CardDescription>Work queue sorted by urgency. Connect each row to its filtered module route.</CardDescription>
              </CardHeader>
              <CardContent className='space-y-3'>
                {actionCenterItems.map((item) => (
                  <div key={item.title} className='flex items-center justify-between rounded-xl border border-border/70 bg-background/70 px-4 py-3 shadow-sm'>
                    <div className='flex items-center gap-3'>
                      <div className='rounded-lg p-2' style={{ backgroundColor: `${PALETTE[0]}1a` }}>
                        <Flag size={16} style={{ color: PALETTE[0] }} />
                      </div>
                      <div>
                        <p className='font-medium'>{item.title}</p>
                        <p className='text-muted-foreground text-xs'>Items waiting: {item.count}</p>
                      </div>
                    </div>
                    <Badge
                      variant='outline'
                      className='border-transparent text-white'
                      style={{
                        backgroundColor:
                          item.priority === 'Critical'
                            ? PALETTE[0]
                            : item.priority === 'High'
                              ? PALETTE[1]
                              : PALETTE[4],
                      }}
                    >
                      {item.priority}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value='activity-feed'>
            <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm'>
              <CardHeader className='border-b bg-background/60'>
                <CardTitle>Activity Feed</CardTitle>
                <CardDescription>Latest admin actions and platform events for audit visibility.</CardDescription>
              </CardHeader>
              <CardContent className='space-y-3'>
                {activityFeed.map((item, index) => (
                  <div key={`${item.message}-${item.time}`} className='flex items-start justify-between rounded-xl border border-border/70 bg-background/70 px-4 py-3 shadow-sm'>
                    <div>
                      <p className='text-sm font-medium'>{item.message}</p>
                      <p className='mt-1 text-xs' style={{ color: index % 2 === 0 ? PALETTE[5] : PALETTE[4] }}>{item.type}</p>
                    </div>
                    <p className='text-muted-foreground text-xs'>{item.time}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </Main>
    </>
  )
}
