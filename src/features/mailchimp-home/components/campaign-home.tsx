import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  Eye,
  Mail,
  Megaphone,
  MousePointerClick,
  Send,
  UsersRound,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { AudienceTag, Campaign } from '../types'

type CampaignHomeProps = {
  campaigns: Campaign[]
  tags: AudienceTag[]
  onViewCampaigns: () => void
  onEdit: (campaign: Campaign) => void
  onViewAnalytics: () => void
}

function formatRelativeDate(value: string) {
  const date = new Date(value)
  const difference = Math.round((date.getTime() - Date.now()) / 86_400_000)

  if (difference === 0) return 'Today'
  if (difference === -1) return 'Yesterday'
  if (difference === 1) return 'Tomorrow'
  if (difference < 0 && difference >= -7)
    return `${Math.abs(difference)} days ago`

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
  }).format(date)
}

function statusLabel(status: Campaign['status']) {
  if (status === 'sent') return 'Sent'
  if (status === 'sending') return 'Sending'
  if (status === 'scheduled') return 'Scheduled'
  if (status === 'failed') return 'Failed'
  if (status === 'cancelled') return 'Cancelled'
  return 'Draft'
}

export function CampaignHome({
  campaigns,
  tags,
  onViewCampaigns,
  onEdit,
  onViewAnalytics,
}: CampaignHomeProps) {
  const sentCampaigns = campaigns.filter(
    (campaign) => campaign.status === 'sent'
  )
  const scheduledCampaigns = campaigns.filter(
    (campaign) => campaign.status === 'scheduled'
  )
  const draftCampaigns = campaigns.filter(
    (campaign) => campaign.status === 'draft'
  )
  const averageOpenRate = sentCampaigns.length
    ? sentCampaigns.reduce((total, campaign) => total + campaign.openRate, 0) /
      sentCampaigns.length
    : 0
  const averageClickRate = sentCampaigns.length
    ? sentCampaigns.reduce((total, campaign) => total + campaign.clickRate, 0) /
      sentCampaigns.length
    : 0
  const recentCampaigns = [...campaigns]
    .sort(
      (left, right) =>
        new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime()
    )
    .slice(0, 4)

  const metrics = [
    {
      label: 'Campaigns',
      value: campaigns.length,
      detail: `${draftCampaigns.length} drafts`,
      icon: Megaphone,
    },
    {
      label: 'Scheduled',
      value: scheduledCampaigns.length,
      detail: scheduledCampaigns.length ? 'Ready to go' : 'Nothing queued',
      icon: CalendarClock,
    },
    {
      label: 'Average opens',
      value: `${averageOpenRate.toFixed(1)}%`,
      detail: 'Across sent emails',
      icon: Eye,
    },
    {
      label: 'Average clicks',
      value: `${averageClickRate.toFixed(1)}%`,
      detail: 'Across sent emails',
      icon: MousePointerClick,
    },
  ]

  return (
    <div className='space-y-6'>
      <section aria-labelledby='campaign-overview-title'>
        <h2
          id='campaign-overview-title'
          className='text-2xl font-semibold tracking-tight'
        >
          Campaign overview
        </h2>
        <p className='mt-1 text-sm text-muted-foreground'>
          Manage drafts, scheduled emails, audiences, and results in one place.
        </p>
      </section>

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
              <p className='text-2xl font-semibold'>{metric.value}</p>
              <p className='mt-1 text-xs text-muted-foreground'>
                {metric.detail}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className='grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.65fr)]'>
        <Card className='py-0'>
          <CardHeader className='flex-row items-center justify-between border-b py-5'>
            <div>
              <CardTitle>Recent campaigns</CardTitle>
              <CardDescription>Continue where you left off.</CardDescription>
            </div>
            <Button variant='ghost' size='sm' onClick={onViewCampaigns}>
              View all
              <ArrowRight />
            </Button>
          </CardHeader>
          <CardContent className='divide-y px-0'>
            {recentCampaigns.map((campaign) => (
              <button
                key={campaign.id}
                type='button'
                className='flex w-full items-center gap-3 px-5 py-4 text-start transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset'
                onClick={() => onEdit(campaign)}
              >
                <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary'>
                  {campaign.status === 'sent' ||
                  campaign.status === 'sending' ? (
                    <Send className='size-4' />
                  ) : (
                    <Mail className='size-4' />
                  )}
                </div>
                <div className='min-w-0 flex-1'>
                  <div className='flex min-w-0 items-center gap-2'>
                    <span className='truncate font-medium'>
                      {campaign.name}
                    </span>
                    <Badge variant='outline' className='shrink-0 text-[10px]'>
                      {statusLabel(campaign.status)}
                    </Badge>
                  </div>
                  <p className='mt-1 truncate text-sm text-muted-foreground'>
                    {campaign.subject || 'Subject line still needs attention'}
                  </p>
                </div>
                <span className='hidden text-xs whitespace-nowrap text-muted-foreground sm:block'>
                  {formatRelativeDate(campaign.updatedAt)}
                </span>
              </button>
            ))}
          </CardContent>
        </Card>

        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-1'>
          <Card className='py-0'>
            <CardHeader className='py-5'>
              <div className='flex items-start justify-between gap-3'>
                <div>
                  <CardTitle>Audience ready</CardTitle>
                  <CardDescription>Reusable contact groups.</CardDescription>
                </div>
                <UsersRound className='size-5 text-muted-foreground' />
              </div>
            </CardHeader>
            <CardContent className='pb-5'>
              <p className='text-3xl font-semibold'>{tags.length}</p>
              <p className='mt-1 text-sm text-muted-foreground'>
                audience tags available
              </p>
            </CardContent>
          </Card>
          <Card className='py-0'>
            <CardHeader className='py-5'>
              <div className='flex items-start justify-between gap-3'>
                <div>
                  <CardTitle>Reporting</CardTitle>
                  <CardDescription>Review recent engagement.</CardDescription>
                </div>
                <BarChart3 className='size-5 text-muted-foreground' />
              </div>
            </CardHeader>
            <CardContent className='pb-5'>
              <Button
                variant='outline'
                className='w-full'
                onClick={onViewAnalytics}
              >
                Open analytics
                <ArrowRight />
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
