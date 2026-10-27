import { useEffect, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  Clock3,
  ExternalLink,
  FileText,
  LayoutTemplate,
  Link2,
  LoaderCircle,
  Mail,
  Monitor,
  RotateCcw,
  Search,
  Send,
  Settings2,
  UsersRound,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { MarketingContactDTO } from '@/api/types/campaigns'
import type { Campaign, CampaignAudience } from '../types'

type CampaignEditorProps = {
  campaign: Campaign
  audiences: CampaignAudience[]
  contacts?: MarketingContactDTO[]
  loadingAudiences?: boolean
  loadingContacts?: boolean
  saving?: boolean
  sending?: boolean
  scheduling?: boolean
  onUpdate: (patch: Partial<Campaign>) => void
  onSave: () => void
  onSend: () => void
  onSchedule: () => void
  onChooseTemplate: () => void
  onBack: () => void
  onOpenSettings: () => void
}

type EditorSectionKey = 'audience' | 'sender' | 'subject' | 'time' | 'content'

type EditorSectionProps = {
  id: EditorSectionKey
  title: string
  summary: ReactNode
  complete: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  icon: ReactNode
  badge?: ReactNode
  children: ReactNode
}

function toIsoDate(value: string) {
  if (!value) return undefined

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

function formatSendTime(value?: string) {
  if (!value) return 'Send immediately when you choose Send'

  const date = new Date(value)
  if (Number.isNaN(date.getTime()))
    return 'Choose when this email should be sent'

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function EditorSection({
  id,
  title,
  summary,
  complete,
  open,
  onOpenChange,
  icon,
  badge,
  children,
}: EditorSectionProps) {
  return (
    <Collapsible open={open} onOpenChange={onOpenChange}>
      <CollapsibleTrigger asChild>
        <button
          type='button'
          className='group flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:items-center sm:px-5'
          aria-controls={`${id}-editor`}
        >
          <span
            className={cn(
              'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full sm:mt-0',
              complete
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
                : 'bg-muted text-muted-foreground'
            )}
          >
            {complete ? <CheckCircle2 className='size-4' /> : icon}
          </span>

          <span className='min-w-0 flex-1'>
            <span className='flex flex-wrap items-center gap-2'>
              <span className='text-sm font-semibold text-foreground sm:text-base'>
                {title}
              </span>
              {badge}
            </span>
            <span className='mt-1 block truncate text-sm text-muted-foreground'>
              {summary}
            </span>
          </span>

          <ChevronDown
            className={cn(
              'mt-1 size-4 shrink-0 text-muted-foreground transition-transform sm:mt-0',
              open && 'rotate-180'
            )}
          />
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent id={`${id}-editor`}>
        <div className='border-t bg-muted/15 px-4 py-5 sm:px-16'>
          {children}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function EmailPreview({ campaign }: { campaign: Campaign }) {
  const hasBody = campaign.body.trim().length > 0

  return (
    <Card className='overflow-hidden py-0 shadow-none'>
      <CardHeader className='grid-cols-[1fr_auto] grid-rows-1 items-center border-b px-4 py-3'>
        <div>
          <CardTitle className='text-sm'>Email preview</CardTitle>
          <CardDescription className='mt-1 text-xs'>
            Desktop inbox
          </CardDescription>
        </div>
        <span className='flex size-8 items-center justify-center rounded-md bg-secondary text-secondary-foreground'>
          <Monitor className='size-4' />
        </span>
      </CardHeader>

      <CardContent className='bg-muted/35 p-4 sm:p-5'>
        <div className='mx-auto overflow-hidden rounded-xl border bg-background shadow-sm'>
          <div className='border-b px-4 py-3'>
            <div className='flex items-center gap-3'>
              <div className='flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground'>
                {(campaign.fromName.trim() || 'M')
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((word) => word[0])
                  .join('')
                  .toUpperCase()}
              </div>
              <div className='min-w-0 flex-1'>
                <p className='truncate text-sm font-semibold'>
                  {campaign.fromName.trim() || 'Sender name'}
                </p>
                <p className='truncate text-xs text-muted-foreground'>
                  {campaign.fromEmail.trim() || 'sender@example.com'}
                </p>
              </div>
              <span className='text-xs text-muted-foreground'>Preview</span>
            </div>
            <h3 className='mt-4 text-base leading-snug font-semibold'>
              {campaign.subject.trim() || 'Your subject line will appear here'}
            </h3>
            {campaign.previewText.trim() && (
              <p className='mt-1 line-clamp-2 text-xs text-muted-foreground'>
                {campaign.previewText}
              </p>
            )}
          </div>

          <div className='min-h-80 bg-white px-5 py-6 text-slate-900 dark:bg-slate-950 dark:text-slate-100'>
            <div className='mb-6 flex h-24 items-end rounded-lg bg-primary p-4 text-primary-foreground'>
              <div>
                <p className='text-[10px] font-semibold tracking-[0.2em] uppercase opacity-65'>
                  Murika
                </p>
                <p className='mt-1 text-lg leading-tight font-semibold'>
                  {campaign.subject.trim() || 'Your story starts here'}
                </p>
              </div>
            </div>

            {hasBody ? (
              <p className='text-sm leading-6 whitespace-pre-wrap text-slate-700 dark:text-slate-300'>
                {campaign.body}
              </p>
            ) : (
              <div className='space-y-3' aria-label='Email content placeholder'>
                <div className='h-3 w-full rounded-full bg-slate-200 dark:bg-slate-800' />
                <div className='h-3 w-5/6 rounded-full bg-slate-200 dark:bg-slate-800' />
                <div className='h-3 w-4/6 rounded-full bg-slate-200 dark:bg-slate-800' />
                <div className='pt-3'>
                  <div className='h-9 w-28 rounded-md bg-slate-900 dark:bg-slate-100' />
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function CampaignEditor({
  campaign,
  audiences,
  contacts = [],
  loadingAudiences = false,
  loadingContacts = false,
  saving = false,
  sending = false,
  scheduling = false,
  onUpdate,
  onSave,
  onSend,
  onSchedule,
  onChooseTemplate,
  onBack,
  onOpenSettings,
}: CampaignEditorProps) {
  const [openSection, setOpenSection] = useState<EditorSectionKey | null>(null)
  const [campaignName, setCampaignName] = useState(campaign.name)
  const [targetMode, setTargetMode] = useState<
    'all' | 'segment' | 'pasted' | 'contacts' | 'prebuilt' | 'segments' | 'tags'
  >('all')
  const [sendToDropdownOpen, setSendToDropdownOpen] = useState(false)
  const [doNotSendDropdownOpen, setDoNotSendDropdownOpen] = useState(false)
  const [deliveryMode, setDeliveryMode] = useState<
    'schedule' | 'send-now' | 'triggered'
  >('schedule')
  const [deliveryTiming, setDeliveryTiming] = useState<
    'likely-open' | 'specific-time' | 'timewarp'
  >('specific-time')
  const [triggerValue, setTriggerValue] = useState('Select a trigger')
  const [expandedGroups, setExpandedGroups] = useState<
    Record<'contacts' | 'prebuilt' | 'segments' | 'tags', boolean>
  >({
    contacts: false,
    prebuilt: false,
    segments: false,
    tags: false,
  })

  useEffect(() => {
    setCampaignName(campaign.name)
  }, [campaign.id, campaign.name])

  function commitCampaignName() {
    const normalizedName = campaignName.trim() || 'Untitled campaign'
    setCampaignName(normalizedName)
    if (normalizedName !== campaign.name) onUpdate({ name: normalizedName })
  }

  const selectedAudience =
    audiences.find((audience) => audience.id === campaign.audienceId) ??
    audiences.find((audience) => audience.name === campaign.audienceName) ??
    null
  const displayedAudienceName =
    campaign.audienceName || selectedAudience?.name || 'All email subscribers'
  const audienceComplete = Boolean(
    (selectedAudience || campaign.audienceName) && campaign.recipients > 0
  )
  const senderComplete =
    campaign.fromName.trim().length > 0 &&
    isValidEmail(campaign.fromEmail) &&
    isValidEmail(campaign.replyToEmail)
  const subjectComplete = campaign.subject.trim().length > 0
  const scheduledDate = campaign.scheduledFor
    ? new Date(campaign.scheduledFor)
    : null
  const hasScheduledTime = Boolean(campaign.scheduledFor)
  const scheduledTimeValid = Boolean(
    scheduledDate &&
    !Number.isNaN(scheduledDate.getTime()) &&
    scheduledDate.getTime() > Date.now()
  )
  const sendTimeComplete = !hasScheduledTime || scheduledTimeValid
  const contentComplete = campaign.body.trim().length > 0
  const readyToDeliver =
    audienceComplete &&
    senderComplete &&
    subjectComplete &&
    contentComplete &&
    sendTimeComplete
  const actionPending = saving || sending || scheduling
  const deliveryPending = hasScheduledTime ? scheduling : sending
  const completionSteps = [
    audienceComplete,
    senderComplete,
    subjectComplete,
    sendTimeComplete,
    contentComplete,
  ]
  const completedCount = completionSteps.filter(Boolean).length
  const completionPercent = completedCount * 20

  const openEditorSection = (id: EditorSectionKey) => (open: boolean) => {
    setOpenSection(open ? id : null)
  }

  function selectAudience(audienceId: string) {
    const audience = audiences.find((item) => item.id === audienceId)
    if (!audience) return

    onUpdate({
      audienceId: audience.id,
      audienceName: audience.name,
      recipients: audience.recipientCount,
      fromName: audience.senderName,
      fromEmail: audience.senderEmail,
      replyToEmail: audience.replyToEmail,
    })
  }

  function toggleGroup(group: keyof typeof expandedGroups) {
    setExpandedGroups((current) => ({
      ...current,
      [group]: !current[group],
    }))
  }

  const targetRows = [
    {
      key: 'segment' as const,
      label: 'Target segment',
      description: 'Combine filters such as tags, location, and other behaviors.',
      icon: '+',
      iconClassName: 'border-teal-500/30 bg-teal-50 text-teal-600 dark:bg-teal-950/30',
      actions: null,
    },
    {
      key: 'pasted' as const,
      label: 'Pasted emails',
      description: null,
      icon: <FileText className='size-4' aria-hidden='true' />,
      iconClassName: 'border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900',
      actions: null,
    },
    {
      key: 'all' as const,
      label: 'All email subscribers',
      description: null,
      icon: <Check className='size-3.5' aria-hidden='true' />,
      iconClassName: 'bg-emerald-500 text-white',
      actions: null,
    },
  ]

  const contactList = contacts.filter((contact) => contact.email)
  const displayedContacts = contactList.slice(0, 12)
  const excludedContacts = contactList.slice(0, 6)

  return (
    <div className='min-h-full bg-background text-foreground'>
      <header className='sticky top-0 z-20 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85'>
        <div className='flex min-h-16 items-center gap-2 px-3 sm:px-5 lg:px-6'>
          <Button
            type='button'
            variant='ghost'
            size='icon'
            aria-label='Back to campaigns'
            onClick={onBack}
            disabled={actionPending}
          >
            <ArrowLeft />
          </Button>

          <div className='min-w-0 flex-1 sm:flex sm:items-center sm:gap-3'>
            <Input
              aria-label='Campaign name'
              value={campaignName}
              onChange={(event) => setCampaignName(event.target.value)}
              onBlur={commitCampaignName}
              placeholder='Untitled campaign'
              maxLength={150}
              disabled={actionPending}
              className='h-9 max-w-xl border-transparent px-2 text-base font-semibold shadow-none hover:border-input focus-visible:border-input sm:text-base'
            />
            <Badge
              variant='secondary'
              className='hidden capitalize sm:inline-flex'
            >
              {campaign.status}
            </Badge>
          </div>

          <Button
            type='button'
            variant='secondary'
            size='icon'
            aria-label='Campaign settings'
            title='Campaign settings'
            onClick={onOpenSettings}
            disabled={actionPending}
          >
            <Settings2 />
          </Button>
          <Button
            type='button'
            variant='outline'
            disabled={actionPending}
            onClick={() => {
              commitCampaignName()
              onSave()
            }}
          >
            {saving && (
              <LoaderCircle className='animate-spin' aria-hidden='true' />
            )}
            <span className='hidden sm:inline'>
              {saving ? 'Saving…' : 'Save'}
            </span>
            <span className='sm:hidden'>{saving ? 'Saving…' : 'Save'}</span>
          </Button>
          <Button
            type='button'
            disabled={!readyToDeliver || actionPending}
            aria-label={
              hasScheduledTime ? 'Schedule campaign' : 'Send campaign'
            }
            title={
              readyToDeliver
                ? hasScheduledTime
                  ? 'Schedule campaign'
                  : 'Send campaign'
                : 'Complete the audience, sender, subject, and content first'
            }
            onClick={() => {
              commitCampaignName()
              if (hasScheduledTime) onSchedule()
              else onSend()
            }}
          >
            {deliveryPending ? (
              <LoaderCircle className='animate-spin' aria-hidden='true' />
            ) : hasScheduledTime ? (
              <CalendarClock aria-hidden='true' />
            ) : (
              <Send aria-hidden='true' />
            )}
            <span className='hidden sm:inline'>
              {deliveryPending
                ? hasScheduledTime
                  ? 'Scheduling…'
                  : 'Sending…'
                : hasScheduledTime
                  ? 'Schedule'
                  : 'Send'}
            </span>
          </Button>
        </div>
      </header>

      <div className='mx-auto w-full max-w-[1480px] px-3 py-5 sm:px-5 sm:py-6 lg:px-6'>
        <Alert className='border-primary/15 bg-secondary/55 text-foreground'>
          <CheckCircle2 className='text-foreground' />
          <AlertTitle>Murika Marketing is connected</AlertTitle>
          <AlertDescription className='text-muted-foreground'>
            Your campaign will use Murika&apos;s verified delivery service.
            Review the audience, sender, subject, and content before sending or
            scheduling it.
          </AlertDescription>
        </Alert>

        <div className='mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]'>
          <div className='min-w-0 space-y-5'>
            <Card className='overflow-hidden py-0 shadow-none'>
              <div className='border-b px-4 py-4 sm:px-5'>
                <div className='flex items-center justify-between gap-4'>
                  <div>
                    <p className='text-sm font-medium'>Campaign setup</p>
                    <p className='mt-0.5 text-xs text-muted-foreground'>
                      {completedCount}/5 items complete
                    </p>
                  </div>
                  <span className='text-sm font-semibold'>
                    {completionPercent}%
                  </span>
                </div>
                <div
                  className='mt-3 grid grid-cols-5 gap-1.5'
                  role='progressbar'
                  aria-label='Campaign completion'
                  aria-valuemin={0}
                  aria-valuemax={5}
                  aria-valuenow={completedCount}
                >
                  {completionSteps.map((complete, index) => (
                    <span
                      // The order of these five segments matches the editor rows below.
                      key={index}
                      className={cn(
                        'h-1.5 rounded-full transition-colors',
                        complete ? 'bg-primary' : 'bg-secondary'
                      )}
                    />
                  ))}
                </div>
              </div>

              <div className='divide-y'>
                <EditorSection
                  id='audience'
                  title='To'
                  complete={audienceComplete}
                  open={openSection === 'audience'}
                  onOpenChange={openEditorSection('audience')}
                  icon={<UsersRound className='size-4' />}
                  summary={
                    audienceComplete
                      ? `${campaign.recipients.toLocaleString()} recipients · ${displayedAudienceName}`
                      : 'Choose a Murika audience'
                  }
                >
                  <div className='space-y-6'>
                    <div className='flex items-center gap-3'>
                     
                    </div>

                    <div className='space-y-3'>
                      <div className='space-y-2'>
                        <Label className='text-base font-medium text-slate-700 dark:text-slate-200'>
                          Send to
                        </Label>
                        <button
                          type='button'
                          disabled={loadingAudiences || actionPending}
                          onClick={() => {
                            setSendToDropdownOpen((current) => !current)
                            setDoNotSendDropdownOpen(false)
                          }}
                          className='flex h-14 w-full items-center justify-between rounded-xl border-[1.5px] border-slate-400 bg-white px-4 text-left text-lg font-medium text-slate-700 shadow-none transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400/40 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-950 dark:text-slate-100'
                        >
                          <span>
                            {loadingAudiences
                              ? 'Loading audiences…'
                              : displayedAudienceName}
                          </span>
                          <ChevronDown
                            className={cn(
                              'size-4 text-slate-500 transition-transform',
                              sendToDropdownOpen && 'rotate-180'
                            )}
                            aria-hidden='true'
                          />
                        </button>

                        {sendToDropdownOpen && (
                          <div className='overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 shadow-sm dark:border-slate-700 dark:bg-slate-900/40'>
                            <div className='flex items-center gap-2 border-b border-slate-200 bg-slate-100/80 px-4 py-3 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300'>
                              <Search className='size-4' aria-hidden='true' />
                              <span>Search</span>
                            </div>

                            <div className='divide-y divide-slate-200 dark:divide-slate-700'>
                              <button
                                type='button'
                                onClick={() => {
                                  setTargetMode('all')
                                  setSendToDropdownOpen(false)
                                }}
                                className='flex w-full items-center gap-3 px-4 py-4 text-left text-lg font-medium text-slate-700 transition-colors hover:bg-slate-100/60 dark:text-slate-200 dark:hover:bg-slate-800/60'
                              >
                                <span className='flex size-8 items-center justify-center rounded-md border border-slate-300 bg-slate-900 text-white dark:border-slate-600 dark:bg-slate-100 dark:text-slate-900'>
                                  <Check className='size-3.5' aria-hidden='true' />
                                </span>
                                All email subscribers
                              </button>

                              {audiences.map((audience) => (
                                <button
                                  key={audience.id}
                                  type='button'
                                  onClick={() => {
                                    selectAudience(audience.id)
                                    setSendToDropdownOpen(false)
                                  }}
                                  className='flex w-full items-center justify-between gap-4 px-4 py-4 text-left text-slate-700 transition-colors hover:bg-slate-100/60 dark:text-slate-200 dark:hover:bg-slate-800/60'
                                >
                                  <span className='text-base font-medium'>{audience.name}</span>
                                  <span className='text-sm text-slate-500'>
                                    {audience.recipientCount.toLocaleString()} recipients
                                  </span>
                                </button>
                              ))}

                              {targetRows
                                .filter((row) => row.key !== 'all')
                                .map((item) => (
                                  <button
                                    key={item.key}
                                    type='button'
                                    onClick={() => {
                                      setTargetMode(item.key)
                                      setSendToDropdownOpen(false)
                                    }}
                                    className='flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-slate-100/60 dark:hover:bg-slate-800/60'
                                  >
                                    <div className='flex items-center gap-4'>
                                      <span
                                        className={cn(
                                          'flex size-8 items-center justify-center rounded-md border text-lg font-medium',
                                          item.key === 'segment'
                                            ? 'border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                                            : 'border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900'
                                        )}
                                      >
                                        {item.key === 'segment' ? '+' : item.icon}
                                      </span>
                                      <div>
                                        <div className='text-lg font-medium text-slate-700 dark:text-slate-200'>
                                          {item.label}
                                        </div>
                                        {item.description && (
                                          <div className='text-sm text-slate-500 dark:text-slate-400'>
                                            {item.description}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </button>
                                ))}

                              {[
                                {
                                  key: 'contacts' as const,
                                  label: 'MARKETING CONTACTS',
                                  options:
                                    displayedContacts.length > 0
                                      ? displayedContacts.map((contact) => ({
                                          id: contact.id,
                                          label:
                                            contact.fullName ||
                                            contact.email ||
                                            'Unnamed contact',
                                          secondary:
                                            contact.email || 'No email address',
                                        }))
                                      : [{ id: 'empty', label: 'No marketing contacts yet', secondary: null }],
                                },
                                {
                                  key: 'prebuilt' as const,
                                  label: 'PRE-BUILT SEGMENTS',
                                  options: ['New subscribers', 'Engaged subscribers', 'Disengaged subscribers'],
                                },
                                {
                                  key: 'segments' as const,
                                  label: 'SEGMENTS',
                                  options: ['No saved segments yet'],
                                },
                                {
                                  key: 'tags' as const,
                                  label: 'TAGS',
                                  options: ['No tags available'],
                                },
                              ].map((group) => (
                                <div key={group.key} className='w-full'>
                                  <button
                                    type='button'
                                    onClick={() => toggleGroup(group.key)}
                                    className='flex w-full items-center justify-between gap-4 px-4 py-4 text-left text-slate-700 transition-colors hover:bg-slate-100/60 dark:text-slate-200 dark:hover:bg-slate-800/60'
                                  >
                                    <span className='text-base font-semibold uppercase tracking-[0.08em] text-slate-600 dark:text-slate-300'>
                                      {group.label}
                                    </span>
                                    <ChevronDown
                                      className={cn(
                                        'size-4 text-slate-500 transition-transform',
                                        expandedGroups[group.key] && 'rotate-180'
                                      )}
                                      aria-hidden='true'
                                    />
                                  </button>

                                  {expandedGroups[group.key] && (
                                    <div className='border-t border-slate-200 bg-white/60 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/30'>
                                      {group.options.map((option) => (
                                        <button
                                          key={typeof option === 'string' ? option : option.id}
                                          type='button'
                                          onClick={() => {
                                            if (group.key === 'contacts' && typeof option !== 'string') {
                                              setTargetMode('contacts')
                                            } else {
                                              setTargetMode(group.key)
                                            }
                                            toggleGroup(group.key)
                                            setSendToDropdownOpen(false)
                                          }}
                                          className={cn(
                                            'flex w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left text-sm text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                                            group.key === 'prebuilt' && 'font-medium'
                                          )}
                                        >
                                          <span className='flex min-w-0 items-center gap-3'>
                                            {(group.key === 'prebuilt' || group.key === 'segments' || group.key === 'tags') && (
                                              <span className='flex size-4 items-center justify-center rounded-sm border border-slate-300 dark:border-slate-600'>
                                                {targetMode === group.key ? (
                                                  <Check className='size-3 text-slate-700 dark:text-slate-100' />
                                                ) : null}
                                              </span>
                                            )}
                                            <span className='min-w-0'>
                                              {typeof option === 'string' ? option : option.label}
                                              {typeof option !== 'string' && option.secondary ? (
                                                <span className='mt-0.5 block truncate text-[11px] text-slate-500 dark:text-slate-400'>
                                                  {option.secondary}
                                                </span>
                                              ) : null}
                                            </span>
                                          </span>
                                          {typeof option !== 'string' && option.secondary ? (
                                            <span className='shrink-0 text-[10px] uppercase tracking-[0.08em] text-slate-400'>
                                              contact
                                            </span>
                                          ) : null}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className='space-y-2'>
                        <Label className='text-base font-medium text-slate-700 dark:text-slate-200'>
                          Do not send to
                        </Label>
                        <button
                          type='button'
                          disabled={loadingAudiences || actionPending}
                          onClick={() => {
                            setDoNotSendDropdownOpen((current) => !current)
                            setSendToDropdownOpen(false)
                          }}
                          className='flex h-12 w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 text-left text-base font-medium text-slate-500 shadow-none transition-colors disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                        >
                          <span>No filters</span>
                          <ChevronDown
                            className={cn(
                              'size-4 text-slate-500 transition-transform',
                              doNotSendDropdownOpen && 'rotate-180'
                            )}
                            aria-hidden='true'
                          />
                        </button>

                        {doNotSendDropdownOpen && (
                          <div className='overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 shadow-sm dark:border-slate-700 dark:bg-slate-900/40'>
                            <div className='flex items-center gap-2 border-b border-slate-200 bg-slate-100/80 px-4 py-3 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300'>
                              <Search className='size-4' aria-hidden='true' />
                              <span>{loadingContacts ? 'Loading contacts…' : 'Search'}</span>
                            </div>
                            <div className='max-h-72 overflow-auto px-2 py-2'>
                              {excludedContacts.length > 0 ? (
                                excludedContacts.map((contact) => (
                                  <button
                                    key={contact.id}
                                    type='button'
                                    className='flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                                    onClick={() => setDoNotSendDropdownOpen(false)}
                                  >
                                    <span className='min-w-0'>
                                      <span className='block truncate font-medium'>
                                        {contact.fullName || contact.email || 'Unnamed contact'}
                                      </span>
                                      <span className='block truncate text-[11px] text-slate-500 dark:text-slate-400'>
                                        {contact.email || 'No email address'}
                                      </span>
                                    </span>
                                    <span className='shrink-0 text-[10px] uppercase tracking-[0.08em] text-slate-400'>
                                      exclude
                                    </span>
                                  </button>
                                ))
                              ) : (
                                <div className='px-4 py-3 text-sm text-slate-500 dark:text-slate-400'>
                                  {loadingContacts ? 'Loading contacts…' : 'No exclusion filters selected.'}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </EditorSection>

                <EditorSection
                  id='sender'
                  title='From'
                  complete={senderComplete}
                  open={openSection === 'sender'}
                  onOpenChange={openEditorSection('sender')}
                  icon={<Mail className='size-4' />}
                  summary={
                    campaign.fromName.trim() || campaign.fromEmail.trim()
                      ? `${campaign.fromName || 'Sender'} · ${campaign.fromEmail || 'Add email address'}${campaign.replyToEmail ? ` · replies to ${campaign.replyToEmail}` : ''}`
                      : 'Add sender and reply-to details'
                  }
                >
                  <div className='grid gap-4 lg:grid-cols-3'>
                    <div className='space-y-2'>
                      <Label htmlFor='campaign-from-name'>Sender name</Label>
                      <Input
                        id='campaign-from-name'
                        value={campaign.fromName}
                        onChange={(event) =>
                          onUpdate({ fromName: event.target.value })
                        }
                        placeholder='Murika Community'
                        maxLength={120}
                        disabled={actionPending}
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label htmlFor='campaign-from-email'>Sender email</Label>
                      <Input
                        id='campaign-from-email'
                        type='email'
                        value={campaign.fromEmail}
                        onChange={(event) =>
                          onUpdate({ fromEmail: event.target.value })
                        }
                        placeholder='community@murika.rw'
                        disabled={actionPending}
                        aria-invalid={
                          campaign.fromEmail.length > 0 &&
                          !isValidEmail(campaign.fromEmail)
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
                        value={campaign.replyToEmail}
                        onChange={(event) =>
                          onUpdate({ replyToEmail: event.target.value })
                        }
                        placeholder='community@murika.rw'
                        disabled={actionPending}
                        aria-invalid={
                          campaign.replyToEmail.length > 0 &&
                          !isValidEmail(campaign.replyToEmail)
                        }
                      />
                    </div>
                  </div>
                </EditorSection>

                <EditorSection
                  id='subject'
                  title='Subject'
                  complete={subjectComplete}
                  open={openSection === 'subject'}
                  onOpenChange={openEditorSection('subject')}
                  icon={<FileText className='size-4' />}
                  summary={
                    campaign.subject.trim() ||
                    "What's the subject line for this email?"
                  }
                >
                  <div className='space-y-4'>
                    <div className='space-y-2'>
                      <div className='flex items-center justify-between gap-3'>
                        <Label htmlFor='campaign-subject'>Subject line</Label>
                        <span className='text-xs text-muted-foreground'>
                          {campaign.subject.length}/200
                        </span>
                      </div>
                      <Input
                        id='campaign-subject'
                        value={campaign.subject}
                        onChange={(event) =>
                          onUpdate({ subject: event.target.value })
                        }
                        placeholder='Give your email a clear subject'
                        maxLength={200}
                        disabled={actionPending}
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label htmlFor='campaign-preview-text'>
                        Preview text
                      </Label>
                      <Input
                        id='campaign-preview-text'
                        value={campaign.previewText}
                        onChange={(event) =>
                          onUpdate({ previewText: event.target.value })
                        }
                        placeholder='A short line shown after the subject in an inbox'
                        maxLength={200}
                        disabled={actionPending}
                      />
                    </div>
                  </div>
                </EditorSection>

                <EditorSection
                  id='time'
                  title='Send time'
                  complete={sendTimeComplete}
                  open={openSection === 'time'}
                  onOpenChange={openEditorSection('time')}
                  icon={<Clock3 className='size-4' />}
                  badge={
                    <Badge
                      variant='secondary'
                      className='bg-secondary px-1.5 py-0 text-[10px]'
                    >
                      {deliveryMode === 'schedule'
                        ? 'Schedule'
                        : deliveryMode === 'triggered'
                          ? 'Triggered'
                          : 'Send now'}
                    </Badge>
                  }
                  summary={formatSendTime(campaign.scheduledFor)}
                >
                  <div className='space-y-6'>
                    <div>
                      <p className='mb-3 text-base font-medium text-slate-700 dark:text-slate-200'>
                        When should we send this email?
                      </p>

                      <div className='grid gap-2 md:grid-cols-3'>
                        {[
                          {
                            key: 'schedule' as const,
                            label: 'Schedule',
                            selected: deliveryMode === 'schedule',
                          },
                          {
                            key: 'send-now' as const,
                            label: 'Send now',
                            selected: deliveryMode === 'send-now',
                          },
                          {
                            key: 'triggered' as const,
                            label: 'When triggered',
                            selected: deliveryMode === 'triggered',
                          },
                        ].map((option) => (
                          <button
                            key={option.key}
                            type='button'
                            onClick={() => setDeliveryMode(option.key)}
                            className={cn(
                              'flex h-12 items-center justify-between rounded-lg border px-3 text-left text-sm font-medium transition-colors',
                              option.selected
                                ? 'border-slate-400 bg-slate-100 text-slate-900 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100'
                                : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                            )}
                          >
                            <span className='flex items-center gap-2'>
                              <span
                                className={cn(
                                  'flex size-4 items-center justify-center rounded-full border',
                                  option.selected
                                    ? 'border-slate-700 bg-slate-700 text-white dark:border-slate-300 dark:bg-slate-300 dark:text-slate-900'
                                    : 'border-slate-400 bg-white dark:border-slate-600 dark:bg-slate-950'
                                )}
                              >
                                {option.selected && (
                                  <Check className='size-2.5' aria-hidden='true' />
                                )}
                              </span>
                              <span>{option.label}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {deliveryMode === 'schedule' && (
                      <div className='space-y-5'>
                        <div className='space-y-2'>
                          <Label className='text-sm font-medium text-slate-700 dark:text-slate-200'>
                            Delivery date
                          </Label>
                          <div className='relative max-w-md'>
                            <Input
                              id='campaign-send-time'
                              type='date'
                              min={new Date().toISOString().slice(0, 10)}
                              value={
                                campaign.scheduledFor
                                  ? new Date(campaign.scheduledFor)
                                      .toISOString()
                                      .slice(0, 10)
                                  : new Date().toISOString().slice(0, 10)
                              }
                              disabled={actionPending}
                              aria-invalid={hasScheduledTime && !scheduledTimeValid}
                              onChange={(event) =>
                                onUpdate({
                                  scheduledFor: toIsoDate(
                                    `${event.target.value}T09:00:00`
                                  ),
                                })
                              }
                              className='h-11 pr-10 text-sm'
                            />
                            <CalendarClock className='pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-500' />
                          </div>
                        </div>

                        <div className='space-y-3'>
                          <Label className='text-sm font-medium text-slate-700 dark:text-slate-200'>
                            Delivery time
                          </Label>

                          {[
                            {
                              key: 'likely-open' as const,
                              label: 'Send when recipients are most likely to open',
                            },
                            {
                              key: 'specific-time' as const,
                              label: 'Send at a specific time',
                              description:
                                'Send email according to the time zone in your account settings.',
                            },
                            {
                              key: 'timewarp' as const,
                              label: 'Send with Timewarp',
                              description:
                                'Deliver your email according to the recipient\'s time zone when scheduling at least 24 hours in advance.',
                            },
                          ].map((option) => (
                            <label
                              key={option.key}
                              className='flex cursor-pointer items-start gap-3'
                            >
                              <input
                                type='radio'
                                name='delivery-timing'
                                checked={deliveryTiming === option.key}
                                onChange={() => setDeliveryTiming(option.key)}
                                className='mt-1.5 size-5 accent-slate-800'
                              />
                              <span className='block text-sm text-slate-600 dark:text-slate-300'>
                                {option.label}
                                {option.description && (
                                  <span className='mt-1 block text-xs text-slate-500 dark:text-slate-400'>
                                    {option.description}
                                  </span>
                                )}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    {deliveryMode === 'triggered' && (
                      <div className='space-y-6'>
                        <h3 className='text-lg font-medium text-slate-800 dark:text-slate-100'>
                          Turn this email into an automation
                        </h3>

                        <p className='max-w-4xl text-sm text-slate-500 dark:text-slate-400'>
                          Set a trigger and send automatically. Mailchimp customers saw up to 9X more revenue with automation flows.
                        </p>

                        <div className='max-w-2xl pt-2'>
                          <div className='mb-2 flex items-center justify-between gap-4'>
                            <label className='text-sm font-medium text-slate-600 dark:text-slate-300'>
                              *Trigger
                            </label>
                            <span className='text-xs text-slate-500 dark:text-slate-400'>
                              Required
                            </span>
                          </div>

                          <button
                            type='button'
                            className='flex h-11 w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-3 text-left text-sm text-slate-400 transition-colors hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                            onClick={() => setTriggerValue('Select a trigger')}
                          >
                            <span>{triggerValue}</span>
                            <ChevronDown className='size-4' />
                          </button>

                          <p className='mt-4 text-sm text-slate-500 dark:text-slate-400'>
                            We&apos;ll wait for this trigger to send your email
                          </p>
                        </div>
                      </div>
                    )}

                    {deliveryMode === 'send-now' && (
                      <div className='space-y-5'>
                        <div className='space-y-2'>
                          <Label className='text-sm font-medium text-slate-700 dark:text-slate-200'>
                            Send date
                          </Label>
                          <div className='relative max-w-md'>
                            <Input
                              id='campaign-send-now-date'
                              type='date'
                              min={new Date().toISOString().slice(0, 10)}
                              value={
                                campaign.scheduledFor
                                  ? new Date(campaign.scheduledFor)
                                      .toISOString()
                                      .slice(0, 10)
                                  : new Date().toISOString().slice(0, 10)
                              }
                              disabled={actionPending}
                              className='h-11 pr-10 text-sm'
                              onChange={(event) =>
                                onUpdate({
                                  scheduledFor: toIsoDate(
                                    `${event.target.value}T09:00:00`
                                  ),
                                })
                              }
                            />
                            <CalendarClock className='pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-500' />
                          </div>
                        </div>

                        <div className='rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400'>
                          This email will be sent immediately when you choose Send.
                        </div>
                      </div>
                    )}
                  </div>
                </EditorSection>

                <EditorSection
                  id='content'
                  title='Content'
                  complete={contentComplete}
                  open={openSection === 'content'}
                  onOpenChange={openEditorSection('content')}
                  icon={<LayoutTemplate className='size-4' />}
                  summary={
                    contentComplete
                      ? campaign.templateId
                        ? 'Template selected · content ready to refine'
                        : 'Email copy added'
                      : 'Choose a design and add your email content'
                  }
                >
                  <div className='space-y-4'>
                    <div className='flex flex-col gap-3 rounded-lg border bg-background p-4 sm:flex-row sm:items-center sm:justify-between'>
                      <div className='flex min-w-0 items-center gap-3'>
                        <span className='flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground'>
                          <LayoutTemplate className='size-4' />
                        </span>
                        <div className='min-w-0'>
                          <p className='text-sm font-medium'>Email design</p>
                          <p className='truncate text-xs text-muted-foreground'>
                            {campaign.templateId
                              ? `Template: ${campaign.templateId}`
                              : 'Start with a Murika-ready template'}
                          </p>
                        </div>
                      </div>
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        onClick={onChooseTemplate}
                        disabled={actionPending}
                      >
                        <LayoutTemplate />
                        {campaign.templateId
                          ? 'Change design'
                          : 'Choose design'}
                      </Button>
                    </div>

                    <div className='space-y-2'>
                      <Label htmlFor='campaign-body'>Email content</Label>
                      <Textarea
                        id='campaign-body'
                        value={campaign.body}
                        onChange={(event) =>
                          onUpdate({ body: event.target.value })
                        }
                        placeholder='Write the message you want to share with your audience…'
                        className='min-h-44 resize-y leading-6'
                        disabled={actionPending}
                      />
                    </div>
                  </div>
                </EditorSection>
              </div>
            </Card>

            <div className='grid gap-4 lg:grid-cols-2'>
              <Card className='py-0 shadow-none'>
                <CardContent className='flex h-full flex-col gap-4 p-5'>
                  <div className='flex items-start gap-3'>
                    <span className='flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground'>
                      <RotateCcw className='size-4' />
                    </span>
                    <div>
                      <h2 className='font-semibold'>Automatic resend</h2>
                      <p className='mt-1 text-sm leading-5 text-muted-foreground'>
                        Resend to subscribers who did not open the first email.
                        This becomes available after the first delivery.
                      </p>
                    </div>
                  </div>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    disabled
                    className='mt-auto self-start'
                  >
                    Schedule resend
                  </Button>
                </CardContent>
              </Card>

              <Card className='py-0 shadow-none'>
                <CardContent className='flex h-full flex-col gap-4 p-5'>
                  <div className='flex items-start gap-3'>
                    <span className='flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground'>
                      <Link2 className='size-4' />
                    </span>
                    <div>
                      <h2 className='font-semibold'>Share this email</h2>
                      <p className='mt-1 text-sm leading-5 text-muted-foreground'>
                        A public campaign link will be created after the email
                        has been sent.
                      </p>
                    </div>
                  </div>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    disabled
                    className='mt-auto self-start'
                  >
                    <ExternalLink />
                    Create social post
                  </Button>
                </CardContent>
              </Card>
            </div>

            <div className='flex items-center gap-2 px-1 text-xs text-muted-foreground'>
              {completedCount === 5 ? (
                <Check className='size-3.5 text-emerald-600' />
              ) : (
                <CircleDashed className='size-3.5' />
              )}
              {completedCount === 5
                ? 'Campaign is ready to send or schedule.'
                : 'Complete the required campaign details before delivery.'}
            </div>
          </div>

          <aside className='min-w-0 xl:sticky xl:top-24'>
            <EmailPreview campaign={campaign} />
          </aside>
        </div>
      </div>
    </div>
  )
}
