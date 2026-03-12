import { useEffect, useMemo, useState } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import {
  Bar,
  ComposedChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { toast } from 'sonner'
import { getAccountCreationOverview, getDashboardStats, getJobsApplicationsOverview } from '@/api/stats'
import type {
  AccountCreationOverviewPointDTO,
  DashboardStatsDTO,
  JobsApplicationsOverviewPointDTO,
  StatsGrouping,
  StatsTimeRange,
} from '@/api/types/stats'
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
  // Flag,
  ShieldCheck,
  UserPlus2,
  Users,
} from 'lucide-react'

const route = getRouteApi('/_authenticated/')

type Trend = 'up' | 'down'

type MetricCard = {
  title: string
  value: number | string
  delta?: string
  trend: Trend
  accent: string
  icon: React.ElementType
}

const PALETTE = ['#f71849', '#f98d21', '#fed41e', '#aee50b', '#9867f6', '#582898'] as const
type JobsOverviewKey = 'total_jobs' | 'approved_jobs' | 'pending_jobs' | 'applications'
type AccountOverviewKey = 'creatives' | 'hubs' | 'supporters' | 'clients'

const formatMetricValue = (value: number | string) =>
  typeof value === 'number' ? new Intl.NumberFormat().format(value) : value

const toDateOnly = (date: Date) => date.toISOString().slice(0, 10)

const getDateRangePayload = (period: string, customStartDate?: Date, customEndDate?: Date) => {
  const now = new Date()
  const end = toDateOnly(now)

  if (period === 'today') {
    return { time_range: 'TODAY' as StatsTimeRange, start_date: end, end_date: end }
  }

  if (period === '7d') {
    const startDate = new Date(now)
    startDate.setDate(startDate.getDate() - 6)
    return { time_range: 'LAST_7_DAYS' as StatsTimeRange, start_date: toDateOnly(startDate), end_date: end }
  }

  if (period === '30d') {
    const startDate = new Date(now)
    startDate.setDate(startDate.getDate() - 29)
    return { time_range: 'LAST_30_DAYS' as StatsTimeRange, start_date: toDateOnly(startDate), end_date: end }
  }

  if (period === 'custom' && customStartDate && customEndDate) {
    const start = customStartDate <= customEndDate ? customStartDate : customEndDate
    const endDate = customStartDate <= customEndDate ? customEndDate : customStartDate
    return { time_range: 'CUSTOM' as StatsTimeRange, start_date: toDateOnly(start), end_date: toDateOnly(endDate) }
  }

  return { time_range: 'ALL' as StatsTimeRange, start_date: '1970-01-01', end_date: end }
}

const getGroupingForRange = (period: string, customStartDate?: Date, customEndDate?: Date): StatsGrouping => {
  if (period === 'all') return 'MONTHLY'
  if (period !== 'custom' || !customStartDate || !customEndDate) return 'DAILY'

  const diffInMs = Math.abs(customEndDate.getTime() - customStartDate.getTime())
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24)) + 1

  if (diffInDays > 120) return 'MONTHLY'
  if (diffInDays > 45) return 'WEEKLY'
  return 'DAILY'
}

