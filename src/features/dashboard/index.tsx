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
import type { PaginatedResBodyDTO } from '@/api/types/response'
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
  TrendingUp,
  TrendingDown,
  Activity,
  Zap,
  BarChart3,
} from 'lucide-react'

// ─── Google Fonts injection ───────────────────────────────────────────────────
const fontLink = document.createElement('link')
fontLink.rel = 'stylesheet'
fontLink.href =
  'https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,300;1,9..40,400&display=swap'
if (!document.head.querySelector('[data-dash-fonts]')) {
  fontLink.dataset.dashFonts = '1'
  document.head.appendChild(fontLink)
}

// ─── Global animation styles ──────────────────────────────────────────────────
const styleTag = document.createElement('style')
styleTag.dataset.dashStyles = '1'
styleTag.textContent = `
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(20px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeIn {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  @keyframes slideRight {
    from { opacity: 0; transform: translateX(-16px); }
    to   { opacity: 1; transform: translateX(0); }
  }
  @keyframes scaleIn {
    from { opacity: 0; transform: scale(0.92); }
    to   { opacity: 1; transform: scale(1); }
  }
  @keyframes pulseGlow {
    0%, 100% { box-shadow: 0 0 0 0 rgba(247,24,73,0); }
    50%       { box-shadow: 0 0 0 6px rgba(247,24,73,0.12); }
  }
  @keyframes countUp {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes shimmer {
    0%   { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes livePulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50%       { opacity: 0.5; transform: scale(0.85); }
  }
  .dash-animate-fadeUp   { animation: fadeUp 0.5s cubic-bezier(0.22,1,0.36,1) both; }
  .dash-animate-fadeIn   { animation: fadeIn 0.4s ease both; }
  .dash-animate-slideRight { animation: slideRight 0.45s cubic-bezier(0.22,1,0.36,1) both; }
  .dash-animate-scaleIn  { animation: scaleIn 0.4s cubic-bezier(0.22,1,0.36,1) both; }
  .dash-animate-countUp  { animation: countUp 0.5s cubic-bezier(0.22,1,0.36,1) both; }
  .dash-live-dot         { animation: livePulse 2s ease-in-out infinite; }

  .dash-metric-card {
    font-family: 'DM Sans', sans-serif;
    position: relative;
    overflow: hidden;
    transition: transform 0.2s cubic-bezier(0.22,1,0.36,1), box-shadow 0.2s ease;
  }
  .dash-metric-card::before {
    content: '';
    position: absolute;
    inset: 0;
    opacity: 0;
    transition: opacity 0.3s ease;
    background: radial-gradient(circle at 60% 40%, rgba(255,255,255,0.06) 0%, transparent 70%);
    pointer-events: none;
  }
  .dash-metric-card:hover { transform: translateY(-3px); }
  .dash-metric-card:hover::before { opacity: 1; }

  .dash-icon-pill {
    transition: transform 0.3s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.3s ease;
  }
  .dash-metric-card:hover .dash-icon-pill {
    transform: scale(1.12) rotate(-4deg);
  }

  .dash-section-tab {
    font-family: 'DM Sans', sans-serif;
    font-weight: 500;
    transition: all 0.2s cubic-bezier(0.22,1,0.36,1);
    position: relative;
  }
  .dash-section-tab.active::after {
    content: '';
    position: absolute;
    bottom: -2px; left: 50%; transform: translateX(-50%);
    width: 60%; height: 2px;
    background: currentColor;
    border-radius: 2px;
  }
.top-nav-link {
    font-family: 'DM Sans', sans-serif;
    font-size: 13px;
    font-weight: 500;
    letter-spacing: 0.01em;
    color: #9ca3af;
    padding: 6px 14px;
    border-radius: 8px;
    transition: color 0.15s ease, background 0.15s ease;
  }
  .top-nav-link:hover {
    color: #ffffff;
    background: rgba(255,255,255,0.06);
  }
  .top-nav-link.active {
    color: #ffffff;
    background: rgba(255,255,255,0.1);
  }
  .dash-shimmer {
    background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
    background-size: 200% 100%;
    animation: shimmer 1.5s infinite;
    border-radius: 6px;
  }
  .dark .dash-shimmer {
    background: linear-gradient(90deg, #1e1e1e 25%, #2a2a2a 50%, #1e1e1e 75%);
    background-size: 200% 100%;
  }

  .dash-card-glow {
    transition: box-shadow 0.3s ease, border-color 0.3s ease;
  }
  .dash-card-glow:hover {
    box-shadow: 0 8px 32px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04);
  }

  .dash-row-item {
    transition: background 0.15s ease, transform 0.15s ease;
  }
  .dash-row-item:hover {
    background: rgba(0,0,0,0.025);
  }
  .dark .dash-row-item:hover {
    background: rgba(255,255,255,0.03);
  }

  .dm-sans { font-family: 'DM Sans', sans-serif; }
`
if (!document.head.querySelector('[data-dash-styles]')) {
  document.head.appendChild(styleTag)
}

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
  if (hasMin && hasMax) return `${currency} ${formatter.format(budgetMin)} – ${formatter.format(budgetMax)}`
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
  if (period === 'today') return { time_range: 'TODAY' as StatsTimeRange, start_date: end, end_date: end }
  if (period === '7d') {
    const startDate = new Date(now); startDate.setDate(startDate.getDate() - 6)
    return { time_range: 'LAST_7_DAYS' as StatsTimeRange, start_date: toDateOnly(startDate), end_date: end }
  }
  if (period === '30d') {
    const startDate = new Date(now); startDate.setDate(startDate.getDate() - 29)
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
    const yesterday = new Date(now); yesterday.setDate(yesterday.getDate() - 1)
    const yStr = toDateOnly(yesterday)
    return { time_range: 'CUSTOM', start_date: yStr, end_date: yStr }
  }
  if (period === '7d') {
    const prevEnd = new Date(now); prevEnd.setDate(prevEnd.getDate() - 7)
    const prevStart = new Date(now); prevStart.setDate(prevStart.getDate() - 13)
    return { time_range: 'CUSTOM', start_date: toDateOnly(prevStart), end_date: toDateOnly(prevEnd) }
  }
  if (period === '30d') {
    const prevEnd = new Date(now); prevEnd.setDate(prevEnd.getDate() - 30)
    const prevStart = new Date(now); prevStart.setDate(prevStart.getDate() - 59)
    return { time_range: 'CUSTOM', start_date: toDateOnly(prevStart), end_date: toDateOnly(prevEnd) }
  }
  if (period === 'custom' && customStartDate && customEndDate) {
    const start = customStartDate <= customEndDate ? customStartDate : customEndDate
    const end = customStartDate <= customEndDate ? customEndDate : customStartDate
    const diffInDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
    const prevEnd = new Date(start); prevEnd.setDate(prevEnd.getDate() - 1)
    const prevStart = new Date(prevEnd); prevStart.setDate(prevStart.getDate() - (diffInDays - 1))
    return { time_range: 'CUSTOM', start_date: toDateOnly(prevStart), end_date: toDateOnly(prevEnd) }
  }
  return null
}

