import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, getRouteApi, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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
import {
  createCommunityGroup,
  deleteCommunityGroup,
  getCommunityGroups,
  getCommunityReports,
  getCommunityGroupById,
  removeCommunityReportedPost,
  updateCommunityGroup,
  updateCommunityReportStatus,
} from '@/api/community'
import { filesBaseURL } from '@/api/client'
import { getEvents } from '@/api/events'
import { uploadFile } from '@/api/files'
import { getOpportunityById, getPaginatedOpportunities } from '@/api/opportunities'
import { getPaginatedProfiles, getPublicProfileByUsername } from '@/api/portfolio'
import { getAccountCreationOverview, getDashboardStats, getJobsApplicationsOverview } from '@/api/stats'
import { getPaginatedVerificationRequests, getPendingVerificationRequests } from '@/api/verification'
import { getPaginatedResources } from '@/api/resources'
import type { OpportunityDTO } from '@/api/types/opportunities'
import type { ProfileDTO } from '@/api/types/portfolio'
import { EFileType } from '@/api/types/files'
import type {
  CommunityGroupDTO,
  CommunityReportDTO,
  CommunityReportStatus,
} from '@/api/types/community'
import type {
  AccountCreationOverviewPointDTO,
  DashboardStatsDTO,
  JobsApplicationsOverviewPointDTO,
  StatsGrouping,
  StatsRangeParams,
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
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  AlertTriangle,
  CheckCircle2,
  BookOpen,
  BriefcaseBusiness,
  CalendarCheck2,
  CheckCheck,
  ChevronRight,
  Clock3,
  FileText,
  Flag,
  MessageSquareWarning,
  PlusCircle,
  ImagePlus,
  Loader2,
  Trash2,
  Eye,
  EyeOff,
  UsersRound,
  ShieldAlert,
  ShieldCheck,
  Pencil,
  UserPlus2,
  Users,
  X,
} from 'lucide-react'

const route = getRouteApi('/_authenticated/')

type Trend = 'up' | 'down'
type MetricGroup = 'User Growth' | 'Marketplace Activity' | 'Content' | 'Trust'
type DashboardSection = 'overview' | 'action-center' | 'activity-feed'

type MetricCard = {
  title: string
  value: number | string
  delta?: string
  trend: Trend
  goodTrend: Trend
  accent: string
  icon: React.ElementType
  drillDownTo?: string
  group: MetricGroup
}

const PALETTE = ['#f71849', '#f98d21', '#fed41e', '#aee50b', '#9867f6', '#582898'] as const
const DESTRUCTIVE_CONFIRM_SECONDS = 5
type JobsOverviewKey = 'total_jobs' | 'approved_jobs' | 'pending_jobs' | 'applications'
type AccountOverviewKey = 'creatives' | 'hubs' | 'supporters' | 'clients'

type RecentAccountRow = {
  username: string
  name: string
  email: string
  role: string
  userType: string
  createdAt: string
  status: string
  profileImage?: string
}

type RecentOpportunityRow = {
  id: string
  title: string
  company: string
  budget: string
  status: string
  postedAt: string
}

