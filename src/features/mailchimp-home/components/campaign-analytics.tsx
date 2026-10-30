import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Eye,
  MailCheck,
  MousePointerClick,
  Send,
} from 'lucide-react'
import { useQueries } from '@tanstack/react-query'
import { getCampaignAnalytics } from '@/api/campaigns'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { Campaign } from '../types'

type CampaignAnalyticsProps = {
  campaigns: Campaign[]
  rangeLabel: string
  onBack: () => void
}

function formatDate(value?: string) {
  if (!value) return 'Not sent'
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value))
}

function normalizePercentage(value?: number) {
  if (value === undefined || !Number.isFinite(value)) return 0
  return value > 0 && value <= 1 ? value * 100 : value
}

export function CampaignAnalytics({
  campaigns,
  rangeLabel,
  onBack,
}: CampaignAnalyticsProps) {
  const sentCampaigns = campaigns.filter(
    (campaign) => campaign.status === 'sent'
  )
  const analyticsQueries = useQueries({
    queries: sentCampaigns.map((campaign) => ({
      queryKey: ['marketing', 'campaign-analytics', campaign.id],
      queryFn: () => getCampaignAnalytics(campaign.id),
      staleTime: 60_000,
    })),
  })
  const campaignMetrics = sentCampaigns.map((campaign, index) => {
    const analytics = analyticsQueries[index]?.data
    const delivered = Math.max(
      0,
      analytics?.delivered ?? analytics?.sent ?? campaign.recipients
    )
    const reportedOpenRate = normalizePercentage(analytics?.openRate)
    const opened = Math.max(
      0,
      analytics?.opened ??
        (reportedOpenRate > 0
          ? Math.round((delivered * reportedOpenRate) / 100)
          : 0)
    )
    const reportedClickRate = normalizePercentage(analytics?.clickRate)
    const clicked = Math.max(
      0,
      analytics?.clicked ??
        (reportedClickRate > 0
          ? Math.round((delivered * reportedClickRate) / 100)
          : 0)
    )

    return {
      campaign,
      delivered,
      opened,
      clicked,
      openRate:
        delivered > 0
          ? (opened / delivered) * 100
          : reportedOpenRate || campaign.openRate,
      clickRate:
        delivered > 0
          ? (clicked / delivered) * 100
          : reportedClickRate || campaign.clickRate,
    }
  })
  const delivered = campaignMetrics.reduce(
    (total, metric) => total + metric.delivered,
    0
  )
  const opened = campaignMetrics.reduce(
    (total, metric) => total + metric.opened,
    0
  )
  const clicked = campaignMetrics.reduce(
    (total, metric) => total + metric.clicked,
    0
  )
  const averageOpenRate = delivered > 0 ? (opened / delivered) * 100 : 0
  const averageClickRate = delivered > 0 ? (clicked / delivered) * 100 : 0
  const highestOpenRate = Math.max(
    0,
    ...campaignMetrics.map((metric) => metric.openRate)
  )
  const chartScale = Math.max(1, highestOpenRate)
  const analyticsLoading = analyticsQueries.some((query) => query.isLoading)
  const analyticsFailed = analyticsQueries.some((query) => query.isError)

  const metrics = [
    {
      label: 'Campaigns sent',
      value: sentCampaigns.length.toLocaleString(),
      detail: 'Completed deliveries',
      icon: Send,
    },
    {
      label: 'Emails delivered',
      value: delivered.toLocaleString(),
      detail: 'Across selected campaigns',
      icon: MailCheck,
    },
    {
      label: 'Average open rate',
      value: `${averageOpenRate.toFixed(1)}%`,
      detail: `${opened.toLocaleString()} unique opens`,
      icon: Eye,
    },
    {
      label: 'Average click rate',
      value: `${averageClickRate.toFixed(1)}%`,
      detail: `${clicked.toLocaleString()} unique link clicks`,
      icon: MousePointerClick,
    },
  ]

  return (
    <div className='space-y-6'>
      <div className='flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
        <div>
          <Button
            variant='ghost'
            size='sm'
            className='-ms-2 mb-2'
            onClick={onBack}
          >
            <ArrowLeft />
            Back to campaigns
          </Button>
          <div className='flex items-center gap-3'>
            <div className='flex size-10 items-center justify-center rounded-xl bg-secondary'>
              <BarChart3 className='size-5 text-secondary-foreground' />
            </div>
            <div>
              <h2 className='text-2xl font-semibold tracking-tight'>
                Campaign analytics
              </h2>
              <p className='text-sm text-muted-foreground'>
                Live delivery and engagement data from Murika campaigns.
              </p>
            </div>
          </div>
        </div>
        <Badge variant='secondary' className='w-fit'>
          {rangeLabel}
        </Badge>
      </div>

      {analyticsLoading && (
        <p className='text-sm text-muted-foreground'>Loading campaign analytics…</p>
      )}
      {analyticsFailed && (
        <p role='alert' className='text-sm text-destructive'>
          Some campaign analytics could not be loaded. Available campaign data is shown below.
        </p>
      )}

      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        {metrics.map((metric) => (
          <Card key={metric.label} className='py-4'>
            <CardContent className='px-4'>
              <div className='mb-4 flex items-center justify-between'>
                <span className='text-sm text-muted-foreground'>
                  {metric.label}
                </span>
                <div className='flex size-8 items-center justify-center rounded-lg bg-muted'>
                  <metric.icon className='size-4 text-muted-foreground' />
                </div>
              </div>
              <p className='text-2xl font-semibold tracking-tight'>
                {metric.value}
              </p>
              <p className='mt-1 text-xs text-muted-foreground'>
                {metric.detail}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className='grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.55fr)]'>
        <Card className='py-0'>
          <CardHeader className='border-b py-5'>
            <CardTitle>Open rate by campaign</CardTitle>
            <CardDescription>
              Compare unique opens across completed campaigns.
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-5 py-6'>
            {campaignMetrics.map((metric) => (
              <div key={metric.campaign.id} className='space-y-2'>
                <div className='flex items-center justify-between gap-3 text-sm'>
                  <span className='truncate font-medium'>{metric.campaign.name}</span>
                  <span className='text-muted-foreground tabular-nums'>
                    {metric.openRate.toFixed(1)}%
                  </span>
                </div>
                <div className='h-2 overflow-hidden rounded-full bg-muted'>
                  <div
                    className='h-full rounded-full bg-primary transition-[width]'
                    style={{
                      width: `${metric.openRate > 0 ? Math.max(4, (metric.openRate / chartScale) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
            {sentCampaigns.length === 0 && (
              <div className='py-12 text-center'>
                <BarChart3 className='mx-auto mb-3 size-8 text-muted-foreground' />
                <p className='font-medium'>No sent campaign data yet</p>
                <p className='mt-1 text-sm text-muted-foreground'>
                  Performance appears here after a campaign is delivered.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className='py-0'>
          <CardHeader className='border-b py-5'>
            <CardTitle>Engagement health</CardTitle>
            <CardDescription>
              Quick signals from your recent sends.
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-5 py-6'>
            <div className='rounded-xl border bg-muted/30 p-4'>
              <div className='flex items-center gap-2 text-sm font-medium'>
                <ArrowUpRight className='size-4' />
                Strongest campaign
              </div>
              <p className='mt-3 font-semibold'>
                {[...campaignMetrics].sort((a, b) => b.openRate - a.openRate)[0]
                  ?.campaign.name ?? 'No campaign yet'}
              </p>
              <p className='mt-1 text-sm text-muted-foreground'>
                {sentCampaigns.length
                  ? `${highestOpenRate.toFixed(1)}% open rate`
                  : 'Send a campaign to establish a benchmark.'}
              </p>
            </div>
            <div>
              <div className='mb-2 flex justify-between text-sm'>
                <span className='text-muted-foreground'>
                  Open-to-click ratio
                </span>
                <span className='font-medium'>
                  {averageOpenRate
                    ? `${((averageClickRate / averageOpenRate) * 100).toFixed(0)}%`
                    : '0%'}
                </span>
              </div>
              <div className='h-2 rounded-full bg-muted'>
                <div
                  className='h-full rounded-full bg-chart-2'
                  style={{
                    width: `${averageOpenRate ? Math.min(100, (averageClickRate / averageOpenRate) * 100) : 0}%`,
                  }}
                />
              </div>
            </div>
            <p className='text-xs leading-relaxed text-muted-foreground'>
              Open rate is calculated from unique opens divided by delivered
              emails using the Murika campaign analytics API.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className='overflow-hidden py-0'>
        <CardHeader className='border-b py-5'>
          <CardTitle>Recent campaign performance</CardTitle>
          <CardDescription>
            Delivery, opens, and clicks in one view.
          </CardDescription>
        </CardHeader>
        <CardContent className='px-0'>
          <Table>
            <TableHeader>
              <TableRow className='bg-muted/40 hover:bg-muted/40'>
                <TableHead className='ps-6'>Campaign</TableHead>
                <TableHead>Sent</TableHead>
                <TableHead>Delivered</TableHead>
                <TableHead>Opened</TableHead>
                <TableHead>Open rate</TableHead>
                <TableHead className='pe-6'>Click rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaignMetrics.map((metric) => (
                <TableRow key={metric.campaign.id}>
                  <TableCell className='ps-6 font-medium'>
                    {metric.campaign.name}
                  </TableCell>
                  <TableCell className='text-muted-foreground'>
                    {formatDate(metric.campaign.sentAt)}
                  </TableCell>
                  <TableCell>{metric.delivered.toLocaleString()}</TableCell>
                  <TableCell>{metric.opened.toLocaleString()}</TableCell>
                  <TableCell>{metric.openRate.toFixed(1)}%</TableCell>
                  <TableCell className='pe-6'>
                    {metric.clickRate.toFixed(1)}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
