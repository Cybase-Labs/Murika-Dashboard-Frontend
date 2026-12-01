import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Copy,
  Eye,
  Mail,
  Monitor,
  MousePointerClick,
  Send,
  Smartphone,
  UserMinus,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import { getCampaignReport } from '@/api/campaigns'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Campaign } from '../types'

type CampaignDetailPageProps = {
  campaign: Campaign
  onBack: () => void
  onReplicate: (campaign: Campaign) => void
  onViewReport: (campaign: Campaign) => void
}

type PreviewTab = 'email' | 'html' | 'text'
type PreviewDevice = 'desktop' | 'mobile'

const NUMBER_FORMATTER = new Intl.NumberFormat()

function safeNumber(value: number | undefined, fallback = 0) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, value)
    : fallback
}

function percentage(value: number | undefined, count: number, total: number) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value > 0 && value <= 1 ? value * 100 : value
  }
  return total > 0 ? (count / total) * 100 : 0
}

function formatDate(value?: string) {
  if (!value) return 'Not sent yet'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function emailDocument(campaign: Campaign) {
  if (campaign.emailHtml?.trim()) return campaign.emailHtml

  const body = escapeHtml(
    campaign.body || campaign.previewText || 'No email content is available.'
  ).replace(/\n/g, '<br />')

  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f4f5f7;font-family:Arial,sans-serif;color:#111827"><main style="max-width:680px;margin:0 auto;background:white;padding:40px;line-height:1.65"><h1 style="font-size:24px;margin:0 0 24px">${escapeHtml(campaign.subject || campaign.name)}</h1><div>${body}</div></main></body></html>`
}

function targetSummary(campaign: Campaign) {
  const selectedContacts = campaign.targeting?.contactIds?.length ?? 0
  const selectedTags = campaign.targeting?.tagIds?.length ?? 0

  if (selectedContacts)
    return `${NUMBER_FORMATTER.format(selectedContacts)} selected contact${selectedContacts === 1 ? '' : 's'}`
  if (selectedTags)
    return `${NUMBER_FORMATTER.format(selectedTags)} selected tag${selectedTags === 1 ? '' : 's'}`
  return campaign.audienceName || 'Campaign audience'
}

function Metric({
  label,
  rate,
  count,
  detail,
  icon: Icon,
}: {
  label: string
  rate: number
  count: number
  detail: string
  icon: typeof Eye
}) {
  return (
    <div className='min-w-0 rounded-xl border bg-background p-4'>
      <div className='flex items-center justify-between gap-3'>
        <p className='text-sm text-muted-foreground'>{label}</p>
        <Icon className='size-4 text-muted-foreground' aria-hidden='true' />
      </div>
      <p className='mt-2 text-2xl font-semibold tabular-nums'>
        {rate.toFixed(1)}%
      </p>
      <p className='mt-1 text-xs text-muted-foreground'>
        {NUMBER_FORMATTER.format(count)} {detail}
      </p>
    </div>
  )
}

export function CampaignDetailPage({
  campaign,
  onBack,
  onReplicate,
  onViewReport,
}: CampaignDetailPageProps) {
  const [tab, setTab] = useState<PreviewTab>('email')
  const [device, setDevice] = useState<PreviewDevice>('desktop')
  const report = useQuery({
    queryKey: ['marketing', 'campaign-report', campaign.id],
    queryFn: () => getCampaignReport(campaign.id),
    retry: false,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  })

  const totalRecipients = safeNumber(
    report.data?.totalRecipients,
    campaign.recipients
  )
  const sent = safeNumber(report.data?.sent, totalRecipients)
  const delivered = safeNumber(report.data?.delivered, sent)
  const opened = safeNumber(report.data?.opened)
  const clicked = safeNumber(report.data?.clicked)
  const bounced = safeNumber(report.data?.bounced)
  const unsubscribed = safeNumber(report.data?.unsubscribed)
  const failed = safeNumber(report.data?.failed)
  const queued = safeNumber(report.data?.queued)
  const openRate = percentage(report.data?.openRate, opened, delivered || sent)
  const clickRate = percentage(
    report.data?.clickRate,
    clicked,
    delivered || sent
  )
  const bounceRate = percentage(undefined, bounced, sent || totalRecipients)
  const unsubscribeRate = percentage(undefined, unsubscribed, delivered || sent)
  const html = emailDocument(campaign)

  return (
    <div className='space-y-5 pb-8'>
      <div className='flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-center sm:justify-between'>
        <Button variant='ghost' className='w-fit px-0' onClick={onBack}>
          <ArrowLeft aria-hidden='true' />
          All campaigns
        </Button>
        <div className='flex flex-wrap gap-2'>
          <Button variant='outline' onClick={() => onReplicate(campaign)}>
            <Copy aria-hidden='true' />
            Replicate
          </Button>
          <Button onClick={() => onViewReport(campaign)}>
            <BarChart3 aria-hidden='true' />
            View report
          </Button>
        </div>
      </div>

      <div className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
        <div className='min-w-0'>
          <p className='text-sm font-medium text-primary'>Campaign details</p>
          <h2 className='mt-1 text-2xl font-semibold tracking-tight break-words sm:text-3xl'>
            {campaign.subject || campaign.name}
          </h2>
          {campaign.subject && campaign.subject !== campaign.name && (
            <p className='mt-1 text-sm text-muted-foreground'>
              {campaign.name}
            </p>
          )}
        </div>
        <Badge
          variant={campaign.status === 'sent' ? 'default' : 'secondary'}
          className='w-fit capitalize'
        >
          {campaign.status}
        </Badge>
      </div>

      <Card className='py-0'>
        <CardContent className='grid gap-5 p-5 md:grid-cols-2 xl:grid-cols-4'>
          <div className='flex gap-3'>
            <UsersRound className='mt-0.5 size-5 shrink-0 text-muted-foreground' />
            <div>
              <p className='text-sm font-semibold'>Sent to</p>
              <p className='mt-1 text-sm text-muted-foreground'>
                {targetSummary(campaign)}
              </p>
              <p className='mt-1 text-xs text-muted-foreground'>
                {NUMBER_FORMATTER.format(sent)} email{sent === 1 ? '' : 's'}{' '}
                sent
              </p>
            </div>
          </div>
          <div className='flex gap-3'>
            <Mail className='mt-0.5 size-5 shrink-0 text-muted-foreground' />
            <div className='min-w-0'>
              <p className='text-sm font-semibold'>From</p>
              <p className='mt-1 truncate text-sm text-muted-foreground'>
                {campaign.fromName || 'Murika'}
              </p>
              <p className='truncate text-xs text-muted-foreground'>
                {campaign.fromEmail || 'Sender email unavailable'}
              </p>
            </div>
          </div>
          <div className='flex gap-3'>
            <Send className='mt-0.5 size-5 shrink-0 text-muted-foreground' />
            <div>
              <p className='text-sm font-semibold'>Preview text</p>
              <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>
                {campaign.previewText || 'No preview text'}
              </p>
            </div>
          </div>
          <div className='flex gap-3'>
            <CalendarClock className='mt-0.5 size-5 shrink-0 text-muted-foreground' />
            <div>
              <p className='text-sm font-semibold'>Delivery date</p>
              <p className='mt-1 text-sm text-muted-foreground'>
                {formatDate(campaign.sentAt || campaign.scheduledFor)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className='grid items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(22rem,0.65fr)]'>
        <Card className='min-w-0 overflow-hidden py-0'>
          <div className='flex flex-col gap-3 border-b p-3 sm:flex-row sm:items-center sm:justify-between'>
            <div className='flex flex-wrap gap-1' role='tablist'>
              {(
                [
                  ['email', 'Email'],
                  ['html', 'HTML source'],
                  ['text', 'Plain-text email'],
                ] as const
              ).map(([value, label]) => (
                <Button
                  key={value}
                  type='button'
                  role='tab'
                  size='sm'
                  variant={tab === value ? 'secondary' : 'ghost'}
                  aria-selected={tab === value}
                  onClick={() => setTab(value)}
                >
                  {label}
                </Button>
              ))}
            </div>
            {tab === 'email' && (
              <div className='flex w-fit rounded-lg border p-1'>
                <Button
                  type='button'
                  size='icon'
                  variant={device === 'desktop' ? 'secondary' : 'ghost'}
                  className='size-8'
                  aria-label='Desktop email preview'
                  onClick={() => setDevice('desktop')}
                >
                  <Monitor aria-hidden='true' />
                </Button>
                <Button
                  type='button'
                  size='icon'
                  variant={device === 'mobile' ? 'secondary' : 'ghost'}
                  className='size-8'
                  aria-label='Mobile email preview'
                  onClick={() => setDevice('mobile')}
                >
                  <Smartphone aria-hidden='true' />
                </Button>
              </div>
            )}
          </div>

          <div className='bg-muted/40 p-3 sm:p-5'>
            {tab === 'email' && (
              <div
                className={cn(
                  'mx-auto overflow-hidden rounded-xl border bg-white shadow-sm transition-[max-width]',
                  device === 'mobile' ? 'max-w-[390px]' : 'max-w-none'
                )}
              >
                <iframe
                  title={`${campaign.name} email preview`}
                  srcDoc={html}
                  sandbox=''
                  className='h-[680px] w-full bg-white'
                />
              </div>
            )}
            {tab === 'html' && (
              <pre className='max-h-[680px] overflow-auto rounded-xl border bg-background p-4 text-xs whitespace-pre-wrap'>
                {campaign.emailHtml || 'No HTML source is available.'}
              </pre>
            )}
            {tab === 'text' && (
              <div className='min-h-80 rounded-xl border bg-background p-5 text-sm leading-7 whitespace-pre-wrap'>
                {campaign.body ||
                  campaign.previewText ||
                  'No plain-text version is available.'}
              </div>
            )}
          </div>
        </Card>

        <Card className='py-0'>
          <CardHeader className='border-b py-5'>
            <div className='flex items-center justify-between gap-3'>
              <CardTitle>Performance summary</CardTitle>
              {report.isFetching && (
                <span className='text-xs text-muted-foreground'>Loading…</span>
              )}
            </div>
          </CardHeader>
          <CardContent className='space-y-5 p-5'>
            {report.isError && (
              <p role='alert' className='rounded-lg bg-muted p-3 text-sm'>
                Live report data is unavailable. Saved campaign totals are shown
                where possible.
              </p>
            )}
            <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-2'>
              <Metric
                label='Open rate'
                rate={openRate || campaign.openRate}
                count={opened}
                detail='opened'
                icon={Eye}
              />
              <Metric
                label='Click rate'
                rate={clickRate || campaign.clickRate}
                count={clicked}
                detail='clicked'
                icon={MousePointerClick}
              />
              <Metric
                label='Bounce rate'
                rate={bounceRate}
                count={bounced}
                detail='bounced'
                icon={UserMinus}
              />
              <Metric
                label='Unsubscribe rate'
                rate={unsubscribeRate}
                count={unsubscribed}
                detail='unsubscribed'
                icon={UserMinus}
              />
            </div>

            <div className='rounded-xl border'>
              <div className='border-b px-4 py-3'>
                <h3 className='text-sm font-semibold'>Delivery summary</h3>
              </div>
              <dl className='divide-y text-sm'>
                {(
                  [
                    ['Delivered', delivered, CheckCircle2],
                    ['Queued', queued, Send],
                    ['Failed', failed, UserMinus],
                  ] satisfies Array<[string, number, LucideIcon]>
                ).map(([label, value, Icon]) => (
                  <div
                    key={String(label)}
                    className='flex items-center justify-between gap-4 px-4 py-3'
                  >
                    <dt className='flex items-center gap-2 text-muted-foreground'>
                      <Icon className='size-4' aria-hidden='true' />
                      {String(label)}
                    </dt>
                    <dd className='font-medium tabular-nums'>
                      {NUMBER_FORMATTER.format(Number(value))}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
