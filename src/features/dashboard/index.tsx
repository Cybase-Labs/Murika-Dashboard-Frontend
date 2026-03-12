import { useEffect, useMemo, useState } from 'react'
import { Link, getRouteApi } from '@tanstack/react-router'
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
import { getPaginatedOpportunities } from '@/api/opportunities'
import { getPaginatedProfiles } from '@/api/portfolio'
import { getAccountCreationOverview, getDashboardStats, getJobsApplicationsOverview } from '@/api/stats'
import type { OpportunityDTO } from '@/api/types/opportunities'
import type { ProfileDTO } from '@/api/types/portfolio'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  BookOpen,
  BriefcaseBusiness,
  CheckCheck,
  Clock3,
  FileText,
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

type RecentAccountRow = {
  name: string
  email: string
  role: string
  userType: string
  createdAt: string
  status: string
  profileImage?: string
}

type RecentOpportunityRow = {
  title: string
  company: string
  budget: string
  status: string
  postedAt: string
}

const formatMetricValue = (value: number | string) =>
  typeof value === 'number' ? new Intl.NumberFormat().format(value) : value

const formatShortDate = (isoDate?: string) => {
  if (!isoDate) return 'N/A'
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return 'N/A'
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date)
}

const formatEnumLabel = (value?: string) => {
  if (!value) return 'Unknown'
  return value.toLowerCase().split('_').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
}

const getBudgetRangeLabel = (opportunity: OpportunityDTO) => {
  const budgetMin = Number(opportunity.budget_min)
  const budgetMax = Number(opportunity.budget_max)
  const hasMin = Number.isFinite(budgetMin)
  const hasMax = Number.isFinite(budgetMax)

  if (!hasMin && !hasMax) return 'Budget not set'

  const currency = opportunity.budget_currency || 'RWF'
  const formatter = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 })
  if (hasMin && hasMax) return `${currency} ${formatter.format(budgetMin)} - ${formatter.format(budgetMax)}`
  if (hasMin) return `${currency} ${formatter.format(budgetMin)}+`
  return `${currency} ${formatter.format(budgetMax)}`
}

const getProfileImageUrl = (profile: ProfileDTO & { profile_image_url?: string | null; profile_image_file_id?: string | null }) => {
  if (profile.profile_image_url) return profile.profile_image_url
  if (!profile.profile_image_file_id) return undefined
  return `https://api.develop.murika.rw/api/v1/files/stream/id/${profile.profile_image_file_id}`
}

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

  return {}
}