type CommunityGroupFormState = {
  id?: string
  name: string
  description: string
  profile_image_id: string
  profile_url: string
  is_active: boolean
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

const getCommunityReportStatusColor = (status?: CommunityReportStatus) => {
  if (status === 'RESOLVED') return PALETTE[3]
  if (status === 'REVIEWED') return PALETTE[4]
  return PALETTE[0]
}

const getCommunityGroupImageSrc = (profileImageId?: string, profileUrl?: string) => {
  const fileId = profileImageId?.trim()
  if (fileId) return `${filesBaseURL}/v1/files/stream/id/${fileId}`
  return profileUrl?.trim() || ''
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

const getPreviousPeriodRangeParams = (period: string, customStartDate?: Date, customEndDate?: Date): StatsRangeParams | null => {
  const now = new Date()

  if (period === 'today') {
    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    const yStr = toDateOnly(yesterday)
    return { time_range: 'CUSTOM', start_date: yStr, end_date: yStr }
  }

  if (period === '7d') {
    const prevEnd = new Date(now)
    prevEnd.setDate(prevEnd.getDate() - 7)
    const prevStart = new Date(now)
    prevStart.setDate(prevStart.getDate() - 13)
    return { time_range: 'CUSTOM', start_date: toDateOnly(prevStart), end_date: toDateOnly(prevEnd) }
  }

  if (period === '30d') {
    const prevEnd = new Date(now)
    prevEnd.setDate(prevEnd.getDate() - 30)
    const prevStart = new Date(now)
    prevStart.setDate(prevStart.getDate() - 59)
    return { time_range: 'CUSTOM', start_date: toDateOnly(prevStart), end_date: toDateOnly(prevEnd) }
  }

  if (period === 'custom' && customStartDate && customEndDate) {
    const start = customStartDate <= customEndDate ? customStartDate : customEndDate
    const end = customStartDate <= customEndDate ? customEndDate : customStartDate
    const diffInDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
    const prevEnd = new Date(start)
    prevEnd.setDate(prevEnd.getDate() - 1)
    const prevStart = new Date(prevEnd)
    prevStart.setDate(prevStart.getDate() - (diffInDays - 1))
    return { time_range: 'CUSTOM', start_date: toDateOnly(prevStart), end_date: toDateOnly(prevEnd) }
  }

  return null // 'all' has no meaningful previous period
}

const buildMetrics = (stats?: DashboardStatsDTO, prevStats?: DashboardStatsDTO): MetricCard[] => {
  // Inline delta helper: returns direction + formatted percentage vs previous period
  const d = (curr: number, prev?: number): { delta?: string; trend: Trend } => {
    if (prev === undefined) return { trend: 'up' }
    if (prev === 0 && curr === 0) return { trend: 'up' }
    if (prev === 0) return { delta: `+${new Intl.NumberFormat().format(curr)}`, trend: 'up' }
    const pct = Math.round(((curr - prev) / prev) * 100)
    return { delta: pct >= 0 ? `+${pct}%` : `${pct}%`, trend: pct >= 0 ? 'up' : 'down' }
  }

  if (!stats) {
    return [
      { title: 'New Signups - Creatives', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[0], icon: UserPlus2, drillDownTo: '/users', group: 'User Growth' as const },
      { title: 'New Signups - Supporters', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[1], icon: UserPlus2, drillDownTo: '/users', group: 'User Growth' as const },
      { title: 'New Signups - Clients', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[2], icon: UserPlus2, drillDownTo: '/users', group: 'User Growth' as const },
      { title: 'New Signups - Hubs', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[3], icon: UserPlus2, drillDownTo: '/users', group: 'User Growth' as const },
      { title: 'Active Users', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[4], icon: Users, drillDownTo: '/users', group: 'User Growth' as const },
      { title: 'Profiles Completed - Creatives', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[5], icon: CheckCheck, drillDownTo: '/users', group: 'User Growth' as const },
      { title: 'New Jobs Posted', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[0], icon: BriefcaseBusiness, drillDownTo: '/jobs-marketplace', group: 'Marketplace Activity' as const },
      { title: 'Applications Submitted', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[1], icon: FileText, drillDownTo: '/jobs-marketplace', group: 'Marketplace Activity' as const },
      { title: 'Jobs Pending Approval', value: 0, trend: 'down', goodTrend: 'down', accent: PALETTE[5], icon: Clock3, drillDownTo: '/jobs-marketplace', group: 'Marketplace Activity' as const },
      { title: 'New Portfolio Items', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[2], icon: BookOpen, drillDownTo: '/users', group: 'Content' as const },
      { title: 'Knowledge Hub Content', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[3], icon: BookOpen, drillDownTo: '/content/resources', group: 'Content' as const },
      { title: 'Verified Accounts - Creatives', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[4], icon: ShieldCheck, drillDownTo: '/verification-center', group: 'Content' as const },
    ]
  }

  const creatives = stats.user_growth.new_creatives
  const supporters = stats.user_growth.new_supporters + stats.user_growth.new_supporter_companies
  const clients = stats.user_growth.new_clients
  const hubs = stats.user_growth.new_hubs
  const activeUsers = stats.user_growth.active_users
  const profilesCompleted = stats.content.profiles_completed
  const newJobs = stats.marketplace_activity.new_jobs_posted
  const applications = stats.marketplace_activity.applications_submitted
  const portfolioItems = stats.content.new_portfolio_items
  const knowledgeHub = stats.content.knowledge_hub_content
  const verifiedCreatives = stats.user_growth.verified_creatives
  const pendingApproval = stats.marketplace_activity.jobs_pending_approval

  const prevSupporters = prevStats
    ? prevStats.user_growth.new_supporters + prevStats.user_growth.new_supporter_companies
    : undefined

  return [
    { title: 'New Signups - Creatives', value: creatives, ...d(creatives, prevStats?.user_growth.new_creatives), goodTrend: 'up', accent: PALETTE[0], icon: UserPlus2, drillDownTo: '/users', group: 'User Growth' as const },
    {
      title: 'New Signups - Supporters',
      value: supporters,
      ...d(supporters, prevSupporters),
      goodTrend: 'up',
      accent: PALETTE[1],
      icon: UserPlus2,
      drillDownTo: '/users',
      group: 'User Growth' as const,
    },
    { title: 'New Signups - Clients', value: clients, ...d(clients, prevStats?.user_growth.new_clients), goodTrend: 'up', accent: PALETTE[2], icon: UserPlus2, drillDownTo: '/users', group: 'User Growth' as const },
    { title: 'New Signups - Hubs', value: hubs, ...d(hubs, prevStats?.user_growth.new_hubs), goodTrend: 'up', accent: PALETTE[3], icon: UserPlus2, drillDownTo: '/users', group: 'User Growth' as const },
    { title: 'Active Users', value: activeUsers, ...d(activeUsers, prevStats?.user_growth.active_users), goodTrend: 'up', accent: PALETTE[4], icon: Users, drillDownTo: '/users', group: 'User Growth' as const },
    { title: 'Profiles Completed - Creatives', value: profilesCompleted, ...d(profilesCompleted, prevStats?.content.profiles_completed), goodTrend: 'up', accent: PALETTE[5], icon: CheckCheck, drillDownTo: '/users', group: 'User Growth' as const },
    { title: 'New Jobs Posted', value: newJobs, ...d(newJobs, prevStats?.marketplace_activity.new_jobs_posted), goodTrend: 'up', accent: PALETTE[0], icon: BriefcaseBusiness, drillDownTo: '/jobs-marketplace', group: 'Marketplace Activity' as const },
    { title: 'Applications Submitted', value: applications, ...d(applications, prevStats?.marketplace_activity.applications_submitted), goodTrend: 'up', accent: PALETTE[1], icon: FileText, drillDownTo: '/jobs-marketplace', group: 'Marketplace Activity' as const },
    {
      title: 'Jobs Pending Approval',
      value: pendingApproval,
      ...d(pendingApproval, prevStats?.marketplace_activity.jobs_pending_approval),
      goodTrend: 'down',
      accent: PALETTE[5],
      icon: Clock3,
      drillDownTo: '/jobs-marketplace',
      group: 'Marketplace Activity' as const,
    },
    { title: 'New Portfolio Items', value: portfolioItems, ...d(portfolioItems, prevStats?.content.new_portfolio_items), goodTrend: 'up', accent: PALETTE[2], icon: BookOpen, drillDownTo: '/users', group: 'Content' as const },
    { title: 'Knowledge Hub Content', value: knowledgeHub, ...d(knowledgeHub, prevStats?.content.knowledge_hub_content), goodTrend: 'up', accent: PALETTE[3], icon: BookOpen, drillDownTo: '/content/resources', group: 'Content' as const },
    { title: 'Verified Accounts - Creatives', value: verifiedCreatives, ...d(verifiedCreatives, prevStats?.user_growth.verified_creatives), goodTrend: 'up', accent: PALETTE[4], icon: ShieldCheck, drillDownTo: '/verification-center', group: 'Content' as const },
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

const formatRelativeTime = (isoDate?: string) => {
  if (!isoDate) return ''
  const then = new Date(isoDate)
  if (Number.isNaN(then.getTime())) return ''
  const diffMs = Date.now() - then.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 30) return `${diffDays}d ago`
  return formatShortDate(isoDate)
}

type FeedSubtype = 'verification-approved' | 'verification-rejected' | 'event-created' | 'resource-uploaded' | 'job-posted'
type FeedItem = {
  id: string
  subtype: FeedSubtype
  message: string
  timestamp: string
  href?: string
}

export function Dashboard() {
  const queryClient = useQueryClient()
  const search: Record<string, unknown> = route.useSearch()
  const selectedPeriod = typeof search.period === 'string' ? search.period : 'all'
  const selectedSection: DashboardSection =
    typeof search.section === 'string' &&
      (search.section === 'overview' || search.section === 'action-center' || search.section === 'activity-feed')
      ? search.section
      : 'overview'
  const [customStartDate, setCustomStartDate] = useState<Date | undefined>()
  const [customEndDate, setCustomEndDate] = useState<Date | undefined>()
  const [selectedAccountUsername, setSelectedAccountUsername] = useState<string | null>(null)
  const [selectedOpportunityId, setSelectedOpportunityId] = useState<string | null>(null)
  const [groupDialogOpen, setGroupDialogOpen] = useState(false)
  const [groupDialogMode, setGroupDialogMode] = useState<'create' | 'edit'>('create')
  const [groupForm, setGroupForm] = useState<CommunityGroupFormState>({
    name: '',
    description: '',
    profile_image_id: '',
    profile_url: '',
    is_active: true,
  })
  const [groupImagePreview, setGroupImagePreview] = useState('')
  const [isUploadingGroupImage, setIsUploadingGroupImage] = useState(false)
  const [reportsStatusFilter, setReportsStatusFilter] = useState<'ALL' | CommunityReportStatus>('PENDING')
  const [deleteGroupTarget, setDeleteGroupTarget] = useState<CommunityGroupDTO | null>(null)
  const [removePostTarget, setRemovePostTarget] = useState<CommunityReportDTO | null>(null)
  const [deleteGroupCountdown, setDeleteGroupCountdown] = useState(0)
  const [removePostCountdown, setRemovePostCountdown] = useState(0)
  const groupImageInputRef = useRef<HTMLInputElement | null>(null)
  const navigate = useNavigate()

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

  const prevRangeParams = useMemo(
    () => getPreviousPeriodRangeParams(selectedPeriod, customStartDate, customEndDate),
    [selectedPeriod, customStartDate, customEndDate]
  )

  const topNav = useMemo(
    () => [
      { title: 'All', href: `/?period=all&section=${selectedSection}`, isActive: selectedPeriod === 'all' || !selectedPeriod, disabled: false },
      { title: 'Today', href: `/?period=today&section=${selectedSection}`, isActive: selectedPeriod === 'today', disabled: false },
      { title: '7 days', href: `/?period=7d&section=${selectedSection}`, isActive: selectedPeriod === '7d', disabled: false },
      { title: '30 days', href: `/?period=30d&section=${selectedSection}`, isActive: selectedPeriod === '30d', disabled: false },
      { title: 'Custom', href: `/?period=custom&section=${selectedSection}`, isActive: selectedPeriod === 'custom', disabled: false },
    ],
    [selectedPeriod, selectedSection]
  )

  const sectionNav = useMemo(
    () => [
      { title: 'Overview', href: `/?period=${selectedPeriod}&section=overview`, isActive: selectedSection === 'overview' },
      { title: 'Action Center', href: `/?period=${selectedPeriod}&section=action-center`, isActive: selectedSection === 'action-center' },
      { title: 'Activity Feed', href: `/?period=${selectedPeriod}&section=activity-feed`, isActive: selectedSection === 'activity-feed' },
    ],
    [selectedPeriod, selectedSection]
  )

  const dashboardStatsQuery = useQuery({
    queryKey: ['dashboard', 'stats', rangeParams.time_range, rangeParams.start_date, rangeParams.end_date],
    queryFn: () => getDashboardStats(rangeParams),
    enabled: isCustomRangeValid,
  })

  const prevDashboardStatsQuery = useQuery({
    queryKey: ['dashboard', 'stats', 'prev', prevRangeParams?.time_range, prevRangeParams?.start_date, prevRangeParams?.end_date],
    queryFn: () => getDashboardStats(prevRangeParams!),
    enabled: prevRangeParams !== null && isCustomRangeValid,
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
    queryFn: () => getPaginatedProfiles(1, 10),
  })

  const recentOpportunitiesQuery = useQuery({
    queryKey: ['dashboard', 'recent-opportunities'],
    queryFn: () => getPaginatedOpportunities({ page: 1, limit: 10 }),
  })

  const pendingVerificationsQuery = useQuery({
    queryKey: ['dashboard', 'pending-verifications'],
    queryFn: getPendingVerificationRequests,
  })

  const pendingEventsQuery = useQuery({
    queryKey: ['dashboard', 'pending-events'],
    queryFn: () => getEvents({ status: 'SUBMITTED', page: 1, limit: 1 }),
  })

  const approvedVerificationsQuery = useQuery({
    queryKey: ['dashboard', 'feed-verifications-approved'],
    queryFn: () => getPaginatedVerificationRequests({ status: 'APPROVED', page: 1, limit: 8 }),
  })

  const rejectedVerificationsQuery = useQuery({
    queryKey: ['dashboard', 'feed-verifications-rejected'],
    queryFn: () => getPaginatedVerificationRequests({ status: 'REJECTED', page: 1, limit: 8 }),
  })

  const recentEventsActivityQuery = useQuery({
    queryKey: ['dashboard', 'feed-events'],
    queryFn: () => getEvents({ page: 1, limit: 8 }),
  })

  const recentResourcesQuery = useQuery({
    queryKey: ['dashboard', 'feed-resources'],
    queryFn: () => getPaginatedResources(1, 8),
  })

  const selectedAccountQuery = useQuery({
    queryKey: ['dashboard', 'account-detail', selectedAccountUsername],
    queryFn: () => getPublicProfileByUsername(selectedAccountUsername!),
    enabled: Boolean(selectedAccountUsername),
  })

  const selectedOpportunityQuery = useQuery({
    queryKey: ['dashboard', 'opportunity-detail', selectedOpportunityId],
    queryFn: () => getOpportunityById(selectedOpportunityId!),
    enabled: Boolean(selectedOpportunityId),
  })

  const communityGroupsQuery = useQuery({
    queryKey: ['dashboard', 'community-groups'],
    queryFn: getCommunityGroups,
  })

  const communityReportsQuery = useQuery({
    queryKey: ['dashboard', 'community-reports', reportsStatusFilter],
    queryFn: () =>
      getCommunityReports({
        page: 1,
        limit: 10,
        status: reportsStatusFilter === 'ALL' ? undefined : reportsStatusFilter,
      }),
  })

  const selectedGroupDetailsQuery = useQuery({
    queryKey: ['dashboard', 'community-group-detail', groupForm.id],
    queryFn: () => getCommunityGroupById(groupForm.id!),
    enabled: groupDialogOpen && groupDialogMode === 'edit' && Boolean(groupForm.id),
  })
  const invalidateCommunityDashboardQueries = () => {
    queryClient.invalidateQueries({
      predicate: (query) =>
        query.queryKey.some((part) => String(part).toLowerCase().includes('community')) ||
        (query.queryKey[0] === 'dashboard' &&
          query.queryKey.some((part) => String(part).toLowerCase().includes('stats'))),
    })
  }

  const createGroupMutation = useMutation({
    mutationFn: createCommunityGroup,
    onSuccess: () => {
      toast.success('Community group created')
      setGroupDialogOpen(false)
      setGroupDialogMode('create')
      setGroupForm({ name: '', description: '', profile_image_id: '', profile_url: '', is_active: true })
      setGroupImagePreview('')
      invalidateCommunityDashboardQueries()
    },
  })

  const updateGroupMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CommunityGroupFormState> }) =>
      updateCommunityGroup(id, {
        name: payload.name,
        description: payload.description,
        profile_image_id: payload.profile_image_id || undefined,
        profile_url: payload.profile_url || undefined,
        is_active: payload.is_active,
      }),
    onSuccess: () => {
      toast.success('Community group updated')
      setGroupDialogOpen(false)
      setGroupDialogMode('create')
      setGroupForm({ name: '', description: '', profile_image_id: '', profile_url: '', is_active: true })
      setGroupImagePreview('')
      invalidateCommunityDashboardQueries()
    },
  })

  const deleteGroupMutation = useMutation({
    mutationFn: deleteCommunityGroup,
    onSuccess: () => {
      toast.success('Community group deleted')
      invalidateCommunityDashboardQueries()
    },
  })

  const updateReportStatusMutation = useMutation({
    mutationFn: ({ reportId, status }: { reportId: string; status: CommunityReportStatus }) =>
      updateCommunityReportStatus(reportId, status),
    onSuccess: () => {
      toast.success('Report status updated')
      invalidateCommunityDashboardQueries()
    },
  })

  const removeReportedPostMutation = useMutation({
    mutationFn: removeCommunityReportedPost,
    onSuccess: () => {
      toast.success('Reported post removed')
      invalidateCommunityDashboardQueries()
    },
  })

  useEffect(() => {
    const message =
      (dashboardStatsQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (accountCreationQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (jobsApplicationsQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (recentAccountsQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (recentOpportunitiesQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (communityGroupsQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (communityReportsQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (selectedGroupDetailsQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (createGroupMutation.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (updateGroupMutation.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (deleteGroupMutation.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (updateReportStatusMutation.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (removeReportedPostMutation.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message

    if (message) toast.error(message)
  }, [
    dashboardStatsQuery.error,
    accountCreationQuery.error,
    jobsApplicationsQuery.error,
    recentAccountsQuery.error,
    recentOpportunitiesQuery.error,
    communityGroupsQuery.error,
    communityReportsQuery.error,
    selectedGroupDetailsQuery.error,
    createGroupMutation.error,
    updateGroupMutation.error,
    deleteGroupMutation.error,
    updateReportStatusMutation.error,
    removeReportedPostMutation.error,
  ])

  useEffect(() => {
    if (!selectedGroupDetailsQuery.data?.data || groupDialogMode !== 'edit') return
    const group = selectedGroupDetailsQuery.data.data
    setGroupForm({
      id: group.id,
      name: group.name || '',
      description: group.description || '',
      profile_image_id: group.profile_image_id || '',
      profile_url: group.profile_url || '',
      is_active: group.is_active ?? true,
    })
    setGroupImagePreview(getCommunityGroupImageSrc(group.profile_image_id || '', group.profile_url || ''))
  }, [selectedGroupDetailsQuery.data, groupDialogMode])

  useEffect(() => {
    if (!deleteGroupTarget) {
      setDeleteGroupCountdown(0)
      return
    }
    setDeleteGroupCountdown(DESTRUCTIVE_CONFIRM_SECONDS)
    const timer = setInterval(() => {
      setDeleteGroupCountdown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [deleteGroupTarget])

  useEffect(() => {
    if (!removePostTarget) {
      setRemovePostCountdown(0)
      return
    }
    setRemovePostCountdown(DESTRUCTIVE_CONFIRM_SECONDS)
    const timer = setInterval(() => {
      setRemovePostCountdown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [removePostTarget])

  const metrics = useMemo(
    () => buildMetrics(dashboardStatsQuery.data?.data, prevDashboardStatsQuery.data?.data),
    [dashboardStatsQuery.data?.data, prevDashboardStatsQuery.data?.data]
  )

  const adminFeedItems = useMemo<FeedItem[]>(() => {
    const approved = (approvedVerificationsQuery.data?.data ?? []).map((v) => ({
      id: `vr-approved-${v.id}`,
      subtype: 'verification-approved' as const,
      message: `Verification approved${v.creative_profile?.official_name || v.creative_profile?.username ? ` for ${v.creative_profile?.official_name || v.creative_profile?.username}` : ''}`,
      timestamp: v.reviewed_at || v.updated_at || v.created_at || '',
      href: '/verification-center' as const,
    }))
    const rejected = (rejectedVerificationsQuery.data?.data ?? []).map((v) => ({
      id: `vr-rejected-${v.id}`,
      subtype: 'verification-rejected' as const,
      message: `Verification rejected${v.creative_profile?.official_name || v.creative_profile?.username ? ` for ${v.creative_profile?.official_name || v.creative_profile?.username}` : ''}`,
      timestamp: v.reviewed_at || v.updated_at || v.created_at || '',
      href: '/verification-center' as const,
    }))
    return [...approved, ...rejected]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 10)
  }, [approvedVerificationsQuery.data, rejectedVerificationsQuery.data])

  const platformFeedItems = useMemo<FeedItem[]>(() => {
    const events = (recentEventsActivityQuery.data?.data ?? []).map((e) => ({
      id: `ev-${e.id}`,
      subtype: 'event-created' as const,
      message: `Event created: ${e.title}`,
      timestamp: e.createdAt || '',
      href: '/events' as const,
    }))
    const resources = (recentResourcesQuery.data?.data ?? []).map((r) => ({
      id: `res-${r.id}`,
      subtype: 'resource-uploaded' as const,
      message: `Resource uploaded: ${r.title}`,
      timestamp: r.createdAt || '',
      href: '/content/resources' as const,
    }))
    const jobs = (recentOpportunitiesQuery.data?.data ?? []).map((j) => ({
      id: `job-${j.id}`,
      subtype: 'job-posted' as const,
      message: `Job posted: ${j.title || 'Untitled'}${j.company_name || j.hiring_company_name ? ` (${String(j.company_name || j.hiring_company_name)})` : ''}`,
      timestamp: String(j.created_at || ''),
      href: '/jobs-marketplace' as const,
    }))
    return [...events, ...resources, ...jobs]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 10)
  }, [recentEventsActivityQuery.data, recentResourcesQuery.data, recentOpportunitiesQuery.data])

  // const rangeLabel = selectedPeriod === 'all' ? 'ALL' : rangeParams.time_range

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
      .slice(0, 10)
      .map((profile) => ({
        username: profile.username || '',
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
      .slice(0, 10)
      .map((opportunity) => ({
        id: opportunity.id,
        title: opportunity.title || 'Untitled opportunity',
        company: String(opportunity.company_name || opportunity.hiring_company_name || 'Unknown company'),
        budget: getBudgetRangeLabel(opportunity),
        status: String(opportunity.status || 'UNKNOWN'),
        postedAt: formatShortDate(String(opportunity.created_at || '')),
      }))
  }, [recentOpportunitiesQuery.data?.data])

  const communityGroups = useMemo<CommunityGroupDTO[]>(() => {
    const groups = communityGroupsQuery.data?.data ?? []
    return groups.slice().sort((a, b) => (Number(b.members_count || b.member_count || 0) - Number(a.members_count || a.member_count || 0)))
  }, [communityGroupsQuery.data?.data])

  const communityReports = useMemo<CommunityReportDTO[]>(() => {
    const reports = communityReportsQuery.data?.data ?? []
    return reports.slice().sort((a, b) => new Date(String(b.created_at || '')).getTime() - new Date(String(a.created_at || '')).getTime())
  }, [communityReportsQuery.data?.data])

  const openCreateGroupDialog = () => {
    setGroupDialogMode('create')
    setGroupForm({ name: '', description: '', profile_image_id: '', profile_url: '', is_active: true })
    setGroupImagePreview('')
    setGroupDialogOpen(true)
  }

  const openEditGroupDialog = (group: CommunityGroupDTO) => {
    setGroupDialogMode('edit')
    setGroupForm({
      id: group.id,
      name: group.name || '',
      description: group.description || '',
      profile_image_id: group.profile_image_id || '',
      profile_url: group.profile_url || '',
      is_active: group.is_active ?? true,
    })
    setGroupImagePreview(getCommunityGroupImageSrc(group.profile_image_id || '', group.profile_url || ''))
    setGroupDialogOpen(true)
  }

  const clearGroupImage = () => {
    setGroupImagePreview('')
    setGroupForm((prev) => ({ ...prev, profile_image_id: '', profile_url: '' }))
    if (groupImageInputRef.current) groupImageInputRef.current.value = ''
  }

  const uploadCommunityGroupImage = async (file: File) => {
    setIsUploadingGroupImage(true)
    try {
      const uploaded = await uploadFile(file, EFileType.PROFILE_IMAGE, 'Community group profile image')
      const returnedUrl =
        uploaded.cdnUrl ||
        uploaded.url ||
        uploaded.thumbnailUrl ||
        (uploaded.id ? `${filesBaseURL}/v1/files/stream/id/${uploaded.id}` : '')

      const streamedOrReturnedSrc = getCommunityGroupImageSrc(uploaded.id || '', returnedUrl)

      setGroupForm((prev) => ({
        ...prev,
        profile_image_id: uploaded.id || prev.profile_image_id,
        profile_url: returnedUrl || prev.profile_url,
      }))
      setGroupImagePreview(streamedOrReturnedSrc)
      toast.success('Group image uploaded successfully')
    } catch (error) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to upload image'
      toast.error(message)
    } finally {
      setIsUploadingGroupImage(false)
      if (groupImageInputRef.current) groupImageInputRef.current.value = ''
    }
  }

  const submitGroupForm = () => {
    if (!groupForm.name.trim() || !groupForm.description.trim()) {
      toast.error('Group name and description are required')
      return
    }
    if (groupDialogMode === 'create') {
      createGroupMutation.mutate({
        name: groupForm.name.trim(),
        description: groupForm.description.trim(),
        profile_image_id: groupForm.profile_image_id.trim() || undefined,
        profile_url: groupForm.profile_url.trim() || undefined,
      })
      return
    }
    if (!groupForm.id) return
    updateGroupMutation.mutate({
      id: groupForm.id,
      payload: {
        name: groupForm.name.trim(),
        description: groupForm.description.trim(),
        profile_image_id: groupForm.profile_image_id.trim() || undefined,
        profile_url: groupForm.profile_url.trim() || undefined,
        is_active: groupForm.is_active,
      },
    })
  }

  const requestDeleteGroup = (group: CommunityGroupDTO) => {
    setDeleteGroupTarget(group)
  }

  const confirmDeleteGroup = () => {
    if (!deleteGroupTarget || deleteGroupCountdown > 0) return
    deleteGroupMutation.mutate(deleteGroupTarget.id, {
      onSuccess: () => setDeleteGroupTarget(null),
    })
  }

  const requestRemoveReportedPost = (report: CommunityReportDTO) => {
    setRemovePostTarget(report)
  }

  const confirmRemoveReportedPost = () => {
    if (!removePostTarget || removePostCountdown > 0) return
    removeReportedPostMutation.mutate(removePostTarget.id, {
      onSuccess: () => setRemovePostTarget(null),
    })
  }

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

      <Main className='flex flex-1 flex-col gap-5 bg-gradient-to-b from-background to-muted/20 px-1 sm:gap-7 dark:bg-[#0E1113]'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <h1 className='text-xl sm:text-2xl font-bold tracking-tight'>Operations Dashboard</h1>
            <p className='text-muted-foreground text-xs sm:text-sm'>Action-focused overview for signups, marketplace, moderation, and trust. Use the period switcher above to filter all metrics and charts by time range.</p>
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
        <div className='space-y-5'>
          <div className='rounded-xl border border-border/60 bg-background/70 p-1 shadow-sm dark:bg-[#14181b]'>
            <div className='flex flex-wrap items-center gap-1'>
            {sectionNav.map((item) => (
              <Link
                key={item.title}
                to={item.href}
                className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${item.isActive ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'
                  }`}
              >
                {item.title}
              </Link>
            ))}
            </div>
          </div>

          {selectedSection === 'overview' && (
            <div className='space-y-6'>
              {/* ── Grouped Metric Cards ── */}
              {(['User Growth', 'Marketplace Activity', 'Content', 'Trust'] as const).map((group) => {
                const groupMetrics = metrics.filter((m) => m.group === group)
                if (groupMetrics.length === 0) return null
                const groupDescriptions: Record<string, string> = {
                  'User Growth': 'New registrations, active users, and profile completions. Each number reflects the selected period vs the one before it.',
                  'Marketplace Activity': 'Jobs posted, applications submitted, and pending approvals. A rising pending count means moderation attention is needed.',
                  'Content': 'Portfolio items and Knowledge Hub resources created during the selected period.',
                  'Trust': 'Verified creative accounts. Click to review pending verification requests.',
                }
                return (
                  <div key={group} className='space-y-3'>
                    <div className='flex items-center gap-3'>
                      <div>
                        <h2 className='text-xs font-semibold uppercase tracking-wider text-muted-foreground'>{group}</h2>
                        <p className='text-[11px] text-muted-foreground/70 mt-0.5'>{groupDescriptions[group]}</p>
                      </div>
                      <div className='flex-1 border-t border-border/40 self-start mt-2' />
                    </div>
                    <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
                      {groupMetrics.map((metric) => {
                        const Icon = metric.icon
                        const deltaIsGood = metric.trend === metric.goodTrend
                        const trendColor = deltaIsGood ? '#22c55e' : PALETTE[0]
                        return (
                          <Link key={metric.title} to={metric.drillDownTo ?? '/'} className='block'>
                            <Card className='group overflow-hidden border-border/60 bg-gradient-to-b from-background to-muted/20 transition-all hover:-translate-y-0.5 hover:shadow-lg'>
                              <CardContent className='relative flex items-start justify-between gap-3 pt-5'>
                                <div>
                                  <p className='text-muted-foreground text-xs'>{metric.title}</p>
                                  <p className='mt-2 text-2xl font-semibold tracking-tight'>{formatMetricValue(metric.value)}</p>
                                  {metric.delta && (
                                    <p className='mt-1 text-xs font-medium' style={{ color: trendColor }}>
                                      {metric.trend === 'up' ? '↑' : '↓'} {metric.delta} vs prev period
                                    </p>
                                  )}
                                </div>
                                <div className='rounded-xl p-2 text-white shadow-sm transition group-hover:scale-105' style={{ backgroundColor: metric.accent }}>
                                  <Icon size={16} />
                                </div>
                              </CardContent>
                            </Card>
                          </Link>
                        )
                      })}
                    </div>
                  </div>
                )
              })}

              {/* ── Account Creation Overview ── */}
              <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm overflow-hidden'>
                <CardHeader className='border-b bg-background/60 pb-3'>
                  <div className='flex items-start justify-between gap-2'>
                    <div>
                      <CardTitle className='text-base font-semibold'>Account Creation Overview</CardTitle>
                      <CardDescription className='mt-0.5 text-xs'>Purpose: See growth by profile type over time.</CardDescription>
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
                <CardContent className='h-[200px] sm:h-[260px] pt-4 px-2'>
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
                    <CardTitle className='text-base font-semibold'>Jobs & Applications Overview</CardTitle>
                    <CardDescription className='mt-0.5 text-xs'>Purpose: Monitor marketplace health.</CardDescription>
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
                <CardContent className='h-[200px] sm:h-[260px] pt-4 px-2'>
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

            </div>
          )}

          {selectedSection === 'action-center' && (
            <div className='space-y-6'>
              {/* ── Priority Work Queue ── */}
              <div className='space-y-3'>
                <div className='flex items-center gap-3'>
                  <div>
                    <h2 className='text-sm font-semibold'>Priority Work Queue</h2>
                    <p className='text-[11px] text-muted-foreground mt-0.5'>Items that need attention now, sorted by priority. Click any card to go directly to the relevant section.</p>
                  </div>
                  <div className='flex-1 border-t border-border/40 self-start mt-2.5' />
                </div>
                <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
                  {([
                    {
                      label: 'Verifications Pending',
                      icon: ShieldAlert,
                      priority: 'high' as const,
                      drillDownTo: '/verification-center',
                      isLoading: pendingVerificationsQuery.isLoading,
                      count: pendingVerificationsQuery.data?.data?.length ?? null,
                      description: 'Creative accounts awaiting identity verification review. Each day delayed impacts creator trust.",',
                      comingSoon: false,
                    },
                    {
                      label: 'Jobs Pending Approval',
                      icon: BriefcaseBusiness,
                      priority: 'high' as const,
                      drillDownTo: '/jobs-marketplace',
                      isLoading: dashboardStatsQuery.isLoading,
                      count: dashboardStatsQuery.data?.data?.marketplace_activity.jobs_pending_approval ?? null,
                      description: 'Marketplace listings awaiting moderation before going live to creatives.',
                      comingSoon: false,
                    },
                    {
                      label: 'Events Pending Approval',
                      icon: CalendarCheck2,
                      priority: 'medium' as const,
                      drillDownTo: '/events',
                      isLoading: pendingEventsQuery.isLoading,
                      count: pendingEventsQuery.data?.total ?? null,
                      description: 'Submitted events awaiting review and approval before being published publicly.',
                      comingSoon: false,
                    },
                    {
                      label: 'Reports Pending Review',
                      icon: AlertTriangle,
                      priority: 'medium' as const,
                      drillDownTo: '/moderation',
                      isLoading: false,
                      count: null,
                      description: 'User-submitted content or account reports needing moderator action.',
                      comingSoon: true,
                    },
                    {
                      label: 'Flagged Accounts',
                      icon: Flag,
                      priority: 'low' as const,
                      drillDownTo: '/moderation',
                      isLoading: false,
                      count: null,
                      description: 'Accounts flagged for suspicious activity or policy violations.',
                      comingSoon: true,
                    },
                  ] as const).map((item) => {
                    const Icon = item.icon
                    const priorityColor = item.priority === 'high' ? PALETTE[0] : item.priority === 'medium' ? PALETTE[1] : PALETTE[2]
                    const hasWork = !item.comingSoon && (item.count ?? 0) > 0
                    return (
                      <Link key={item.label} to={item.comingSoon ? '/' : (item.drillDownTo as string)} className={item.comingSoon ? 'pointer-events-none block' : 'block'}>
                        <Card
                          className={`group overflow-hidden border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm transition-all ${!item.comingSoon ? 'hover:-translate-y-0.5 hover:shadow-lg' : 'opacity-60'}`}
                        >
                          <CardContent className='flex items-start gap-3 pt-4 pb-4'>
                            <div className='rounded-xl p-2 text-white shadow-sm flex-shrink-0 mt-0.5' style={{ backgroundColor: priorityColor }}>
                              <Icon size={15} />
                            </div>
                            <div className='min-w-0 flex-1'>
                              <div className='flex items-center justify-between gap-2'>
                                <p className='text-sm font-semibold leading-tight'>{item.label}</p>
                                {item.comingSoon ? (
                                  <span className='text-[10px] text-muted-foreground rounded-full bg-muted px-2 py-0.5 flex-shrink-0'>Soon</span>
                                ) : item.isLoading ? (
                                  <div className='h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground flex-shrink-0' />
                                ) : (
                                  <span className='text-xl font-bold tabular-nums flex-shrink-0' style={{ color: hasWork ? priorityColor : 'var(--muted-foreground)' }}>
                                    {item.count ?? '—'}
                                  </span>
                                )}
                              </div>
                              <p className='mt-0.5 text-xs text-muted-foreground leading-snug'>{item.description}</p>
                              {!item.comingSoon && (
                                <div className='mt-2 flex items-center gap-1 text-xs font-medium transition-opacity opacity-70 group-hover:opacity-100' style={{ color: priorityColor }}>
                                  <span>Review now</span>
                                  <ChevronRight size={11} />
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      </Link>
                    )
                  })}
                </div>
              </div>

              {/* ── Community Ops ── */}
              <div className='space-y-3'>
                <div className='flex items-center gap-3'>
                  <div>
                    <h2 className='text-sm font-semibold'>Community Ops</h2>
                    <p className='text-[11px] text-muted-foreground mt-0.5'>
                      Manage community groups and moderation reports directly from the dashboard.
                    </p>
                  </div>
                  <div className='flex-1 border-t border-border/40 self-start mt-2.5' />
                </div>

                <div className='grid gap-4 lg:grid-cols-2'>
                  <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm overflow-hidden'>
                    <CardHeader className='border-b bg-background/60 pb-3'>
                      <div className='flex items-center justify-between gap-2'>
                        <div className='flex items-center gap-2'>
                          <div className='rounded-lg p-1.5 text-white shadow-sm' style={{ backgroundColor: PALETTE[4] }}>
                            <UsersRound size={14} />
                          </div>
                          <div>
                            <CardTitle className='text-base'>Community Groups</CardTitle>
                            <CardDescription className='text-xs'>Create, edit, and delete groups.</CardDescription>
                          </div>
                        </div>
                        <Button size='sm' className='h-8 text-xs' style={{ backgroundColor: PALETTE[4], color: 'white' }} onClick={openCreateGroupDialog}>
                          <PlusCircle size={12} className='mr-1' />
                          Add Group
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className='p-0'>
                      {communityGroupsQuery.isLoading ? (
                        <div className='flex items-center gap-2 px-4 py-6 text-sm text-muted-foreground'>
                          <div className='h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground' />
                          Loading community groups...
                        </div>
                      ) : communityGroups.length === 0 ? (
                        <div className='px-4 py-6 text-sm text-muted-foreground'>No groups found.</div>
                      ) : (
                        <ul className='divide-y divide-border/40'>
                          {communityGroups.slice(0, 8).map((group) => {
                            const members = Number(group.members_count || group.member_count || 0)
                            const groupImageSrc = getCommunityGroupImageSrc(group.profile_image_id || '', group.profile_url || '')
                            return (
                              <li key={group.id} className='px-3 py-2.5 sm:px-4 sm:py-3 hover:bg-muted/30 transition-colors'>
                                <div className='flex items-start justify-between gap-2'>
                                  <div className='min-w-0 flex items-start gap-3'>
                                    <div
                                      className='relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg border border-border/60 bg-muted/30'
                                      style={{ boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.04)' }}
                                    >
                                      {groupImageSrc ? (
                                        <img
                                          src={groupImageSrc}
                                          alt={group.name || 'Group image'}
                                          className='h-full w-full object-cover'
                                          loading='lazy'
                                          onError={(event) => {
                                            event.currentTarget.style.display = 'none'
                                          }}
                                        />
                                      ) : (
                                        <div className='flex h-full w-full items-center justify-center text-[10px] text-muted-foreground'>
                                          IMG
                                        </div>
                                      )}
                                    </div>
                                    <div className='min-w-0'>
                                      <p className='truncate text-sm font-medium'>{group.name || 'Unnamed group'}</p>
                                      <p className='mt-0.5 line-clamp-2 text-xs text-muted-foreground'>{group.description || 'No description'}</p>
                                      <div className='mt-1.5 flex items-center gap-2'>
                                        <Badge
                                          variant='outline'
                                          className='border-transparent text-white text-[10px] px-2 py-0'
                                          style={{ backgroundColor: group.is_active === false ? PALETTE[0] : PALETTE[3] }}
                                        >
                                          {group.is_active === false ? 'Inactive' : 'Active'}
                                        </Badge>
                                        <span className='text-[10px] text-muted-foreground'>{new Intl.NumberFormat().format(members)} members</span>
                                      </div>
                                    </div>
                                  </div>
                                  <div className='flex gap-1'>
                                    <Button
                                      size='sm'
                                      variant='ghost'
                                      className='h-7 px-2 text-[10px]'
                                      style={{ color: PALETTE[4] }}
                                      onClick={() => openEditGroupDialog(group)}
                                    >
                                      <Pencil size={11} className='mr-1' />
                                      Edit
                                    </Button>
                                    <Button
                                      size='sm'
                                      variant='ghost'
                                      className='h-7 px-2 text-[10px]'
                                      style={{ color: PALETTE[0] }}
                                      disabled={deleteGroupMutation.isPending}
                                      onClick={() => requestDeleteGroup(group)}
                                    >
                                      <Trash2 size={11} className='mr-1' />
                                      Delete
                                    </Button>
                                  </div>
                                </div>
                              </li>
                            )
                          })}
                        </ul>
                      )}
                    </CardContent>
                  </Card>

                  <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm overflow-hidden'>
                    <CardHeader className='border-b bg-background/60 pb-3'>
                      <div className='flex items-center justify-between gap-2'>
                        <div className='flex items-center gap-2'>
                          <div className='rounded-lg p-1.5 text-white shadow-sm' style={{ backgroundColor: PALETTE[0] }}>
                            <MessageSquareWarning size={14} />
                          </div>
                          <div>
                            <CardTitle className='text-base'>Community Reports</CardTitle>
                            <CardDescription className='text-xs'>Review reports and remove violating posts.</CardDescription>
                          </div>
                        </div>
                        <div className='flex items-center gap-1 rounded-full border border-border/60 bg-background/70 p-1'>
                          {(['ALL', 'PENDING', 'REVIEWED', 'RESOLVED'] as const).map((status) => (
                            <Button
                              key={status}
                              size='sm'
                              variant='ghost'
                              className='h-7 px-2 text-[10px]'
                              style={{
                                color: reportsStatusFilter === status ? 'white' : 'var(--muted-foreground)',
                                backgroundColor: reportsStatusFilter === status ? PALETTE[0] : 'transparent',
                              }}
                              onClick={() => setReportsStatusFilter(status)}
                            >
                              {status}
                            </Button>
                          ))}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className='p-0'>
                      {communityReportsQuery.isLoading ? (
                        <div className='flex items-center gap-2 px-4 py-6 text-sm text-muted-foreground'>
                          <div className='h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground' />
                          Loading community reports...
                        </div>
                      ) : communityReports.length === 0 ? (
                        <div className='px-4 py-6 text-sm text-muted-foreground'>No reports found for this filter.</div>
                      ) : (
                        <ul className='divide-y divide-border/40'>
                          {communityReports.slice(0, 8).map((report) => (
                            <li key={report.id} className='px-3 py-2.5 sm:px-4 sm:py-3 hover:bg-muted/30 transition-colors'>
                              <div className='flex items-start justify-between gap-2'>
                                <div className='min-w-0'>
                                  <p className='truncate text-sm font-medium'>
                                    {report.post_title || report.reason || 'Reported post'}
                                  </p>
                                  <p className='mt-0.5 line-clamp-2 text-xs text-muted-foreground'>
                                    {report.post_excerpt || report.reason || 'No details provided'}
                                  </p>
                                  <div className='mt-1.5 flex items-center gap-2'>
                                    <Badge
                                      variant='outline'
                                      className='border-transparent text-white text-[10px] px-2 py-0'
                                      style={{ backgroundColor: getCommunityReportStatusColor(report.status) }}
                                    >
                                      {report.status}
                                    </Badge>
                                    <span className='text-[10px] text-muted-foreground'>{formatShortDate(report.created_at)}</span>
                                  </div>
                                </div>
                                <div className='flex gap-1'>
                                  {report.status !== 'RESOLVED' && (
                                    <Button
                                      size='sm'
                                      variant='ghost'
                                      className='h-7 px-2 text-[10px]'
                                      style={{ color: PALETTE[4] }}
                                      disabled={updateReportStatusMutation.isPending}
                                      onClick={() => updateReportStatusMutation.mutate({ reportId: report.id, status: 'RESOLVED' })}
                                    >
                                      <CheckCircle2 size={11} className='mr-1' />
                                      Resolve
                                    </Button>
                                  )}
                                  <Button
                                    size='sm'
                                    variant='ghost'
                                    className='h-7 px-2 text-[10px]'
                                    style={{ color: PALETTE[0] }}
                                    disabled={removeReportedPostMutation.isPending}
                                    onClick={() => requestRemoveReportedPost(report)}
                                  >
                                    <Trash2 size={11} className='mr-1' />
                                    Remove Post
                                  </Button>
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>

              <div className='grid gap-4 lg:grid-cols-2'>

                {/* ── Recent Accounts ── */}
                <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm overflow-hidden'>
                  <CardHeader className='border-b bg-background/60 pb-3'>
                    <div className='flex items-center justify-between'>
                      <div>
                        <CardTitle className='text-base font-semibold'>Recent Accounts</CardTitle>
                        <CardDescription className='mt-0.5 text-xs'>Purpose: See who just joined and quickly act if needed.</CardDescription>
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
                            <li key={`${row.email}-${row.createdAt}`} className='flex items-center gap-3 px-3 py-2.5 sm:px-4 sm:py-3 hover:bg-muted/30 transition-colors'>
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
                                <span className='text-[10px] text-muted-foreground'>{row.role} · {row.createdAt}</span>
                              </div>
                              <div className='flex flex-col items-end gap-1.5 flex-shrink-0'>
                                <Badge
                                  variant='outline'
                                  className='border-transparent text-white text-[10px] px-2 py-0'
                                  style={{ backgroundColor: isPending ? PALETTE[1] : PALETTE[3] }}
                                >
                                  {row.status}
                                </Badge>
                                <div className='flex gap-1'>
                                  {/* <Button
                                  size='sm'
                                  variant='ghost'
                                  className='h-6 px-2 text-[10px] text-muted-foreground hover:text-foreground'
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    if (!row.username) {
                                      toast.error('No username available for this profile.')
                                      return
                                    }
                                    setSelectedAccountUsername(row.username)
                                  }}
                                >
                                  <Eye size={11} className='mr-1' />
                                  View
                                </Button> */}
                                  {isPending && (
                                    <Button
                                      size='sm'
                                      variant='ghost'
                                      className='h-6 px-2 text-[10px] hover:text-foreground'
                                      style={{ color: PALETTE[1] }}
                                      onClick={(e) => { e.stopPropagation(); void navigate({ to: '/verification-center' }) }}
                                    >
                                      <ShieldAlert size={11} className='mr-1' />
                                      Review
                                    </Button>
                                  )}
                                </div>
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
                        <CardDescription className='mt-0.5 text-xs'>Purpose: Monitor marketplace activity and risk.</CardDescription>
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
                              <div className='flex flex-1 items-center gap-3 px-3 py-2.5 sm:py-3'>
                                <div className='min-w-0 flex-1'>
                                  <p className='truncate text-sm font-medium leading-tight'>{row.title}</p>
                                  <p className='truncate text-xs text-muted-foreground'>{row.company} · {row.budget}</p>
                                  <span className='text-[10px] text-muted-foreground'>{row.postedAt}</span>
                                </div>
                                <div className='flex flex-col items-end gap-1.5 flex-shrink-0'>
                                  <Badge
                                    variant='outline'
                                    className='border-transparent text-white text-[10px] px-2 py-0'
                                    style={{ backgroundColor: isPending ? PALETTE[2] : PALETTE[4] }}
                                  >
                                    {formatEnumLabel(row.status)}
                                  </Badge>
                                  <div className='flex gap-1'>
                                    {/* <Button
                                    size='sm'
                                    variant='ghost'
                                    className='h-6 px-2 text-[10px] text-muted-foreground hover:text-foreground'
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setSelectedOpportunityId(row.id)
                                    }}
                                  >
                                    <Eye size={11} className='mr-1' />
                                    View
                                  </Button> */}
                                    {isPending && (
                                      <Button
                                        size='sm'
                                        variant='ghost'
                                        className='h-6 px-2 text-[10px] hover:text-foreground'
                                        style={{ color: PALETTE[2] }}
                                        onClick={(e) => { e.stopPropagation(); void navigate({ to: '/jobs-marketplace' }) }}
                                      >
                                        <Clock3 size={11} className='mr-1' />
                                        Review
                                      </Button>
                                    )}
                                  </div>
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
            </div>
          )}

          {selectedSection === 'activity-feed' && (
            <div className='space-y-4'>
              <div className='grid gap-4 md:grid-cols-2'>
                {/* ── Admin Actions ── */}
                <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm'>
                  <CardHeader className='border-b bg-background/60 pb-3'>
                    <div className='flex items-center gap-2'>
                      <div className='rounded-lg p-1.5 text-white shadow-sm' style={{ backgroundColor: PALETTE[5] }}>
                        <ShieldAlert size={14} />
                      </div>
                      <div>
                        <CardTitle className='text-base'>Admin Actions</CardTitle>
                        <CardDescription className='text-xs'>Recent verification reviews and moderation decisions.</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className='pt-3'>
                    {approvedVerificationsQuery.isLoading || rejectedVerificationsQuery.isLoading ? (
                      <div className='flex items-center justify-center py-8 text-sm text-muted-foreground'>Loading…</div>
                    ) : adminFeedItems.length === 0 ? (
                      <div className='flex items-center justify-center py-8 text-sm text-muted-foreground'>No admin actions found.</div>
                    ) : (
                      <div className='space-y-2'>
                        {adminFeedItems.map((item) => {
                          const isApproved = item.subtype === 'verification-approved'
                          const Icon = isApproved ? ShieldCheck : ShieldAlert
                          const color = isApproved ? '#22c55e' : PALETTE[0]
                          return (
                            <div key={item.id} className='flex items-start gap-3 rounded-xl border border-border/70 bg-background/70 px-3 py-2.5 shadow-sm'>
                              <div className='mt-0.5 shrink-0 rounded-md p-1.5 text-white shadow-sm' style={{ backgroundColor: color }}>
                                <Icon size={12} />
                              </div>
                              <div className='min-w-0 flex-1'>
                                <p className='text-sm'>{item.message}</p>
                                <p className='mt-0.5 text-xs text-muted-foreground'>{formatRelativeTime(item.timestamp)}</p>
                              </div>
                              {item.href && (
                                <Link to={item.href} className='mt-0.5 shrink-0 text-muted-foreground transition-colors hover:text-foreground'>
                                  <ChevronRight size={14} />
                                </Link>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* ── Platform Events ── */}
                <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm'>
                  <CardHeader className='border-b bg-background/60 pb-3'>
                    <div className='flex items-center gap-2'>
                      <div className='rounded-lg p-1.5 text-white shadow-sm' style={{ backgroundColor: PALETTE[4] }}>
                        <Flag size={14} />
                      </div>
                      <div>
                        <CardTitle className='text-base'>Platform Events</CardTitle>
                        <CardDescription className='text-xs'>Recently created jobs, events, and resources on the platform.</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className='pt-3'>
                    {recentEventsActivityQuery.isLoading || recentResourcesQuery.isLoading ? (
                      <div className='flex items-center justify-center py-8 text-sm text-muted-foreground'>Loading…</div>
                    ) : platformFeedItems.length === 0 ? (
                      <div className='flex items-center justify-center py-8 text-sm text-muted-foreground'>No platform events found.</div>
                    ) : (
                      <div className='space-y-2'>
                        {platformFeedItems.map((item) => {
                          const subtypeConfig = {
                            'event-created': { Icon: CalendarCheck2, color: PALETTE[4] },
                            'resource-uploaded': { Icon: BookOpen, color: PALETTE[3] },
                            'job-posted': { Icon: BriefcaseBusiness, color: PALETTE[1] },
                          } as const
                          const { Icon, color } = subtypeConfig[item.subtype as keyof typeof subtypeConfig] ?? { Icon: FileText, color: PALETTE[2] }
                          return (
                            <div key={item.id} className='flex items-start gap-3 rounded-xl border border-border/70 bg-background/70 px-3 py-2.5 shadow-sm'>
                              <div className='mt-0.5 shrink-0 rounded-md p-1.5 text-white shadow-sm' style={{ backgroundColor: color }}>
                                <Icon size={12} />
                              </div>
                              <div className='min-w-0 flex-1'>
                                <p className='text-sm'>{item.message}</p>
                                <p className='mt-0.5 text-xs text-muted-foreground'>{formatRelativeTime(item.timestamp)}</p>
                              </div>
                              {item.href && (
                                <Link to={item.href} className='mt-0.5 shrink-0 text-muted-foreground transition-colors hover:text-foreground'>
                                  <ChevronRight size={14} />
                                </Link>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          <ConfirmDialog
            open={Boolean(deleteGroupTarget)}
            onOpenChange={(open) => {
              if (!open) setDeleteGroupTarget(null)
            }}
            title='Delete community group?'
            desc={
              <div className='space-y-2 text-sm'>
                <p>
                  This will permanently delete{' '}
                  <span className='font-medium'>{deleteGroupTarget?.name || 'this group'}</span>.
                </p>
                <p className='text-xs text-muted-foreground'>
                  Confirm unlocks in {deleteGroupCountdown}s.
                </p>
              </div>
            }
            destructive
            disabled={deleteGroupCountdown > 0}
            isLoading={deleteGroupMutation.isPending}
            confirmText={deleteGroupCountdown > 0 ? `Delete (${deleteGroupCountdown}s)` : 'Delete Group'}
            handleConfirm={confirmDeleteGroup}
          />

          <ConfirmDialog
            open={Boolean(removePostTarget)}
            onOpenChange={(open) => {
              if (!open) setRemovePostTarget(null)
            }}
            title='Remove reported post?'
            desc={
              <div className='space-y-2 text-sm'>
                <p>
                  This removes the reported post from report{' '}
                  <span className='font-medium'>{removePostTarget?.id || 'selected report'}</span>.
                </p>
                <p className='text-xs text-muted-foreground'>
                  Confirm unlocks in {removePostCountdown}s.
                </p>
              </div>
            }
            destructive
            disabled={removePostCountdown > 0}
            isLoading={removeReportedPostMutation.isPending}
            confirmText={removePostCountdown > 0 ? `Remove (${removePostCountdown}s)` : 'Remove Post'}
            handleConfirm={confirmRemoveReportedPost}
          />

          <Dialog
            open={groupDialogOpen}
            onOpenChange={(open) => {
              setGroupDialogOpen(open)
              if (!open) {
                setGroupDialogMode('create')
                setGroupForm({ name: '', description: '', profile_image_id: '', profile_url: '', is_active: true })
                setGroupImagePreview('')
              }
            }}
          >
            <DialogContent className='sm:max-w-[560px]'>
              <DialogHeader>
                <DialogTitle>{groupDialogMode === 'create' ? 'Create Community Group' : 'Edit Community Group'}</DialogTitle>
                <DialogDescription>
                  Manage group profile and activation from the dashboard.
                </DialogDescription>
              </DialogHeader>

              <div className='space-y-3'>
                <div>
                  <p className='text-xs font-medium mb-1'>Name</p>
                  <Input
                    value={groupForm.name}
                    onChange={(event) => setGroupForm((prev) => ({ ...prev, name: event.target.value }))}
                    placeholder='Visual Arts'
                  />
                </div>
                <div>
                  <p className='text-xs font-medium mb-1'>Description</p>
                  <Textarea
                    value={groupForm.description}
                    onChange={(event) => setGroupForm((prev) => ({ ...prev, description: event.target.value }))}
                    placeholder='A community for visual artists to share and collaborate'
                  />
                </div>
                <div>
                  <p className='text-xs font-medium mb-1'>Profile Image</p>
                  {groupImagePreview ? (
                    <div className='relative mt-2 overflow-hidden rounded-xl border border-border/60 bg-background'>
                      <img
                        src={groupImagePreview}
                        alt='Community group profile'
                        className='h-40 w-full object-cover'
                      />
                      <div className='absolute right-2 top-2 flex gap-1'>
                        <Button
                          type='button'
                          size='sm'
                          variant='secondary'
                          className='h-7 px-2 text-[10px]'
                          onClick={() => groupImageInputRef.current?.click()}
                          disabled={isUploadingGroupImage}
                        >
                          {isUploadingGroupImage ? (
                            <>
                              <Loader2 size={11} className='mr-1 animate-spin' />
                              Uploading
                            </>
                          ) : (
                            <>
                              <ImagePlus size={11} className='mr-1' />
                              Replace
                            </>
                          )}
                        </Button>
                        <Button
                          type='button'
                          size='icon'
                          variant='secondary'
                          className='h-7 w-7'
                          onClick={clearGroupImage}
                          disabled={isUploadingGroupImage}
                        >
                          <X size={12} />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type='button'
                      className='mt-2 flex h-32 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border/60 bg-background transition hover:border-primary/40 hover:bg-muted/30'
                      onClick={() => groupImageInputRef.current?.click()}
                      disabled={isUploadingGroupImage}
                    >
                      {isUploadingGroupImage ? (
                        <>
                          <Loader2 className='h-5 w-5 animate-spin text-muted-foreground' />
                          <span className='text-xs text-muted-foreground'>Uploading image...</span>
                        </>
                      ) : (
                        <>
                          <ImagePlus className='h-5 w-5 text-muted-foreground' />
                          <span className='text-xs text-muted-foreground'>Choose image from device</span>
                        </>
                      )}
                    </button>
                  )}
                  <input
                    ref={groupImageInputRef}
                    type='file'
                    accept='image/*'
                    className='hidden'
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (file) void uploadCommunityGroupImage(file)
                    }}
                  />
                </div>

                {groupDialogMode === 'edit' && (
                  <div className='space-y-2'>
                    <p className='text-xs font-medium'>Group Visibility Status</p>
                    <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                      <button
                        type='button'
                        onClick={() => setGroupForm((prev) => ({ ...prev, is_active: true }))}
                        className={`rounded-lg border p-3 text-left transition ${groupForm.is_active
                          ? 'border-transparent text-white shadow-sm'
                          : 'border-border/60 bg-background text-foreground hover:bg-muted/30'
                          }`}
                        style={groupForm.is_active ? { backgroundColor: PALETTE[3] } : undefined}
                      >
                        <div className='flex items-center gap-2 text-sm font-medium'>
                          <Eye size={14} />
                          Active
                        </div>
                        <p className={`mt-1 text-xs ${groupForm.is_active ? 'text-white/90' : 'text-muted-foreground'}`}>
                          Group is visible and members can find it.
                        </p>
                      </button>
                      <button
                        type='button'
                        onClick={() => setGroupForm((prev) => ({ ...prev, is_active: false }))}
                        className={`rounded-lg border p-3 text-left transition ${!groupForm.is_active
                          ? 'border-transparent text-white shadow-sm'
                          : 'border-border/60 bg-background text-foreground hover:bg-muted/30'
                          }`}
                        style={!groupForm.is_active ? { backgroundColor: PALETTE[0] } : undefined}
                      >
                        <div className='flex items-center gap-2 text-sm font-medium'>
                          <EyeOff size={14} />
                          Inactive
                        </div>
                        <p className={`mt-1 text-xs ${!groupForm.is_active ? 'text-white/90' : 'text-muted-foreground'}`}>
                          Hides group only. It does not delete it.
                        </p>
                      </button>
                    </div>
                    <p className='text-[11px] text-muted-foreground'>
                      To permanently remove a group, use the delete action in the Groups list.
                    </p>
                  </div>
                )}

                <div className='flex justify-end gap-2 pt-2'>
                  <Button
                    variant='outline'
                    onClick={() => {
                      setGroupDialogOpen(false)
                      setGroupDialogMode('create')
                      setGroupForm({ name: '', description: '', profile_image_id: '', profile_url: '', is_active: true })
                      setGroupImagePreview('')
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={submitGroupForm}
                    disabled={createGroupMutation.isPending || updateGroupMutation.isPending || selectedGroupDetailsQuery.isLoading}
                    style={{ backgroundColor: groupDialogMode === 'create' ? PALETTE[4] : PALETTE[5], color: 'white' }}
                  >
                    {createGroupMutation.isPending || updateGroupMutation.isPending ? 'Saving...' : groupDialogMode === 'create' ? 'Create Group' : 'Save Changes'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog
            open={Boolean(selectedAccountUsername)}
            onOpenChange={(open) => {
              if (!open) setSelectedAccountUsername(null)
            }}
          >
            <DialogContent className='sm:max-w-[560px]'>
              <DialogHeader>
                <DialogTitle>Recent Account Details</DialogTitle>
              </DialogHeader>
              {selectedAccountQuery.isLoading ? (
                <p className='text-sm text-muted-foreground'>Loading account details...</p>
              ) : selectedAccountQuery.isError ? (
                <p className='text-sm text-destructive'>Could not load account details.</p>
              ) : (
                <div className='space-y-2 text-sm'>
                  <p><span className='font-medium'>Name:</span> {selectedAccountQuery.data?.data?.official_name || selectedAccountQuery.data?.data?.username || 'N/A'}</p>
                  <p><span className='font-medium'>Username:</span> {selectedAccountQuery.data?.data?.username || 'N/A'}</p>
                  <p><span className='font-medium'>Email:</span> {selectedAccountQuery.data?.data?.email || 'N/A'}</p>
                  <p><span className='font-medium'>Role:</span> {formatEnumLabel(selectedAccountQuery.data?.data?.user_type)}</p>
                  <p><span className='font-medium'>Status:</span> {formatEnumLabel(selectedAccountQuery.data?.data?.profile_status)}</p>
                </div>
              )}
              <div className='flex justify-end'>
                <Button
                  size='sm'
                  onClick={() => {
                    setSelectedAccountUsername(null)
                    void navigate({ to: '/users' })
                  }}
                >
                  Go to Users
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog
            open={Boolean(selectedOpportunityId)}
            onOpenChange={(open) => {
              if (!open) setSelectedOpportunityId(null)
            }}
          >
            <DialogContent className='sm:max-w-[560px]'>
              <DialogHeader>
                <DialogTitle>Recent Job Details</DialogTitle>
              </DialogHeader>
              {selectedOpportunityQuery.isLoading ? (
                <p className='text-sm text-muted-foreground'>Loading job details...</p>
              ) : selectedOpportunityQuery.isError ? (
                <p className='text-sm text-destructive'>Could not load job details.</p>
              ) : (
                <div className='space-y-2 text-sm'>
                  <p><span className='font-medium'>Title:</span> {selectedOpportunityQuery.data?.data?.title || 'N/A'}</p>
                  <p><span className='font-medium'>Company:</span> {String(selectedOpportunityQuery.data?.data?.hiring_company_name || selectedOpportunityQuery.data?.data?.hiring_company_website || 'N/A')}</p>
                  <p><span className='font-medium'>Status:</span> {formatEnumLabel(String(selectedOpportunityQuery.data?.data?.status || 'UNKNOWN'))}</p>
                  <p><span className='font-medium'>Type:</span> {formatEnumLabel(String(selectedOpportunityQuery.data?.data?.opportunity_type || 'N/A'))}</p>
                  <p><span className='font-medium'>Location:</span> {formatEnumLabel(String(selectedOpportunityQuery.data?.data?.work_location || 'N/A'))}</p>
                </div>
              )}
              <div className='flex justify-end'>
                <Button
                  size='sm'
                  onClick={() => {
                    setSelectedOpportunityId(null)
                    void navigate({ to: '/jobs-marketplace' })
                  }}
                >
                  Go to Jobs Marketplace
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </Main>
    </>
  )
}