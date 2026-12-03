import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  ChevronDown,
  Download,
  Eye,
  Mail,
  MailCheck,
  MousePointerClick,
  Search,
  UserMinus,
  UsersRound,
} from 'lucide-react'
import {
  getCampaignAnalytics,
  listCampaignRecipientActivity,
} from '@/api/campaigns'
import type {
  CampaignRecipientStatus,
  CampaignReportDTO,
} from '@/api/types/campaigns'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { Campaign, CampaignStatus } from '../types'

type CampaignReportPageProps = {
  campaign: Campaign
  onBack: () => void
}

type ReportTab = 'overview' | 'clicks' | 'activity'
type SnapshotMetric = 'opens' | 'clicks'

const NUMBER_FORMATTER = new Intl.NumberFormat()

const STATUS_LABELS: Record<CampaignStatus, string> = {
  draft: 'Draft',
  sending: 'Sending',
  scheduled: 'Scheduled',
  sent: 'Sent',
  failed: 'Failed',
  cancelled: 'Cancelled',
}

const RECIPIENT_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  QUEUED: 'Queued',
  ACCEPTED: 'Sent',
  DELIVERED: 'Delivered',
  FAILED: 'Failed',
  BOUNCED: 'Bounced',
  SKIPPED: 'Skipped',
  UNKNOWN: 'Unknown',
}

const DAY_FORMATTER = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

const TIME_FORMATTER = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

const HOUR_FORMATTER = new Intl.DateTimeFormat(undefined, { hour: 'numeric' })

function parseDate(value?: string | null) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function formatDate(value?: string | null) {
  const date = parseDate(value)
  return date ? DAY_FORMATTER.format(date) : '—'
}

function formatTime(value?: string | null) {
  const date = parseDate(value)
  return date ? TIME_FORMATTER.format(date) : '—'
}

function safeNumber(value: number | undefined, fallback = 0) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, value)
    : fallback
}

function rate(value: number | undefined, count: number, total: number) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value > 0 && value <= 1 ? value * 100 : value
  }
  return total > 0 ? (count / total) * 100 : 0
}

function readString(
  record: Record<string, unknown> | undefined,
  keys: string[]
) {
  for (const key of keys) {
    const value = record?.[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return undefined
}

function readNumber(
  record: Record<string, unknown> | undefined,
  keys: string[]
) {
  for (const key of keys) {
    const value = record?.[key]
    if (typeof value === 'number' && Number.isFinite(value)) return value
    if (typeof value === 'string' && value.trim() && !Number.isNaN(Number(value)))
      return Number(value)
  }
  return undefined
}

type RecipientActivityRow = {
  id: string
  email: string
  firstName?: string | null
  lastName?: string | null
  status?: CampaignRecipientStatus
  opens: number
  clicks: number
  lastOpenedAt?: string | null
  lastClickedAt?: string | null
}

function readRecord(
  record: Record<string, unknown> | undefined,
  key: string
) {
  const value = record?.[key]
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined
}

function readArray(record: Record<string, unknown> | undefined, key: string) {
  const value = record?.[key]
  return Array.isArray(value) ? value : []
}

type LinkRow = { url: string; clicks: number }

function reportLinks(report?: CampaignReportDTO): LinkRow[] {
  if (!report) return []
  const clickPerformance = readRecord(report, 'clickPerformance')
  const candidates = [
    clickPerformance?.topLinks,
    clickPerformance?.links,
    report.links,
    report.topLinks,
    report.top_links,
    report.clickedLinks,
    report.clicked_links,
  ]
  const rows: LinkRow[] = []
  for (const candidate of candidates) {
    if (!Array.isArray(candidate)) continue
    candidate.forEach((item) => {
      if (!item || typeof item !== 'object') return
      const record = item as Record<string, unknown>
      const url = readString(record, ['url', 'link', 'href', 'target'])
      if (!url) return
      const clicks =
        readNumber(record, [
          'totalClicks',
          'total_clicks',
          'clicks',
          'clickCount',
          'count',
          'total',
        ]) ?? 0
      rows.push({ url, clicks })
    })
    if (rows.length > 0) break
  }
  return rows.sort((a, b) => b.clicks - a.clicks).slice(0, 10)
}

type LocationRow = { country: string; opens: number }

function reportLocations(report?: CampaignReportDTO): LocationRow[] {
  const demographics = readRecord(report, 'demographics')
  const locationGroup = readRecord(demographics, 'locations')
  const candidates = [
    readArray(locationGroup, 'values'),
    report?.locations,
    report?.topLocations,
    report?.top_locations,
  ]
  for (const candidate of candidates) {
    if (!Array.isArray(candidate)) continue
    const rows = candidate
      .map((item) => {
        if (!item || typeof item !== 'object') return null
        const record = item as Record<string, unknown>
        const country = readString(record, ['country', 'value', 'name', 'label'])
        if (!country) return null
        return {
          country,
          opens: readNumber(record, ['opens', 'count', 'total']) ?? 0,
        }
      })
      .filter((row): row is LocationRow => row !== null)
    if (rows.length > 0) return rows.sort((a, b) => b.opens - a.opens).slice(0, 6)
  }
  return []
}

type DemographicGroup = { label: string; count: number }

const GENDER_LABELS: Record<string, string> = {
  female: 'Female',
  male: 'Male',
  f: 'Female',
  m: 'Male',
  other: 'Another identity',
  unknown: 'Unknown',
}

function reportDemographicGroup(
  report: CampaignReportDTO | undefined,
  key: 'gender' | 'age'
): DemographicGroup[] {
  const demographics = readRecord(report, 'demographics')
  const group = readRecord(demographics, key)
  return readArray(group, 'values').flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const record = item as Record<string, unknown>
    const value = readString(record, ['value', 'label', 'name'])
    if (!value) return []
    const label =
      key === 'gender'
        ? (GENDER_LABELS[value.toLowerCase()] ??
          value.replace(/^\w/, (char) => char.toUpperCase()))
        : value
    return [{ label, count: readNumber(record, ['count', 'opens']) ?? 0 }]
  })
}