const buildMetrics = (stats?: DashboardStatsDTO): MetricCard[] => {
  if (!stats) {
    return [
      { title: 'New Signups - Creatives', value: 0, trend: 'up', accent: PALETTE[0], icon: UserPlus2 },
      { title: 'New Signups - Supporters', value: 0, trend: 'up', accent: PALETTE[1], icon: UserPlus2 },
      { title: 'New Signups - Clients', value: 0, trend: 'up', accent: PALETTE[2], icon: UserPlus2 },
      { title: 'New Signups - Hubs', value: 0, trend: 'up', accent: PALETTE[3], icon: UserPlus2 },
      { title: 'Active Users', value: 0, trend: 'up', accent: PALETTE[4], icon: Users },
      { title: 'Profiles Completed - Creatives', value: 0, trend: 'up', accent: PALETTE[5], icon: CheckCheck },
      { title: 'New Jobs Posted', value: 0, trend: 'up', accent: PALETTE[0], icon: BriefcaseBusiness },
      { title: 'Applications Submitted', value: 0, trend: 'up', accent: PALETTE[1], icon: FileText },
      { title: 'New Portfolio Items', value: 0, trend: 'up', accent: PALETTE[2], icon: BookOpen },
      { title: 'Knowledge Hub Content', value: 0, trend: 'up', accent: PALETTE[3], icon: BookOpen },
      { title: 'Verified Accounts - Creatives', value: 0, trend: 'up', accent: PALETTE[4], icon: ShieldCheck },
      { title: 'Jobs Pending Approval', value: 0, trend: 'down', accent: PALETTE[5], icon: Clock3 },
    ]
  }

  return [
    { title: 'New Signups - Creatives', value: stats.user_growth.new_creatives, trend: 'up', accent: PALETTE[0], icon: UserPlus2 },
    {
      title: 'New Signups - Supporters',
      value: stats.user_growth.new_supporters + stats.user_growth.new_supporter_companies,
      trend: 'up',
      accent: PALETTE[1],
      icon: UserPlus2,
    },
    { title: 'New Signups - Clients', value: stats.user_growth.new_clients, trend: 'up', accent: PALETTE[2], icon: UserPlus2 },
    { title: 'New Signups - Hubs', value: stats.user_growth.new_hubs, trend: 'up', accent: PALETTE[3], icon: UserPlus2 },
    { title: 'Active Users', value: stats.user_growth.active_users, trend: 'up', accent: PALETTE[4], icon: Users },
    { title: 'Profiles Completed - Creatives', value: stats.content.profiles_completed, trend: 'up', accent: PALETTE[5], icon: CheckCheck },
    { title: 'New Jobs Posted', value: stats.marketplace_activity.new_jobs_posted, trend: 'up', accent: PALETTE[0], icon: BriefcaseBusiness },
    { title: 'Applications Submitted', value: stats.marketplace_activity.applications_submitted, trend: 'up', accent: PALETTE[1], icon: FileText },
    { title: 'New Portfolio Items', value: stats.content.new_portfolio_items, trend: 'up', accent: PALETTE[2], icon: BookOpen },
    { title: 'Knowledge Hub Content', value: stats.content.knowledge_hub_content, trend: 'up', accent: PALETTE[3], icon: BookOpen },
    { title: 'Verified Accounts - Creatives', value: stats.user_growth.verified_creatives, trend: 'up', accent: PALETTE[4], icon: ShieldCheck },
    {
      title: 'Jobs Pending Approval',
      value: stats.marketplace_activity.jobs_pending_approval,
      trend: stats.marketplace_activity.jobs_pending_approval > 0 ? 'down' : 'up',
      accent: PALETTE[5],
      icon: Clock3,
    },
  ]
}

