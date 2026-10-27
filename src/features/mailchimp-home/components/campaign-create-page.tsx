import { useMemo, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Beaker,
  Check,
  Copy,
  LoaderCircle,
  Mail,
  UsersRound,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type {
  Campaign,
  CampaignAudience,
  CampaignCreateInput,
  CampaignType,
} from '../types'

type CampaignCreatePageProps = {
  campaigns: Campaign[]
  audiences: CampaignAudience[]
  loadingAudiences?: boolean
  submitting?: boolean
  onBegin: (input: CampaignCreateInput) => void
  onReplicate: (campaign: Campaign) => void
  onBack: () => void
}

const campaignTypeOptions: Array<{
  type: CampaignType
  title: string
  description: string
  icon: typeof Mail
  disabled?: boolean
}> = [
  {
    type: 'regular',
    title: 'Regular email',
    description:
      'Design an on-brand email to share news, promote an event, or highlight an opportunity.',
    icon: Mail,
  },
  {
    type: 'multivariate',
    title: 'Multivariate test',
    description:
      'Compare different subjects or content and learn what resonates with your audience.',
    icon: Beaker,
    disabled: true,
  },
]

const recentPreviewThemes = [
  'from-violet-500/80 via-fuchsia-500/70 to-orange-400/80',
  'from-cyan-500/80 via-blue-500/75 to-violet-500/75',
  'from-emerald-500/80 via-lime-400/70 to-amber-300/80',
] as const

function createDefaultCampaignName() {
  const date = new Date()
  const formattedDate = new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)

  return `Email Campaign - ${formattedDate}`
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

function formatSentDate(campaign: Campaign) {
  const rawDate = campaign.sentAt ?? campaign.updatedAt
  const date = new Date(rawDate)

  if (Number.isNaN(date.getTime())) return 'Recently sent'

  return `Sent ${new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)}`
}

function RecentCampaignPreview({
  campaign,
  index,
}: {
  campaign: Campaign
  index: number
}) {
  return (
    <div
      className={cn(
        'relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-gradient-to-br p-5',
        recentPreviewThemes[index % recentPreviewThemes.length]
      )}
      aria-hidden='true'
    >
      <div className='absolute -top-10 -right-8 size-32 rounded-full bg-white/20 blur-xl' />
      <div className='absolute -bottom-12 -left-8 size-36 rounded-full bg-black/10 blur-2xl dark:bg-white/10' />
      <div className='relative w-full max-w-64 rounded-lg border border-white/50 bg-card/95 p-4 shadow-xl'>
        <div className='mb-3 flex items-center gap-2'>
          <div className='grid size-7 place-items-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground'>
            M
          </div>
          <div className='h-1.5 w-20 rounded-full bg-muted-foreground/25' />
        </div>
        <p className='line-clamp-2 text-sm font-semibold text-card-foreground'>
          {campaign.subject || campaign.name}
        </p>
        <div className='mt-3 space-y-1.5'>
          <div className='h-1.5 w-full rounded-full bg-muted-foreground/15' />
          <div className='h-1.5 w-4/5 rounded-full bg-muted-foreground/15' />
        </div>
        <div className='mt-4 h-6 w-20 rounded-md bg-primary' />
      </div>
    </div>
  )
}

export function CampaignCreatePage({
  campaigns,
  audiences,
  loadingAudiences = false,
  submitting = false,
  onBegin,
  onReplicate,
  onBack,
}: CampaignCreatePageProps) {
  const [campaignType, setCampaignType] = useState<CampaignType>('regular')
  const [campaignName, setCampaignName] = useState(createDefaultCampaignName)
  const [audienceId, setAudienceId] = useState('')
  const [senderName, setSenderName] = useState('')
  const [senderEmail, setSenderEmail] = useState('')
  const [replyToEmail, setReplyToEmail] = useState('')

  const selectedAudience = audiences.find(
    (audience) => audience.id === audienceId
  )
  const formIsValid = Boolean(
    campaignName.trim() &&
    selectedAudience &&
    senderName.trim() &&
    isValidEmail(senderEmail) &&
    isValidEmail(replyToEmail)
  )

  const recentCampaigns = useMemo(
    () =>
      campaigns
        .filter((campaign) => campaign.status === 'sent')
        .sort((a, b) => {
          const aTime = new Date(a.sentAt ?? a.updatedAt).getTime()
          const bTime = new Date(b.sentAt ?? b.updatedAt).getTime()
          return bTime - aTime
        })
        .slice(0, 3),
    [campaigns]
  )

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!formIsValid || !selectedAudience || submitting) return

    onBegin({
      name: campaignName.trim(),
      type: campaignType,
      audienceId: selectedAudience.id,
      senderName: senderName.trim(),
      senderEmail: senderEmail.trim(),
      replyToEmail: replyToEmail.trim(),
    })
  }

  function selectAudience(nextAudienceId: string) {
    const audience = audiences.find((item) => item.id === nextAudienceId)
    setAudienceId(audience?.id ?? '')
    setSenderName(audience?.senderName ?? '')
    setSenderEmail(audience?.senderEmail ?? '')
    setReplyToEmail(audience?.replyToEmail ?? '')
  }

  return (
    <section className='min-w-0 bg-background text-foreground'>
      <div className='mx-auto w-full max-w-[1480px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8'>
        <header className='mb-8 flex items-start gap-3 sm:items-center'>
          <Button
            type='button'
            variant='ghost'
            size='icon'
            onClick={onBack}
            aria-label='Back to campaigns'
            className='mt-0.5 sm:mt-0'
            disabled={submitting}
          >
            <ArrowLeft />
          </Button>
          <div>
            <p className='text-sm text-muted-foreground'>Campaigns</p>
            <h1 className='text-3xl font-semibold tracking-tight sm:text-4xl'>
              Create a new email
            </h1>
          </div>
        </header>

        <form onSubmit={handleSubmit} className='space-y-8'>
          <fieldset>
            <legend className='mb-3 text-sm font-medium'>Email type</legend>
            <div
              className='grid gap-3 md:grid-cols-2'
              role='radiogroup'
              aria-label='Email type'
            >
              {campaignTypeOptions.map((option) => {
                const Icon = option.icon
                const selected = campaignType === option.type

                return (
                  <button
                    key={option.type}
                    type='button'
                    role='radio'
                    aria-checked={selected}
                    aria-disabled={option.disabled || submitting}
                    disabled={option.disabled || submitting}
                    onClick={() => setCampaignType(option.type)}
                    className={cn(
                      'relative flex min-h-36 items-start gap-4 rounded-xl border bg-card p-5 text-left shadow-xs transition-[border-color,box-shadow,background-color] outline-none hover:border-foreground/35 hover:bg-muted/30 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40',
                      (option.disabled || submitting) &&
                        'cursor-not-allowed opacity-60 hover:border-border hover:bg-card',
                      selected &&
                        'border-foreground/70 bg-muted/35 ring-1 ring-foreground/10'
                    )}
                  >
                    <span className='grid size-11 shrink-0 place-items-center rounded-xl bg-muted text-foreground'>
                      <Icon className='size-5' />
                    </span>
                    <span className='min-w-0 pt-0.5'>
                      <span className='flex items-center gap-2 font-semibold'>
                        {option.title}
                        {option.disabled && (
                          <Badge variant='secondary'>Coming soon</Badge>
                        )}
                        {selected && (
                          <span className='grid size-5 place-items-center rounded-full bg-primary text-primary-foreground'>
                            <Check className='size-3.5' />
                          </span>
                        )}
                      </span>
                      <span className='mt-2 block max-w-xl text-sm leading-6 text-muted-foreground'>
                        {option.description}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          <div className='max-w-4xl space-y-6'>
            <div className='max-w-2xl space-y-3'>
              <Label htmlFor='campaign-internal-name'>Internal name</Label>
              <Input
                id='campaign-internal-name'
                value={campaignName}
                onChange={(event) => setCampaignName(event.target.value)}
                placeholder='Name this campaign'
                className='h-11 bg-card px-4'
                autoComplete='off'
                disabled={submitting}
                aria-describedby='campaign-name-help'
              />
              <p
                id='campaign-name-help'
                className='text-sm text-muted-foreground'
              >
                Only your team sees this name. You can change it later.
              </p>
            </div>

            <div className='rounded-xl border bg-card p-5 shadow-xs sm:p-6'>
              <div className='flex items-start gap-3'>
                <span className='grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground'>
                  <UsersRound className='size-5' aria-hidden='true' />
                </span>
                <div>
                  <h2 className='font-semibold'>Audience and sender</h2>
                  <p className='mt-1 text-sm text-muted-foreground'>
                    Choose who will receive this email, then confirm the sender
                    details shown in their inbox.
                  </p>
                </div>
              </div>

              <div className='mt-5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]'>
                <div className='space-y-2'>
                  <Label htmlFor='campaign-audience'>Audience</Label>
                  <Select
                    value={audienceId}
                    onValueChange={selectAudience}
                    disabled={loadingAudiences || submitting}
                  >
                    <SelectTrigger
                      id='campaign-audience'
                      className='h-11 w-full bg-background'
                      aria-label='Campaign audience'
                    >
                      <SelectValue
                        placeholder={
                          loadingAudiences
                            ? 'Loading audiences…'
                            : 'Choose an audience'
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {audiences.map((audience) => (
                        <SelectItem key={audience.id} value={audience.id}>
                          {audience.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {!loadingAudiences && audiences.length === 0 && (
                    <p className='text-sm text-destructive' role='status'>
                      No audiences are available. Add an audience before
                      creating a campaign.
                    </p>
                  )}
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='campaign-recipient-count'>Recipients</Label>
                  <Input
                    id='campaign-recipient-count'
                    value={
                      selectedAudience
                        ? selectedAudience.recipientCount.toLocaleString()
                        : '—'
                    }
                    readOnly
                    className='h-11 bg-muted/40 tabular-nums'
                    aria-describedby='campaign-recipient-help'
                  />
                  <p
                    id='campaign-recipient-help'
                    className='text-xs text-muted-foreground'
                  >
                    Synced from your audience.
                  </p>
                </div>
              </div>

              <div className='my-5 border-t' />

              <div className='grid gap-4 sm:grid-cols-2'>
                <div className='space-y-2 sm:col-span-2'>
                  <Label htmlFor='campaign-sender-name'>Sender name</Label>
                  <Input
                    id='campaign-sender-name'
                    value={senderName}
                    onChange={(event) => setSenderName(event.target.value)}
                    placeholder='Murika Community'
                    maxLength={120}
                    disabled={!selectedAudience || submitting}
                  />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='campaign-sender-email'>Sender email</Label>
                  <Input
                    id='campaign-sender-email'
                    type='email'
                    value={senderEmail}
                    onChange={(event) => setSenderEmail(event.target.value)}
                    placeholder='community@murika.rw'
                    disabled={!selectedAudience || submitting}
                    aria-invalid={
                      senderEmail.length > 0 && !isValidEmail(senderEmail)
                    }
                  />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='campaign-reply-to-email'>
                    Reply-to email
                  </Label>
                  <Input
                    id='campaign-reply-to-email'
                    type='email'
                    value={replyToEmail}
                    onChange={(event) => setReplyToEmail(event.target.value)}
                    placeholder='community@murika.rw'
                    disabled={!selectedAudience || submitting}
                    aria-invalid={
                      replyToEmail.length > 0 && !isValidEmail(replyToEmail)
                    }
                  />
                </div>
              </div>
            </div>

            <Button
              type='submit'
              size='lg'
              disabled={!formIsValid || loadingAudiences || submitting}
            >
              {submitting ? (
                <LoaderCircle className='animate-spin' aria-hidden='true' />
              ) : (
                <ArrowRight aria-hidden='true' />
              )}
              {submitting ? 'Creating campaign…' : 'Begin'}
            </Button>
          </div>
        </form>

        <div className='my-10 border-t' />

        <section aria-labelledby='recent-email-heading'>
          <div className='mb-5 flex flex-wrap items-end justify-between gap-3'>
            <div>
              <h2 id='recent-email-heading' className='text-2xl font-semibold'>
                Use a recent email
              </h2>
              <p className='mt-1 text-sm text-muted-foreground'>
                Start faster by copying a campaign you already sent.
              </p>
            </div>
            {recentCampaigns.length > 0 && (
              <Badge variant='secondary'>Recently sent</Badge>
            )}
          </div>

          {recentCampaigns.length > 0 ? (
            <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
              {recentCampaigns.map((campaign, index) => (
                <Card
                  key={campaign.id}
                  className='group overflow-hidden rounded-xl py-0 transition-shadow hover:shadow-md'
                >
                  <RecentCampaignPreview campaign={campaign} index={index} />
                  <div className='flex flex-1 flex-col p-5'>
                    <Badge
                      variant='secondary'
                      className='mb-3 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    >
                      Sent
                    </Badge>
                    <h3 className='line-clamp-2 font-semibold'>
                      {campaign.name}
                    </h3>
                    <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>
                      {campaign.subject || 'No subject line'}
                    </p>
                    <p className='mt-3 text-xs text-muted-foreground'>
                      {formatSentDate(campaign)}
                    </p>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      className='mt-5 w-fit'
                      disabled={submitting}
                      onClick={() => onReplicate(campaign)}
                    >
                      <Copy />
                      Replicate
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className='rounded-xl border border-dashed bg-muted/20 px-6 py-12 text-center'>
              <Mail className='mx-auto size-8 text-muted-foreground' />
              <h3 className='mt-3 font-medium'>No sent emails yet</h3>
              <p className='mt-1 text-sm text-muted-foreground'>
                Your sent campaigns will appear here when they are ready to
                reuse.
              </p>
            </div>
          )}
        </section>
      </div>
    </section>
  )
}