function reportSeries(
  report: CampaignReportDTO | undefined,
  metric: 'opens' | 'clicks'
): { points: number[]; labels: string[]; total: number } | null {
  const snapshot = readRecord(report, 'performanceSnapshot')
  const buckets = readArray(snapshot, 'buckets')
  if (buckets.length === 0) return null

  const points: number[] = []
  const labels: string[] = []
  buckets.forEach((item) => {
    if (!item || typeof item !== 'object') return
    const record = item as Record<string, unknown>
    points.push(safeNumber(readNumber(record, [metric, 'value'])))
    const at = parseDate(readString(record, ['at', 'timestamp']))
    labels.push(at ? HOUR_FORMATTER.format(at) : '')
  })
  const total = points.reduce((sum, value) => sum + value, 0)
  return points.length > 0 ? { points, labels, total } : null
}

function MetricTile({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string
  value: string
  detail: string
  icon: typeof Eye
}) {
  return (
    <div className='min-w-0'>
      <p className='flex items-center gap-2 text-sm text-muted-foreground'>
        <Icon className='size-4' aria-hidden='true' />
        {label}
      </p>
      <p className='mt-2 text-3xl font-semibold tracking-tight tabular-nums'>
        {value}
      </p>
      <p className='mt-1 text-sm font-medium text-primary'>{detail}</p>
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className='flex items-center justify-between gap-4 py-2.5'>
      <dt className='text-sm text-muted-foreground'>{label}</dt>
      <dd className='text-sm font-medium tabular-nums'>{value}</dd>
    </div>
  )
}

function SnapshotChart({
  series,
}: {
  series: { points: number[]; labels: string[] }
}) {
  const width = 720
  const height = 220
  const paddingX = 16
  const paddingY = 24
  const max = Math.max(1, ...series.points)
  const step = (width - paddingX * 2) / (series.points.length - 1)
  const coords = series.points.map((value, index) => {
    const x = paddingX + index * step
    const y = height - paddingY - (value / max) * (height - paddingY * 2)
    return [x, y] as const
  })
  const line = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

  return (
    <div className='w-full overflow-hidden'>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role='img'
        aria-label='Hourly activity snapshot'
        className='h-56 w-full'
      >
        {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
          const y = height - paddingY - fraction * (height - paddingY * 2)
          return (
            <line
              key={fraction}
              x1={paddingX}
              x2={width - paddingX}
              y1={y}
              y2={y}
              className='stroke-border'
              strokeWidth='1'
            />
          )
        })}
        <polyline
          points={line}
          fill='none'
          className='stroke-primary'
          strokeWidth='2'
          strokeLinejoin='round'
          strokeLinecap='round'
          vectorEffect='non-scaling-stroke'
        />
        {coords.map(([x, y], index) => (
          <circle
            key={index}
            cx={x}
            cy={y}
            r='4'
            className='fill-primary'
          />
        ))}
        {series.labels.map((label, index) =>
          index % 4 === 0 ? (
            <text
              key={`${label}-${index}`}
              x={coords[index][0]}
              y={height - 4}
              textAnchor='middle'
              className='fill-muted-foreground text-[10px]'
            >
              {label}
            </text>
          ) : null
        )}
      </svg>
    </div>
  )
}

