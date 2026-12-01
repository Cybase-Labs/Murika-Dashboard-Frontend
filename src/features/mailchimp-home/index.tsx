import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  CircleAlert,
  Clock3,
  ChevronDown,
  LayoutDashboard,
  LoaderCircle,
  Megaphone,
  RefreshCw,
  Tags,
  UsersRound,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react'
import {
  Bar,
  CartesianGrid,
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
  createAudience,
  createCampaign,
  createTemplate,
  deleteCampaign,
  deleteTemplate,
  duplicateCampaign,
  getCampaign,
  getCampaignAnalytics,
  getTemplate,
  listAudiences,
  listCampaigns,
  listContacts,
  listTemplates,
  previewCampaignRecipients,
  scheduleCampaign,
  sendCampaign,
  sendCampaignTest,
  updateCampaign as updateCampaignApi,
  updateTemplate,
} from '@/api/campaigns'
import type {
  CampaignDTO,
  CreateTemplateDTO,
  EmailTemplateDTO,
} from '@/api/types/campaigns'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import {
  toCampaign,
  toCampaignAudience,
  toCreateCampaignDto,
  toUpdateCampaignDto,
} from './api-adapter'
import { CampaignAnalytics } from './components/campaign-analytics'
import { CampaignCreatePage } from './components/campaign-create-page'
import { CampaignEditor } from './components/campaign-editor'
import { CampaignsPage } from './components/campaigns-page'
import { TemplateLibrary } from './components/template-library'
import './mailchimp.css'
import {
  firstTemplateHeading,
  firstTemplateParagraph,
  normalizeTemplateBlocks,
  renderTemplateHtml,
  renderTemplatePlainText,
} from './template-document'
import type {
  Campaign,
  CampaignCreateInput,
  CampaignPage,
  EmailTemplate,
  MailchimpTab,
} from './types'
import { useMarketingTags } from './use-contact-list'

const route = getRouteApi('/_authenticated/mailchimp-dashboard')

type DateRange = '7' | '30' | '90' | 'all'

const dateRangeLabels: Record<DateRange, string> = {
  '7': 'Last 7 days',
  '30': 'Last 30 days',
  '90': 'Last 90 days',
  all: 'All time',
}

const CAMPAIGNS_QUERY_KEY = ['marketing', 'campaigns'] as const
const AUDIENCES_QUERY_KEY = ['marketing', 'audiences'] as const
const CONTACTS_QUERY_KEY = ['marketing', 'contacts'] as const
const TEMPLATES_QUERY_KEY = ['marketing', 'templates'] as const

const TEMPLATE_ACCENTS = [
  'from-violet-500/85 via-fuchsia-500/70 to-orange-400/80',
  'from-blue-600/85 via-cyan-500/75 to-emerald-400/80',
  'from-slate-700/90 via-indigo-600/75 to-violet-500/80',
]

function toEmailTemplate(template: EmailTemplateDTO): EmailTemplate {
  const editor =
    template.editorJson && typeof template.editorJson === 'object'
      ? (template.editorJson as Record<string, unknown>)
      : {}
  const editorString = (key: string) =>
    typeof editor[key] === 'string' ? (editor[key] as string) : undefined
  const responseString = (key: string) =>
    typeof template[key] === 'string' ? (template[key] as string) : undefined
  const category = template.category || 'Custom'
  const fallbackHeadline =
    responseString('headline') || editorString('headline') || template.name
  const fallbackBody =
    responseString('body') ||
    template.plainText ||
    responseString('text') ||
    editorString('body') ||
    ''
  const blocks = normalizeTemplateBlocks(
    editor.blocks,
    fallbackHeadline,
    fallbackBody
  )
  const plainText = template.plainText || renderTemplatePlainText(blocks)

  return {
    id: template.id,
    name: template.name,
    category,
    folder: template.folder || 'Templates',
    format: template.format || 'DESIGN',
    description:
      responseString('description') ||
      editorString('description') ||
      'Reusable Murika email template.',
    eyebrow:
      responseString('eyebrow') ||
      editorString('eyebrow') ||
      category.toUpperCase(),
    headline: firstTemplateHeading(blocks),
    body: firstTemplateParagraph(blocks) || plainText,
    accent:
      responseString('accent') ||
      editorString('accent') ||
      TEMPLATE_ACCENTS[Math.abs(template.id.length) % TEMPLATE_ACCENTS.length],
    blocks,
    html: template.html || renderTemplateHtml(blocks),
    plainText,
  }
}

function toTemplateDto(template: Omit<EmailTemplate, 'id'>): CreateTemplateDTO {
  return {
    name: template.name.trim(),
    category: template.category.trim() || 'CUSTOM',
    folder: template.folder?.trim() || 'Templates',
    format: template.format ?? 'DESIGN',
    editorJson: {
      version: 2,
      description: template.description,
      eyebrow: template.eyebrow,
      accent: template.accent,
      blocks: template.blocks,
    },
    html: template.html || renderTemplateHtml(template.blocks),
    plainText: template.plainText || renderTemplatePlainText(template.blocks),
  }
}

function campaignDetailQueryKey(id: string) {
  return [...CAMPAIGNS_QUERY_KEY, id] as const
}

type SaveCampaignInput = {
  campaign: Campaign
  successMessage?: string
  afterSave?: () => void
}

type DeliveryInput = {
  campaign: Campaign
  kind: 'send' | 'schedule'
  recipientCount: number
}

type DeliveryPreparationInput = Omit<DeliveryInput, 'recipientCount'>

// Dashboard cards and charts are declared in this same page file.
type DashboardProps = {
  campaigns: Campaign[]
  dateRange: DateRange
  onEdit: (campaign: Campaign) => void
  onViewCampaigns: () => void
  onViewAnalytics: () => void
}

type Bucket = {
  label: string
  start: number
  end: number
  drafts: number
  sent: number
  scheduled: number
  other: number
  total: number
  withRecipients: number
}

type Stat = {
  title: string
  value: number
  icon: LucideIcon
  color: string
}

const COLORS = {
  pink: '#f71849',
  orange: '#ff8b21',
  yellow: '#ffd21c',
  lime: '#a8e600',
  violet: '#9867f6',
  purple: '#5a2b9d',
}

const formatNumber = (value: number) => new Intl.NumberFormat().format(value)