// const actionCenterItems = [
//   { title: 'Verifications Pending', count: 27, priority: 'High' },
//   { title: 'Jobs Pending Approval', count: 39, priority: 'High' },
//   { title: 'Events Pending Approval', count: 14, priority: 'Medium' },
//   { title: 'Reports Pending Review', count: 9, priority: 'High' },
//   { title: 'Flagged Accounts', count: 5, priority: 'Critical' },
// ]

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
  const selectedPeriod = typeof search.period === 'string' ? search.period : 'all'
  const [customStartDate, setCustomStartDate] = useState<Date | undefined>()
  const [customEndDate, setCustomEndDate] = useState<Date | undefined>()

  const rangeParams = useMemo(
    () => getDateRangePayload(selectedPeriod, customStartDate, customEndDate),
    [selectedPeriod, customStartDate, customEndDate]
  )
  const grouping = useMemo(
    () => getGroupingForRange(selectedPeriod, customStartDate, customEndDate),
    [selectedPeriod, customStartDate, customEndDate]
  )
  const isCustomRangeValid = selectedPeriod !== 'custom' || (!!customStartDate && !!customEndDate)

  const topNav = useMemo(
    () => [
      { title: 'All', href: '/?period=all', isActive: selectedPeriod === 'all' || !selectedPeriod, disabled: false },
      { title: 'Today', href: '/?period=today', isActive: selectedPeriod === 'today', disabled: false },
      { title: '7 days', href: '/?period=7d', isActive: selectedPeriod === '7d', disabled: false },
      { title: '30 days', href: '/?period=30d', isActive: selectedPeriod === '30d', disabled: false },
      { title: 'Custom', href: '/?period=custom', isActive: selectedPeriod === 'custom', disabled: false },
    ],
    [selectedPeriod]
  )

  const dashboardStatsQuery = useQuery({
    queryKey: ['dashboard', 'stats', rangeParams.time_range, rangeParams.start_date, rangeParams.end_date],
    queryFn: () => getDashboardStats(rangeParams),
    enabled: isCustomRangeValid,
  })

  const accountCreationQuery = useQuery({
    queryKey: ['dashboard', 'account-creation-overview', grouping, rangeParams.time_range, rangeParams.start_date, rangeParams.end_date],
    queryFn: () => getAccountCreationOverview({ ...rangeParams, grouping }),
    enabled: isCustomRangeValid,
  })

  const jobsApplicationsQuery = useQuery({
    queryKey: ['dashboard', 'jobs-applications-overview', grouping, rangeParams.time_range, rangeParams.start_date, rangeParams.end_date],
    queryFn: () => getJobsApplicationsOverview({ ...rangeParams, grouping }),
    enabled: isCustomRangeValid,
  })

  useEffect(() => {
    const message =
      (dashboardStatsQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (accountCreationQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (jobsApplicationsQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message

    if (message) toast.error(message)
  }, [dashboardStatsQuery.error, accountCreationQuery.error, jobsApplicationsQuery.error])

  const metrics = useMemo(() => buildMetrics(dashboardStatsQuery.data?.data), [dashboardStatsQuery.data?.data])
  const accountCreationData = accountCreationQuery.data?.data ?? []
  const jobsApplicationsData = jobsApplicationsQuery.data?.data ?? []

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
          {selectedPeriod === 'custom' && (
            <div className='flex flex-col gap-2'>
              <div className='flex flex-wrap gap-2'>
                <DatePicker selected={customStartDate} onSelect={setCustomStartDate} placeholder='Start date' />
                <DatePicker selected={customEndDate} onSelect={setCustomEndDate} placeholder='End date' />
              </div>
              {!isCustomRangeValid && <p className='text-xs text-muted-foreground'>Select start and end dates to load custom stats.</p>}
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
                      <div>
                        <p className='text-muted-foreground text-xs'>{metric.title}</p>
                        <p className='mt-2 text-2xl font-semibold tracking-tight'>{formatMetricValue(metric.value)}</p>
                        <p className='mt-1 text-xs' style={{ color: isUp ? 'var(--foreground)' : PALETTE[0] }}>
                          {metric.delta ? `${isUp ? '↑' : '↓'} ${metric.delta} vs previous period` : `Range: ${rangeParams.time_range}`}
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

            {/* ── Account Creation Overview ── */}
            <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm overflow-hidden'>
              <CardHeader className='border-b bg-background/60 pb-3'>
                <div className='flex items-start justify-between gap-2'>
                  <div>
                    <CardTitle className='text-base font-semibold'>Account Creation</CardTitle>
                    <CardDescription className='mt-0.5 text-xs'>New signups by account type over selected period.</CardDescription>
                  </div>
                </div>
                {/* Inline legend pills with running totals */}
                <div className='mt-3 flex flex-wrap gap-2'>
                  {([
                    { key: 'creatives', label: 'Creatives', color: PALETTE[0] },
                    { key: 'hubs', label: 'Hubs', color: PALETTE[4] },
                    { key: 'supporters', label: 'Supporters', color: PALETTE[1] },
                    { key: 'clients', label: 'Clients', color: PALETTE[5] },
                  ] as const satisfies ReadonlyArray<{ key: AccountOverviewKey; label: string; color: string }>).map(({ key, label, color }) => {
                    const total = accountCreationData.reduce(
                      (sum: number, d: AccountCreationOverviewPointDTO) => sum + d[key],
                      0
                    )
                    return (
                      <div key={key} className='flex items-center gap-1.5 rounded-full border border-border/60 bg-background/70 px-2.5 py-1 text-xs shadow-sm'>
                        <span className='h-2 w-2 rounded-full flex-shrink-0' style={{ backgroundColor: color }} />
                        <span className='text-muted-foreground'>{label}</span>
                        <span className='font-semibold tabular-nums'>{new Intl.NumberFormat().format(total)}</span>
                      </div>
                    )
                  })}
                </div>
              </CardHeader>
              <CardContent className='h-[260px] pt-4 px-2'>
                {accountCreationData.length > 0 ? (
                  <ResponsiveContainer width='100%' height='100%'>
                    <LineChart data={accountCreationData} margin={{ top: 4, right: 12, left: -10, bottom: 0 }}>
                      <XAxis dataKey='label' tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} width={28} />
                      <Tooltip
                        contentStyle={{ borderRadius: '10px', border: '1px solid var(--border)', backgroundColor: 'var(--background)', fontSize: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.12)' }}
                        itemStyle={{ color: 'var(--foreground)' }}
                        labelStyle={{ fontWeight: 600, marginBottom: 4 }}
                      />
                      <Line type='monotone' dataKey='creatives' stroke={PALETTE[0]} strokeWidth={2.5} name='Creatives' dot={false} activeDot={{ r: 4 }} />
                      <Line type='monotone' dataKey='hubs' stroke={PALETTE[4]} strokeWidth={2.5} name='Hubs' dot={false} activeDot={{ r: 4 }} />
                      <Line type='monotone' dataKey='supporters' stroke={PALETTE[1]} strokeWidth={2.5} name='Supporters' dot={false} activeDot={{ r: 4 }} />
                      <Line type='monotone' dataKey='clients' stroke={PALETTE[5]} strokeWidth={2.5} name='Clients' dot={false} activeDot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className='flex h-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground'>
                    {accountCreationQuery.isLoading ? (
                      <><div className='h-5 w-5 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground' /><span>Loading chart…</span></>
                    ) : <span>No data for selected range.</span>}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* ── Jobs & Applications Overview ── */}
            <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm overflow-hidden'>
              <CardHeader className='border-b bg-background/60 pb-3'>
                <div>
                  <CardTitle className='text-base font-semibold'>Jobs & Applications</CardTitle>
                  <CardDescription className='mt-0.5 text-xs'>Marketplace health — posted/approved/pending jobs and application volume.</CardDescription>
                </div>
                <div className='mt-3 flex flex-wrap gap-2'>
                  {([
                    { key: 'total_jobs', label: 'Total Jobs', color: PALETTE[3] },
                    { key: 'approved_jobs', label: 'Approved', color: PALETTE[4] },
                    { key: 'pending_jobs', label: 'Pending', color: PALETTE[2] },
                    { key: 'applications', label: 'Applications', color: PALETTE[0] },
                  ] as const satisfies ReadonlyArray<{ key: JobsOverviewKey; label: string; color: string }>).map(({ key, label, color }) => {
                    const total = jobsApplicationsData.reduce(
                      (sum: number, d: JobsApplicationsOverviewPointDTO) => sum + d[key],
                      0
                    )
                    return (
                      <div key={key} className='flex items-center gap-1.5 rounded-full border border-border/60 bg-background/70 px-2.5 py-1 text-xs shadow-sm'>
                        <span className='h-2 w-2 rounded-full flex-shrink-0' style={{ backgroundColor: color }} />
                        <span className='text-muted-foreground'>{label}</span>
                        <span className='font-semibold tabular-nums'>{new Intl.NumberFormat().format(total)}</span>
                      </div>
                    )
                  })}
                </div>
              </CardHeader>
              <CardContent className='h-[260px] pt-4 px-2'>
                {jobsApplicationsData.length > 0 ? (
                  <ResponsiveContainer width='100%' height='100%'>
                    <ComposedChart data={jobsApplicationsData} margin={{ top: 4, right: 12, left: -10, bottom: 0 }} barCategoryGap='30%'>
                      <XAxis dataKey='label' tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                      <YAxis yAxisId='left' tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} width={28} />
                      <YAxis yAxisId='right' orientation='right' tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} width={28} />
                      <Tooltip
                        contentStyle={{ borderRadius: '10px', border: '1px solid var(--border)', backgroundColor: 'var(--background)', fontSize: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.12)' }}
                        itemStyle={{ color: 'var(--foreground)' }}
                        labelStyle={{ fontWeight: 600, marginBottom: 4 }}
                      />
                      {/* Stacked bars: approved (bottom) + pending (top) = total */}
                      <Bar yAxisId='left' dataKey='approved_jobs' stackId='jobs' fill={PALETTE[4]} name='Approved Jobs' radius={[0, 0, 0, 0]} />
                      <Bar yAxisId='left' dataKey='pending_jobs' stackId='jobs' fill={PALETTE[2]} name='Pending Jobs' radius={[4, 4, 0, 0]} />
                      <Line yAxisId='right' type='monotone' dataKey='applications' stroke={PALETTE[0]} strokeWidth={2.5} name='Applications' dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                ) : (
                  <div className='flex h-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground'>
                    {jobsApplicationsQuery.isLoading ? (
                      <><div className='h-5 w-5 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground' /><span>Loading chart…</span></>
                    ) : <span>No data for selected range.</span>}
                  </div>
                )}
              </CardContent>
            </Card>

          </TabsContent>

          <TabsContent value='action-center' className='space-y-4'>
            {/* <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm'>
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
            </Card> */}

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