function EmptyNote({ children }: { children: string }) {
  return (
    <p className='rounded-lg border border-dashed bg-muted/20 px-4 py-6 text-center text-sm text-muted-foreground'>
      {children}
    </p>
  )
}

function emailDocument(campaign: Campaign) {
  if (campaign.emailHtml?.trim()) return campaign.emailHtml
  const escape = (value: string) =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;')
  const body = escape(
    campaign.body || campaign.previewText || 'No email content is available.'
  ).replace(/\n/g, '<br />')
  return `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#f4f5f7;font-family:Arial,sans-serif;color:#111827"><main style="max-width:640px;margin:0 auto;background:white;padding:32px;line-height:1.65"><h1 style="font-size:22px;margin:0 0 20px">${escape(campaign.subject || campaign.name)}</h1><div>${body}</div></main></body></html>`
}

export function CampaignReportPage({
  campaign,
  onBack,
}: CampaignReportPageProps) {
  const [tab, setTab] = useState<ReportTab>('overview')
  const [metric, setMetric] = useState<SnapshotMetric>('opens')
  const [detailsOpen, setDetailsOpen] = useState(true)
  const [search, setSearch] = useState('')

  const report = useQuery({
    queryKey: ['marketing', 'campaign-analytics', campaign.id],
    queryFn: () => getCampaignAnalytics(campaign.id),
    retry: false,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  })
  const activityQuery = useQuery({
    queryKey: ['marketing', 'campaign-recipient-activity', campaign.id],
    queryFn: () =>
      listCampaignRecipientActivity(campaign.id, { limit: 200 }),
    retry: false,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  })

  const recipients = useMemo<RecipientActivityRow[]>(
    () =>
      (activityQuery.data?.items ?? []).map((item) => ({
        id: item.recipientId,
        email: item.email,
        firstName: item.firstName,
        lastName: item.lastName,
        status: item.status,
        opens: item.opens ?? 0,
        clicks: item.clicks ?? 0,
        lastOpenedAt: item.lastOpenedAt,
        lastClickedAt: item.lastClickedAt,
      })),
    [activityQuery.data]
  )
  const totalRecipients = safeNumber(
    report.data?.totalRecipients,
    Math.max(activityQuery.data?.total ?? 0, campaign.recipients)
  )
  const sent = safeNumber(report.data?.sent, totalRecipients)
  const delivered = safeNumber(report.data?.delivered, sent)
  const opened = safeNumber(report.data?.opened)
  const clicked = safeNumber(report.data?.clicked)
  const bounced = safeNumber(report.data?.bounced)
  const unsubscribed = safeNumber(report.data?.unsubscribed)
  const openRate = rate(report.data?.openRate, opened, delivered || sent)
  const clickRate = rate(report.data?.clickRate, clicked, delivered || sent)
  const bounceRate = rate(undefined, bounced, sent || totalRecipients)
  const unsubscribeRate = rate(undefined, unsubscribed, delivered || sent)
  const deliveryRate = sent > 0 ? (delivered / sent) * 100 : 0
  const clicksPerOpen = opened > 0 ? Math.min(100, (clicked / opened) * 100) : 0
  const emailPerformance = readRecord(report.data, 'emailPerformance')
  const totalOpens = safeNumber(
    readNumber(emailPerformance, ['opens', 'totalOpens', 'total_opens']),
    opened
  )
  const totalClicks = safeNumber(
    readNumber(emailPerformance, ['clicks', 'totalClicks', 'total_clicks']),
    clicked
  )

  const lastOpened = useMemo(() => {
    const details = readRecord(report.data, 'additionalDetails')
    const fromReport = parseDate(
      readString(details, ['lastOpenedAt', 'last_opened_at'])
    )
    if (fromReport) return fromReport
    let latest = 0
    recipients.forEach((recipient) => {
      const date = parseDate(recipient.lastOpenedAt)
      if (date && date.getTime() > latest) latest = date.getTime()
    })
    return latest ? new Date(latest) : null
  }, [recipients, report.data])
  const lastClicked = useMemo(() => {
    const details = readRecord(report.data, 'additionalDetails')
    const fromReport = parseDate(
      readString(details, ['lastClickedAt', 'last_clicked_at'])
    )
    if (fromReport) return fromReport
    let latest = 0
    recipients.forEach((recipient) => {
      const date = parseDate(recipient.lastClickedAt)
      if (date && date.getTime() > latest) latest = date.getTime()
    })
    return latest ? new Date(latest) : null
  }, [recipients, report.data])

  const series = useMemo(
    () => reportSeries(report.data, metric),
    [metric, report.data]
  )

  const links = useMemo(() => reportLinks(report.data), [report.data])
  const locations = useMemo(() => reportLocations(report.data), [report.data])
  const genders = useMemo(
    () => reportDemographicGroup(report.data, 'gender'),
    [report.data]
  )
  const ages = useMemo(
    () => reportDemographicGroup(report.data, 'age'),
    [report.data]
  )

  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>()
    recipients.forEach((recipient) => {
      const status = (recipient.status ?? 'UNKNOWN').toUpperCase()
      counts.set(status, (counts.get(status) ?? 0) + 1)
    })
    return counts
  }, [recipients])

  const normalizedSearch = search.trim().toLowerCase()
  const filteredRecipients = useMemo(
    () =>
      normalizedSearch
        ? recipients.filter((recipient) =>
            [
              recipient.email,
              recipient.firstName,
              recipient.lastName,
              recipient.status,
            ]
              .filter(Boolean)
              .join(' ')
              .toLowerCase()
              .includes(normalizedSearch)
          )
        : recipients,
    [normalizedSearch, recipients]
  )

  const rangeLabel = campaign.sentAt
    ? `${formatDate(campaign.sentAt)} – ${formatDate(new Date().toISOString())}`
    : 'Not sent yet'

  const locationMax = Math.max(1, ...locations.map((row) => row.opens))
  const genderTotal = genders.reduce((total, group) => total + group.count, 0)
  const ageMax = Math.max(1, ...ages.map((group) => group.count))

  const genderSegments = genders.map((group, index) => {
    const before = genders
      .slice(0, index)
      .reduce((total, item) => total + item.count, 0)
    const start = (before / genderTotal) * 360
    const end = ((before + group.count) / genderTotal) * 360
    return `var(--chart-${(index % 5) + 1}) ${start}deg ${end}deg`
  })

  function exportRecipients() {
    const header = [
      'Email',
      'First name',
      'Last name',
      'Delivery status',
      'Opens',
      'Clicks',
      'Last opened',
      'Last clicked',
    ]
    const rows = filteredRecipients.map((recipient) => [
      recipient.email,
      recipient.firstName ?? '',
      recipient.lastName ?? '',
      RECIPIENT_STATUS_LABELS[recipient.status ?? 'UNKNOWN'] ??
        recipient.status ??
        '',
      recipient.opens,
      recipient.clicks,
      recipient.lastOpenedAt ?? '',
      recipient.lastClickedAt ?? '',
    ])
    const csv = [header, ...rows]
      .map((row) =>
        row
          .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${campaign.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-recipients.csv`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const tabs: Array<{ value: ReportTab; label: string }> = [
    { value: 'overview', label: 'Overview' },
    { value: 'clicks', label: 'Click performance' },
    { value: 'activity', label: 'Recipient activity' },
  ]

  return (
    <div className='space-y-5 pb-8'>
      <div className='flex flex-col gap-4 border-b pb-5'>
        <Button variant='ghost' className='w-fit px-0' onClick={onBack}>
          <ArrowLeft aria-hidden='true' />
          All campaigns
        </Button>
        <div className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
          <div className='min-w-0'>
            <p className='text-sm font-medium text-primary'>Email report</p>
            <h1 className='mt-1 text-2xl font-semibold tracking-tight break-words sm:text-3xl'>
              {campaign.subject || campaign.name}
            </h1>
            <p className='mt-1 text-sm text-muted-foreground'>
              {campaign.audienceName || 'Default audience'} ·{' '}
              {campaign.sentAt
                ? `Sent ${formatDate(campaign.sentAt)}`
                : 'Not sent yet'}
            </p>
          </div>
          <Badge variant='secondary' className='w-fit capitalize'>
            {STATUS_LABELS[campaign.status]}
          </Badge>
        </div>
      </div>

      <div className='flex gap-1 overflow-x-auto border-b' role='tablist'>
        {tabs.map((item) => (
          <Button
            key={item.value}
            type='button'
            role='tab'
            variant='ghost'
            aria-selected={tab === item.value}
            className={cn(
              'relative h-11 shrink-0 rounded-none px-3 text-muted-foreground hover:bg-transparent hover:text-foreground',
              tab === item.value &&
                'text-foreground after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-primary'
            )}
            onClick={() => setTab(item.value)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {report.isError && (
        <p role='alert' className='rounded-lg bg-muted p-3 text-sm'>
          Live report data is unavailable. Saved campaign totals are shown where
          possible.
        </p>
      )}

      {tab === 'overview' && (
        <div className='space-y-5'>
          <Card className='py-0'>
            <CardContent className='p-5 sm:p-6'>
              <div className='border-b pb-4'>
                <h2 className='text-xl font-semibold tracking-tight'>
                  Email performance
                </h2>
                <p className='mt-1 text-sm text-muted-foreground'>
                  {rangeLabel}
                </p>
              </div>
              <div className='grid gap-6 pt-5 sm:grid-cols-2 xl:grid-cols-4'>
                <MetricTile
                  label='Open rate'
                  value={`${openRate.toFixed(1)}%`}
                  detail={`${NUMBER_FORMATTER.format(opened)} opened`}
                  icon={Eye}
                />
                <MetricTile
                  label='Click rate'
                  value={`${clickRate.toFixed(1)}%`}
                  detail={`${NUMBER_FORMATTER.format(clicked)} clicked`}
                  icon={MousePointerClick}
                />
                <MetricTile
                  label='Bounce rate'
                  value={`${bounceRate.toFixed(1)}%`}
                  detail={`${NUMBER_FORMATTER.format(bounced)} bounced`}
                  icon={UserMinus}
                />
                <MetricTile
                  label='Unsubscribe rate'
                  value={`${unsubscribeRate.toFixed(1)}%`}
                  detail={`${NUMBER_FORMATTER.format(unsubscribed)} unsubscribed`}
                  icon={MailCheck}
                />
              </div>
            </CardContent>
          </Card>

          <Card className='py-0'>
            <div className='flex items-center justify-between gap-3 border-b px-5 py-4'>
              <h2 className='text-base font-semibold'>Additional email details</h2>
              <Button
                type='button'
                variant='ghost'
                size='icon'
                className='size-8 text-muted-foreground'
                aria-label={
                  detailsOpen ? 'Hide email details' : 'Show email details'
                }
                aria-expanded={detailsOpen}
                onClick={() => setDetailsOpen((current) => !current)}
              >
                <ChevronDown
                  className={cn(
                    'transition-transform',
                    !detailsOpen && '-rotate-90'
                  )}
                  aria-hidden='true'
                />
              </Button>
            </div>
            {detailsOpen && (
              <CardContent className='grid gap-x-10 px-5 py-2 md:grid-cols-2'>
                <dl className='divide-y'>
                  <DetailRow
                    label='Deliveries'
                    value={`${NUMBER_FORMATTER.format(delivered)} (${deliveryRate.toFixed(1)}%)`}
                  />
                  <DetailRow
                    label='Total opens'
                    value={NUMBER_FORMATTER.format(totalOpens)}
                  />
                  <DetailRow
                    label='Last opened'
                    value={lastOpened ? TIME_FORMATTER.format(lastOpened) : '—'}
                  />
                  <DetailRow label='Forwarded' value='0' />
                </dl>
                <dl className='divide-y'>
                  <DetailRow
                    label='Clicks per unique opens'
                    value={`${clicksPerOpen.toFixed(1)}%`}
                  />
                  <DetailRow
                    label='Total clicks'
                    value={NUMBER_FORMATTER.format(totalClicks)}
                  />
                  <DetailRow
                    label='Last clicked'
                    value={
                      lastClicked ? TIME_FORMATTER.format(lastClicked) : '—'
                    }
                  />
                  <DetailRow label='Abuse reports' value='0' />
                </dl>
              </CardContent>
            )}
          </Card>

          <Card className='py-0'>
            <CardContent className='p-5 sm:p-6'>
              <div className='flex flex-wrap items-start justify-between gap-3 border-b pb-4'>
                <div>
                  <h2 className='text-xl font-semibold tracking-tight'>
                    24 hour performance snapshot
                  </h2>
                  <p className='mt-1 text-sm text-muted-foreground'>
                    {rangeLabel}
                  </p>
                </div>
                <div className='flex rounded-lg border p-1'>
                  {(['opens', 'clicks'] as const).map((value) => (
                    <Button
                      key={value}
                      type='button'
                      size='sm'
                      variant={metric === value ? 'secondary' : 'ghost'}
                      className='h-7 px-3 capitalize'
                      onClick={() => setMetric(value)}
                    >
                      {value === 'opens' ? 'Opened' : 'Clicked'}
                    </Button>
                  ))}
                </div>
              </div>
              <div className='pt-5'>
                {series ? (
                  <SnapshotChart series={series} />
                ) : (
                  <EmptyNote>
                    Hourly open and click data will appear here once recipients
                    engage with this campaign.
                  </EmptyNote>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className='py-0'>
            <CardContent className='p-5 sm:p-6'>
              <div className='border-b pb-4'>
                <h2 className='text-xl font-semibold tracking-tight'>
                  Click performance
                </h2>
                <p className='mt-1 text-sm text-muted-foreground'>{rangeLabel}</p>
              </div>
              <div className='grid gap-6 pt-5 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.7fr)]'>
                <div>
                  <h3 className='text-sm font-semibold'>Top links clicked</h3>
                  {links.length > 0 ? (
                    <ul className='mt-3 divide-y'>
                      {links.map((link) => (
                        <li
                          key={link.url}
                          className='flex items-center justify-between gap-4 py-2.5'
                        >
                          <span className='min-w-0 truncate text-sm font-medium text-primary'>
                            {link.url}
                          </span>
                          <span className='shrink-0 text-sm tabular-nums'>
                            {NUMBER_FORMATTER.format(link.clicks)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className='mt-3'>
                      <EmptyNote>
                        Link tracking data isn&apos;t available for this campaign
                        yet.
                      </EmptyNote>
                    </div>
                  )}
                </div>
                <div className='rounded-xl border bg-muted/30 p-3'>
                  <iframe
                    title={`${campaign.name} email preview`}
                    srcDoc={emailDocument(campaign)}
                    sandbox=''
                    className='h-72 w-full rounded-lg bg-white'
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className='py-0'>
            <CardContent className='p-5 sm:p-6'>
              <div className='border-b pb-4'>
                <h2 className='text-xl font-semibold tracking-tight'>
                  Predicted demographics
                </h2>
                <p className='mt-1 text-sm text-muted-foreground'>{rangeLabel}</p>
              </div>
              {genders.length > 0 || ages.length > 0 ? (
                <div className='grid gap-8 pt-5 lg:grid-cols-2'>
                  <div>
                    <h3 className='text-sm font-semibold'>Gender</h3>
                    {genders.length > 0 ? (
                      <div className='mt-4 flex items-center gap-6'>
                        <div
                          className='relative size-36 shrink-0 rounded-full'
                          style={{
                            background: `conic-gradient(${genderSegments.join(', ')})`,
                          }}
                        >
                          <div className='absolute inset-6 rounded-full bg-card' />
                        </div>
                        <ul className='min-w-0 flex-1 space-y-2 text-sm'>
                          {genders.map((group, index) => (
                            <li
                              key={group.label}
                              className='flex items-center justify-between gap-3'
                            >
                              <span className='flex items-center gap-2'>
                                <span
                                  className='size-2.5 rounded-full'
                                  style={{
                                    background: `var(--chart-${(index % 5) + 1})`,
                                  }}
                                />
                                {group.label}
                              </span>
                              <span className='tabular-nums'>
                                {Math.round((group.count / genderTotal) * 100)}%
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <div className='mt-3'>
                        <EmptyNote>No gender data available.</EmptyNote>
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className='text-sm font-semibold'>Age range</h3>
                    {ages.length > 0 ? (
                      <ul className='mt-4 space-y-3'>
                        {ages.map((group) => (
                          <li key={group.label} className='flex items-center gap-3'>
                            <span className='w-12 shrink-0 text-xs text-muted-foreground'>
                              {group.label}
                            </span>
                            <span className='h-3 flex-1 overflow-hidden rounded-full bg-muted'>
                              <span
                                className='block h-full rounded-full bg-primary'
                                style={{
                                  width: `${Math.max(4, (group.count / ageMax) * 100)}%`,
                                }}
                              />
                            </span>
                            <span className='w-16 shrink-0 text-right text-xs tabular-nums'>
                              {Math.round((group.count / ageMax) * 100)}%
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className='mt-3'>
                        <EmptyNote>No age data available.</EmptyNote>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className='pt-5'>
                  <EmptyNote>
                    Demographic predictions need recipient profile data such as
                    gender or birthday. None is available for this campaign yet.
                  </EmptyNote>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className='py-0'>
            <CardContent className='p-5 sm:p-6'>
              <div className='border-b pb-4'>
                <h2 className='text-xl font-semibold tracking-tight'>
                  Top locations by opens
                </h2>
                <p className='mt-1 text-sm text-muted-foreground'>{rangeLabel}</p>
              </div>
              {locations.length > 0 ? (
                <div className='grid gap-8 pt-5 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,0.8fr)]'>
                  <Table>
                    <TableHeader>
                      <TableRow className='hover:bg-transparent'>
                        <TableHead>Location</TableHead>
                        <TableHead className='text-right'>Opens</TableHead>
                        <TableHead className='text-right'>
                          % of total opens
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {locations.map((row) => (
                        <TableRow key={row.country}>
                          <TableCell className='font-medium'>
                            {row.country}
                          </TableCell>
                          <TableCell className='text-right tabular-nums'>
                            {NUMBER_FORMATTER.format(row.opens)}
                          </TableCell>
                          <TableCell className='text-right tabular-nums'>
                            {opened > 0
                              ? `${((row.opens / opened) * 100).toFixed(1)}%`
                              : '0%'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <ul className='space-y-3'>
                    {locations.map((row) => (
                      <li key={row.country} className='flex items-center gap-3'>
                        <span className='w-24 shrink-0 truncate text-sm'>
                          {row.country}
                        </span>
                        <span
                          className='h-6 rounded-sm bg-primary/80'
                          style={{
                            width: `${Math.max(4, (row.opens / locationMax) * 100)}%`,
                          }}
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className='pt-5'>
                  <EmptyNote>
                    Open locations will appear after recipients open this email.
                  </EmptyNote>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'clicks' && (
        <Card className='py-0'>
          <CardContent className='p-5 sm:p-6'>
            <div className='flex flex-wrap items-start justify-between gap-3 border-b pb-4'>
              <div>
                <h2 className='text-xl font-semibold tracking-tight'>
                  Click performance
                </h2>
                <p className='mt-1 text-sm text-muted-foreground'>
                  Top links clicked in this email.
                </p>
              </div>
              <Badge variant='secondary'>
                {`${NUMBER_FORMATTER.format(clicked)} total clicks`}
              </Badge>
            </div>
            {links.length > 0 ? (
              <Table className='mt-4'>
                <TableHeader>
                  <TableRow className='hover:bg-transparent'>
                    <TableHead>Link</TableHead>
                    <TableHead className='text-right'>Clicks</TableHead>
                    <TableHead className='text-right'>% of clicks</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {links.map((link) => (
                    <TableRow key={link.url}>
                      <TableCell className='max-w-md truncate font-medium text-primary'>
                        {link.url}
                      </TableCell>
                      <TableCell className='text-right tabular-nums'>
                        {NUMBER_FORMATTER.format(link.clicks)}
                      </TableCell>
                      <TableCell className='text-right tabular-nums'>
                        {clicked > 0
                          ? `${((link.clicks / clicked) * 100).toFixed(1)}%`
                          : '0%'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className='mt-4'>
                <EmptyNote>
                  Link tracking data isn&apos;t available for this campaign yet.
                </EmptyNote>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'activity' && (
        <Card className='py-0'>
          <div className='flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between'>
            <div>
              <h2 className='text-xl font-semibold tracking-tight'>Recipients</h2>
              <p className='mt-1 text-sm text-muted-foreground'>
                {NUMBER_FORMATTER.format(recipients.length)} of{' '}
                {NUMBER_FORMATTER.format(totalRecipients)} recipient
                {totalRecipients === 1 ? '' : 's'} shown
              </p>
            </div>
            <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
              <div className='relative'>
                <Search
                  className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground'
                  aria-hidden='true'
                />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder='Search recipients'
                  aria-label='Search recipients'
                  className='h-9 w-full pl-9 sm:w-56'
                />
              </div>
              <Button
                type='button'
                className='h-9'
                disabled={filteredRecipients.length === 0}
                onClick={exportRecipients}
              >
                <Download aria-hidden='true' />
                Export recipients
              </Button>
            </div>
          </div>
          {statusCounts.size > 0 && (
            <div className='flex flex-wrap items-center gap-2 border-b px-5 py-3'>
              {[
                'DELIVERED',
                'ACCEPTED',
                'PENDING',
                'QUEUED',
                'FAILED',
                'BOUNCED',
                'SKIPPED',
              ].map((status) => {
                const count = statusCounts.get(status) ?? 0
                if (!count) return null
                return (
                  <Badge
                    key={status}
                    variant={
                      status === 'FAILED' || status === 'BOUNCED'
                        ? 'destructive'
                        : 'secondary'
                    }
                  >
                    {RECIPIENT_STATUS_LABELS[status] ?? status}:{' '}
                    {NUMBER_FORMATTER.format(count)}
                  </Badge>
                )
              })}
            </div>
          )}
          {activityQuery.isLoading ? (
            <p className='px-5 py-8 text-sm text-muted-foreground'>
              Loading recipient activity…
            </p>
          ) : activityQuery.isError ? (
            <p className='px-5 py-8 text-sm text-destructive'>
              Recipient activity could not be loaded for this campaign.
            </p>
          ) : filteredRecipients.length === 0 ? (
            <div className='p-5'>
              <EmptyNote>
                {recipients.length === 0
                  ? 'Recipient activity appears here after this email is sent.'
                  : 'No recipients match your search.'}
              </EmptyNote>
            </div>
          ) : (
            <div className='overflow-x-auto'>
              <Table className='min-w-[900px]'>
                <TableHeader>
                  <TableRow className='hover:bg-transparent'>
                    <TableHead className='pl-5'>Email</TableHead>
                    <TableHead>First name</TableHead>
                    <TableHead>Last name</TableHead>
                    <TableHead>Delivery status</TableHead>
                    <TableHead className='text-right'>Clicks</TableHead>
                    <TableHead className='text-right'>Opens</TableHead>
                    <TableHead>Last opened</TableHead>
                    <TableHead className='pr-5'>Last clicked</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRecipients.map((recipient, index) => (
                    <TableRow key={recipient.id || recipient.email || index}>
                      <TableCell className='pl-5 font-medium text-primary'>
                        {recipient.email || '—'}
                      </TableCell>
                      <TableCell>{recipient.firstName || '—'}</TableCell>
                      <TableCell>{recipient.lastName || '—'}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            recipient.status === 'FAILED' ||
                            recipient.status === 'BOUNCED'
                              ? 'destructive'
                              : 'secondary'
                          }
                        >
                          {RECIPIENT_STATUS_LABELS[
                            recipient.status ?? 'UNKNOWN'
                          ] ??
                            recipient.status ??
                            'Unknown'}
                        </Badge>
                      </TableCell>
                      <TableCell className='text-right tabular-nums'>
                        {NUMBER_FORMATTER.format(recipient.clicks)}
                      </TableCell>
                      <TableCell className='text-right tabular-nums'>
                        {NUMBER_FORMATTER.format(recipient.opens)}
                      </TableCell>
                      <TableCell className='text-muted-foreground'>
                        {formatTime(recipient.lastOpenedAt)}
                      </TableCell>
                      <TableCell className='pr-5 text-muted-foreground'>
                        {formatTime(recipient.lastClickedAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      )}

      {tab === 'overview' && totalRecipients === 0 && (
        <p className='flex items-center gap-2 text-sm text-muted-foreground'>
          <UsersRound className='size-4' aria-hidden='true' />
          This campaign has no recipients yet.
        </p>
      )}

      {activityQuery.isLoading && tab !== 'activity' && (
        <p className='flex items-center gap-2 text-xs text-muted-foreground'>
          <Mail className='size-3.5' aria-hidden='true' />
          Loading recipient details…
        </p>
      )}
    </div>
  )
}