function campaignCreatedDate(campaign: Campaign): Date | null {
  // Some adapters only expose updatedAt. Prefer createdAt where available.
  const record = campaign as Campaign & { createdAt?: string | null }
  const value = record.createdAt || campaign.updatedAt
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function recipientCount(campaign: Campaign): number {
  const n = Number(campaign.recipients ?? 0)
  return Number.isFinite(n) ? Math.max(0, n) : 0
}

function getAudienceId(campaign: Campaign): string | null {
  const record = campaign as Campaign & { audienceId?: string | number | null }
  return record.audienceId === undefined || record.audienceId === null
    ? null
    : String(record.audienceId)
}

function getStatus(
  campaign: Campaign
): 'drafts' | 'sent' | 'scheduled' | 'other' {
  const status = String(campaign.status).toLowerCase()
  if (status === 'draft') return 'drafts'
  if (status === 'sent') return 'sent'
  if (status === 'scheduled') return 'scheduled'
  return 'other'
}

function getPeriodStart(range: DateRange, now: Date): number | null {
  if (range === 'all') return null
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  start.setDate(start.getDate() - (Number(range) - 1))
  return start.getTime()
}

function createBuckets(
  range: DateRange,
  campaigns: Campaign[],
  now: Date
): Bucket[] {
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1
  )
  const result: Bucket[] = []
  let start: Date
  let stepDays = 1

  if (range === 'all') {
    const firstTimestamp = campaigns
      .map(campaignCreatedDate)
      .filter((date): date is Date => date !== null)
      .reduce((min, date) => Math.min(min, date.getTime()), now.getTime())
    const first = new Date(firstTimestamp)
    start = new Date(first.getFullYear(), first.getMonth(), 1)
    while (start.getTime() < tomorrow.getTime()) {
      const next = new Date(start.getFullYear(), start.getMonth() + 1, 1)
      result.push({
        label: start.toLocaleDateString(undefined, {
          month: 'short',
          year: '2-digit',
        }),
        start: start.getTime(),
        end: next.getTime(),
        drafts: 0,
        sent: 0,
        scheduled: 0,
        other: 0,
        total: 0,
        withRecipients: 0,
      })
      start = next
    }
  } else {
    const days = Number(range)
    stepDays = range === '90' ? 7 : range === '30' ? 5 : 1
    start = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - days + 1
    )

    while (start.getTime() < tomorrow.getTime()) {
      const next = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate() + stepDays
      )
      result.push({
        label: start.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        }),
        start: start.getTime(),
        end: Math.min(next.getTime(), tomorrow.getTime()),
        drafts: 0,
        sent: 0,
        scheduled: 0,
        other: 0,
        total: 0,
        withRecipients: 0,
      })
      start = next
    }
  }

  for (const campaign of campaigns) {
    const date = campaignCreatedDate(campaign)
    if (!date) continue
    const timestamp = date.getTime()
    const bucket = result.find(
      (item) => timestamp >= item.start && timestamp < item.end
    )
    if (!bucket) continue
    bucket.total += 1
    bucket[getStatus(campaign)] += 1
    if (recipientCount(campaign) > 0) bucket.withRecipients += 1
  }

  return result
}

function SectionHeading({
  label,
  icon: Icon,
  color,
}: {
  label: string
  icon: LucideIcon
  color: string
}) {
  return (
    <div className='flex items-center gap-3'>
      <div
        className='flex size-9 shrink-0 items-center justify-center rounded-xl'
        style={{ color, backgroundColor: `${color}12` }}
      >
        <Icon className='size-[18px]' />
      </div>
      <span className='text-xs font-bold tracking-[.12em] whitespace-nowrap text-slate-500 uppercase dark:text-slate-400'>
        {label}
      </span>
      <div className='h-px flex-1 bg-slate-200 dark:bg-slate-800' />
    </div>
  )
}

function StatCard({ title, value, icon: Icon, color }: Stat) {
  return (
    <div
      className='relative flex min-h-[112px] flex-col justify-between overflow-hidden rounded-[18px] border border-slate-200 bg-white px-4 py-4 shadow-[0_2px_3px_rgba(16,24,40,0.10)] dark:border-slate-700 dark:bg-slate-900'
      style={{ borderTop: `2px solid ${color}` }}
    >
      <span className='pr-[52px] text-[10px] font-bold tracking-[.10em] text-slate-500 uppercase dark:text-slate-400'>
        {title}
      </span>
      <span className='mt-2 text-[28px] leading-none font-medium tracking-tight text-slate-950 dark:text-white'>
        {formatNumber(value)}
      </span>
      <span
        className='absolute top-4 right-4 flex size-[42px] items-center justify-center rounded-[14px] text-white shadow-[0_8px_18px_rgba(16,24,40,.14)]'
        style={{ backgroundColor: color }}
      >
        <Icon className='size-[18px]' strokeWidth={1.8} />
      </span>
    </div>
  )
}

function LegendPill({
  label,
  value,
  color,
}: {
  label: string
  value: number
  color: string
}) {
  return (
    <span className='inline-flex items-center gap-2 rounded-full border border-slate-200 bg-[#eef3f9] px-4 py-2 text-sm font-medium text-slate-500 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'>
      <span
        className='size-3 rounded-full'
        style={{ backgroundColor: color }}
      />
      {label}
      <strong className='ml-1 font-bold text-slate-950 dark:text-white'>
        {formatNumber(value)}
      </strong>
    </span>
  )
}

function ChartPanel({
  title,
  subtitle,
  children,
  legends,
}: {
  title: string
  subtitle: string
  children: ReactNode
  legends: { label: string; value: number; color: string }[]
}) {
  return (
    <section className='overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-[0_2px_5px_rgba(16,24,40,.09)] dark:border-slate-700 dark:bg-slate-900'>
      <div className='border-b border-slate-200 bg-[#f8fafc] px-6 py-7 sm:px-8 dark:border-slate-700 dark:bg-slate-800/50'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <h3 className='text-[24px] font-semibold tracking-tight text-slate-950 dark:text-white'>
              {title}
            </h3>
            <p className='mt-1 text-sm text-slate-500 dark:text-slate-400'>
              {subtitle}
            </p>
          </div>
          <span className='inline-flex items-center gap-2 rounded-full border border-slate-200 bg-[#eef3f9] px-4 py-2 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'>
            <TrendingUp className='size-4' /> Trend
          </span>
        </div>
        <div className='mt-6 flex flex-wrap gap-2'>
          {legends.map((legend) => (
            <LegendPill key={legend.label} {...legend} />
          ))}
        </div>
      </div>
      <div className='h-[330px] min-w-0 px-2 pt-6 pb-5 sm:h-[385px] sm:px-5'>
        {children}
      </div>
    </section>
  )
}

function EmptyState({ description }: { description: string }) {
  return (
    <div className='rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500 dark:border-slate-700'>
      {description}
    </div>
  )
}