const getOverviewRangePayload = (period: string, customStartDate?: Date, customEndDate?: Date) => {
  const base = getDateRangePayload(period, customStartDate, customEndDate)

  if (period === 'all') {
    const end = toDateOnly(new Date())
    return { time_range: 'CUSTOM' as StatsTimeRange, start_date: '1970-01-01', end_date: end }
  }

  return base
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

// Strips leading data points where ALL tracked series are zero,
// so the chart doesn't render a vast empty region before real data begins.
const trimLeadingZeros = <T, K extends keyof T>(data: T[], keys: readonly K[]): T[] => {
  const firstNonZeroIndex = data.findIndex((point) =>
    keys.some((key) => Number(point[key] ?? 0) > 0)
  )
  return firstNonZeroIndex === -1 ? [] : data.slice(firstNonZeroIndex)
}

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
  const overviewRangeParams = useMemo(
    () => getOverviewRangePayload(selectedPeriod, customStartDate, customEndDate),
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
    queryKey: [
      'dashboard',
      'account-creation-overview',
      grouping,
      overviewRangeParams.time_range,
      overviewRangeParams.start_date,
      overviewRangeParams.end_date,
    ],
    queryFn: () => getAccountCreationOverview({ ...overviewRangeParams, grouping }),
    enabled: isCustomRangeValid,
  })

  const jobsApplicationsQuery = useQuery({
    queryKey: [
      'dashboard',
      'jobs-applications-overview',
      grouping,
      overviewRangeParams.time_range,
      overviewRangeParams.start_date,
      overviewRangeParams.end_date,
    ],
    queryFn: () => getJobsApplicationsOverview({ ...overviewRangeParams, grouping }),
    enabled: isCustomRangeValid,
  })

  const recentAccountsQuery = useQuery({
    queryKey: ['dashboard', 'recent-accounts'],
    queryFn: () => getPaginatedProfiles(1, 4),
  })

  const recentOpportunitiesQuery = useQuery({
    queryKey: ['dashboard', 'recent-opportunities'],
    queryFn: () => getPaginatedOpportunities({ page: 1, limit: 4 }),
  })

  useEffect(() => {
    const message =
      (dashboardStatsQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (accountCreationQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (jobsApplicationsQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (recentAccountsQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (recentOpportunitiesQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message

    if (message) toast.error(message)
  }, [
    dashboardStatsQuery.error,
    accountCreationQuery.error,
    jobsApplicationsQuery.error,
    recentAccountsQuery.error,
    recentOpportunitiesQuery.error,
  ])

  const metrics = useMemo(() => buildMetrics(dashboardStatsQuery.data?.data), [dashboardStatsQuery.data?.data])
  const rangeLabel = selectedPeriod === 'all' ? 'ALL' : rangeParams.time_range

  // Trim leading all-zero rows so charts don't render a vast empty region
  // before real data begins (most visible on the "All" period which starts at 1970-01-01)
  const accountCreationData = useMemo(
    () => trimLeadingZeros(
      (accountCreationQuery.data?.data ?? []) as AccountCreationOverviewPointDTO[],
      ['creatives', 'hubs', 'supporters', 'clients'] as const
    ),
    [accountCreationQuery.data?.data]
  )

  const jobsApplicationsData = useMemo(
    () => trimLeadingZeros(
      (jobsApplicationsQuery.data?.data ?? []) as JobsApplicationsOverviewPointDTO[],
      ['total_jobs', 'approved_jobs', 'pending_jobs', 'applications'] as const
    ),
    [jobsApplicationsQuery.data?.data]
  )

  const recentAccounts = useMemo<RecentAccountRow[]>(() => {
    const rows = (recentAccountsQuery.data?.data ?? []) as Array<ProfileDTO & { profile_image_url?: string | null; profile_image_file_id?: string | null; user_type?: string }>
    return rows
      .slice()
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 4)
      .map((profile) => ({
        name: profile.official_name || profile.username || 'Unknown user',
        email: profile.email || 'No email',
        role: formatEnumLabel(profile.user_type),
        userType: String(profile.user_type || ''),
        createdAt: formatShortDate(profile.created_at),
        status: formatEnumLabel(profile.profile_status),
        profileImage: getProfileImageUrl(profile),
      }))
  }, [recentAccountsQuery.data?.data])

  const recentJobs = useMemo<RecentOpportunityRow[]>(() => {
    const rows = (recentOpportunitiesQuery.data?.data ?? []) as OpportunityDTO[]
    return rows
      .slice()
      .sort((a, b) => new Date(String(b.created_at || '')).getTime() - new Date(String(a.created_at || '')).getTime())
      .slice(0, 4)
      .map((opportunity) => ({
        title: opportunity.title || 'Untitled opportunity',
        company: String(opportunity.company_name || opportunity.hiring_company_name || 'Unknown company'),
        budget: getBudgetRangeLabel(opportunity),
        status: String(opportunity.status || 'UNKNOWN'),
        postedAt: formatShortDate(String(opportunity.created_at || '')),
      }))
  }, [recentOpportunitiesQuery.data?.data])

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
                        {/* <p className='mt-1 text-xs' style={{ color: isUp ? 'var(--foreground)' : PALETTE[0] }}>
                          {metric.delta ? `${isUp ? '↑' : '↓'} ${metric.delta} vs previous period` : `Range: ${rangeLabel}`}
                        </p> */}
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
                      <YAxis
                        tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                        axisLine={false}
                        tickLine={false}
                        width={28}
                        allowDecimals={false}
                      />
                      <Tooltip
                        contentStyle={{ borderRadius: '10px', border: '1px solid var(--border)', backgroundColor: 'var(--background)', fontSize: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.12)' }}
                        itemStyle={{ color: 'var(--foreground)' }}
                        labelStyle={{ fontWeight: 600, marginBottom: 4 }}
                      />
                      <Bar dataKey='approved_jobs' stackId='jobs' fill={PALETTE[4]} name='Approved Jobs' radius={[0, 0, 0, 0]} />
                      <Bar dataKey='pending_jobs' stackId='jobs' fill={PALETTE[2]} name='Pending Jobs' radius={[4, 4, 0, 0]} />
                      <Line
                        type='monotone'
                        dataKey='applications'
                        stroke={PALETTE[0]}
                        strokeWidth={2.5}
                        name='Applications'
                        dot={{ r: 3, fill: PALETTE[0], strokeWidth: 0 }}
                        activeDot={{ r: 5, strokeWidth: 0 }}
                        connectNulls={false}
                      />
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
            <div className='grid gap-4 xl:grid-cols-2'>

              {/* ── Recent Accounts ── */}
              <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm overflow-hidden'>
                <CardHeader className='border-b bg-background/60 pb-3'>
                  <div className='flex items-center justify-between'>
                    <div>
                      <CardTitle className='text-base font-semibold'>Recent Accounts</CardTitle>
                      <CardDescription className='mt-0.5 text-xs'>Latest signups needing attention.</CardDescription>
                    </div>
                    <Badge variant='outline' className='text-xs font-medium border-border/60'>
                      {recentAccounts.length} new
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className='p-0'>
                  {recentAccountsQuery.isLoading ? (
                    <div className='flex items-center gap-2 px-4 py-6 text-sm text-muted-foreground'>
                      <div className='h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground' />
                      Loading accounts…
                    </div>
                  ) : recentAccounts.length === 0 ? (
                    <div className='px-4 py-6 text-sm text-muted-foreground'>No recent accounts found.</div>
                  ) : (
                    <ul className='divide-y divide-border/40'>
                      {recentAccounts.map((row) => {
                        const initials = row.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
                        const roleColor = row.userType.includes('ARTIST')
                          ? PALETTE[0]
                          : row.userType.includes('HUB')
                            ? PALETTE[4]
                            : row.userType.includes('CLIENT')
                              ? PALETTE[5]
                              : row.userType.includes('SUPPORTER')
                                ? PALETTE[1]
                                : PALETTE[4]
                        const isPending = row.status.toLowerCase().includes('pending')
                        return (
                          <li key={`${row.email}-${row.createdAt}`} className='flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors'>
                            <div
                              className='relative flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-bold text-white shadow-sm'
                              style={{ backgroundColor: roleColor }}
                            >
                              <span>{initials}</span>
                              {row.profileImage && (
                                <img
                                  src={row.profileImage}
                                  alt={`${row.name} profile`}
                                  className='absolute inset-0 h-full w-full object-cover'
                                  loading='lazy'
                                  onError={(event) => { event.currentTarget.style.display = 'none' }}
                                />
                              )}
                            </div>
                            <div className='min-w-0 flex-1'>
                              <p className='truncate text-sm font-medium leading-tight'>{row.name}</p>
                              <p className='truncate text-xs text-muted-foreground'>{row.email}</p>
                            </div>
                            <div className='flex flex-col items-end gap-1 flex-shrink-0'>
                              <Badge
                                variant='outline'
                                className='border-transparent text-white text-[10px] px-2 py-0'
                                style={{ backgroundColor: isPending ? PALETTE[1] : PALETTE[3] }}
                              >
                                {row.status}
                              </Badge>
                              <span className='text-[10px] text-muted-foreground'>{row.role} · {row.createdAt}</span>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                  <div className='border-t border-border/40 px-4 py-2.5'>
                    <Link to='/users' className='text-xs text-muted-foreground hover:text-foreground transition-colors'>
                      View all accounts →
                    </Link>
                  </div>
                </CardContent>
              </Card>

              {/* ── Recent Jobs ── */}
              <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm overflow-hidden'>
                <CardHeader className='border-b bg-background/60 pb-3'>
                  <div className='flex items-center justify-between'>
                    <div>
                      <CardTitle className='text-base font-semibold'>Recent Jobs & Opportunities</CardTitle>
                      <CardDescription className='mt-0.5 text-xs'>Latest marketplace opportunities to review.</CardDescription>
                    </div>
                    <Badge variant='outline' className='text-xs font-medium border-border/60'>
                      {recentJobs.filter((j) => j.status !== 'PUBLISHED').length} pending
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className='p-0'>
                  {recentOpportunitiesQuery.isLoading ? (
                    <div className='flex items-center gap-2 px-4 py-6 text-sm text-muted-foreground'>
                      <div className='h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground' />
                      Loading opportunities…
                    </div>
                  ) : recentJobs.length === 0 ? (
                    <div className='px-4 py-6 text-sm text-muted-foreground'>No recent opportunities found.</div>
                  ) : (
                    <ul className='divide-y divide-border/40'>
                      {recentJobs.map((row) => {
                        const isPending = row.status !== 'PUBLISHED'
                        return (
                          <li key={`${row.title}-${row.postedAt}`} className='flex items-stretch gap-0 hover:bg-muted/30 transition-colors'>
                            <div
                              className='w-1 flex-shrink-0 rounded-l-sm'
                              style={{ backgroundColor: isPending ? PALETTE[2] : PALETTE[4] }}
                            />
                            <div className='flex flex-1 items-center gap-3 px-3 py-3'>
                              <div className='min-w-0 flex-1'>
                                <p className='truncate text-sm font-medium leading-tight'>{row.title}</p>
                                <p className='truncate text-xs text-muted-foreground'>{row.company} · {row.budget}</p>
                              </div>
                              <div className='flex flex-col items-end gap-1 flex-shrink-0'>
                                <Badge
                                  variant='outline'
                                  className='border-transparent text-white text-[10px] px-2 py-0'
                                  style={{ backgroundColor: isPending ? PALETTE[2] : PALETTE[4] }}
                                >
                                  {formatEnumLabel(row.status)}
                                </Badge>
                                <span className='text-[10px] text-muted-foreground'>{row.postedAt}</span>
                              </div>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                  <div className='border-t border-border/40 px-4 py-2.5'>
                    <Link to='/jobs-marketplace' className='text-xs text-muted-foreground hover:text-foreground transition-colors'>
                      View all jobs →
                    </Link>
                  </div>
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