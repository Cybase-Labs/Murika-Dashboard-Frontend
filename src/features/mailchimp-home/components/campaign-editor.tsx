import { useState, type ReactNode } from 'react'
import { useQueries } from '@tanstack/react-query'
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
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
import { contactListApi, type AudienceTag } from '@/api/contact-list'
import type { MarketingContactDTO } from '@/api/types/campaigns'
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Campaign, CampaignAudience } from '../types'
import { TemplateDocumentPreview } from './template-builder'
import { TestEmailForm } from './test-email-form'

type CampaignEditorProps = {
  campaign: Campaign
  audiences: CampaignAudience[]
  contacts?: MarketingContactDTO[]
  contactPage?: number
  contactPages?: number
  contactTotal?: number
  tags?: AudienceTag[]
  loadingAudiences?: boolean
  loadingContacts?: boolean
  loadingTags?: boolean
  contactsError?: boolean
  tagsError?: boolean
  saving?: boolean
  sending?: boolean
  scheduling?: boolean
  testing?: boolean
  onUpdate: (patch: Partial<Campaign>) => void
  onSave: () => void
  onSend: () => void
  onSchedule: () => void
  onSendTest: (emails: string[]) => Promise<void>
  onChooseTemplate: () => void
  onBack: () => void
  onOpenSettings: () => void
  onReloadContacts?: () => void
  onReloadTags?: () => void
  onContactPageChange?: (page: number) => void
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
  const hasTemplate = Boolean(campaign.templateBlocks?.length)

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

            {hasTemplate ? (
              <TemplateDocumentPreview blocks={campaign.templateBlocks!} />
            ) : hasBody ? (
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
  contacts = [],
  contactPage = 1,
  contactPages = 1,
  contactTotal = 0,
  tags = [],
  loadingAudiences = false,
  loadingContacts = false,
  loadingTags = false,
  contactsError = false,
  tagsError = false,
  saving = false,
  sending = false,
  scheduling = false,
  testing = false,
  onUpdate,
  onSave,
  onSend,
  onSchedule,
  onSendTest,
  onChooseTemplate,
  onBack,
  onOpenSettings,
  onReloadContacts,
  onReloadTags,
  onContactPageChange,
}: CampaignEditorProps) {
  const [openSection, setOpenSection] = useState<EditorSectionKey | null>(null)
  const [testDialogOpen, setTestDialogOpen] = useState(false)
  const [campaignNameDraft, setCampaignNameDraft] = useState({
    campaignId: campaign.id,
    value: campaign.name,
  })
  const campaignName =
    campaignNameDraft.campaignId === campaign.id
      ? campaignNameDraft.value
      : campaign.name
  const hasTemplate = Boolean(campaign.templateBlocks?.length)
  const [currentTime] = useState(() => Date.now())
  const [recipientSearch, setRecipientSearch] = useState('')
  const [sendToDropdownOpen, setSendToDropdownOpen] = useState(false)
  const [doNotSendDropdownOpen, setDoNotSendDropdownOpen] = useState(false)
  const [deliveryMode, setDeliveryMode] = useState<
    'schedule' | 'send-now' | 'triggered'
  >('schedule')
  const [deliveryTiming, setDeliveryTiming] = useState<
    'likely-open' | 'specific-time' | 'timewarp'
  >('specific-time')
  const [triggerValue, setTriggerValue] = useState('Select a trigger')
  const [expandedGroups, setExpandedGroups] = useState({
    contacts: true,
    tags: false,
  })

  function commitCampaignName() {
    const normalizedName = campaignName.trim() || 'Untitled campaign'
    setCampaignNameDraft({ campaignId: campaign.id, value: normalizedName })
    if (normalizedName !== campaign.name) onUpdate({ name: normalizedName })
  }

  const selectedContactIds = campaign.targeting?.contactIds ?? []
  const selectedTagIds = campaign.targeting?.tagIds ?? []
  const excludedTagIds = campaign.targeting?.excludeTagIds ?? []

  const tagContactQueries = useQueries({
    queries: [...selectedTagIds, ...excludedTagIds].map((tagId) => ({
      queryKey: ['contact-list', 'tag', tagId, 'contacts'],
      queryFn: ({ signal }) => contactListApi.tagContacts(tagId, signal),
    })),
  })
  const includedTagQueries = tagContactQueries.slice(0, selectedTagIds.length)
  const excludedTagQueries = tagContactQueries.slice(selectedTagIds.length)
  const recipientsLoading = tagContactQueries.some((query) => query.isLoading)
  const recipientsError = tagContactQueries.some((query) => query.isError)
  const recipientEntries = (() => {
    const excludedEmails = new Set(
      excludedTagQueries
        .flatMap((query) => query.data ?? [])
        .map((contact) => contact.email.trim().toLowerCase())
        .filter(Boolean)
    )
    const entries = new Map<string, { name: string; email: string }>()
    const addRecipient = (name: string, email: string) => {
      const key = email.trim().toLowerCase()
      if (!key || excludedEmails.has(key) || entries.has(key)) return
      entries.set(key, {
        name: name.trim() || email.trim(),
        email: email.trim(),
      })
    }
    selectedContactIds.forEach((id) => {
      const contact = contacts.find((item) => item.id === id)
      if (!contact?.email) return
      const name =
        contact.fullName ||
        [contact.firstName, contact.lastName].filter(Boolean).join(' ')
      addRecipient(name || '', contact.email)
    })
    includedTagQueries.forEach((query) => {
      ;(query.data ?? []).forEach((contact) => {
        addRecipient(
          [contact.first, contact.last].filter(Boolean).join(' '),
          contact.email
        )
      })
    })
    return [...entries.values()].sort((a, b) => a.name.localeCompare(b.name))
  })()
  const unresolvedSelectedCount = selectedContactIds.reduce(
    (count, id) =>
      contacts.some((contact) => contact.id === id) ? count : count + 1,
    0
  )
  const recipientCount = recipientEntries.length + unresolvedSelectedCount
  const hasAudienceSelection =
    selectedContactIds.length > 0 || selectedTagIds.length > 0
  const recipientCountLabel = `${recipientCount.toLocaleString()} recipient${
    recipientCount === 1 ? '' : 's'
  }`
  const selectedContact =
    selectedContactIds.length === 1
      ? contacts.find((contact) => contact.id === selectedContactIds[0])
      : null
  const selectedContactLabel =
    selectedContact?.fullName ||
    selectedContact?.email ||
    (selectedContactIds.length === 1
      ? '1 contact'
      : selectedContactIds.length > 1
        ? `${selectedContactIds.length} contacts`
        : '')
  const selectedTagNames = selectedTagIds
    .map((id) => tags.find((tag) => tag.id === id)?.name)
    .filter((name): name is string => Boolean(name))
  const selectedTagLabel =
    selectedTagIds.length === 1
      ? selectedTagNames[0] || '1 tag'
      : selectedTagIds.length > 1
        ? `${selectedTagIds.length} tags`
        : ''
  const displayedAudienceName =
    [selectedContactLabel, selectedTagLabel].filter(Boolean).join(' + ') ||
    'Select recipients'
  const audienceComplete =
    selectedContactIds.length > 0 || selectedTagIds.length > 0
  const senderComplete =
    campaign.fromName.trim().length > 0 && isValidEmail(campaign.fromEmail)
  const subjectComplete = campaign.subject.trim().length > 0
  const scheduledDate = campaign.scheduledFor
    ? new Date(campaign.scheduledFor)
    : null
  const hasScheduledTime = Boolean(campaign.scheduledFor)
  const scheduledTimeValid = Boolean(
    scheduledDate &&
    !Number.isNaN(scheduledDate.getTime()) &&
    scheduledDate.getTime() > currentTime
  )
  const sendTimeComplete = !hasScheduledTime || scheduledTimeValid
  const contentComplete = campaign.body.trim().length > 0
  const readyToDeliver =
    audienceComplete &&
    senderComplete &&
    subjectComplete &&
    contentComplete &&
    sendTimeComplete
  const actionPending = saving || sending || scheduling || testing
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

  function toggleContact(contact: MarketingContactDTO) {
    const nextContactIds = selectedContactIds.includes(contact.id)
      ? selectedContactIds.filter((id) => id !== contact.id)
      : [...selectedContactIds, contact.id]

    onUpdate({
      targeting: {
        ...campaign.targeting,
        type: 'FILTERED',
        contactIds: nextContactIds,
      },
      recipients: nextContactIds.length,
    })
  }

  function toggleTag(tagId: string) {
    const adding = !selectedTagIds.includes(tagId)
    const nextTagIds = adding
      ? [...selectedTagIds, tagId]
      : selectedTagIds.filter((id) => id !== tagId)

    onUpdate({
      targeting: {
        ...campaign.targeting,
        type: 'FILTERED',
        tagIds: nextTagIds,
        excludeTagIds: adding
          ? excludedTagIds.filter((id) => id !== tagId)
          : excludedTagIds,
      },
    })
  }

  function toggleExcludedTag(tagId: string) {
    const adding = !excludedTagIds.includes(tagId)
    onUpdate({
      targeting: {
        ...campaign.targeting,
        type: 'FILTERED',
        tagIds: adding
          ? selectedTagIds.filter((id) => id !== tagId)
          : selectedTagIds,
        excludeTagIds: adding
          ? [...excludedTagIds, tagId]
          : excludedTagIds.filter((id) => id !== tagId),
      },
    })
  }

  function toggleGroup(group: keyof typeof expandedGroups) {
    setExpandedGroups((current) => ({ ...current, [group]: !current[group] }))
  }

  const contactList = contacts.filter((contact) => {
    if (!contact.email) return false
    const status = String(
      contact.subscriptionStatus ??
        contact.subscription_status ??
        contact.status ??
        ''
    ).toUpperCase()
    return ![
      'UNSUBSCRIBED',
      'NON_SUBSCRIBED',
      'PENDING_CONFIRMATION',
      'CLEANED',
      'ARCHIVED',
    ].includes(status)
  })
  const normalizedRecipientSearch = recipientSearch.trim().toLowerCase()
  const displayedContacts = contactList.filter((contact) =>
    [contact.fullName, contact.firstName, contact.lastName, contact.email]
      .filter(Boolean)
      .some((value) =>
        String(value).toLowerCase().includes(normalizedRecipientSearch)
      )
  )
  const allContactIds = contactList.map((contact) => contact.id)
  const allContactsSelected =
    allContactIds.length > 0 &&
    allContactIds.every((id) => selectedContactIds.includes(id))

  function toggleAllContacts() {
    const contactIdSet = new Set(allContactIds)
    const nextContactIds = allContactsSelected
      ? selectedContactIds.filter((id) => !contactIdSet.has(id))
      : [...new Set([...selectedContactIds, ...allContactIds])]

    onUpdate({
      targeting: {
        ...campaign.targeting,
        type: 'FILTERED',
        contactIds: nextContactIds,
      },
      recipients: nextContactIds.length,
    })
  }

  function selectDeliveryMode(mode: 'schedule' | 'send-now' | 'triggered') {
    setDeliveryMode(mode)
    if (mode === 'send-now' && campaign.scheduledFor) {
      onUpdate({ scheduledFor: undefined })
    }
  }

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
              onChange={(event) =>
                setCampaignNameDraft({
                  campaignId: campaign.id,
                  value: event.target.value,
                })
              }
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
            disabled={actionPending || !contentComplete}
            onClick={() => setTestDialogOpen(true)}
          >
            {testing ? <LoaderCircle className='animate-spin' /> : <Mail />}
            <span className='hidden sm:inline'>Send test</span>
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
                      ? recipientsLoading
                        ? displayedAudienceName
                        : `${displayedAudienceName} · ${recipientCountLabel}`
                      : 'Choose recipients'
                  }
                >
                  <div className='space-y-6'>
                    <div className='flex items-center gap-3'></div>

                    <div className='space-y-3'>
                      <div className='space-y-2'>
                        <Label className='text-sm font-medium text-slate-700 dark:text-slate-200'>
                          Send to
                        </Label>
                        <button
                          type='button'
                          aria-expanded={sendToDropdownOpen}
                          aria-controls='campaign-recipient-options'
                          onClick={() => {
                            setRecipientSearch('')
                            if (!sendToDropdownOpen) onReloadContacts?.()
                            setSendToDropdownOpen((current) => !current)
                            setDoNotSendDropdownOpen(false)
                          }}
                          className='flex h-10 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-left text-sm font-medium text-slate-700 shadow-none transition-colors focus:ring-2 focus:ring-slate-400/40 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'
                        >
                          <span className='flex min-w-0 items-center gap-2'>
                            <span className='truncate'>
                              {displayedAudienceName}
                            </span>
                            {hasAudienceSelection && (
                              <span className='shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300'>
                                {recipientsLoading
                                  ? 'Loading…'
                                  : recipientCountLabel}
                              </span>
                            )}
                          </span>
                          <ChevronDown
                            className={cn(
                              'size-4 shrink-0 text-slate-500 transition-transform',
                              sendToDropdownOpen && 'rotate-180'
                            )}
                            aria-hidden='true'
                          />
                        </button>

                        {sendToDropdownOpen && (
                          <div
                            id='campaign-recipient-options'
                            className='overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-950'
                          >
                            <div className='relative border-b border-slate-200 p-2 dark:border-slate-700'>
                              <Search
                                className='pointer-events-none absolute top-1/2 left-5 size-4 -translate-y-1/2 text-slate-400'
                                aria-hidden='true'
                              />
                              <Input
                                value={recipientSearch}
                                onChange={(event) =>
                                  setRecipientSearch(event.target.value)
                                }
                                placeholder='Search contacts'
                                aria-label='Search contacts'
                                autoFocus
                                className='h-9 border-0 bg-slate-100 pr-3 pl-9 text-sm shadow-none focus-visible:ring-1 dark:bg-slate-900'
                              />
                            </div>

                            <div className='max-h-80 overflow-y-auto p-1.5'>
                              <button
                                type='button'
                                onClick={() => toggleGroup('contacts')}
                                className='mt-1 flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-900'
                              >
                                <span className='flex items-center gap-2'>
                                  <span className='text-[11px] font-semibold tracking-wider text-slate-400 uppercase'>
                                    Contacts
                                  </span>
                                  {!loadingContacts && !contactsError && (
                                    <span className='rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300'>
                                      {contactTotal.toLocaleString()} contacts
                                    </span>
                                  )}
                                </span>
                                <ChevronDown
                                  className={cn(
                                    'size-4 text-slate-400 transition-transform',
                                    expandedGroups.contacts && 'rotate-180'
                                  )}
                                />
                              </button>
                              {expandedGroups.contacts &&
                                (loadingContacts ? (
                                  <p className='px-2.5 py-3 text-sm text-slate-500'>
                                    Loading contacts…
                                  </p>
                                ) : contactsError ? (
                                  <p className='px-2.5 py-3 text-sm text-red-600 dark:text-red-400'>
                                    Unable to load contacts. Please sign in
                                    again and retry.
                                  </p>
                                ) : displayedContacts.length > 0 ? (
                                  <>
                                    <button
                                      type='button'
                                      onClick={toggleAllContacts}
                                      className='flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left font-medium transition-colors hover:bg-slate-100 dark:hover:bg-slate-900'
                                    >
                                      <span
                                        className={cn(
                                          'flex size-5 shrink-0 items-center justify-center rounded border',
                                          allContactsSelected
                                            ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                                            : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-950'
                                        )}
                                        aria-hidden='true'
                                      >
                                        {allContactsSelected && (
                                          <Check className='size-3.5' />
                                        )}
                                      </span>
                                      <span className='text-sm text-slate-700 dark:text-slate-200'>
                                        Select all contacts on this page
                                      </span>
                                    </button>
                                    {displayedContacts.map((contact) => (
                                      <button
                                        key={contact.id}
                                        type='button'
                                        onClick={() => {
                                          toggleContact(contact)
                                        }}
                                        className={cn(
                                          'flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-slate-100 dark:hover:bg-slate-900',
                                          selectedContactIds.includes(
                                            contact.id
                                          ) && 'bg-slate-100 dark:bg-slate-900'
                                        )}
                                      >
                                        <span className='flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300'>
                                          {(
                                            contact.fullName ||
                                            contact.email ||
                                            '?'
                                          )
                                            .slice(0, 1)
                                            .toUpperCase()}
                                        </span>
                                        <span className='min-w-0 flex-1'>
                                          <span className='block truncate text-sm font-medium text-slate-700 dark:text-slate-200'>
                                            {contact.fullName || contact.email}
                                          </span>
                                          {contact.fullName && (
                                            <span className='block truncate text-xs text-slate-400'>
                                              {contact.email}
                                            </span>
                                          )}
                                        </span>
                                        <span
                                          className={cn(
                                            'flex size-5 shrink-0 items-center justify-center rounded border',
                                            selectedContactIds.includes(
                                              contact.id
                                            )
                                              ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                                              : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-950'
                                          )}
                                          aria-hidden='true'
                                        >
                                          {selectedContactIds.includes(
                                            contact.id
                                          ) && <Check className='size-3.5' />}
                                        </span>
                                      </button>
                                    ))}
                                  </>
                                ) : (
                                  <p className='px-2.5 py-3 text-sm text-slate-500'>
                                    {normalizedRecipientSearch
                                      ? 'No matching contacts.'
                                      : 'No contacts yet.'}
                                  </p>
                                ))}

                              {expandedGroups.contacts && contactPages > 1 && (
                                <div className='mt-1 flex items-center justify-between gap-2 border-t border-slate-200 px-2.5 pt-2 dark:border-slate-700'>
                                  <Button
                                    type='button'
                                    size='sm'
                                    variant='outline'
                                    disabled={
                                      contactPage <= 1 || loadingContacts
                                    }
                                    onClick={() =>
                                      onContactPageChange?.(
                                        Math.max(1, contactPage - 1)
                                      )
                                    }
                                  >
                                    <ChevronLeft />
                                    Previous
                                  </Button>
                                  <span className='text-xs text-slate-500 dark:text-slate-400'>
                                    Page {contactPage} of {contactPages}
                                  </span>
                                  <Button
                                    type='button'
                                    size='sm'
                                    variant='outline'
                                    disabled={
                                      contactPage >= contactPages ||
                                      loadingContacts
                                    }
                                    onClick={() =>
                                      onContactPageChange?.(
                                        Math.min(contactPages, contactPage + 1)
                                      )
                                    }
                                  >
                                    Next
                                    <ChevronRight />
                                  </Button>
                                </div>
                              )}

                              {!normalizedRecipientSearch && (
                                <div>
                                  <button
                                    type='button'
                                    onClick={() => toggleGroup('tags')}
                                    className='flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-900'
                                  >
                                    <span className='flex items-center gap-2'>
                                      <span className='text-[11px] font-semibold tracking-wider text-slate-400 uppercase'>
                                        Tags
                                      </span>
                                      {selectedTagIds.length > 0 && (
                                        <span className='rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300'>
                                          {selectedTagIds.length} selected
                                        </span>
                                      )}
                                    </span>
                                    <ChevronDown
                                      className={cn(
                                        'size-4 text-slate-400 transition-transform',
                                        expandedGroups.tags && 'rotate-180'
                                      )}
                                    />
                                  </button>
                                  {expandedGroups.tags && (
                                    <div className='pb-1 pl-2'>
                                      {loadingTags ? (
                                        <p
                                          role='status'
                                          className='px-2.5 py-3 text-sm text-slate-500'
                                        >
                                          Loading tags…
                                        </p>
                                      ) : tagsError ? (
                                        <div className='flex items-center justify-between gap-3 px-2.5 py-3 text-sm text-red-600 dark:text-red-400'>
                                          <span>Unable to load tags.</span>
                                          <button
                                            type='button'
                                            onClick={onReloadTags}
                                            className='font-medium underline underline-offset-2'
                                          >
                                            Try again
                                          </button>
                                        </div>
                                      ) : tags.length > 0 ? (
                                        tags.map((tag) => {
                                          const selected =
                                            selectedTagIds.includes(tag.id)
                                          return (
                                            <button
                                              key={tag.id}
                                              type='button'
                                              onClick={() => toggleTag(tag.id)}
                                              className={cn(
                                                'flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900',
                                                selected &&
                                                  'bg-slate-100 dark:bg-slate-900'
                                              )}
                                            >
                                              <span
                                                className={cn(
                                                  'flex size-4 items-center justify-center rounded-sm border',
                                                  selected
                                                    ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                                                    : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-950'
                                                )}
                                                aria-hidden='true'
                                              >
                                                {selected && (
                                                  <Check className='size-3' />
                                                )}
                                              </span>
                                              <span className='min-w-0 flex-1 truncate'>
                                                {tag.name}
                                              </span>
                                            </button>
                                          )
                                        })
                                      ) : (
                                        <p className='px-2.5 py-3 text-sm text-slate-500'>
                                          No tags have been created yet.
                                        </p>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}
                              <div className='sticky bottom-0 mt-1 border-t border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-950'>
                                <Button
                                  type='button'
                                  size='sm'
                                  className='w-full'
                                  onClick={() => {
                                    setSendToDropdownOpen(false)
                                    onSave()
                                  }}
                                >
                                  Done
                                </Button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className='space-y-2'>
                        <Label className='text-sm font-medium text-slate-700 dark:text-slate-200'>
                          Do not send to
                        </Label>
                        <button
                          type='button'
                          disabled={loadingAudiences || actionPending}
                          onClick={() => {
                            setDoNotSendDropdownOpen((current) => !current)
                            setSendToDropdownOpen(false)
                          }}
                          className='flex h-10 w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 text-left text-sm font-medium text-slate-500 shadow-none transition-colors disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                        >
                          <span>
                            {excludedTagIds.length > 0
                              ? `${excludedTagIds.length} tag${excludedTagIds.length === 1 ? '' : 's'} excluded`
                              : 'No filters'}
                          </span>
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
                              <span>Exclude contacts in selected tags</span>
                            </div>
                            <div className='max-h-72 overflow-auto px-2 py-2'>
                              {loadingTags ? (
                                <p
                                  role='status'
                                  className='px-3 py-3 text-sm text-slate-500 dark:text-slate-400'
                                >
                                  Loading tags…
                                </p>
                              ) : tagsError ? (
                                <div className='flex items-center justify-between gap-3 px-3 py-3 text-sm text-red-600 dark:text-red-400'>
                                  <span>Unable to load tags.</span>
                                  <button
                                    type='button'
                                    onClick={onReloadTags}
                                    className='font-medium underline underline-offset-2'
                                  >
                                    Try again
                                  </button>
                                </div>
                              ) : tags.length > 0 ? (
                                tags.map((tag) => {
                                  const selected = excludedTagIds.includes(
                                    tag.id
                                  )
                                  return (
                                    <button
                                      key={tag.id}
                                      type='button'
                                      className={cn(
                                        'flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                                        selected &&
                                          'bg-slate-100 dark:bg-slate-800'
                                      )}
                                      onClick={() => toggleExcludedTag(tag.id)}
                                    >
                                      <span className='min-w-0 flex-1 truncate font-medium'>
                                        {tag.name}
                                      </span>
                                      <span
                                        className={cn(
                                          'flex size-5 shrink-0 items-center justify-center rounded border',
                                          selected
                                            ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                                            : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-950'
                                        )}
                                        aria-hidden='true'
                                      >
                                        {selected && (
                                          <Check className='size-3.5' />
                                        )}
                                      </span>
                                    </button>
                                  )
                                })
                              ) : (
                                <div className='px-4 py-3 text-sm text-slate-500 dark:text-slate-400'>
                                  No tags have been created yet.
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {hasAudienceSelection && (
                      <div className='overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700'>
                        <div className='flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/60 px-4 py-3 dark:border-slate-700 dark:bg-slate-900/40'>
                          <span className='flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200'>
                            <UsersRound
                              className='size-4 text-slate-400'
                              aria-hidden='true'
                            />
                            Recipients
                          </span>
                          {recipientsLoading ? (
                            <span className='text-xs text-slate-500'>
                              Loading…
                            </span>
                          ) : recipientsError ? (
                            <span className='text-xs text-red-600 dark:text-red-400'>
                              Unable to load contacts
                            </span>
                          ) : (
                            <span className='rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300'>
                              {recipientCountLabel}
                            </span>
                          )}
                        </div>
                        <div className='max-h-64 overflow-auto'>
                          {recipientsLoading ? (
                            <p
                              role='status'
                              className='px-4 py-4 text-sm text-slate-500 dark:text-slate-400'
                            >
                              Loading recipients…
                            </p>
                          ) : recipientEntries.length > 0 ||
                            unresolvedSelectedCount > 0 ? (
                            <ul className='divide-y divide-slate-100 dark:divide-slate-800'>
                              {recipientEntries.map((recipient) => (
                                <li
                                  key={recipient.email}
                                  className='flex items-center gap-3 px-4 py-2.5'
                                >
                                  <span className='flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300'>
                                    {recipient.name.slice(0, 1).toUpperCase()}
                                  </span>
                                  <span className='min-w-0 flex-1'>
                                    <span className='block truncate text-sm font-medium text-slate-700 dark:text-slate-200'>
                                      {recipient.name}
                                    </span>
                                    {recipient.name.toLowerCase() !==
                                      recipient.email.toLowerCase() && (
                                      <span className='block truncate text-xs text-slate-400'>
                                        {recipient.email}
                                      </span>
                                    )}
                                  </span>
                                </li>
                              ))}
                              {unresolvedSelectedCount > 0 && (
                                <li className='flex items-center gap-3 px-4 py-2.5 text-sm text-slate-500 dark:text-slate-400'>
                                  <span className='flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300'>
                                    +{unresolvedSelectedCount}
                                  </span>
                                  <span>
                                    {unresolvedSelectedCount === 1
                                      ? 'Selected contact not on this page'
                                      : 'Selected contacts not on this page'}
                                  </span>
                                </li>
                              )}
                            </ul>
                          ) : (
                            <p className='px-4 py-4 text-sm text-slate-500 dark:text-slate-400'>
                              {recipientsError
                                ? 'Recipients could not be loaded. Try again in a moment.'
                                : selectedTagIds.length > 0
                                  ? 'The selected tags have no contacts yet.'
                                  : 'No recipients in the current selection.'}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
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
                      ? `${campaign.fromName || 'Sender'} · ${campaign.fromEmail || 'Add email address'}`
                      : 'Add sender details'
                  }
                >
                  <div className='grid gap-4 lg:grid-cols-2'>
                    <div className='space-y-2'>
                      <Label
                        htmlFor='campaign-from-name'
                        className='text-sm font-medium'
                      >
                        Sender name
                      </Label>
                      <Input
                        id='campaign-from-name'
                        value={campaign.fromName}
                        onChange={(event) =>
                          onUpdate({ fromName: event.target.value })
                        }
                        placeholder='Murika Community'
                        maxLength={120}
                        disabled={actionPending}
                        className='h-10 text-sm'
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label
                        htmlFor='campaign-from-email'
                        className='text-sm font-medium'
                      >
                        Sender email
                      </Label>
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
                        className='h-10 text-sm'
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
                            onClick={() => selectDeliveryMode(option.key)}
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
                                  <Check
                                    className='size-2.5'
                                    aria-hidden='true'
                                  />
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
                              aria-invalid={
                                hasScheduledTime && !scheduledTimeValid
                              }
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
                              label:
                                'Send when recipients are most likely to open',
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
                                "Deliver your email according to the recipient's time zone when scheduling at least 24 hours in advance.",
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
                          Set a trigger and send automatically. Mailchimp
                          customers saw up to 9X more revenue with automation
                          flows.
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
                          This email will be sent immediately when you choose
                          Send.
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
                        {hasTemplate ? 'Edit design' : 'Choose design'}
                      </Button>
                    </div>

                    <p className='text-sm text-muted-foreground'>
                      Edit headings, paragraphs, buttons, and images inside the
                      template builder. Campaign content is saved with the
                      selected design.
                    </p>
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

      <Dialog open={testDialogOpen} onOpenChange={setTestDialogOpen}>
        <DialogContent className='sm:max-w-md'>
          <DialogHeader>
            <DialogTitle>Send a test email</DialogTitle>
            <DialogDescription>
              Save the latest campaign content and send previews to the
              addresses below.
            </DialogDescription>
          </DialogHeader>
          <TestEmailForm
            emailTitle={campaign.subject || campaign.name}
            onSend={onSendTest}
            onClose={() => setTestDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