function CampaignDetailPage({
  campaign,
  onBack,
  onReplicate,
  onViewReport,
}: {
  campaign: Campaign
  onBack: () => void
  onReplicate: (campaign: Campaign) => void
  onViewReport: (campaign: Campaign) => void
}) {
  const [tab, setTab] = useState<'preview' | 'html' | 'text' | 'details'>(
    'preview'
  )
  const signal =
    (campaign.subject || campaign.name || '63').match(/\d+/)?.[0] ?? '63'
  const html = campaign.body?.trim()
    ? campaign.body
    : '<div style="padding:32px;font-family:Arial,sans-serif;color:#111827;line-height:1.6"><p>Campaign content will appear here.</p></div>'

  return (
    <div className='space-y-6 px-1 pb-8'>
      <div className='flex flex-col gap-4 border-b border-slate-200 pb-4 md:flex-row md:items-center md:justify-between dark:border-slate-800'>
        <div className='flex items-center gap-3'>
          <button
            type='button'
            onClick={onBack}
            className='inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
          >
            <ArrowLeft className='size-4' />
            All campaigns
          </button>
        </div>

        <div className='flex items-center gap-2'>
          <Button variant='outline' onClick={() => onReplicate(campaign)}>
            Replicate
          </Button>
          <Button onClick={() => onViewReport(campaign)}>View report</Button>
        </div>
      </div>

      <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between'>
        <h2 className='text-2xl font-semibold tracking-tight text-slate-950 sm:text-4xl dark:text-white'>
          {campaign.subject || campaign.name}
        </h2>
        <span className='inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'>
          {campaign.status}
        </span>
      </div>

      <div className='flex flex-wrap gap-2 border-b border-slate-200 pb-2 dark:border-slate-800'>
        {[
          ['preview', 'Campaign Preview'],
          ['html', 'HTML Source'],
          ['text', 'Plain-Text Email'],
        ].map(([key, label]) => (
          <button
            key={key}
            type='button'
            onClick={() => setTab(key as 'preview' | 'html' | 'text')}
            className={`rounded-t-xl border px-3 py-2 text-sm font-medium transition-colors ${
              tab === key
                ? 'border-teal-500 bg-teal-50 text-teal-700 dark:border-teal-400 dark:bg-teal-950/40 dark:text-teal-300'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className='overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 p-4 dark:border-slate-800 dark:bg-slate-900'>
        {tab === 'preview' && (
          <div className='mx-auto max-w-5xl overflow-hidden rounded-[18px] bg-[#ff5e1a] p-4 sm:p-6'>
            <div className='mb-3 inline-flex rounded-md bg-slate-900/80 px-2.5 py-1 text-xs font-medium text-white'>
              {campaign.subject || 'Campaign preview'}
            </div>
            <div className='flex items-center justify-center pt-2 text-center text-slate-950'>
              <div>
                <div className='text-5xl leading-none font-black sm:text-7xl'>
                  {signal}
                </div>
                <div className='mt-3 text-2xl font-black tracking-tight sm:text-4xl'>
                  {campaign.name}
                </div>
              </div>
            </div>
            <div className='mt-8 rounded-xl bg-white/10 p-4 text-sm text-white/90'>
              <div className='font-medium'>Preview</div>
              <div className='mt-2 text-base'>
                {campaign.previewText || 'Email preview text appears here.'}
              </div>
            </div>
          </div>
        )}

        {tab === 'html' && (
          <div className='overflow-auto rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-700 dark:bg-slate-950'>
            <div dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        )}

        {tab === 'text' && (
          <div className='rounded-xl border border-slate-200 bg-white p-4 text-sm whitespace-pre-wrap dark:border-slate-700 dark:bg-slate-950'>
            {campaign.previewText ||
              campaign.body ||
              'No plain-text email available.'}
          </div>
        )}
      </div>
    </div>
  )
}

function CampaignOperationsDashboard({
  campaigns,
  dateRange,
  onEdit,
  onViewCampaigns,
  onViewAnalytics,
}: DashboardProps) {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'actions' | 'activity'
  >('overview')

  const { filtered, chartData, totals, actionable, recent } = useMemo(() => {
    const now = new Date()
    const start = getPeriodStart(dateRange, now)
    const filteredCampaigns = campaigns.filter((campaign) => {
      const date = campaignCreatedDate(campaign)
      if (!date) return dateRange === 'all'
      return (
        date.getTime() <= now.getTime() &&
        (start === null || date.getTime() >= start)
      )
    })
    const buckets = createBuckets(dateRange, filteredCampaigns, now)
    const recipients = filteredCampaigns.reduce(
      (sum, campaign) => sum + recipientCount(campaign),
      0
    )
    const audiences = new Set(
      filteredCampaigns.map(getAudienceId).filter(Boolean)
    )
    const drafts = filteredCampaigns.filter(
      (campaign) => getStatus(campaign) === 'drafts'
    )

    return {
      filtered: filteredCampaigns,
      chartData: buckets,
      totals: {
        total: filteredCampaigns.length,
        sent: filteredCampaigns.filter(
          (campaign) => getStatus(campaign) === 'sent'
        ).length,
        scheduled: filteredCampaigns.filter(
          (campaign) => getStatus(campaign) === 'scheduled'
        ).length,
        drafts: drafts.length,
        recipients,
        audiences: audiences.size,
        needsRecipients: drafts.filter(
          (campaign) => recipientCount(campaign) === 0
        ).length,
        other: filteredCampaigns.filter(
          (campaign) => getStatus(campaign) === 'other'
        ).length,
      },
      actionable: drafts.filter((campaign) => recipientCount(campaign) === 0),
      recent: [...filteredCampaigns].sort(
        (left, right) =>
          new Date(right.updatedAt ?? 0).getTime() -
          new Date(left.updatedAt ?? 0).getTime()
      ),
    }
  }, [campaigns, dateRange])

  const campaignStats: Stat[] = [
    {
      title: 'Campaigns created',
      value: totals.total,
      icon: Megaphone,
      color: COLORS.pink,
    },
    {
      title: 'Targeted recipient slots',
      value: totals.recipients,
      icon: UsersRound,
      color: COLORS.violet,
    },
    {
      title: 'Audiences targeted',
      value: totals.audiences,
      icon: Tags,
      color: COLORS.purple,
    },
    {
      title: 'Drafts missing recipients',
      value: totals.needsRecipients,
      icon: CircleAlert,
      color: COLORS.orange,
    },
  ]

  return (
    <div className='flex w-full min-w-0 flex-col gap-9 pb-8'>
      <div>
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div>
            <h2 className='text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white'>
              Marketing Operations Dashboard
            </h2>
            <p className='mt-3 max-w-2xl text-sm leading-relaxed text-slate-500 sm:text-base dark:text-slate-400'>
              Action-focused overview of campaigns, recipients, and delivery
              workflows. Currently showing{' '}
              {dateRangeLabels[dateRange].toLowerCase()}.
            </p>
          </div>
        </div>

        <div className='mt-9 flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800'>
          {(
            [
              ['overview', 'Overview'],
              ['actions', 'Action Center'],
              ['activity', 'Activity Feed'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type='button'
              onClick={() => setActiveTab(key)}
              className={`border-b-2 px-5 py-3 text-sm font-semibold transition-colors ${activeTab === key ? 'border-slate-900 text-slate-950 dark:border-white dark:text-white' : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'overview' && (
        <>
          <section className='space-y-5'>
            <SectionHeading
              label='Campaign growth'
              icon={TrendingUp}
              color={COLORS.pink}
            />
            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4'>
              {campaignStats.map((stat) => (
                <StatCard key={stat.title} {...stat} />
              ))}
            </div>
          </section>

          <ChartPanel
            title='Campaign Creation Over Time'
            subtitle='Campaigns grouped by creation date and current delivery status'
            legends={[
              { label: 'Drafts', value: totals.drafts, color: COLORS.pink },
              { label: 'Sent', value: totals.sent, color: COLORS.orange },
              {
                label: 'Scheduled',
                value: totals.scheduled,
                color: COLORS.violet,
              },
              { label: 'Other', value: totals.other, color: COLORS.purple },
            ]}
          >
            <ResponsiveContainer width='100%' height='100%'>
              <LineChart
                data={chartData}
                margin={{ top: 12, right: 16, bottom: 0, left: -23 }}
              >
                <CartesianGrid stroke='transparent' />
                <XAxis
                  dataKey='label'
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#98a2b3', fontSize: 12 }}
                  minTickGap={18}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#98a2b3', fontSize: 12 }}
                  width={45}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 14,
                    border: '1px solid #eaecf0',
                    boxShadow: '0 6px 25px #00000012',
                  }}
                />
                <Line
                  type='monotone'
                  dataKey='drafts'
                  name='Drafts'
                  stroke={COLORS.pink}
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type='monotone'
                  dataKey='sent'
                  name='Sent'
                  stroke={COLORS.orange}
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type='monotone'
                  dataKey='scheduled'
                  name='Scheduled'
                  stroke={COLORS.violet}
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type='monotone'
                  dataKey='other'
                  name='Other'
                  stroke={COLORS.purple}
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartPanel>

          <ChartPanel
            title='Campaigns & Delivery Activity'
            subtitle='Campaign creation volume (bars) compared with sent campaign count (line)'
            legends={[
              {
                label: 'Campaigns created',
                value: totals.total,
                color: COLORS.lime,
              },
              {
                label: 'Sent campaigns',
                value: totals.sent,
                color: COLORS.pink,
              },
            ]}
          >
            <ResponsiveContainer width='100%' height='100%'>
              <ComposedChart
                data={chartData}
                margin={{ top: 12, right: 16, bottom: 0, left: -23 }}
              >
                <CartesianGrid stroke='transparent' />
                <XAxis
                  dataKey='label'
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#98a2b3', fontSize: 12 }}
                  minTickGap={18}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#98a2b3', fontSize: 12 }}
                  width={45}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 14,
                    border: '1px solid #eaecf0',
                    boxShadow: '0 6px 25px #00000012',
                  }}
                />
                <Bar
                  dataKey='total'
                  name='Campaigns created'
                  fill={COLORS.lime}
                  maxBarSize={40}
                  radius={[5, 5, 0, 0]}
                />
                <Line
                  type='monotone'
                  dataKey='sent'
                  name='Sent campaigns'
                  stroke={COLORS.pink}
                  strokeWidth={3.5}
                  dot={{ r: 3, fill: COLORS.pink }}
                  activeDot={{ r: 5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartPanel>

          <div className='flex flex-wrap justify-end gap-3'>
            <button
              type='button'
              onClick={onViewCampaigns}
              className='inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
            >
              View all campaigns <ArrowUpRight className='size-4' />
            </button>
            <button
              type='button'
              onClick={onViewAnalytics}
              className='inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
            >
              Detailed analytics <ArrowUpRight className='size-4' />
            </button>
          </div>
        </>
      )}

      {activeTab === 'actions' && (
        <section className='space-y-5'>
          <SectionHeading
            label='Needs attention'
            icon={CircleAlert}
            color={COLORS.orange}
          />
          <p className='text-sm text-slate-500'>
            Draft campaigns that have no recipient count assigned in the
            selected period.
          </p>
          {actionable.length === 0 ? (
            <EmptyState description='No drafts missing recipients in this period.' />
          ) : (
            <div className='space-y-3'>
              {actionable.map((campaign) => (
                <div
                  key={campaign.id}
                  className='flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900'
                >
                  <div>
                    <p className='font-semibold text-slate-950 dark:text-white'>
                      {campaign.name}
                    </p>
                    <p className='mt-1 text-xs text-slate-500'>
                      Draft · Recipients not selected
                    </p>
                  </div>
                  <button
                    type='button'
                    onClick={() => onEdit(campaign)}
                    className='rounded-xl px-4 py-2 text-sm font-semibold text-white'
                    style={{ backgroundColor: COLORS.pink }}
                  >
                    Edit campaign
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'activity' && (
        <section className='space-y-5'>
          <SectionHeading
            label='Recent campaign activity'
            icon={Clock3}
            color={COLORS.purple}
          />
          {recent.length === 0 ? (
            <EmptyState description='No campaign activity in this period.' />
          ) : (
            <div className='overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'>
              {recent.slice(0, 15).map((campaign, index) => (
                <div
                  key={campaign.id}
                  className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${index ? 'border-t border-slate-100 dark:border-slate-800' : ''}`}
                >
                  <div>
                    <p className='font-semibold text-slate-950 dark:text-white'>
                      {campaign.name}
                    </p>
                    <p className='mt-1 text-xs text-slate-500 capitalize'>
                      {campaign.status} ·{' '}
                      {formatNumber(recipientCount(campaign))} recipients ·
                      Updated{' '}
                      {new Date(campaign.updatedAt ?? 0).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    type='button'
                    onClick={() => onEdit(campaign)}
                    className='text-sm font-semibold hover:underline'
                    style={{ color: COLORS.pink }}
                  >
                    Open
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
      <p className='text-xs leading-relaxed text-slate-400'>
        Charts count campaigns by creation date and their current status.
        Recipient slots are the sum of per-campaign targets, not unique contacts
        or confirmed deliveries.
        {filtered.some((campaign) => !getAudienceId(campaign))
          ? ' Campaigns without an audience assignment are excluded from “Audiences targeted.”'
          : ''}
      </p>
    </div>
  )
}

export function MailchimpHome() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const queryClient = useQueryClient()
  const [dateRange, setDateRange] = useState<DateRange>('30')
  const [pendingDelete, setPendingDelete] = useState<Campaign | null>(null)
  const [pendingDelivery, setPendingDelivery] = useState<DeliveryInput | null>(
    null
  )
  const [settingsDraft, setSettingsDraft] = useState<Campaign | null>(null)
  const [campaignOverrides, setCampaignOverrides] = useState<
    Record<string, Partial<Campaign>>
  >({})
  const campaignOverridesRef = useRef(campaignOverrides)
  const standaloneTemplateLibrary =
    search.page === 'templates' && !search.campaignId
  const remoteWorkspaceActive = !(
    search.page === 'overview' && search.tab === 'audience'
  )
  const campaignWorkspaceActive =
    remoteWorkspaceActive && !standaloneTemplateLibrary

  useEffect(() => {
    if (search.tab !== 'audience') return
    void navigate({
      to: '/mailchimp-dashboard/audience/tags',
      replace: true,
    })
  }, [navigate, search.tab])

  const campaignsQuery = useQuery({
    queryKey: CAMPAIGNS_QUERY_KEY,
    queryFn: listCampaigns,
    enabled: campaignWorkspaceActive,
  })
  const audiencesQuery = useQuery({
    queryKey: AUDIENCES_QUERY_KEY,
    queryFn: listAudiences,
    enabled: campaignWorkspaceActive,
  })
  const contactsQuery = useQuery({
    queryKey: CONTACTS_QUERY_KEY,
    queryFn: listContacts,
    enabled: campaignWorkspaceActive,
    staleTime: 0,
    refetchOnMount: 'always',
    retry: 1,
  })
  const templatesQuery = useQuery({
    queryKey: TEMPLATES_QUERY_KEY,
    queryFn: listTemplates,
    enabled: remoteWorkspaceActive,
  })
  const requiresCampaign = search.page === 'editor' || search.page === 'details'
  const shouldLoadCampaignDetail =
    Boolean(search.campaignId) &&
    (requiresCampaign || search.page === 'templates')
  const campaignDetailQuery = useQuery({
    queryKey: campaignDetailQueryKey(search.campaignId ?? 'none'),
    queryFn: () => getCampaign(search.campaignId!),
    enabled: shouldLoadCampaignDetail,
  })

  const audiences = useMemo(
    () => (audiencesQuery.data ?? []).map(toCampaignAudience),
    [audiencesQuery.data]
  )
  const templates = useMemo(
    () => (templatesQuery.data ?? []).map(toEmailTemplate),
    [templatesQuery.data]
  )
  const serverCampaigns = useMemo(
    () =>
      (campaignsQuery.data ?? []).map((campaign) =>
        toCampaign(campaign, audiences)
      ),
    [audiences, campaignsQuery.data]
  )
  const campaigns = useMemo(
    () =>
      serverCampaigns.map((campaign) => ({
        ...campaign,
        ...campaignOverrides[campaign.id],
      })),
    [campaignOverrides, serverCampaigns]
  )
  const selectedServerCampaign = useMemo(() => {
    if (!search.campaignId) return null
    if (campaignDetailQuery.data)
      return toCampaign(campaignDetailQuery.data, audiences)
    return (
      serverCampaigns.find((campaign) => campaign.id === search.campaignId) ??
      null
    )
  }, [audiences, campaignDetailQuery.data, search.campaignId, serverCampaigns])
  const selectedCampaign = useMemo(
    () =>
      selectedServerCampaign
        ? {
            ...selectedServerCampaign,
            ...campaignOverrides[selectedServerCampaign.id],
          }
        : null,
    [campaignOverrides, selectedServerCampaign]
  )
  const campaignTagsQuery = useMarketingTags(
    selectedCampaign?.audienceId,
    Boolean(selectedCampaign)
  )

  function goTo(
    tab: MailchimpTab,
    page: CampaignPage = 'overview',
    campaignId?: string
  ) {
    navigate({
      search: {
        tab,
        page,
        campaignId,
      },
    })
  }

  function clearCampaignOverride(id: string) {
    const rest = { ...campaignOverridesRef.current }
    delete rest[id]
    campaignOverridesRef.current = rest
    setCampaignOverrides(rest)
  }

  function updateCampaignDraft(id: string, patch: Partial<Campaign>) {
    const next = {
      ...campaignOverridesRef.current,
      [id]: {
        ...campaignOverridesRef.current[id],
        ...patch,
        updatedAt: new Date().toISOString(),
      },
    }
    campaignOverridesRef.current = next
    setCampaignOverrides(next)
  }

  function withCampaignPatch(
    campaign: Campaign,
    patch: Partial<Campaign>
  ): Campaign {
    return {
      ...campaign,
      ...patch,
      updatedAt: new Date().toISOString(),
    }
  }

  function getCurrentCampaign(campaign: Campaign): Campaign {
    return {
      ...campaign,
      ...campaignOverridesRef.current[campaign.id],
    }
  }

  const createMutation = useMutation({
    mutationFn: async (input: CampaignCreateInput) => {
      let audienceId = input.audienceId || audiences[0]?.id

      if (!audienceId) {
        const audience = await createAudience({
          name: `Campaign audience ${new Date().toLocaleDateString()}`,
          description: 'Default audience created while starting a campaign.',
          defaultSenderName: input.senderName,
          defaultSenderEmail: input.senderEmail,
          replyToEmail: input.senderEmail,
        })
        if (!audience) {
          throw new TypeError('Murika did not return the new audience')
        }
        audienceId = audience.id
        await queryClient.invalidateQueries({ queryKey: AUDIENCES_QUERY_KEY })
      }

      const resolvedInput = { ...input, audienceId }
      return {
        input: resolvedInput,
        campaign: await createCampaign(toCreateCampaignDto(resolvedInput)),
      }
    },
    onSuccess: async ({ campaign, input }) => {
      if (campaign) {
        queryClient.setQueryData(campaignDetailQueryKey(campaign.id), campaign)
      }
      await queryClient.invalidateQueries({ queryKey: CAMPAIGNS_QUERY_KEY })

      const refreshed =
        queryClient.getQueryData<CampaignDTO[]>(CAMPAIGNS_QUERY_KEY) ?? []
      const created =
        campaign ??
        [...refreshed]
          .sort(
            (left, right) =>
              new Date(right.createdAt ?? 0).getTime() -
              new Date(left.createdAt ?? 0).getTime()
          )
          .find(
            (item) =>
              item.name === input.name && item.audienceId === input.audienceId
          )

      toast.success('Campaign draft created')
      goTo('campaigns', created ? 'editor' : 'overview', created?.id)
    },
    onError: () => toast.error('Campaign could not be created'),
  })

  const saveMutation = useMutation({
    mutationFn: async ({ campaign }: SaveCampaignInput) => ({
      id: campaign.id,
      campaign: await updateCampaignApi(
        campaign.id,
        toUpdateCampaignDto(campaign)
      ),
    }),
    onSuccess: async ({ id, campaign }, variables) => {
      if (campaign) {
        queryClient.setQueryData(campaignDetailQueryKey(id), campaign)
        queryClient.setQueryData<CampaignDTO[]>(
          CAMPAIGNS_QUERY_KEY,
          (current) =>
            current?.map((item) => (item.id === id ? campaign : item)) ?? []
        )
      }

      await queryClient.invalidateQueries({ queryKey: CAMPAIGNS_QUERY_KEY })
      clearCampaignOverride(id)
      if (variables.successMessage) toast.success(variables.successMessage)
      variables.afterSave?.()
    },
  })

  const testMutation = useMutation({
    mutationFn: async ({
      campaign,
      email,
    }: {
      campaign: Campaign
      email: string
    }) => {
      await updateCampaignApi(campaign.id, toUpdateCampaignDto(campaign))
      return sendCampaignTest(campaign.id, { email })
    },
    onSuccess: async (_result, variables) => {
      clearCampaignOverride(variables.campaign.id)
      await queryClient.invalidateQueries({
        queryKey: campaignDetailQueryKey(variables.campaign.id),
      })
      toast.success(`Test email sent to ${variables.email}`)
    },
    onError: () => toast.error('Test email could not be sent'),
  })

  const createTemplateMutation = useMutation({
    mutationFn: (template: Omit<EmailTemplate, 'id'>) =>
      createTemplate(toTemplateDto(template)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: TEMPLATES_QUERY_KEY })
      toast.success('Template created')
    },
    onError: () => toast.error('Template could not be created'),
  })

  const updateTemplateMutation = useMutation({
    mutationFn: (template: EmailTemplate) =>
      updateTemplate(template.id, toTemplateDto(template)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: TEMPLATES_QUERY_KEY })
      toast.success('Template updated')
    },
    onError: () => toast.error('Template could not be updated'),
  })

  const deleteTemplateMutation = useMutation({
    mutationFn: (template: EmailTemplate) => deleteTemplate(template.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: TEMPLATES_QUERY_KEY })
      toast.success('Template deleted')
    },
    onError: () => toast.error('Template could not be deleted'),
  })

  const duplicateMutation = useMutation({
    mutationFn: async (source: Campaign) => ({
      source,
      campaign: await duplicateCampaign(source.id),
    }),
    onSuccess: async ({ source, campaign }) => {
      if (campaign) {
        queryClient.setQueryData(campaignDetailQueryKey(campaign.id), campaign)
      }
      await queryClient.invalidateQueries({ queryKey: CAMPAIGNS_QUERY_KEY })

      const refreshed =
        queryClient.getQueryData<CampaignDTO[]>(CAMPAIGNS_QUERY_KEY) ?? []
      const duplicate =
        campaign ??
        [...refreshed]
          .filter((item) => item.id !== source.id)
          .sort(
            (left, right) =>
              new Date(right.createdAt ?? 0).getTime() -
              new Date(left.createdAt ?? 0).getTime()
          )
          .find(
            (item) =>
              item.name.includes(source.name) &&
              item.audienceId === source.audienceId
          )

      toast.success('Campaign duplicated')
      if (duplicate) goTo('campaigns', 'editor', duplicate.id)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (campaign: Campaign) => deleteCampaign(campaign.id),
    onSuccess: async (_result, campaign) => {
      clearCampaignOverride(campaign.id)
      setPendingDelete(null)
      await queryClient.invalidateQueries({ queryKey: CAMPAIGNS_QUERY_KEY })
      toast.success('Campaign deleted')
    },
  })

  const deliveryPreparationMutation = useMutation({
    mutationFn: async ({ campaign, kind }: DeliveryPreparationInput) => {
      await updateCampaignApi(campaign.id, toUpdateCampaignDto(campaign))
      const preview = await previewCampaignRecipients(campaign.id)

      return {
        campaign: { ...campaign, recipients: preview.total },
        kind,
        recipientCount: preview.total,
      } satisfies DeliveryInput
    },
    onSuccess: (delivery) => setPendingDelivery(delivery),
    onError: () =>
      toast.error(
        'Recipients could not be verified. Review the selected contacts and try again.'
      ),
  })

  const deliveryMutation = useMutation({
    mutationFn: async ({ campaign, kind }: DeliveryInput) => {
      await updateCampaignApi(campaign.id, toUpdateCampaignDto(campaign))

      if (kind === 'schedule') {
        if (!campaign.scheduledFor) {
          throw new TypeError('A scheduled delivery time is required')
        }
        return scheduleCampaign(campaign.id, {
          scheduledAt: campaign.scheduledFor,
        })
      }

      return sendCampaign(campaign.id)
    },
    onSuccess: async (result, variables) => {
      clearCampaignOverride(variables.campaign.id)
      setPendingDelivery(null)
      await queryClient.invalidateQueries({ queryKey: CAMPAIGNS_QUERY_KEY })

      const campaignId = variables.campaign.id
      const returnedCampaign =
        result.campaign?.id === campaignId ? result.campaign : undefined
      const fallbackStatus =
        variables.kind === 'schedule' ? 'SCHEDULED' : 'SENDING'
      const updatedAt = new Date().toISOString()
      const applyDeliveryStatus = (campaign: CampaignDTO): CampaignDTO => {
        const returnedStatus = String(
          returnedCampaign?.status ?? ''
        ).toUpperCase()
        const refreshedStatus = String(campaign.status ?? '').toUpperCase()
        const status =
          returnedStatus && returnedStatus !== 'DRAFT'
            ? returnedCampaign!.status
            : refreshedStatus && refreshedStatus !== 'DRAFT'
              ? campaign.status
              : fallbackStatus

        return {
          ...campaign,
          status,
          updatedAt: returnedCampaign?.updatedAt ?? updatedAt,
          ...(returnedCampaign?.scheduledAt
            ? { scheduledAt: returnedCampaign.scheduledAt }
            : {}),
          ...(returnedCampaign?.sentAt
            ? { sentAt: returnedCampaign.sentAt }
            : {}),
        }
      }

      queryClient.setQueryData<CampaignDTO[]>(
        CAMPAIGNS_QUERY_KEY,
        (current) =>
          current?.map((campaign) =>
            campaign.id === campaignId
              ? applyDeliveryStatus(campaign)
              : campaign
          ) ?? []
      )
      queryClient.setQueryData<CampaignDTO>(
        campaignDetailQueryKey(campaignId),
        (current) => (current ? applyDeliveryStatus(current) : current)
      )

      toast.success(
        variables.kind === 'schedule'
          ? 'Campaign scheduled'
          : 'Campaign queued for sending'
      )
      goTo('campaigns')
    },
  })

  useEffect(() => {
    if (requiresCampaign && !search.campaignId) {
      navigate({
        replace: true,
        search: { tab: 'campaigns', page: 'overview', campaignId: undefined },
      })
      return
    }

    if (search.page !== 'overview' && search.tab !== 'campaigns') {
      navigate({
        replace: true,
        search: { ...search, tab: 'campaigns' },
      })
    }
  }, [navigate, requiresCampaign, search, selectedCampaign])

  const rangedCampaigns = useMemo(() => {
    if (dateRange === 'all') return campaigns
    const start = new Date()
    start.setDate(start.getDate() - Number(dateRange))
    return campaigns.filter(
      (campaign) => new Date(campaign.updatedAt).getTime() >= start.getTime()
    )
  }, [campaigns, dateRange])

  function beginCampaign(input: CampaignCreateInput) {
    if (!createMutation.isPending) createMutation.mutate(input)
  }

  function replicateCampaign(source: Campaign) {
    if (!duplicateMutation.isPending) duplicateMutation.mutate(source)
  }

  function openCampaignReport(campaign: Campaign) {
    void getCampaignAnalytics(campaign.id)
      .then((analytics) => {
        queryClient.setQueryData(
          ['marketing', 'campaign-analytics', campaign.id],
          analytics
        )
        toast.success('Campaign analytics loaded')
      })
      .catch(() => {
        toast.error('Campaign analytics could not be loaded')
      })
      .finally(() => {
        goTo('campaigns', 'analytics')
      })
  }

  function applyTemplate(template: EmailTemplate) {
    if (!selectedCampaign) return
    const currentCampaign = getCurrentCampaign(selectedCampaign)
    const nextCampaign = withCampaignPatch(currentCampaign, {
      templateId: template.id,
      body: template.plainText || template.body,
      emailHtml: template.html,
      templateBlocks: template.blocks,
      subject: currentCampaign.subject || template.headline,
      previewText: currentCampaign.previewText || template.description,
    })
    updateCampaignDraft(selectedCampaign.id, nextCampaign)
    saveMutation.mutate({
      campaign: nextCampaign,
      successMessage: `${template.name} applied`,
      afterSave: () => goTo('campaigns', 'editor', selectedCampaign.id),
    })
  }

  function pageTitle() {
    if (search.page === 'create') return 'Create'
    if (search.page === 'editor')
      return selectedCampaign?.name ?? 'Campaign setup'
    if (search.page === 'details')
      return selectedCampaign?.name ?? 'Campaign details'
    if (search.page === 'templates') return 'Email templates'
    if (search.page === 'analytics') return 'Campaign analytics'
    if (search.tab === 'audience') return 'Audience'
    if (search.tab === 'campaigns') return 'Campaigns'
    return 'Murika mail system'
  }

  const showWorkspaceActions = search.page === 'overview'
  const remoteWorkspaceLoading =
    campaignWorkspaceActive &&
    (campaignsQuery.isLoading ||
      audiencesQuery.isLoading ||
      (shouldLoadCampaignDetail &&
        campaignDetailQuery.isLoading &&
        !selectedCampaign))
  const remoteWorkspaceError =
    campaignWorkspaceActive &&
    (campaignsQuery.isError ||
      audiencesQuery.isError ||
      (shouldLoadCampaignDetail &&
        campaignDetailQuery.isError &&
        !selectedCampaign))
  const remoteWorkspaceReady =
    !campaignWorkspaceActive ||
    (!remoteWorkspaceLoading && !remoteWorkspaceError)

  return (
    <>
      <Header fixed>
        <div className='flex min-w-0 items-center gap-2'>
          <div className='hidden size-8 items-center justify-center rounded-lg bg-secondary sm:flex'>
            {search.tab === 'audience' ? (
              <UsersRound className='size-4' />
            ) : (
              <Megaphone className='size-4' />
            )}
          </div>
          <h1 className='truncate text-base font-semibold sm:text-lg'>
            {pageTitle()}
          </h1>
        </div>

        <div className='ms-auto flex items-center gap-2'>
          {showWorkspaceActions && (
            <>
              <Select
                value={dateRange}
                onValueChange={(value) => setDateRange(value as DateRange)}
              >
                <SelectTrigger
                  className='hidden min-w-36 md:flex'
                  aria-label='Campaign date range'
                >
                  <CalendarDays />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='7'>Last 7 days</SelectItem>
                  <SelectItem value='30'>Last 30 days</SelectItem>
                  <SelectItem value='90'>Last 90 days</SelectItem>
                  <SelectItem value='all'>All time</SelectItem>
                </SelectContent>
              </Select>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant='outline' className='hidden lg:inline-flex'>
                    Quick actions
                    <ChevronDown />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-52'>
                  <DropdownMenuItem onSelect={() => goTo('home')}>
                    <LayoutDashboard />
                    Campaign home
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => goTo('campaigns')}>
                    <Megaphone />
                    All campaigns
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() =>
                      void navigate({
                        to: '/mailchimp-dashboard/audience/tags',
                      })
                    }
                  >
                    <Tags />
                    Audience tags
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => goTo('campaigns', 'analytics')}
                  >
                    <BarChart3 />
                    View analytics
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='mc-page-enter flex flex-1 flex-col gap-6'>
        {remoteWorkspaceLoading && (
          <div className='flex flex-1 flex-col items-center justify-center rounded-2xl border bg-card px-6 py-20 text-center shadow-sm'>
            <LoaderCircle className='mb-4 size-8 animate-spin text-muted-foreground' />
            <h2 className='text-lg font-semibold'>
              Loading campaign workspace
            </h2>
            <p className='mt-1 text-sm text-muted-foreground'>
              Syncing campaigns and audiences from Murika Marketing.
            </p>
          </div>
        )}

        {remoteWorkspaceError && (
          <div className='flex flex-1 flex-col items-center justify-center rounded-2xl border bg-card px-6 py-20 text-center shadow-sm'>
            <Megaphone className='mb-4 size-9 text-muted-foreground' />
            <h2 className='text-lg font-semibold'>Campaign data unavailable</h2>
            <p className='mt-1 max-w-md text-sm text-muted-foreground'>
              Murika Marketing could not load the campaign workspace. Check your
              connection and try again.
            </p>
            <Button
              className='mt-5'
              onClick={() => {
                void campaignsQuery.refetch()
                void audiencesQuery.refetch()
                if (shouldLoadCampaignDetail) void campaignDetailQuery.refetch()
              }}
            >
              <RefreshCw />
              Try again
            </Button>
          </div>
        )}

        {remoteWorkspaceReady && search.page === 'create' && (
          <CampaignCreatePage
            campaigns={campaigns}
            audiences={audiences}
            loadingAudiences={audiencesQuery.isLoading}
            submitting={createMutation.isPending}
            onBegin={beginCampaign}
            onReplicate={replicateCampaign}
            onBack={() => goTo('campaigns')}
          />
        )}

        {remoteWorkspaceReady &&
          search.page === 'details' &&
          selectedCampaign && (
            <CampaignDetailPage
              campaign={selectedCampaign}
              onBack={() => goTo('campaigns')}
              onReplicate={replicateCampaign}
              onViewReport={openCampaignReport}
            />
          )}

        {remoteWorkspaceReady &&
          search.page === 'editor' &&
          selectedCampaign && (
            <CampaignEditor
              campaign={selectedCampaign}
              audiences={audiences}
              contacts={contactsQuery.data ?? []}
              tags={campaignTagsQuery.data ?? []}
              loadingAudiences={audiencesQuery.isLoading}
              loadingContacts={contactsQuery.isLoading}
              loadingTags={campaignTagsQuery.isLoading}
              contactsError={contactsQuery.isError}
              tagsError={campaignTagsQuery.isError}
              onReloadContacts={() => {
                void contactsQuery.refetch()
              }}
              onReloadTags={() => {
                void campaignTagsQuery.refetch()
              }}
              saving={saveMutation.isPending}
              sending={
                (deliveryPreparationMutation.isPending &&
                  deliveryPreparationMutation.variables?.kind === 'send') ||
                (deliveryMutation.isPending &&
                  deliveryMutation.variables?.kind === 'send')
              }
              scheduling={
                (deliveryPreparationMutation.isPending &&
                  deliveryPreparationMutation.variables?.kind === 'schedule') ||
                (deliveryMutation.isPending &&
                  deliveryMutation.variables?.kind === 'schedule')
              }
              testing={testMutation.isPending}
              onUpdate={(patch) =>
                updateCampaignDraft(selectedCampaign.id, patch)
              }
              onSave={() =>
                saveMutation.mutate({
                  campaign: getCurrentCampaign(selectedCampaign),
                  successMessage: 'Campaign saved',
                })
              }
              onSend={() =>
                deliveryPreparationMutation.mutate({
                  campaign: getCurrentCampaign(selectedCampaign),
                  kind: 'send',
                })
              }
              onSchedule={() =>
                deliveryPreparationMutation.mutate({
                  campaign: getCurrentCampaign(selectedCampaign),
                  kind: 'schedule',
                })
              }
              onSendTest={(email) =>
                testMutation.mutate({
                  campaign: getCurrentCampaign(selectedCampaign),
                  email,
                })
              }
              onChooseTemplate={() =>
                goTo('campaigns', 'templates', selectedCampaign.id)
              }
              onBack={() => {
                const campaign = getCurrentCampaign(selectedCampaign)
                if (campaignOverridesRef.current[campaign.id]) {
                  saveMutation.mutate({
                    campaign,
                    successMessage: 'Campaign saved',
                    afterSave: () => goTo('campaigns'),
                  })
                  return
                }
                goTo('campaigns')
              }}
              onOpenSettings={() => setSettingsDraft({ ...selectedCampaign })}
            />
          )}

        {remoteWorkspaceReady &&
          search.page === 'templates' &&
          (!search.campaignId || selectedCampaign) && (
            <TemplateLibrary
              campaign={selectedCampaign ?? undefined}
              templates={templates}
              loading={templatesQuery.isLoading}
              error={templatesQuery.isError}
              mutating={
                createTemplateMutation.isPending ||
                updateTemplateMutation.isPending ||
                deleteTemplateMutation.isPending ||
                saveMutation.isPending
              }
              testing={testMutation.isPending}
              onUseTemplate={selectedCampaign ? applyTemplate : undefined}
              onSendTemplateTest={
                selectedCampaign
                  ? async (template, email) => {
                      const campaign = getCurrentCampaign(selectedCampaign)
                      await testMutation.mutateAsync({
                        email,
                        campaign: {
                          ...campaign,
                          subject: campaign.subject.trim() || template.name,
                          previewText:
                            campaign.previewText.trim() || template.description,
                          body: template.plainText,
                          emailHtml: template.html,
                          templateBlocks: template.blocks,
                        },
                      })
                    }
                  : undefined
              }
              onCreateTemplate={async (template) => {
                await createTemplateMutation.mutateAsync(template)
              }}
              onUpdateTemplate={async (template) => {
                await updateTemplateMutation.mutateAsync(template)
              }}
              onSaveCampaignDesign={
                selectedCampaign
                  ? async (template) => {
                      const campaign = getCurrentCampaign(selectedCampaign)
                      const nextCampaign = withCampaignPatch(campaign, {
                        body: template.plainText || template.body,
                        emailHtml: template.html,
                        templateBlocks: template.blocks,
                        subject: campaign.subject || template.headline,
                        previewText:
                          campaign.previewText || template.description,
                      })
                      updateCampaignDraft(campaign.id, nextCampaign)
                      try {
                        await saveMutation.mutateAsync({
                          campaign: nextCampaign,
                          successMessage: 'Campaign design saved',
                        })
                      } catch (error) {
                        toast.error('Campaign design could not be saved')
                        throw error
                      }
                    }
                  : undefined
              }
              onDeleteTemplate={async (template) => {
                await deleteTemplateMutation.mutateAsync(template)
              }}
              onGetTemplate={async (id) => {
                const template = await getTemplate(id)
                return template ? toEmailTemplate(template) : null
              }}
              onBack={() =>
                selectedCampaign
                  ? goTo('campaigns', 'editor', selectedCampaign.id)
                  : goTo('campaigns')
              }
            />
          )}

        {remoteWorkspaceReady && search.page === 'analytics' && (
          <CampaignAnalytics
            campaigns={rangedCampaigns}
            rangeLabel={dateRangeLabels[dateRange]}
            onBack={() => goTo('campaigns')}
          />
        )}

        {remoteWorkspaceReady &&
          (search.page === 'editor' ||
            search.page === 'details' ||
            (search.page === 'templates' && Boolean(search.campaignId))) &&
          !selectedCampaign && (
            <div className='flex flex-1 flex-col items-center justify-center rounded-2xl border bg-card px-6 py-20 text-center shadow-sm'>
              <Megaphone className='mb-4 size-9 text-muted-foreground' />
              <h2 className='text-lg font-semibold'>Campaign not found</h2>
              <p className='mt-1 max-w-sm text-sm text-muted-foreground'>
                The draft may have been removed or the link is no longer
                available.
              </p>
              <Button className='mt-5' onClick={() => goTo('campaigns')}>
                Return to campaigns
              </Button>
            </div>
          )}

        {remoteWorkspaceReady &&
          search.page === 'overview' &&
          search.tab === 'home' && (
            <CampaignOperationsDashboard
              campaigns={campaigns}
              dateRange={dateRange}
              onEdit={(campaign) =>
                campaign.status === 'sent' || campaign.status === 'sending'
                  ? goTo('campaigns', 'details', campaign.id)
                  : goTo('campaigns', 'editor', campaign.id)
              }
              onViewCampaigns={() => goTo('campaigns')}
              onViewAnalytics={() => goTo('campaigns', 'analytics')}
            />
          )}

        {remoteWorkspaceReady &&
          search.page === 'overview' &&
          search.tab === 'campaigns' && (
            <CampaignsPage
              campaigns={rangedCampaigns}
              onCreate={() => goTo('campaigns', 'create')}
              onEdit={(campaign) =>
                campaign.status === 'sent' || campaign.status === 'sending'
                  ? goTo('campaigns', 'details', campaign.id)
                  : goTo('campaigns', 'editor', campaign.id)
              }
              onDuplicate={replicateCampaign}
              onDelete={setPendingDelete}
              onViewReport={openCampaignReport}
              onViewAnalytics={() => goTo('campaigns', 'analytics')}
            />
          )}
      </Main>

      <Dialog
        open={settingsDraft !== null}
        onOpenChange={(open) => {
          if (!open) setSettingsDraft(null)
        }}
      >
        <DialogContent className='sm:max-w-xl'>
          <DialogHeader>
            <DialogTitle>Edit campaign details</DialogTitle>
            <DialogDescription>
              Update the internal name and inbox details for this campaign.
            </DialogDescription>
          </DialogHeader>
          {settingsDraft && (
            <div className='space-y-4'>
              <div className='space-y-2'>
                <label htmlFor='campaign-name' className='text-sm font-medium'>
                  Campaign name
                </label>
                <Input
                  id='campaign-name'
                  value={settingsDraft.name}
                  onChange={(event) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      name: event.target.value,
                    })
                  }
                  maxLength={150}
                />
              </div>
              <div className='space-y-2'>
                <label
                  htmlFor='campaign-subject'
                  className='text-sm font-medium'
                >
                  Subject line
                </label>
                <Input
                  id='campaign-subject'
                  value={settingsDraft.subject}
                  onChange={(event) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      subject: event.target.value,
                    })
                  }
                  placeholder='Give your email a subject'
                  maxLength={200}
                />
              </div>
              <div className='space-y-2'>
                <label
                  htmlFor='campaign-preview'
                  className='text-sm font-medium'
                >
                  Preview text
                </label>
                <Input
                  id='campaign-preview'
                  value={settingsDraft.previewText}
                  onChange={(event) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      previewText: event.target.value,
                    })
                  }
                  placeholder='A short summary shown after the subject'
                  maxLength={200}
                />
              </div>
              <div className='space-y-2'>
                <label htmlFor='campaign-body' className='text-sm font-medium'>
                  Email content
                </label>
                <Textarea
                  id='campaign-body'
                  value={settingsDraft.body}
                  onChange={(event) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      body: event.target.value,
                    })
                  }
                  placeholder='What would you like to share with your audience?'
                  rows={7}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant='outline' onClick={() => setSettingsDraft(null)}>
              Cancel
            </Button>
            <Button
              disabled={!settingsDraft?.name.trim() || saveMutation.isPending}
              onClick={() => {
                if (!settingsDraft) return
                const nextCampaign = withCampaignPatch(
                  getCurrentCampaign(settingsDraft),
                  {
                    name: settingsDraft.name.trim(),
                    subject: settingsDraft.subject,
                    previewText: settingsDraft.previewText,
                    body: settingsDraft.body,
                  }
                )
                updateCampaignDraft(settingsDraft.id, nextCampaign)
                saveMutation.mutate({
                  campaign: nextCampaign,
                  successMessage: 'Campaign details saved',
                  afterSave: () => setSettingsDraft(null),
                })
              }}
            >
              {saveMutation.isPending && (
                <LoaderCircle className='animate-spin' />
              )}
              {saveMutation.isPending ? 'Saving…' : 'Save changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setPendingDelete(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete campaign?</AlertDialogTitle>
            <AlertDialogDescription>
              “{pendingDelete?.name}” will be permanently removed from Murika
              Marketing. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className='bg-destructive text-white hover:bg-destructive/90'
              disabled={deleteMutation.isPending}
              onClick={(event) => {
                event.preventDefault()
                if (!pendingDelete || pendingDelete.status !== 'draft') return
                deleteMutation.mutate(pendingDelete)
              }}
            >
              {deleteMutation.isPending && (
                <LoaderCircle className='animate-spin' />
              )}
              {deleteMutation.isPending ? 'Deleting…' : 'Delete campaign'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={pendingDelivery !== null}
        onOpenChange={(open) => {
          if (!open && !deliveryMutation.isPending) setPendingDelivery(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingDelivery?.kind === 'schedule'
                ? 'Schedule this campaign?'
                : 'Send this campaign now?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelivery?.kind === 'schedule' &&
              pendingDelivery.campaign.scheduledFor
                ? `“${pendingDelivery.campaign.name}” will be sent to ${pendingDelivery.recipientCount.toLocaleString()} recipients on ${new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(pendingDelivery.campaign.scheduledFor))}.`
                : pendingDelivery && pendingDelivery.recipientCount > 0
                  ? `“${pendingDelivery.campaign.name}” will be queued for delivery to ${pendingDelivery.recipientCount.toLocaleString()} recipients. Review the audience and content before you continue.`
                  : 'No eligible recipients were found. Review the selected contacts or tags before sending.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deliveryMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={
                !pendingDelivery ||
                pendingDelivery.recipientCount < 1 ||
                deliveryMutation.isPending
              }
              onClick={(event) => {
                event.preventDefault()
                if (pendingDelivery) deliveryMutation.mutate(pendingDelivery)
              }}
            >
              {deliveryMutation.isPending && (
                <LoaderCircle className='animate-spin' />
              )}
              {deliveryMutation.isPending
                ? pendingDelivery?.kind === 'schedule'
                  ? 'Scheduling…'
                  : 'Queuing…'
                : pendingDelivery?.kind === 'schedule'
                  ? 'Confirm schedule'
                  : 'Confirm send'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