const buildMetrics = (stats?: DashboardStatsDTO, prevStats?: DashboardStatsDTO): MetricCard[] => {
  const d = (curr: number, prev?: number): { delta?: string; trend: Trend } => {
    if (prev === undefined) return { trend: 'up' }
    if (prev === 0 && curr === 0) return { trend: 'up' }
    if (prev === 0) return { delta: `+${new Intl.NumberFormat().format(curr)}`, trend: 'up' }
    const pct = Math.round(((curr - prev) / prev) * 100)
    return { delta: pct >= 0 ? `+${pct}%` : `${pct}%`, trend: pct >= 0 ? 'up' : 'down' }
  }

  if (!stats) {
    return [
      { title: 'New Signups — Creatives', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[0], icon: UserPlus2, drillDownTo: '/users', group: 'User Growth' as const },
      { title: 'New Signups — Supporters', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[1], icon: UserPlus2, drillDownTo: '/users', group: 'User Growth' as const },
      { title: 'New Signups — Clients', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[2], icon: UserPlus2, drillDownTo: '/users', group: 'User Growth' as const },
      { title: 'New Signups — Hubs', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[3], icon: UserPlus2, drillDownTo: '/users', group: 'User Growth' as const },
      { title: 'Active Users', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[4], icon: Users, drillDownTo: '/users', group: 'User Growth' as const },
      { title: 'Profiles Completed', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[5], icon: CheckCheck, drillDownTo: '/users', group: 'User Growth' as const },
      { title: 'New Jobs Posted', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[0], icon: BriefcaseBusiness, drillDownTo: '/jobs-marketplace', group: 'Marketplace Activity' as const },
      { title: 'Applications Submitted', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[1], icon: FileText, drillDownTo: '/jobs-marketplace', group: 'Marketplace Activity' as const },
      { title: 'Jobs Pending Approval', value: 0, trend: 'down', goodTrend: 'down', accent: PALETTE[5], icon: Clock3, drillDownTo: '/jobs-marketplace', group: 'Marketplace Activity' as const },
      { title: 'New Portfolio Items', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[2], icon: BookOpen, drillDownTo: '/users', group: 'Content' as const },
      { title: 'Knowledge Hub Content', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[3], icon: BookOpen, drillDownTo: '/content/resources', group: 'Content' as const },
      { title: 'Verified Accounts', value: 0, trend: 'up', goodTrend: 'up', accent: PALETTE[4], icon: ShieldCheck, drillDownTo: '/verification-center', group: 'Content' as const },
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
  const prevSupporters = prevStats ? prevStats.user_growth.new_supporters + prevStats.user_growth.new_supporter_companies : undefined

  return [
    { title: 'New Signups — Creatives', value: creatives, ...d(creatives, prevStats?.user_growth.new_creatives), goodTrend: 'up', accent: PALETTE[0], icon: UserPlus2, drillDownTo: '/users', group: 'User Growth' as const },
    { title: 'New Signups — Supporters', value: supporters, ...d(supporters, prevSupporters), goodTrend: 'up', accent: PALETTE[1], icon: UserPlus2, drillDownTo: '/users', group: 'User Growth' as const },
    { title: 'New Signups — Clients', value: clients, ...d(clients, prevStats?.user_growth.new_clients), goodTrend: 'up', accent: PALETTE[2], icon: UserPlus2, drillDownTo: '/users', group: 'User Growth' as const },
    { title: 'New Signups — Hubs', value: hubs, ...d(hubs, prevStats?.user_growth.new_hubs), goodTrend: 'up', accent: PALETTE[3], icon: UserPlus2, drillDownTo: '/users', group: 'User Growth' as const },
    { title: 'Active Users', value: activeUsers, ...d(activeUsers, prevStats?.user_growth.active_users), goodTrend: 'up', accent: PALETTE[4], icon: Users, drillDownTo: '/users', group: 'User Growth' as const },
    { title: 'Profiles Completed', value: profilesCompleted, ...d(profilesCompleted, prevStats?.content.profiles_completed), goodTrend: 'up', accent: PALETTE[5], icon: CheckCheck, drillDownTo: '/users', group: 'User Growth' as const },
    { title: 'New Jobs Posted', value: newJobs, ...d(newJobs, prevStats?.marketplace_activity.new_jobs_posted), goodTrend: 'up', accent: PALETTE[0], icon: BriefcaseBusiness, drillDownTo: '/jobs-marketplace', group: 'Marketplace Activity' as const },
    { title: 'Applications Submitted', value: applications, ...d(applications, prevStats?.marketplace_activity.applications_submitted), goodTrend: 'up', accent: PALETTE[1], icon: FileText, drillDownTo: '/jobs-marketplace', group: 'Marketplace Activity' as const },
    { title: 'Jobs Pending Approval', value: pendingApproval, ...d(pendingApproval, prevStats?.marketplace_activity.jobs_pending_approval), goodTrend: 'down', accent: PALETTE[5], icon: Clock3, drillDownTo: '/jobs-marketplace', group: 'Marketplace Activity' as const },
    { title: 'New Portfolio Items', value: portfolioItems, ...d(portfolioItems, prevStats?.content.new_portfolio_items), goodTrend: 'up', accent: PALETTE[2], icon: BookOpen, drillDownTo: '/users', group: 'Content' as const },
    { title: 'Knowledge Hub Content', value: knowledgeHub, ...d(knowledgeHub, prevStats?.content.knowledge_hub_content), goodTrend: 'up', accent: PALETTE[3], icon: BookOpen, drillDownTo: '/content/resources', group: 'Content' as const },
    { title: 'Verified Accounts', value: verifiedCreatives, ...d(verifiedCreatives, prevStats?.user_growth.verified_creatives), goodTrend: 'up', accent: PALETTE[4], icon: ShieldCheck, drillDownTo: '/verification-center', group: 'Content' as const },
  ]
}

const trimLeadingZeros = <T, K extends keyof T>(data: T[], keys: readonly K[]): T[] => {
  const firstNonZeroIndex = data.findIndex((point) => keys.some((key) => Number(point[key] ?? 0) > 0))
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

// ─── Animated counter ────────────────────────────────────────────────────────
function AnimatedNumber({ value }: { value: number | string }) {
  const [displayed, setDisplayed] = useState<number | string>(0)
  const [key, setKey] = useState(0)

  useEffect(() => {
    if (typeof value !== 'number') { setDisplayed(value); return }
    setKey((k) => k + 1)
    const start = 0
    const end = value
    const duration = 900
    const startTime = performance.now()
    const raf = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplayed(Math.round(start + (end - start) * eased))
      if (progress < 1) requestAnimationFrame(raf)
    }
    requestAnimationFrame(raf)
  }, [value])

  return (
    <span key={key} className='dash-animate-countUp tabular-nums'>
      {typeof displayed === 'number' ? new Intl.NumberFormat().format(displayed) : displayed}
    </span>
  )
}

// ─── Group label ─────────────────────────────────────────────────────────────
const GROUP_META: Record<string, { description: string; icon: React.ElementType; color: string }> = {
  'User Growth': {
    description: 'New registrations, active users, and profile completions',
    icon: TrendingUp,
    color: PALETTE[0],
  },
  'Marketplace Activity': {
    description: 'Jobs posted, applications submitted, and pending approvals',
    icon: Activity,
    color: PALETTE[1],
  },
  Content: {
    description: 'Portfolio items and Knowledge Hub resources created',
    icon: BookOpen,
    color: PALETTE[3],
  },
  Trust: {
    description: 'Verified creative accounts — click to review pending requests',
    icon: ShieldCheck,
    color: PALETTE[4],
  },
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
    name: '', description: '', profile_image_id: '', profile_url: '', is_active: true,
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

  const rangeParams = useMemo(() => getDateRangePayload(selectedPeriod, customStartDate, customEndDate), [selectedPeriod, customStartDate, customEndDate])
  const overviewRangeParams = useMemo(() => getOverviewRangePayload(selectedPeriod, customStartDate, customEndDate), [selectedPeriod, customStartDate, customEndDate])
  const grouping = useMemo(() => getGroupingForRange(selectedPeriod, customStartDate, customEndDate), [selectedPeriod, customStartDate, customEndDate])
  const isCustomRangeValid = selectedPeriod !== 'custom' || (!!customStartDate && !!customEndDate)
  const prevRangeParams = useMemo(() => getPreviousPeriodRangeParams(selectedPeriod, customStartDate, customEndDate), [selectedPeriod, customStartDate, customEndDate])

  const topNav = useMemo(() => [
    { title: 'All', href: `/?period=all&section=${selectedSection}`, isActive: selectedPeriod === 'all' || !selectedPeriod, disabled: false },
    { title: 'Today', href: `/?period=today&section=${selectedSection}`, isActive: selectedPeriod === 'today', disabled: false },
    { title: '7 days', href: `/?period=7d&section=${selectedSection}`, isActive: selectedPeriod === '7d', disabled: false },
    { title: '30 days', href: `/?period=30d&section=${selectedSection}`, isActive: selectedPeriod === '30d', disabled: false },
    { title: 'Custom', href: `/?period=custom&section=${selectedSection}`, isActive: selectedPeriod === 'custom', disabled: false },
  ], [selectedPeriod, selectedSection])

  const sectionNav = useMemo(() => [
    { title: 'Overview', href: `/?period=${selectedPeriod}&section=overview`, isActive: selectedSection === 'overview' },
    { title: 'Action Center', href: `/?period=${selectedPeriod}&section=action-center`, isActive: selectedSection === 'action-center' },
    { title: 'Activity Feed', href: `/?period=${selectedPeriod}&section=activity-feed`, isActive: selectedSection === 'activity-feed' },
  ], [selectedPeriod, selectedSection])

  // ── Queries ────────────────────────────────────────────────────────────────
  const dashboardStatsQuery = useQuery({ queryKey: ['dashboard', 'stats', rangeParams.time_range, rangeParams.start_date, rangeParams.end_date], queryFn: () => getDashboardStats(rangeParams), enabled: isCustomRangeValid })
  const prevDashboardStatsQuery = useQuery({ queryKey: ['dashboard', 'stats', 'prev', prevRangeParams?.time_range, prevRangeParams?.start_date, prevRangeParams?.end_date], queryFn: () => getDashboardStats(prevRangeParams!), enabled: prevRangeParams !== null && isCustomRangeValid })
  const accountCreationQuery = useQuery({ queryKey: ['dashboard', 'account-creation-overview', grouping, overviewRangeParams.time_range, overviewRangeParams.start_date, overviewRangeParams.end_date], queryFn: () => getAccountCreationOverview({ ...overviewRangeParams, grouping }), enabled: isCustomRangeValid })
  const jobsApplicationsQuery = useQuery({ queryKey: ['dashboard', 'jobs-applications-overview', grouping, overviewRangeParams.time_range, overviewRangeParams.start_date, overviewRangeParams.end_date], queryFn: () => getJobsApplicationsOverview({ ...overviewRangeParams, grouping }), enabled: isCustomRangeValid })
  const recentAccountsQuery = useQuery({ queryKey: ['dashboard', 'recent-accounts'], queryFn: () => getPaginatedProfiles(1, 10) })
  const recentOpportunitiesQuery = useQuery({ queryKey: ['dashboard', 'recent-opportunities'], queryFn: () => getPaginatedOpportunities({ page: 1, limit: 10 }) })
  const pendingVerificationsQuery = useQuery({ queryKey: ['dashboard', 'pending-verifications'], queryFn: getPendingVerificationRequests })
  const pendingEventsQuery = useQuery({ queryKey: ['dashboard', 'pending-events'], queryFn: () => getEvents({ status: 'SUBMITTED', page: 1, limit: 1 }) })
  const approvedVerificationsQuery = useQuery({ queryKey: ['dashboard', 'feed-verifications-approved'], queryFn: () => getPaginatedVerificationRequests({ status: 'APPROVED', page: 1, limit: 8 }) })
  const rejectedVerificationsQuery = useQuery({ queryKey: ['dashboard', 'feed-verifications-rejected'], queryFn: () => getPaginatedVerificationRequests({ status: 'REJECTED', page: 1, limit: 8 }) })
  const recentEventsActivityQuery = useQuery({ queryKey: ['dashboard', 'feed-events'], queryFn: () => getEvents({ page: 1, limit: 8 }) })
  const recentResourcesQuery = useQuery({ queryKey: ['dashboard', 'feed-resources'], queryFn: () => getPaginatedResources(1, 8) })
  const selectedAccountQuery = useQuery({ queryKey: ['dashboard', 'account-detail', selectedAccountUsername], queryFn: () => getPublicProfileByUsername(selectedAccountUsername!), enabled: Boolean(selectedAccountUsername) })
  const selectedOpportunityQuery = useQuery({ queryKey: ['dashboard', 'opportunity-detail', selectedOpportunityId], queryFn: () => getOpportunityById(selectedOpportunityId!), enabled: Boolean(selectedOpportunityId) })
  const communityGroupsQuery = useQuery<PaginatedResBodyDTO<CommunityGroupDTO>>({ queryKey: ['dashboard', 'community-groups'], queryFn: () => getCommunityGroups() })
  const communityReportsQuery = useQuery({ queryKey: ['dashboard', 'community-reports', reportsStatusFilter], queryFn: () => getCommunityReports({ page: 1, limit: 10, status: reportsStatusFilter === 'ALL' ? undefined : reportsStatusFilter }) })
  const selectedGroupDetailsQuery = useQuery({ queryKey: ['dashboard', 'community-group-detail', groupForm.id], queryFn: () => getCommunityGroupById(groupForm.id!), enabled: groupDialogOpen && groupDialogMode === 'edit' && Boolean(groupForm.id) })

  const invalidateCommunityDashboardQueries = () => {
    queryClient.invalidateQueries({
      predicate: (query) =>
        query.queryKey.some((part) => String(part).toLowerCase().includes('community')) ||
        (query.queryKey[0] === 'dashboard' && query.queryKey.some((part) => String(part).toLowerCase().includes('stats'))),
    })
  }

  const createGroupMutation = useMutation({
    mutationFn: createCommunityGroup,
    onSuccess: () => {
      toast.success('Community group created')
      setGroupDialogOpen(false); setGroupDialogMode('create')
      setGroupForm({ name: '', description: '', profile_image_id: '', profile_url: '', is_active: true })
      setGroupImagePreview(''); invalidateCommunityDashboardQueries()
    },
  })
  const updateGroupMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CommunityGroupFormState> }) =>
      updateCommunityGroup(id, { name: payload.name, description: payload.description, profile_image_id: payload.profile_image_id || undefined, profile_url: payload.profile_url || undefined, is_active: payload.is_active }),
    onSuccess: () => {
      toast.success('Community group updated')
      setGroupDialogOpen(false); setGroupDialogMode('create')
      setGroupForm({ name: '', description: '', profile_image_id: '', profile_url: '', is_active: true })
      setGroupImagePreview(''); invalidateCommunityDashboardQueries()
    },
  })
  const deleteGroupMutation = useMutation({ mutationFn: deleteCommunityGroup, onSuccess: () => { toast.success('Community group deleted'); invalidateCommunityDashboardQueries() } })
  const updateReportStatusMutation = useMutation({ mutationFn: ({ reportId, status }: { reportId: string; status: CommunityReportStatus }) => updateCommunityReportStatus(reportId, status), onSuccess: () => { toast.success('Report status updated'); invalidateCommunityDashboardQueries() } })
  const removeReportedPostMutation = useMutation({ mutationFn: removeCommunityReportedPost, onSuccess: () => { toast.success('Reported post removed'); invalidateCommunityDashboardQueries() } })

  useEffect(() => {
    const message =
      (dashboardStatsQuery.error as any)?.response?.data?.message ||
      (accountCreationQuery.error as any)?.response?.data?.message ||
      (jobsApplicationsQuery.error as any)?.response?.data?.message ||
      (communityGroupsQuery.error as any)?.response?.data?.message ||
      (communityReportsQuery.error as any)?.response?.data?.message ||
      (createGroupMutation.error as any)?.response?.data?.message ||
      (updateGroupMutation.error as any)?.response?.data?.message ||
      (deleteGroupMutation.error as any)?.response?.data?.message ||
      (updateReportStatusMutation.error as any)?.response?.data?.message ||
      (removeReportedPostMutation.error as any)?.response?.data?.message
    if (message) toast.error(message)
  }, [dashboardStatsQuery.error, accountCreationQuery.error, jobsApplicationsQuery.error, communityGroupsQuery.error, communityReportsQuery.error, createGroupMutation.error, updateGroupMutation.error, deleteGroupMutation.error, updateReportStatusMutation.error, removeReportedPostMutation.error])

  useEffect(() => {
    if (!selectedGroupDetailsQuery.data?.data || groupDialogMode !== 'edit') return
    const group = selectedGroupDetailsQuery.data.data
    setGroupForm({ id: group.id, name: group.name || '', description: group.description || '', profile_image_id: group.profile_image_id || '', profile_url: group.profile_url || '', is_active: group.is_active ?? true })
    setGroupImagePreview(getCommunityGroupImageSrc(group.profile_image_id || '', group.profile_url || ''))
  }, [selectedGroupDetailsQuery.data, groupDialogMode])

  useEffect(() => {
    if (!deleteGroupTarget) { setDeleteGroupCountdown(0); return }
    setDeleteGroupCountdown(DESTRUCTIVE_CONFIRM_SECONDS)
    const timer = setInterval(() => setDeleteGroupCountdown((prev) => (prev <= 1 ? 0 : prev - 1)), 1000)
    return () => clearInterval(timer)
  }, [deleteGroupTarget])

  useEffect(() => {
    if (!removePostTarget) { setRemovePostCountdown(0); return }
    setRemovePostCountdown(DESTRUCTIVE_CONFIRM_SECONDS)
    const timer = setInterval(() => setRemovePostCountdown((prev) => (prev <= 1 ? 0 : prev - 1)), 1000)
    return () => clearInterval(timer)
  }, [removePostTarget])

  const metrics = useMemo(() => buildMetrics(dashboardStatsQuery.data?.data, prevDashboardStatsQuery.data?.data), [dashboardStatsQuery.data?.data, prevDashboardStatsQuery.data?.data])

  const adminFeedItems = useMemo<FeedItem[]>(() => {
    const approved = (approvedVerificationsQuery.data?.data ?? []).map((v) => ({ id: `vr-approved-${v.id}`, subtype: 'verification-approved' as const, message: `Verification approved${v.creative_profile?.official_name || v.creative_profile?.username ? ` for ${v.creative_profile?.official_name || v.creative_profile?.username}` : ''}`, timestamp: v.reviewed_at || v.updated_at || v.created_at || '', href: '/verification-center' as const }))
    const rejected = (rejectedVerificationsQuery.data?.data ?? []).map((v) => ({ id: `vr-rejected-${v.id}`, subtype: 'verification-rejected' as const, message: `Verification rejected${v.creative_profile?.official_name || v.creative_profile?.username ? ` for ${v.creative_profile?.official_name || v.creative_profile?.username}` : ''}`, timestamp: v.reviewed_at || v.updated_at || v.created_at || '', href: '/verification-center' as const }))
    return [...approved, ...rejected].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 10)
  }, [approvedVerificationsQuery.data, rejectedVerificationsQuery.data])

  const platformFeedItems = useMemo<FeedItem[]>(() => {
    const events = (recentEventsActivityQuery.data?.data ?? []).map((e) => ({ id: `ev-${e.id}`, subtype: 'event-created' as const, message: `Event created: ${e.title}`, timestamp: e.createdAt || '', href: '/events' as const }))
    const resources = (recentResourcesQuery.data?.data ?? []).map((r) => ({ id: `res-${r.id}`, subtype: 'resource-uploaded' as const, message: `Resource uploaded: ${r.title}`, timestamp: r.createdAt || '', href: '/content/resources' as const }))
    const jobs = (recentOpportunitiesQuery.data?.data ?? []).map((j) => ({ id: `job-${j.id}`, subtype: 'job-posted' as const, message: `Job posted: ${j.title || 'Untitled'}${j.company_name || j.hiring_company_name ? ` (${String(j.company_name || j.hiring_company_name)})` : ''}`, timestamp: String(j.created_at || ''), href: '/jobs-marketplace' as const }))
    return [...events, ...resources, ...jobs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 10)
  }, [recentEventsActivityQuery.data, recentResourcesQuery.data, recentOpportunitiesQuery.data])

  const accountCreationData = useMemo(() => trimLeadingZeros((accountCreationQuery.data?.data ?? []) as AccountCreationOverviewPointDTO[], ['creatives', 'hubs', 'supporters', 'clients'] as const), [accountCreationQuery.data?.data])
  const jobsApplicationsData = useMemo(() => trimLeadingZeros((jobsApplicationsQuery.data?.data ?? []) as JobsApplicationsOverviewPointDTO[], ['total_jobs', 'approved_jobs', 'pending_jobs', 'applications'] as const), [jobsApplicationsQuery.data?.data])

  const recentAccounts = useMemo<RecentAccountRow[]>(() => {
    const rows = (recentAccountsQuery.data?.data ?? []) as Array<ProfileDTO & { profile_image_url?: string | null; profile_image_file_id?: string | null; user_type?: string }>
    return rows.slice().sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 10).map((profile) => ({
      username: profile.username || '', name: profile.official_name || profile.username || 'Unknown user', email: profile.email || 'No email',
      role: formatEnumLabel(profile.user_type), userType: String(profile.user_type || ''), createdAt: formatShortDate(profile.created_at),
      status: formatEnumLabel(profile.profile_status), profileImage: getProfileImageUrl(profile),
    }))
  }, [recentAccountsQuery.data?.data])

  const recentJobs = useMemo<RecentOpportunityRow[]>(() => {
    const rows = (recentOpportunitiesQuery.data?.data ?? []) as OpportunityDTO[]
    return rows.slice().sort((a, b) => new Date(String(b.created_at || '')).getTime() - new Date(String(a.created_at || '')).getTime()).slice(0, 10).map((opportunity) => ({
      id: opportunity.id, title: opportunity.title || 'Untitled opportunity', company: String(opportunity.company_name || opportunity.hiring_company_name || 'Unknown company'),
      budget: getBudgetRangeLabel(opportunity), status: String(opportunity.status || 'UNKNOWN'), postedAt: formatShortDate(String(opportunity.created_at || '')),
    }))
  }, [recentOpportunitiesQuery.data?.data])

  const communityGroups = useMemo<CommunityGroupDTO[]>(() => {
    const groups = communityGroupsQuery.data?.data ?? []
    return groups.slice().sort((a: CommunityGroupDTO, b: CommunityGroupDTO) => Number(b.members_count || b.member_count || 0) - Number(a.members_count || a.member_count || 0))
  }, [communityGroupsQuery.data?.data])

  const communityReports = useMemo<CommunityReportDTO[]>(() => {
    const reports = communityReportsQuery.data?.data ?? []
    return reports.slice().sort((a, b) => new Date(String(b.created_at || '')).getTime() - new Date(String(a.created_at || '')).getTime())
  }, [communityReportsQuery.data?.data])

  const openCreateGroupDialog = () => { setGroupDialogMode('create'); setGroupForm({ name: '', description: '', profile_image_id: '', profile_url: '', is_active: true }); setGroupImagePreview(''); setGroupDialogOpen(true) }
  const openEditGroupDialog = (group: CommunityGroupDTO) => { setGroupDialogMode('edit'); setGroupForm({ id: group.id, name: group.name || '', description: group.description || '', profile_image_id: group.profile_image_id || '', profile_url: group.profile_url || '', is_active: group.is_active ?? true }); setGroupImagePreview(getCommunityGroupImageSrc(group.profile_image_id || '', group.profile_url || '')); setGroupDialogOpen(true) }
  const clearGroupImage = () => { setGroupImagePreview(''); setGroupForm((prev) => ({ ...prev, profile_image_id: '', profile_url: '' })); if (groupImageInputRef.current) groupImageInputRef.current.value = '' }

  const uploadCommunityGroupImage = async (file: File) => {
    setIsUploadingGroupImage(true)
    try {
      const uploaded = await uploadFile(file, EFileType.PROFILE_IMAGE, 'Community group profile image')
      const returnedUrl = uploaded.cdnUrl || uploaded.url || uploaded.thumbnailUrl || (uploaded.id ? `${filesBaseURL}/v1/files/stream/id/${uploaded.id}` : '')
      const streamedOrReturnedSrc = getCommunityGroupImageSrc(uploaded.id || '', returnedUrl)
      setGroupForm((prev) => ({ ...prev, profile_image_id: uploaded.id || prev.profile_image_id, profile_url: returnedUrl || prev.profile_url }))
      setGroupImagePreview(streamedOrReturnedSrc)
      toast.success('Group image uploaded successfully')
    } catch (error) {
      toast.error((error as any)?.response?.data?.message || 'Failed to upload image')
    } finally {
      setIsUploadingGroupImage(false)
      if (groupImageInputRef.current) groupImageInputRef.current.value = ''
    }
  }

  const submitGroupForm = () => {
    if (!groupForm.name.trim() || !groupForm.description.trim()) { toast.error('Group name and description are required'); return }
    if (groupDialogMode === 'create') { createGroupMutation.mutate({ name: groupForm.name.trim(), description: groupForm.description.trim(), profile_image_id: groupForm.profile_image_id.trim() || undefined, profile_url: groupForm.profile_url.trim() || undefined }); return }
    if (!groupForm.id) return
    updateGroupMutation.mutate({ id: groupForm.id, payload: { name: groupForm.name.trim(), description: groupForm.description.trim(), profile_image_id: groupForm.profile_image_id.trim() || undefined, profile_url: groupForm.profile_url.trim() || undefined, is_active: groupForm.is_active } })
  }

  const requestDeleteGroup = (group: CommunityGroupDTO) => setDeleteGroupTarget(group)
  const confirmDeleteGroup = () => { if (!deleteGroupTarget || deleteGroupCountdown > 0) return; deleteGroupMutation.mutate(deleteGroupTarget.id, { onSuccess: () => setDeleteGroupTarget(null) }) }
  const requestRemoveReportedPost = (report: CommunityReportDTO) => setRemovePostTarget(report)
  const confirmRemoveReportedPost = () => { if (!removePostTarget || removePostCountdown > 0) return; removeReportedPostMutation.mutate(removePostTarget.id, { onSuccess: () => setRemovePostTarget(null) }) }

  // ── Custom tooltip ─────────────────────────────────────────────────────────
  const ChartTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null
    return (
      <div className='dm-sans rounded-xl border border-neutral-700 bg-neutral-900/95 backdrop-blur-sm px-4 py-3 shadow-xl text-xs' style={{ minWidth: 140 }}>
        <p className='mb-2 font-semibold text-neutral-200'>{label}</p>
        {payload.map((entry: any) => (
          <div key={entry.name} className='flex items-center justify-between gap-4 mb-1'>
            <div className='flex items-center gap-1.5'>
              <span className='h-2 w-2 rounded-full flex-shrink-0' style={{ backgroundColor: entry.color || entry.fill }} />
              <span className='text-neutral-300'>{entry.name}</span>
            </div>
            <span className='font-bold text-white tabular-nums'>{new Intl.NumberFormat().format(entry.value)}</span>
          </div>
        ))}
      </div>
    )
  }

  return (
    <>
      <Header fixed className='border-b border-border/70 bg-background/95 text-foreground dark:border-neutral-700 dark:bg-neutral-900/95 dark:text-neutral-100'>
        <TopNav links={topNav} />
        <div className='ms-auto flex items-center space-x-4'>
          <Search className='sm:w-52 lg:w-72 xl:w-96' />
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main
        fluid
        fixed
        className='flex flex-1 flex-col overflow-y-auto bg-background py-8 dark:bg-sidebar'
        style={{ fontFamily: "'DM Sans', sans-serif" }}
      >
        <div className='mx-auto flex w-full max-w-[88rem] flex-col gap-10 px-0 sm:px-3'>
          {/* ── Page header ── */}
          <div className='dash-animate-fadeUp flex flex-wrap items-start justify-between gap-4' style={{ animationDelay: '0ms' }}>
            <div>
              <h1
                className='dm-sans text-4xl sm:text-5xl font-semibold tracking-tight text-foreground dark:text-white'
                style={{ lineHeight: 1.05, letterSpacing: '-0.02em' }}
              >
                Operations Dashboard
              </h1>
              <p className='mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground dm-sans font-light dark:text-neutral-400'>
                Action-focused overview for signups, marketplace, moderation, and trust.
                Use the period switcher above to filter all metrics and charts.
              </p>
            </div>
            {selectedPeriod === 'custom' && (
              <div className='dash-animate-fadeIn flex flex-col gap-2'>
                <div className='flex flex-wrap gap-2'>
                  <DatePicker selected={customStartDate} onSelect={setCustomStartDate} placeholder='Start date' />
                  <DatePicker selected={customEndDate} onSelect={setCustomEndDate} placeholder='End date' />
                </div>
                {!isCustomRangeValid && <p className='text-xs text-muted-foreground dark:text-neutral-500'>Select start and end dates to load custom stats.</p>}
              </div>
            )}
          </div>
          {/* ── Section nav ── */}
          <div
            className='dash-animate-fadeUp dm-sans'
            style={{ animationDelay: '60ms' }}
          >
            <div className='flex items-center gap-1 border-b border-border dark:border-neutral-800'>
              {sectionNav.map((item, i) => (
                <Link
                  key={item.title}
                  to={item.href}
                  className='dm-sans relative px-5 py-3 text-sm font-medium transition-colors duration-200'
                  style={{
                    color: item.isActive ? 'var(--foreground)' : 'var(--muted-foreground)',
                    animationDelay: `${i * 40}ms`,
                  }}
                >
                  {item.title}
                  {item.isActive && (
                    <span
                      className='absolute bottom-0 left-0 right-0 h-px'
                      style={{ backgroundColor: 'currentColor' }}
                    />
                  )}
                </Link>
              ))}
            </div>
          </div>

          {/* ══════════════════ OVERVIEW ══════════════════ */}
          {selectedSection === 'overview' && (
            <div className='space-y-10'>
              {(['User Growth', 'Marketplace Activity', 'Content'] as const).map((group, groupIdx) => {
                const groupMetrics = metrics.filter((m) => m.group === group)
                if (groupMetrics.length === 0) return null
                const meta = GROUP_META[group]
                const GroupIcon = meta.icon
                return (
                  <div key={group} className='space-y-4 dash-animate-fadeUp' style={{ animationDelay: `${groupIdx * 80}ms` }}>
                    {/* Group header */}
                    <div className='flex items-center gap-3'>
                      <div className='flex items-center gap-2.5 flex-shrink-0'>
                        <div className='rounded-lg p-1.5' style={{ backgroundColor: `${meta.color}18` }}>
                          <GroupIcon size={14} style={{ color: meta.color }} />
                        </div>
                        <div>
                          <h2 className='text-xs font-bold tracking-widest text-muted-foreground uppercase dark:text-neutral-400'>{group}</h2>
                        </div>
                      </div>
                      <div className='flex-1 border-t border-border dark:border-neutral-700' />
                    </div>

                    {/* Metric cards */}
                    <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
                      {groupMetrics.map((metric, idx) => {
                        const Icon = metric.icon
                        const deltaIsGood = metric.trend === metric.goodTrend
                        const trendColor = deltaIsGood ? '#22c55e' : PALETTE[0]
                        const TrendIcon = metric.trend === 'up' ? TrendingUp : TrendingDown
                        return (
                          <Link
                            key={metric.title}
                            to={metric.drillDownTo ?? '/'}
                            className='block'
                            style={{ animationDelay: `${groupIdx * 80 + idx * 40}ms` }}
                          >
                            <div
                              className='dash-metric-card group rounded-2xl border border-border bg-card shadow-sm dark:border-neutral-700 dark:bg-neutral-900/75'
                              style={{ borderTopWidth: 2, borderTopColor: metric.accent }}
                            >
                              <div className='flex items-start justify-between gap-4 p-5'>
                                <div className='flex-1 min-w-0'>
                                  <p className='mb-3 text-[11px] font-semibold tracking-widest text-muted-foreground uppercase dm-sans dark:text-neutral-400'>
                                    {metric.title}
                                  </p>
                                  <p
                                    className='text-4xl text-foreground dark:text-white dm-sans'
                                    style={{ lineHeight: 1 }}
                                  >
                                    <AnimatedNumber value={metric.value} />
                                  </p>
                                  {metric.delta && (
                                    <div className='mt-3 flex items-center gap-1.5'>
                                      <div
                                        className='inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold'
                                        style={{ backgroundColor: `${trendColor}18`, color: trendColor }}
                                      >
                                        <TrendIcon size={10} />
                                        {metric.delta}
                                      </div>
                                      <span className='text-[10px] font-medium text-muted-foreground dark:text-neutral-400'>vs prev period</span>
                                    </div>
                                  )}
                                </div>
                                <div
                                  className='dash-icon-pill rounded-2xl p-3 text-white shadow-lg flex-shrink-0'
                                  style={{ backgroundColor: metric.accent }}
                                >
                                  <Icon size={18} strokeWidth={1.75} />
                                </div>
                              </div>
                            </div>
                          </Link>
                        )
                      })}
                    </div>
                  </div>
                )
              })}

              {/* ── Account Creation Chart ── */}
              <div className='dash-animate-fadeUp dash-card-glow overflow-hidden rounded-2xl border border-border bg-card shadow-sm dark:border-neutral-700 dark:bg-neutral-900/75' style={{ animationDelay: '280ms' }}>
                <div className='border-b border-border bg-muted/40 px-6 py-5 dark:border-neutral-700 dark:bg-neutral-900/70'>
                  <div className='flex items-start justify-between gap-4'>
                    <div>
                      <h3 className='text-xl font-semibold text-foreground dark:text-white dm-sans'>Account Creation Over Time</h3>
                      <p className='mt-1 text-xs text-muted-foreground dark:text-neutral-300 dm-sans'>New registrations by profile type across the selected period</p>
                    </div>
                    <div className='flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 dark:border-neutral-700 dark:bg-neutral-800'>
                      <BarChart3 size={12} className='text-muted-foreground dark:text-neutral-400' />
                      <span className='text-[10px] font-semibold tracking-wide text-muted-foreground uppercase dark:text-neutral-300'>Trend</span>
                    </div>
                  </div>
                  <div className='mt-4 flex flex-wrap gap-2'>
                    {([
                      { key: 'creatives', label: 'Creatives', color: PALETTE[0] },
                      { key: 'hubs', label: 'Hubs', color: PALETTE[4] },
                      { key: 'supporters', label: 'Supporters', color: PALETTE[1] },
                      { key: 'clients', label: 'Clients', color: PALETTE[5] },
                    ] as const satisfies ReadonlyArray<{ key: AccountOverviewKey; label: string; color: string }>).map(({ key, label, color }) => {
                      const total = accountCreationData.reduce((sum: number, d: AccountCreationOverviewPointDTO) => sum + d[key], 0)
                      return (
                        <div key={key} className='flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1.5 text-xs shadow-sm dark:border-neutral-700 dark:bg-neutral-800'>
                          <span className='h-2 w-2 rounded-full flex-shrink-0' style={{ backgroundColor: color }} />
                          <span className='font-medium text-muted-foreground dark:text-neutral-300 dm-sans'>{label}</span>
                          <span className='font-bold text-foreground dark:text-white tabular-nums dm-sans'>{new Intl.NumberFormat().format(total)}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
                <div className='h-[220px] sm:h-[280px] pt-6 px-2 pb-2'>
                  {accountCreationData.length > 0 ? (
                    <ResponsiveContainer width='100%' height='100%'>
                      <LineChart data={accountCreationData} margin={{ top: 4, right: 16, left: -8, bottom: 0 }}>
                        <defs>
                          {[
                            { id: 'grad-creative', color: PALETTE[0] },
                            { id: 'grad-hubs', color: PALETTE[4] },
                            { id: 'grad-supporters', color: PALETTE[1] },
                            { id: 'grad-clients', color: PALETTE[5] },
                          ].map(({ id, color }) => (
                            <linearGradient key={id} id={id} x1='0' y1='0' x2='0' y2='1'>
                              <stop offset='0%' stopColor={color} stopOpacity={0.15} />
                              <stop offset='100%' stopColor={color} stopOpacity={0} />
                            </linearGradient>
                          ))}
                        </defs>
                        <XAxis dataKey='label' tick={{ fontSize: 11, fill: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }} axisLine={false} tickLine={false} width={30} />
                        <Tooltip content={<ChartTooltip />} />
                        <Line type='monotone' dataKey='creatives' stroke={PALETTE[0]} strokeWidth={2.5} name='Creatives' dot={false} activeDot={{ r: 5, strokeWidth: 0, fill: PALETTE[0] }} />
                        <Line type='monotone' dataKey='hubs' stroke={PALETTE[4]} strokeWidth={2.5} name='Hubs' dot={false} activeDot={{ r: 5, strokeWidth: 0, fill: PALETTE[4] }} />
                        <Line type='monotone' dataKey='supporters' stroke={PALETTE[1]} strokeWidth={2} name='Supporters' dot={false} activeDot={{ r: 5, strokeWidth: 0, fill: PALETTE[1] }} strokeDasharray='0' />
                        <Line type='monotone' dataKey='clients' stroke={PALETTE[5]} strokeWidth={2} name='Clients' dot={false} activeDot={{ r: 5, strokeWidth: 0, fill: PALETTE[5] }} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className='flex h-full flex-col items-center justify-center gap-3 text-sm text-muted-foreground dark:text-neutral-400'>
                      {accountCreationQuery.isLoading ? (
                        <><div className='h-5 w-5 animate-spin rounded-full border-2 border-neutral-200 border-t-neutral-600' /><span className='dm-sans'>Loading chart…</span></>
                      ) : <span className='dm-sans'>No data for this period</span>}
                    </div>
                  )}
                </div>
              </div>

              {/* ── Jobs & Applications Chart ── */}
              <div className='dash-animate-fadeUp dash-card-glow rounded-2xl border border-border bg-card shadow-sm overflow-hidden dark:border-neutral-700 dark:bg-neutral-900/75' style={{ animationDelay: '340ms' }}>
                <div className='border-b border-border bg-muted/40 px-6 py-5 dark:border-neutral-700 dark:bg-neutral-900/70'>
                  <div>
                    <h3 className='text-xl text-foreground dark:text-white dm-sans'>Jobs & Applications</h3>
                    <p className='mt-1 text-xs text-muted-foreground dark:text-neutral-300 dm-sans'>Marketplace health — postings stacked by status, applications as a trend line</p>
                  </div>
                  <div className='mt-4 flex flex-wrap gap-2'>
                    {([
                      { key: 'approved_jobs', label: 'Approved', color: PALETTE[3] },
                      { key: 'pending_jobs', label: 'Pending', color: PALETTE[2] },
                      { key: 'applications', label: 'Applications', color: PALETTE[0] },
                    ] as const satisfies ReadonlyArray<{ key: JobsOverviewKey; label: string; color: string }>).map(({ key, label, color }) => {
                      const total = jobsApplicationsData.reduce((sum: number, d: JobsApplicationsOverviewPointDTO) => sum + d[key], 0)
                      return (
                        <div key={key} className='flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1.5 text-xs shadow-sm dark:border-neutral-700 dark:bg-neutral-800'>
                          <span className='h-2 w-2 rounded-full flex-shrink-0' style={{ backgroundColor: color }} />
                          <span className='font-medium text-muted-foreground dark:text-neutral-300 dm-sans'>{label}</span>
                          <span className='font-bold text-foreground dark:text-white tabular-nums dm-sans'>{new Intl.NumberFormat().format(total)}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
                <div className='h-[220px] sm:h-[280px] pt-6 px-2 pb-2'>
                  {jobsApplicationsData.length > 0 ? (
                    <ResponsiveContainer width='100%' height='100%'>
                      <ComposedChart data={jobsApplicationsData} margin={{ top: 4, right: 16, left: -8, bottom: 0 }} barCategoryGap='35%'>
                        <XAxis dataKey='label' tick={{ fontSize: 11, fill: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }} axisLine={false} tickLine={false} width={30} allowDecimals={false} />
                        <Tooltip content={<ChartTooltip />} />
                        <Bar dataKey='approved_jobs' stackId='jobs' fill={PALETTE[3]} name='Approved Jobs' radius={[0, 0, 0, 0]} />
                        <Bar dataKey='pending_jobs' stackId='jobs' fill={PALETTE[2]} name='Pending Jobs' radius={[4, 4, 0, 0]} />
                        <Line type='monotone' dataKey='applications' stroke={PALETTE[0]} strokeWidth={2.5} name='Applications' dot={{ r: 3, fill: PALETTE[0], strokeWidth: 0 }} activeDot={{ r: 5, strokeWidth: 0 }} connectNulls={false} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className='flex h-full flex-col items-center justify-center gap-3 text-sm text-muted-foreground dark:text-neutral-400'>
                      {jobsApplicationsQuery.isLoading ? (
                        <><div className='h-5 w-5 animate-spin rounded-full border-2 border-neutral-200 border-t-neutral-600' /><span className='dm-sans'>Loading chart…</span></>
                      ) : <span className='dm-sans'>No data for this period</span>}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════ ACTION CENTER ══════════════════ */}
          {selectedSection === 'action-center' && (
            <div className='space-y-10 dash-animate-fadeUp'>

              {/* Priority work queue */}
              <div className='space-y-4'>
                <div className='flex items-center gap-3'>
                  <div className='flex items-center gap-2.5 flex-shrink-0'>
                    <div className='rounded-lg p-1.5' style={{ backgroundColor: `${PALETTE[0]}18` }}>
                      <Zap size={14} style={{ color: PALETTE[0] }} />
                    </div>
                    <h2 className='text-xs font-bold uppercase tracking-widest text-muted-foreground dark:text-neutral-500'>Priority Work Queue</h2>
                  </div>
                  <div className='flex-1 border-t border-neutral-200 dark:border-neutral-800' />
                </div>

                <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
                  {([
                    { label: 'Verifications Pending', icon: ShieldAlert, priority: 'high' as const, drillDownTo: '/verification-center', isLoading: pendingVerificationsQuery.isLoading, count: pendingVerificationsQuery.data?.data?.length ?? null, description: 'Creative accounts awaiting identity verification review.', comingSoon: false },
                    { label: 'Jobs Pending Approval', icon: BriefcaseBusiness, priority: 'high' as const, drillDownTo: '/jobs-marketplace', isLoading: dashboardStatsQuery.isLoading, count: dashboardStatsQuery.data?.data?.marketplace_activity.jobs_pending_approval ?? null, description: 'Marketplace listings awaiting moderation before going live.', comingSoon: false },
                    { label: 'Events Pending Approval', icon: CalendarCheck2, priority: 'medium' as const, drillDownTo: '/events', isLoading: pendingEventsQuery.isLoading, count: pendingEventsQuery.data?.total ?? null, description: 'Submitted events awaiting review before publishing publicly.', comingSoon: false },
                    { label: 'Reports Pending Review', icon: AlertTriangle, priority: 'medium' as const, drillDownTo: '/moderation', isLoading: false, count: null, description: 'User-submitted reports needing moderator action.', comingSoon: true },
                    { label: 'Flagged Accounts', icon: Flag, priority: 'low' as const, drillDownTo: '/moderation', isLoading: false, count: null, description: 'Accounts flagged for suspicious activity or policy violations.', comingSoon: true },
                  ] as const).map((item, idx) => {
                    const Icon = item.icon
                    const priorityColor = item.priority === 'high' ? PALETTE[0] : item.priority === 'medium' ? PALETTE[1] : PALETTE[2]
                    const hasWork = !item.comingSoon && (item.count ?? 0) > 0
                    return (
                      <Link key={item.label} to={item.comingSoon ? '/' : (item.drillDownTo as string)} className={item.comingSoon ? 'pointer-events-none block' : 'block'}>
                        <div
                          className={`dash-metric-card group rounded-2xl border bg-card shadow-sm dark:bg-neutral-900/75 ${item.comingSoon ? 'opacity-40 border-border dark:border-neutral-700' : 'border-border dark:border-neutral-700'}`}
                          style={{ borderColor: hasWork ? `${priorityColor}44` : undefined, borderTopWidth: 2, borderTopColor: item.comingSoon ? '#d4d4d4' : priorityColor, animationDelay: `${idx * 40}ms` }}
                        >
                          <div className='flex items-start gap-4 p-5'>
                            <div className='dash-icon-pill rounded-2xl p-3 text-white shadow-lg flex-shrink-0' style={{ backgroundColor: priorityColor }}>
                              <Icon size={16} strokeWidth={1.75} />
                            </div>
                            <div className='min-w-0 flex-1'>
                              <div className='flex items-start justify-between gap-2'>
                                <p className='text-sm font-semibold leading-tight text-foreground dark:text-white dm-sans'>{item.label}</p>
                                {item.comingSoon ? (
                                  <span className='text-[10px] font-bold text-muted-foreground rounded-full bg-muted px-2.5 py-1 flex-shrink-0 uppercase tracking-wide dark:text-neutral-300 dark:bg-neutral-800'>Soon</span>
                                ) : item.isLoading ? (
                                  <div className='h-5 w-5 animate-spin rounded-full border-2 border-neutral-200 border-t-neutral-600 flex-shrink-0' />
                                ) : (
                                  <span className='dm-sans text-3xl flex-shrink-0' style={{ color: hasWork ? priorityColor : '#9CA3AF', lineHeight: 1 }}>
                                    {item.count ?? '—'}
                                  </span>
                                )}
                              </div>
                              <p className='mt-1.5 text-xs leading-relaxed text-muted-foreground dark:text-neutral-300 dm-sans'>{item.description}</p>
                              {!item.comingSoon && (
                                <div className='mt-3 flex items-center gap-1 text-xs font-semibold opacity-0 group-hover:opacity-100 transition-opacity' style={{ color: priorityColor }}>
                                  <span>Review now</span>
                                  <ChevronRight size={12} />
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>

              {/* Community Ops */}
              <div className='space-y-4'>
                <div className='flex items-center gap-3'>
                  <div className='flex items-center gap-2.5 flex-shrink-0'>
                    <div className='rounded-lg p-1.5' style={{ backgroundColor: `${PALETTE[4]}18` }}>
                      <UsersRound size={14} style={{ color: PALETTE[4] }} />
                    </div>
                    <h2 className='text-xs font-bold uppercase tracking-widest text-muted-foreground dark:text-neutral-500'>Community Ops</h2>
                  </div>
                  <div className='flex-1 border-t border-neutral-200 dark:border-neutral-800' />
                </div>

                <div className='grid gap-5 lg:grid-cols-2'>
                  {/* Community Groups */}
                  <div className='dash-card-glow rounded-2xl border border-border bg-card shadow-sm overflow-hidden dark:border-neutral-700 dark:bg-neutral-900/75'>
                    <div className='border-b border-border bg-muted/40 px-5 py-4 dark:border-neutral-700 dark:bg-neutral-900/70'>
                      <div className='flex items-center justify-between gap-3'>
                        <div className='flex items-center gap-3'>
                          <div className='rounded-xl p-2 text-white shadow-md' style={{ backgroundColor: PALETTE[4] }}>
                            <UsersRound size={14} strokeWidth={1.75} />
                          </div>
                          <div>
                            <h3 className='text-base font-semibold text-foreground dark:text-white dm-sans'>Community Groups</h3>
                            <p className='text-xs text-muted-foreground dark:text-neutral-300 dm-sans'>Create, edit, and manage groups</p>
                          </div>
                        </div>
                        <Button
                          size='sm'
                          className='h-8 text-xs font-semibold rounded-xl shadow-sm hover:shadow-md transition-shadow'
                          style={{ backgroundColor: PALETTE[4], color: 'white' }}
                          onClick={openCreateGroupDialog}
                        >
                          <PlusCircle size={12} className='mr-1.5' />
                          Add Group
                        </Button>
                      </div>
                    </div>
                    <div>
                      {communityGroupsQuery.isLoading ? (
                        <div className='flex items-center gap-3 px-5 py-8 text-sm text-muted-foreground dark:text-neutral-400'>
                          <div className='h-5 w-5 animate-spin rounded-full border-2 border-neutral-200 border-t-neutral-600' />
                          <span className='dm-sans'>Loading groups…</span>
                        </div>
                      ) : communityGroups.length === 0 ? (
                        <div className='px-5 py-8 text-sm text-muted-foreground dark:text-neutral-400 dm-sans'>No groups yet. Create one to get started.</div>
                      ) : (
                        <ul className='divide-y divide-neutral-100 dark:divide-neutral-800/60'>
                          {communityGroups.slice(0, 8).map((group) => {
                            const members = Number(group.members_count || group.member_count || 0)
                            const groupImageSrc = getCommunityGroupImageSrc(group.profile_image_id || '', group.profile_url || '')
                            return (
                              <li key={group.id} className='dash-row-item px-4 py-3 sm:px-5 sm:py-3.5'>
                                <div className='flex items-start justify-between gap-3'>
                                  <div className='flex items-start gap-3 min-w-0 flex-1'>
                                    <div className='relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800'>
                                      {groupImageSrc ? (
                                        <img src={groupImageSrc} alt={group.name || ''} className='h-full w-full object-cover' loading='lazy' onError={(e) => { e.currentTarget.style.display = 'none' }} />
                                      ) : (
                                        <div className='flex h-full w-full items-center justify-center text-[10px] font-bold text-neutral-400'>IMG</div>
                                      )}
                                    </div>
                                    <div className='min-w-0 flex-1'>
                                      <p className='dm-sans truncate text-sm font-semibold text-foreground dark:text-white'>{group.name || 'Unnamed group'}</p>
                                      <p className='dm-sans mt-0.5 line-clamp-1 text-xs text-neutral-500 dark:text-neutral-400'>{group.description || 'No description'}</p>
                                      <div className='mt-1.5 flex items-center gap-2'>
                                        <span className='text-[10px] font-bold rounded-full px-2 py-0.5 text-white' style={{ backgroundColor: group.is_active === false ? PALETTE[0] : PALETTE[3] }}>
                                          {group.is_active === false ? 'Inactive' : 'Active'}
                                        </span>
                                        <span className='dm-sans text-xs text-muted-foreground dark:text-neutral-400'>{new Intl.NumberFormat().format(members)} members</span>
                                      </div>
                                    </div>
                                  </div>
                                  <div className='flex gap-1.5 flex-shrink-0'>
                                    <Button size='sm' variant='ghost' className='h-8 px-2.5 text-xs font-semibold rounded-lg transition-colors hover:bg-accent dark:hover:bg-neutral-800' style={{ color: PALETTE[4] }} onClick={() => openEditGroupDialog(group)}>
                                      <Pencil size={12} className='mr-1' />Edit
                                    </Button>
                                    <Button size='sm' variant='ghost' className='h-8 px-2.5 text-xs font-semibold rounded-lg transition-colors hover:bg-accent dark:hover:bg-neutral-800' style={{ color: PALETTE[0] }} disabled={deleteGroupMutation.isPending} onClick={() => requestDeleteGroup(group)}>
                                      <Trash2 size={12} className='mr-1' />Delete
                                    </Button>
                                  </div>
                                </div>
                              </li>
                            )
                          })}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* Community Reports */}
                  <div className='dash-card-glow rounded-2xl border border-border bg-card shadow-sm overflow-hidden dark:border-neutral-700 dark:bg-neutral-900/75'>
                    <div className='border-b border-border bg-muted/40 px-5 py-4 dark:border-neutral-700 dark:bg-neutral-900/70'>
                      <div className='flex items-center justify-between gap-3'>
                        <div className='flex items-center gap-3'>
                          <div className='rounded-xl p-2 text-white shadow-md' style={{ backgroundColor: PALETTE[0] }}>
                            <MessageSquareWarning size={14} strokeWidth={1.75} />
                          </div>
                          <div>
                            <h3 className='text-base text-foreground dark:text-white dm-sans'>Community Reports</h3>
                            <p className='text-xs text-muted-foreground dark:text-neutral-300 dm-sans'>Review and manage reported content</p>
                          </div>
                        </div>
                        <div className='flex items-center gap-0.5 rounded-xl border border-border bg-muted p-1 dark:border-neutral-700 dark:bg-neutral-800'>
                          {(['ALL', 'PENDING', 'REVIEWED', 'RESOLVED'] as const).map((status) => (
                            <button
                              key={status}
                              className='dm-sans h-6 px-2 text-[10px] font-bold rounded-lg transition-all'
                              style={{
                                color: reportsStatusFilter === status ? 'white' : '#9CA3AF',
                                backgroundColor: reportsStatusFilter === status ? PALETTE[0] : 'transparent',
                              }}
                              onClick={() => setReportsStatusFilter(status)}
                            >
                              {status}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div>
                      {communityReportsQuery.isLoading ? (
                        <div className='flex items-center gap-3 px-5 py-8 text-sm text-muted-foreground dark:text-neutral-400'>
                          <div className='h-5 w-5 animate-spin rounded-full border-2 border-neutral-200 border-t-neutral-600' />
                          <span className='dm-sans'>Loading reports…</span>
                        </div>
                      ) : communityReports.length === 0 ? (
                        <div className='px-5 py-8 text-sm text-muted-foreground dark:text-neutral-400 dm-sans'>No reports found for this filter.</div>
                      ) : (
                        <ul className='divide-y divide-neutral-100 dark:divide-neutral-800/60'>
                          {communityReports.slice(0, 8).map((report) => (
                            <li key={report.id} className='dash-row-item px-4 py-3 sm:px-5 sm:py-3.5'>
                              <div className='flex items-start justify-between gap-3'>
                                <div className='min-w-0 flex-1'>
                                  <p className='dm-sans truncate text-sm font-semibold text-foreground dark:text-white'>{report.post_title || report.reason || 'Reported post'}</p>
                                  <p className='dm-sans mt-0.5 line-clamp-1 text-xs text-neutral-500 dark:text-neutral-400'>{report.post_excerpt || report.reason || 'No details'}</p>
                                  <div className='mt-1.5 flex items-center gap-2'>
                                    <span className='text-[10px] font-bold rounded-full px-2 py-0.5 text-white' style={{ backgroundColor: getCommunityReportStatusColor(report.status) }}>{report.status}</span>
                                    <span className='dm-sans text-xs text-muted-foreground dark:text-neutral-400'>{formatShortDate(report.created_at)}</span>
                                  </div>
                                </div>
                                <div className='flex gap-1.5 flex-shrink-0'>
                                  {report.status !== 'RESOLVED' && (
                                    <Button size='sm' variant='ghost' className='h-8 px-2.5 text-xs font-semibold rounded-lg hover:bg-accent dark:hover:bg-neutral-800' style={{ color: PALETTE[3] }} disabled={updateReportStatusMutation.isPending} onClick={() => updateReportStatusMutation.mutate({ reportId: report.id, status: 'RESOLVED' })}>
                                      <CheckCircle2 size={12} className='mr-1' />Resolve
                                    </Button>
                                  )}
                                  <Button size='sm' variant='ghost' className='h-8 px-2.5 text-xs font-semibold rounded-lg hover:bg-accent dark:hover:bg-neutral-800' style={{ color: PALETTE[0] }} disabled={removeReportedPostMutation.isPending} onClick={() => requestRemoveReportedPost(report)}>
                                    <Trash2 size={12} className='mr-1' />Remove
                                  </Button>
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Accounts + Jobs */}
              <div className='grid gap-5 lg:grid-cols-2'>
                {/* Recent Accounts */}
                <div className='dash-card-glow rounded-2xl border border-border bg-card shadow-sm overflow-hidden dark:border-neutral-700 dark:bg-neutral-900/75'>
                  <div className='border-b border-border bg-muted/40 px-5 py-4 dark:border-neutral-700 dark:bg-neutral-900/70'>
                    <div className='flex items-center justify-between'>
                      <div>
                        <h3 className='text-base text-foreground dark:text-white dm-sans'>Recent Accounts</h3>
                        <p className='mt-0.5 text-xs text-muted-foreground dark:text-neutral-300 dm-sans'>New signups and profile management</p>
                      </div>
                      <span className='dm-sans text-[10px] font-bold uppercase tracking-wide rounded-full px-2.5 py-1 border border-border bg-muted text-muted-foreground dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'>
                        {recentAccounts.length} new
                      </span>
                    </div>
                  </div>
                  <div>
                    {recentAccountsQuery.isLoading ? (
                      <div className='flex items-center gap-3 px-5 py-8 text-sm text-muted-foreground dark:text-neutral-400 dm-sans'>
                        <div className='h-5 w-5 animate-spin rounded-full border-2 border-neutral-200 border-t-neutral-600' />Loading…
                      </div>
                    ) : recentAccounts.length === 0 ? (
                      <div className='px-5 py-8 text-sm text-muted-foreground dark:text-neutral-400 dm-sans'>No recent accounts found.</div>
                    ) : (
                      <ul className='divide-y divide-neutral-100 dark:divide-neutral-800/60'>
                        {recentAccounts.map((row) => {
                          const initials = row.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
                          const roleColor = row.userType.includes('ARTIST') ? PALETTE[0] : row.userType.includes('HUB') ? PALETTE[4] : row.userType.includes('CLIENT') ? PALETTE[5] : row.userType.includes('SUPPORTER') ? PALETTE[1] : PALETTE[4]
                          const isPending = row.status.toLowerCase().includes('pending')
                          return (
                            <li key={`${row.email}-${row.createdAt}`} className='dash-row-item flex items-center gap-3 px-4 py-3 sm:px-5'>
                              <div className='relative flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-bold text-white shadow-sm' style={{ backgroundColor: roleColor }}>
                                <span className='relative z-10'>{initials}</span>
                                {row.profileImage && (
                                  <img src={row.profileImage} alt='' className='absolute inset-0 h-full w-full object-cover' loading='lazy' onError={(e) => { e.currentTarget.style.display = 'none' }} />
                                )}
                              </div>
                              <div className='min-w-0 flex-1'>
                                <p className='dm-sans truncate text-sm font-semibold text-foreground dark:text-white'>{row.name}</p>
                                <p className='dm-sans text-xs text-neutral-400 dark:text-neutral-500'>{row.role} · {row.createdAt}</p>
                              </div>
                              <div className='flex flex-col items-end gap-1.5 flex-shrink-0'>
                                <span className='text-[10px] font-bold rounded-full px-2 py-0.5 text-white' style={{ backgroundColor: isPending ? PALETTE[1] : PALETTE[3] }}>{row.status}</span>
                                {isPending && (
                                  <button className='dm-sans text-[10px] font-semibold flex items-center gap-1 transition-colors hover:opacity-80' style={{ color: PALETTE[1] }} onClick={(e) => { e.stopPropagation(); void navigate({ to: '/verification-center' }) }}>
                                    <ShieldAlert size={10} />Review
                                  </button>
                                )}
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                    <div className='border-t border-border px-5 py-3 dark:border-neutral-800/60'>
                      <Link to='/users' className='text-xs font-semibold text-muted-foreground transition-colors dm-sans hover:text-foreground dark:text-neutral-300 dark:hover:text-white'>View all accounts →</Link>
                    </div>
                  </div>
                </div>

                {/* Recent Jobs */}
                <div className='dash-card-glow rounded-2xl border border-border bg-card shadow-sm overflow-hidden dark:border-neutral-700 dark:bg-neutral-900/75'>
                  <div className='border-b border-border bg-muted/40 px-5 py-4 dark:border-neutral-700 dark:bg-neutral-900/70'>
                    <div className='flex items-center justify-between'>
                      <div>
                        <h3 className='text-base text-foreground dark:text-white dm-sans'>Recent Jobs & Opportunities</h3>
                        <p className='mt-0.5 text-xs text-muted-foreground dark:text-neutral-300 dm-sans'>Monitor new postings and approvals</p>
                      </div>
                      <span className='dm-sans text-[10px] font-bold uppercase tracking-wide rounded-full px-2.5 py-1 border border-border bg-muted text-muted-foreground dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'>
                        {recentJobs.filter((j) => j.status !== 'PUBLISHED').length} pending
                      </span>
                    </div>
                  </div>
                  <div>
                    {recentOpportunitiesQuery.isLoading ? (
                      <div className='flex items-center gap-3 px-5 py-8 text-sm text-muted-foreground dark:text-neutral-400 dm-sans'>
                        <div className='h-5 w-5 animate-spin rounded-full border-2 border-neutral-200 border-t-neutral-600' />Loading…
                      </div>
                    ) : recentJobs.length === 0 ? (
                      <div className='px-5 py-8 text-sm text-muted-foreground dark:text-neutral-400 dm-sans'>No recent opportunities found.</div>
                    ) : (
                      <ul className='divide-y divide-neutral-100 dark:divide-neutral-800/60'>
                        {recentJobs.map((row) => {
                          const isPending = row.status !== 'PUBLISHED'
                          return (
                            <li key={`${row.title}-${row.postedAt}`} className='dash-row-item flex items-stretch gap-0'>
                              <div className='w-0.5 flex-shrink-0 self-stretch' style={{ backgroundColor: isPending ? PALETTE[2] : PALETTE[3] }} />
                              <div className='flex flex-1 items-center gap-3 px-4 py-3 sm:px-5'>
                                <div className='min-w-0 flex-1'>
                                  <p className='dm-sans truncate text-sm font-semibold text-foreground dark:text-white'>{row.title}</p>
                                  <p className='dm-sans text-xs text-neutral-400 dark:text-neutral-500'>{row.company} · {row.budget}</p>
                                  <span className='dm-sans text-xs text-neutral-400'>{row.postedAt}</span>
                                </div>
                                <div className='flex flex-col items-end gap-1.5 flex-shrink-0'>
                                  <span className='text-[10px] font-bold rounded-full px-2 py-0.5 text-white' style={{ backgroundColor: isPending ? PALETTE[2] : PALETTE[3] }}>{formatEnumLabel(row.status)}</span>
                                  {isPending && (
                                    <button className='dm-sans text-[10px] font-semibold flex items-center gap-1 transition-colors hover:opacity-80' style={{ color: PALETTE[2] }} onClick={(e) => { e.stopPropagation(); void navigate({ to: '/jobs-marketplace' }) }}>
                                      <Clock3 size={10} />Review
                                    </button>
                                  )}
                                </div>
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                    <div className='border-t border-border px-5 py-3 dark:border-neutral-800/60'>
                      <Link to='/jobs-marketplace' className='text-xs font-semibold text-muted-foreground transition-colors dm-sans hover:text-foreground dark:text-neutral-300 dark:hover:text-white'>View all jobs →</Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════ ACTIVITY FEED ══════════════════ */}
          {selectedSection === 'activity-feed' && (
            <div className='space-y-6 dash-animate-fadeUp'>
              <div className='grid gap-5 md:grid-cols-2'>
                {/* Admin Actions */}
                <div className='dash-card-glow rounded-2xl border border-border bg-card shadow-sm dark:border-neutral-700 dark:bg-neutral-900/75'>
                  <div className='border-b border-border bg-muted/40 px-5 py-4 dark:border-neutral-700 dark:bg-neutral-900/70'>
                    <div className='flex items-center gap-3'>
                      <div className='rounded-xl p-2 text-white shadow-md' style={{ backgroundColor: PALETTE[5] }}>
                        <ShieldAlert size={14} strokeWidth={1.75} />
                      </div>
                      <div>
                        <h3 className='text-base text-foreground dark:text-white dm-sans'>Admin Actions</h3>
                        <p className='mt-0.5 text-xs text-muted-foreground dark:text-neutral-300 dm-sans'>Recent verification reviews and approvals</p>
                      </div>
                    </div>
                  </div>
                  <div className='p-4 space-y-2'>
                    {approvedVerificationsQuery.isLoading || rejectedVerificationsQuery.isLoading ? (
                      <div className='flex items-center justify-center py-8 text-sm text-muted-foreground dark:text-neutral-400 dm-sans'>Loading…</div>
                    ) : adminFeedItems.length === 0 ? (
                      <div className='flex items-center justify-center py-8 text-sm text-muted-foreground dark:text-neutral-400 dm-sans'>No admin actions found.</div>
                    ) : (
                      adminFeedItems.map((item, idx) => {
                        const isApproved = item.subtype === 'verification-approved'
                        const Icon = isApproved ? ShieldCheck : ShieldAlert
                        const color = isApproved ? '#22c55e' : PALETTE[0]
                        return (
                          <div key={item.id} className='dash-animate-slideRight flex items-start gap-3 rounded-xl border border-neutral-100 bg-neutral-50/80 px-4 py-3 dark:border-neutral-800/40 dark:bg-neutral-900/60' style={{ animationDelay: `${idx * 30}ms` }}>
                            <div className='mt-0.5 shrink-0 rounded-lg p-1.5 text-white' style={{ backgroundColor: color }}>
                              <Icon size={12} strokeWidth={1.75} />
                            </div>
                            <div className='min-w-0 flex-1'>
                              <p className='dm-sans text-sm font-medium text-foreground dark:text-white'>{item.message}</p>
                              <p className='dm-sans mt-0.5 text-xs text-muted-foreground dark:text-neutral-400'>{formatRelativeTime(item.timestamp)}</p>
                            </div>
                            {item.href && (
                              <Link to={item.href} className='mt-0.5 shrink-0 text-neutral-300 hover:text-neutral-600 dark:text-neutral-700 dark:hover:text-neutral-400 transition-colors'>
                                <ChevronRight size={14} />
                              </Link>
                            )}
                          </div>
                        )
                      })
                    )}
                  </div>
                </div>

                {/* Platform Events */}
                <div className='dash-card-glow rounded-2xl border border-border bg-card shadow-sm dark:border-neutral-700 dark:bg-neutral-900/75'>
                  <div className='border-b border-border bg-muted/40 px-5 py-4 dark:border-neutral-700 dark:bg-neutral-900/70'>
                    <div className='flex items-center gap-3'>
                      <div className='rounded-xl p-2 text-white shadow-md' style={{ backgroundColor: PALETTE[4] }}>
                        <Activity size={14} strokeWidth={1.75} />
                      </div>
                      <div>
                        <h3 className='text-base text-foreground dark:text-white dm-sans'>Platform Events</h3>
                        <p className='mt-0.5 text-xs text-muted-foreground dark:text-neutral-300 dm-sans'>New jobs, events, and resources across the platform</p>
                      </div>
                    </div>
                  </div>
                  <div className='p-4 space-y-2'>
                    {recentEventsActivityQuery.isLoading || recentResourcesQuery.isLoading ? (
                      <div className='flex items-center justify-center py-8 text-sm text-muted-foreground dark:text-neutral-400 dm-sans'>Loading…</div>
                    ) : platformFeedItems.length === 0 ? (
                      <div className='flex items-center justify-center py-8 text-sm text-muted-foreground dark:text-neutral-400 dm-sans'>No platform events found.</div>
                    ) : (
                      platformFeedItems.map((item, idx) => {
                        const subtypeConfig = {
                          'event-created': { Icon: CalendarCheck2, color: PALETTE[4] },
                          'resource-uploaded': { Icon: BookOpen, color: PALETTE[3] },
                          'job-posted': { Icon: BriefcaseBusiness, color: PALETTE[1] },
                        } as const
                        const { Icon, color } = subtypeConfig[item.subtype as keyof typeof subtypeConfig] ?? { Icon: FileText, color: PALETTE[2] }
                        return (
                          <div key={item.id} className='dash-animate-slideRight flex items-start gap-3 rounded-xl border border-neutral-100 bg-neutral-50/80 px-4 py-3 dark:border-neutral-800/40 dark:bg-neutral-900/60' style={{ animationDelay: `${idx * 30}ms` }}>
                            <div className='mt-0.5 shrink-0 rounded-lg p-1.5 text-white' style={{ backgroundColor: color }}>
                              <Icon size={12} strokeWidth={1.75} />
                            </div>
                            <div className='min-w-0 flex-1'>
                              <p className='dm-sans text-sm font-medium text-foreground dark:text-white'>{item.message}</p>
                              <p className='dm-sans mt-0.5 text-xs text-muted-foreground dark:text-neutral-400'>{formatRelativeTime(item.timestamp)}</p>
                            </div>
                            {item.href && (
                              <Link to={item.href} className='mt-0.5 shrink-0 text-neutral-300 hover:text-neutral-600 dark:text-neutral-700 dark:hover:text-neutral-400 transition-colors'>
                                <ChevronRight size={16} />
                              </Link>
                            )}
                          </div>
                        )
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── Dialogs (all preserved from original) ── */}
          <ConfirmDialog
            open={Boolean(deleteGroupTarget)}
            onOpenChange={(open) => { if (!open) setDeleteGroupTarget(null) }}
            title='Delete community group?'
            desc={<div className='space-y-2 text-sm dm-sans'><p>This will permanently delete <span className='font-semibold'>{deleteGroupTarget?.name || 'this group'}</span>.</p><p className='text-xs text-neutral-400'>Confirm unlocks in {deleteGroupCountdown}s.</p></div>}
            destructive disabled={deleteGroupCountdown > 0} isLoading={deleteGroupMutation.isPending}
            confirmText={deleteGroupCountdown > 0 ? `Delete (${deleteGroupCountdown}s)` : 'Delete Group'}
            handleConfirm={confirmDeleteGroup}
          />
          <ConfirmDialog
            open={Boolean(removePostTarget)}
            onOpenChange={(open) => { if (!open) setRemovePostTarget(null) }}
            title='Remove reported post?'
            desc={<div className='space-y-2 text-sm dm-sans'><p>This removes the reported post from report <span className='font-semibold'>{removePostTarget?.id || 'selected report'}</span>.</p><p className='text-xs text-neutral-400'>Confirm unlocks in {removePostCountdown}s.</p></div>}
            destructive disabled={removePostCountdown > 0} isLoading={removeReportedPostMutation.isPending}
            confirmText={removePostCountdown > 0 ? `Remove (${removePostCountdown}s)` : 'Remove Post'}
            handleConfirm={confirmRemoveReportedPost}
          />

          <Dialog open={groupDialogOpen} onOpenChange={(open) => { setGroupDialogOpen(open); if (!open) { setGroupDialogMode('create'); setGroupForm({ name: '', description: '', profile_image_id: '', profile_url: '', is_active: true }); setGroupImagePreview('') } }}>
            <DialogContent className='sm:max-w-[560px]'>
              <DialogHeader>
                <DialogTitle className='dm-sans text-xl'>{groupDialogMode === 'create' ? 'Create Community Group' : 'Edit Community Group'}</DialogTitle>
                <DialogDescription className='dm-sans text-sm'>Manage group profile and activation from the dashboard.</DialogDescription>
              </DialogHeader>
              <div className='space-y-4'>
                <div><p className='dm-sans text-xs font-semibold mb-1.5 text-neutral-700 dark:text-neutral-300'>Name</p><Input value={groupForm.name} onChange={(e) => setGroupForm((prev) => ({ ...prev, name: e.target.value }))} placeholder='Visual Arts' className='dm-sans' /></div>
                <div><p className='dm-sans text-xs font-semibold mb-1.5 text-neutral-700 dark:text-neutral-300'>Description</p><Textarea value={groupForm.description} onChange={(e) => setGroupForm((prev) => ({ ...prev, description: e.target.value }))} placeholder='A community for visual artists to share and collaborate' className='dm-sans' /></div>
                <div>
                  <p className='dm-sans text-xs font-semibold mb-1.5 text-neutral-700 dark:text-neutral-300'>Profile Image</p>
                  {groupImagePreview ? (
                    <div className='relative mt-2 overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-700'>
                      <img src={groupImagePreview} alt='Community group profile' className='h-40 w-full object-cover' />
                      <div className='absolute right-2 top-2 flex gap-1'>
                        <Button type='button' size='sm' variant='secondary' className='h-7 px-2 text-[10px] dm-sans' onClick={() => groupImageInputRef.current?.click()} disabled={isUploadingGroupImage}>
                          {isUploadingGroupImage ? <><Loader2 size={11} className='mr-1 animate-spin' />Uploading</> : <><ImagePlus size={11} className='mr-1' />Replace</>}
                        </Button>
                        <Button type='button' size='icon' variant='secondary' className='h-7 w-7' onClick={clearGroupImage} disabled={isUploadingGroupImage}><X size={12} /></Button>
                      </div>
                    </div>
                  ) : (
                    <button type='button' className='dm-sans mt-2 flex h-32 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-neutral-200 bg-white transition hover:border-neutral-400 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:border-neutral-500' onClick={() => groupImageInputRef.current?.click()} disabled={isUploadingGroupImage}>
                      {isUploadingGroupImage ? <><Loader2 className='h-5 w-5 animate-spin text-neutral-400' /><span className='text-xs text-neutral-400'>Uploading…</span></> : <><ImagePlus className='h-5 w-5 text-neutral-400' /><span className='text-xs text-neutral-400'>Choose image from device</span></>}
                    </button>
                  )}
                  <input ref={groupImageInputRef} type='file' accept='image/*' className='hidden' onChange={(e) => { const file = e.target.files?.[0]; if (file) void uploadCommunityGroupImage(file) }} />
                </div>
                {groupDialogMode === 'edit' && (
                  <div className='space-y-2'>
                    <p className='dm-sans text-xs font-semibold text-neutral-700 dark:text-neutral-300'>Group Visibility</p>
                    <div className='grid grid-cols-2 gap-2'>
                      {[{ active: true, label: 'Active', icon: Eye, desc: 'Group is visible to members.', color: PALETTE[3] }, { active: false, label: 'Inactive', icon: EyeOff, desc: 'Hidden but not deleted.', color: PALETTE[0] }].map(({ active, label, icon: Icon, desc, color }) => (
                        <button key={label} type='button' onClick={() => setGroupForm((prev) => ({ ...prev, is_active: active }))}
                          className='rounded-xl border p-3 text-left transition-all'
                          style={groupForm.is_active === active ? { backgroundColor: color, borderColor: color, color: 'white' } : { borderColor: '#e5e7eb', background: 'transparent' }}>
                          <div className='dm-sans flex items-center gap-2 text-sm font-semibold'><Icon size={14} />{label}</div>
                          <p className={`dm-sans mt-1 text-xs ${groupForm.is_active === active ? 'text-white/80' : 'text-neutral-400'}`}>{desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className='flex justify-end gap-2 pt-1'>
                  <Button variant='outline' className='dm-sans' onClick={() => { setGroupDialogOpen(false); setGroupDialogMode('create'); setGroupForm({ name: '', description: '', profile_image_id: '', profile_url: '', is_active: true }); setGroupImagePreview('') }}>Cancel</Button>
                  <Button className='dm-sans' onClick={submitGroupForm} disabled={createGroupMutation.isPending || updateGroupMutation.isPending || selectedGroupDetailsQuery.isLoading} style={{ backgroundColor: groupDialogMode === 'create' ? PALETTE[4] : PALETTE[5], color: 'white' }}>
                    {createGroupMutation.isPending || updateGroupMutation.isPending ? 'Saving…' : groupDialogMode === 'create' ? 'Create Group' : 'Save Changes'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={Boolean(selectedAccountUsername)} onOpenChange={(open) => { if (!open) setSelectedAccountUsername(null) }}>
            <DialogContent className='sm:max-w-[560px]'>
              <DialogHeader><DialogTitle className='dm-sans text-xl'>Account Details</DialogTitle></DialogHeader>
              {selectedAccountQuery.isLoading ? <p className='dm-sans text-sm text-neutral-400'>Loading…</p> : selectedAccountQuery.isError ? <p className='dm-sans text-sm text-red-500'>Could not load account details.</p> : (
                <div className='space-y-2 dm-sans text-sm'>
                  <p><span className='font-semibold'>Name:</span> {selectedAccountQuery.data?.data?.official_name || selectedAccountQuery.data?.data?.username || 'N/A'}</p>
                  <p><span className='font-semibold'>Username:</span> {selectedAccountQuery.data?.data?.username || 'N/A'}</p>
                  <p><span className='font-semibold'>Email:</span> {selectedAccountQuery.data?.data?.email || 'N/A'}</p>
                  <p><span className='font-semibold'>Role:</span> {formatEnumLabel(selectedAccountQuery.data?.data?.user_type)}</p>
                  <p><span className='font-semibold'>Status:</span> {formatEnumLabel(selectedAccountQuery.data?.data?.profile_status)}</p>
                </div>
              )}
              <div className='flex justify-end'><Button size='sm' className='dm-sans' onClick={() => { setSelectedAccountUsername(null); void navigate({ to: '/users' }) }}>Go to Users</Button></div>
            </DialogContent>
          </Dialog>

          <Dialog open={Boolean(selectedOpportunityId)} onOpenChange={(open) => { if (!open) setSelectedOpportunityId(null) }}>
            <DialogContent className='sm:max-w-[560px]'>
              <DialogHeader><DialogTitle className='dm-sans text-xl'>Job Details</DialogTitle></DialogHeader>
              {selectedOpportunityQuery.isLoading ? <p className='dm-sans text-sm text-neutral-400'>Loading…</p> : selectedOpportunityQuery.isError ? <p className='dm-sans text-sm text-red-500'>Could not load job details.</p> : (
                <div className='space-y-2 dm-sans text-sm'>
                  <p><span className='font-semibold'>Title:</span> {selectedOpportunityQuery.data?.data?.title || 'N/A'}</p>
                  <p><span className='font-semibold'>Company:</span> {String(selectedOpportunityQuery.data?.data?.hiring_company_name || 'N/A')}</p>
                  <p><span className='font-semibold'>Status:</span> {formatEnumLabel(String(selectedOpportunityQuery.data?.data?.status || ''))}</p>
                  <p><span className='font-semibold'>Type:</span> {formatEnumLabel(String(selectedOpportunityQuery.data?.data?.opportunity_type || ''))}</p>
                  <p><span className='font-semibold'>Location:</span> {formatEnumLabel(String(selectedOpportunityQuery.data?.data?.work_location || ''))}</p>
                </div>
              )}
              <div className='flex justify-end'><Button size='sm' className='dm-sans' onClick={() => { setSelectedOpportunityId(null); void navigate({ to: '/jobs-marketplace' }) }}>Go to Jobs Marketplace</Button></div>
            </DialogContent>
          </Dialog>
        </div>
      </Main>
    </>
  )
}