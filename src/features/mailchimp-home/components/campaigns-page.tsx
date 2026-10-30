import { useEffect, useMemo, useState } from 'react'
import {
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Copy,
  ExternalLink,
  Inbox,
  LayoutList,
  Mail,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  UsersRound,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type {
  Campaign,
  CampaignStatus,
  CampaignType,
  CampaignView,
} from '../types'

type CampaignsPageProps = {
  campaigns: Campaign[]
  onCreate: () => void
  onEdit: (campaign: Campaign) => void
  onDuplicate: (campaign: Campaign) => void
  onDelete: (campaign: Campaign) => void
  onViewReport: (campaign: Campaign) => void
  onViewAnalytics: () => void
}

type TypeFilter = 'all' | CampaignType
type StatusFilter = 'all' | CampaignStatus
type SortOption = 'edited-desc' | 'edited-asc' | 'name-asc' | 'name-desc'

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

const MONTH_FORMATTER = new Intl.DateTimeFormat(undefined, {
  month: 'long',
  year: 'numeric',
})

const DAY_FORMATTER = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
})

const NUMBER_FORMATTER = new Intl.NumberFormat()
const RATE_FORMATTER = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 1,
})

const STATUS_LABELS: Record<CampaignStatus, string> = {
  draft: 'Draft',
  sending: 'Sending',
  scheduled: 'Scheduled',
  sent: 'Sent',
  failed: 'Failed',
  cancelled: 'Cancelled',
}

const TYPE_LABELS: Record<CampaignType, string> = {
  regular: 'Regular email',
  multivariate: 'Multivariate',
  automation: 'Automation',
  transactional: 'Transactional',
}

function parseDate(value?: string) {
  if (!value) return null

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function getCampaignMoment(campaign: Campaign) {
  const moments = [
    { value: campaign.scheduledFor, label: 'Scheduled' },
    { value: campaign.sentAt, label: 'Sent' },
    { value: campaign.updatedAt, label: 'Edited' },
  ]

  for (const moment of moments) {
    const date = parseDate(moment.value)
    if (date) return { date, label: moment.label }
  }

  return null
}

function formatDateTime(value?: string) {
  const date = parseDate(value)
  return date ? DATE_TIME_FORMATTER.format(date) : 'Date unavailable'
}

function getCampaignFolder(campaign: Campaign) {
  return campaign.folder.trim() || 'Unfiled'
}

function toDateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function buildCalendarWeeks(visibleMonth: Date) {
  const year = visibleMonth.getFullYear()
  const month = visibleMonth.getMonth()
  const leadingDays = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cellCount = Math.ceil((leadingDays + daysInMonth) / 7) * 7
  const cells = Array.from({ length: cellCount }, (_, index) => {
    const day = index - leadingDays + 1
    return day > 0 && day <= daysInMonth ? new Date(year, month, day) : null
  })

  return Array.from({ length: cellCount / 7 }, (_, index) =>
    cells.slice(index * 7, index * 7 + 7)
  )
}

function StatusBadge({ status }: { status: CampaignStatus }) {
  return (
    <Badge
      variant={status === 'sent' ? 'default' : 'outline'}
      className={cn(
        'rounded-full px-2.5 py-1 font-medium',
        status === 'draft' && 'bg-muted text-muted-foreground',
        status === 'sending' &&
          'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300',
        status === 'scheduled' && 'border-primary/30 bg-primary/10 text-primary'
      )}
    >
      {STATUS_LABELS[status]}
    </Badge>
  )
}

function CampaignActions({
  campaign,
  onOpen,
  onDuplicate,
  onDelete,
  onViewReport,
  grow = false,
}: {
  campaign: Campaign
  onOpen: (campaign: Campaign) => void
  onDuplicate: (campaign: Campaign) => void
  onDelete: (campaign: Campaign) => void
  onViewReport: (campaign: Campaign) => void
  grow?: boolean
}) {
  return (
    <div
      className={cn('flex items-center justify-end gap-2', grow && 'w-full')}
    >
      <Button
        type='button'
        variant='outline'
        className={cn(
          'h-9 justify-center rounded-lg border-slate-300 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800',
          grow && 'flex-1'
        )}
        onClick={() =>
          campaign.status === 'sent' ? onViewReport(campaign) : onOpen(campaign)
        }
      >
        {campaign.status === 'sent' ? (
          <BarChart3 />
        ) : campaign.status === 'sending' ? (
          <Clock3 />
        ) : (
          <Pencil />
        )}
        {campaign.status === 'sent'
          ? 'View report'
          : campaign.status === 'sending'
            ? 'View status'
            : 'Edit'}
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type='button'
            variant='outline'
            className='h-9 w-9 rounded-lg border-slate-300 bg-slate-50 p-0 dark:border-slate-700 dark:bg-slate-900'
            aria-label={`More actions for ${campaign.name}`}
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align='end'
          className='w-[280px] rounded-xl border-slate-200 bg-slate-100 p-2 dark:border-slate-700 dark:bg-slate-900'
        >
          <div className='rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900/60'>
            <Button
              type='button'
              variant='ghost'
              className='h-9 w-full justify-between rounded-md border border-slate-300 bg-white px-2.5 text-left text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800'
              onClick={() => onViewReport(campaign)}
            >
              <span className='flex items-center gap-2'>
                <span className='inline-flex size-5 items-center justify-center'>
                  <BarChart3 className='size-4' />
                </span>
                View report
              </span>
              <ExternalLink className='size-4' />
            </Button>
          </div>

          <div className='mt-2 space-y-1 px-1 pb-1'>
            <DropdownMenuItem
              onSelect={() => onOpen(campaign)}
              className='h-9 text-sm'
            >
              <ExternalLink className='size-4' />
              View in browser
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => onOpen(campaign)}
              className='h-9 text-sm'
            >
              <Pencil className='size-4' />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => onOpen(campaign)}
              className='h-9 text-sm'
            >
              <UsersRound className='size-4' />
              Share report with your team
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => onDuplicate(campaign)}
              className='h-9 text-sm'
            >
              <Copy className='size-4' />
              Duplicate
            </DropdownMenuItem>
            {campaign.status === 'draft' && (
              <DropdownMenuItem
                variant='destructive'
                onSelect={() => onDelete(campaign)}
                className='h-9 text-sm'
              >
                <Trash2 />
                Delete
              </DropdownMenuItem>
            )}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function EmptyCampaigns({
  hasCampaigns,
  onCreate,
  onReset,
}: {
  hasCampaigns: boolean
  onCreate: () => void
  onReset: () => void
}) {
  return (
    <div className='flex min-h-80 flex-col items-center justify-center px-6 py-14 text-center'>
      <div className='mb-5 flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground'>
        <Inbox className='size-7' aria-hidden='true' />
      </div>
      <h3 className='text-lg font-semibold'>
        {hasCampaigns ? 'No campaigns match your filters' : 'No campaigns yet'}
      </h3>
      <p className='mt-2 max-w-md text-sm leading-6 text-muted-foreground'>
        {hasCampaigns
          ? 'Try another search or clear the filters to see the rest of your campaigns.'
          : 'Create your first email campaign to start reaching your Murika audience.'}
      </p>
      <Button
        type='button'
        variant={hasCampaigns ? 'outline' : 'default'}
        className='mt-5'
        onClick={hasCampaigns ? onReset : onCreate}
      >
        {hasCampaigns ? <X aria-hidden='true' /> : <Plus aria-hidden='true' />}
        {hasCampaigns ? 'Clear filters' : 'Create'}
      </Button>
    </div>
  )
}

export function CampaignsPage({
  campaigns,
  onCreate,
  onEdit,
  onDuplicate,
  onDelete,
  onViewReport,
  onViewAnalytics,
}: CampaignsPageProps) {
  const [view, setView] = useState<CampaignView>('list')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [folderFilter, setFolderFilter] = useState('all')
  const [sort, setSort] = useState<SortOption>('edited-desc')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [today] = useState(() => new Date())
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  )

  const folders = useMemo(
    () =>
      Array.from(
        new Set(campaigns.map((campaign) => getCampaignFolder(campaign)))
      ).sort((a, b) => a.localeCompare(b)),
    [campaigns]
  )

  const filteredCampaigns = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase()

    const filtered = campaigns.filter((campaign) => {
      const matchesSearch =
        !normalizedSearch ||
        [
          campaign.name,
          campaign.subject,
          campaign.previewText,
          campaign.audienceName,
          campaign.fromName,
          campaign.fromEmail,
          getCampaignFolder(campaign),
          ...campaign.tags,
        ]
          .join(' ')
          .toLocaleLowerCase()
          .includes(normalizedSearch)
      const matchesType = typeFilter === 'all' || campaign.type === typeFilter
      const matchesStatus =
        statusFilter === 'all' || campaign.status === statusFilter
      const matchesFolder =
        folderFilter === 'all' || getCampaignFolder(campaign) === folderFilter

      return matchesSearch && matchesType && matchesStatus && matchesFolder
    })

    return [...filtered].sort((a, b) => {
      switch (sort) {
        case 'edited-asc':
          return (
            (parseDate(a.updatedAt)?.getTime() ?? 0) -
            (parseDate(b.updatedAt)?.getTime() ?? 0)
          )
        case 'name-asc':
          return a.name.localeCompare(b.name)
        case 'name-desc':
          return b.name.localeCompare(a.name)
        case 'edited-desc':
        default:
          return (
            (parseDate(b.updatedAt)?.getTime() ?? 0) -
            (parseDate(a.updatedAt)?.getTime() ?? 0)
          )
      }
    })
  }, [campaigns, folderFilter, search, sort, statusFilter, typeFilter])

  const visibleIds = useMemo(
    () => new Set(filteredCampaigns.map((campaign) => campaign.id)),
    [filteredCampaigns]
  )

  useEffect(() => {
    setSelectedIds((current) => {
      const next = new Set(
        Array.from(current).filter((campaignId) => visibleIds.has(campaignId))
      )

      return next.size === current.size ? current : next
    })
  }, [visibleIds])

  const allRowsSelected =
    filteredCampaigns.length > 0 &&
    filteredCampaigns.every((campaign) => selectedIds.has(campaign.id))
  const someRowsSelected =
    !allRowsSelected &&
    filteredCampaigns.some((campaign) => selectedIds.has(campaign.id))
  const hasActiveFilters =
    search.trim().length > 0 ||
    typeFilter !== 'all' ||
    statusFilter !== 'all' ||
    folderFilter !== 'all'

  const calendarWeeks = useMemo(
    () => buildCalendarWeeks(visibleMonth),
    [visibleMonth]
  )
  const weekdayLabels = useMemo(() => {
    const firstSunday = new Date(2024, 0, 7)
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(firstSunday)
      date.setDate(firstSunday.getDate() + index)
      return DAY_FORMATTER.format(date)
    })
  }, [])

  const campaignsByDay = useMemo(() => {
    const grouped = new Map<string, Campaign[]>()

    filteredCampaigns.forEach((campaign) => {
      const moment = getCampaignMoment(campaign)
      if (
        !moment ||
        moment.date.getFullYear() !== visibleMonth.getFullYear() ||
        moment.date.getMonth() !== visibleMonth.getMonth()
      )
        return

      const key = toDateKey(moment.date)
      const dayCampaigns = grouped.get(key) ?? []
      dayCampaigns.push(campaign)
      grouped.set(key, dayCampaigns)
    })

    grouped.forEach((dayCampaigns) => {
      dayCampaigns.sort((a, b) => {
        const aTime = getCampaignMoment(a)?.date.getTime() ?? 0
        const bTime = getCampaignMoment(b)?.date.getTime() ?? 0
        return aTime - bTime || a.name.localeCompare(b.name)
      })
    })

    return grouped
  }, [filteredCampaigns, visibleMonth])

  const calendarCampaignCount = Array.from(campaignsByDay.values()).reduce(
    (count, dayCampaigns) => count + dayCampaigns.length,
    0
  )

  function clearFilters() {
    setSearch('')
    setTypeFilter('all')
    setStatusFilter('all')
    setFolderFilter('all')
  }

  function toggleAllRows() {
    setSelectedIds((current) => {
      const next = new Set(current)

      if (allRowsSelected) {
        filteredCampaigns.forEach((campaign) => next.delete(campaign.id))
      } else {
        filteredCampaigns.forEach((campaign) => next.add(campaign.id))
      }

      return next
    })
  }

  function toggleRow(campaignId: string) {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(campaignId)) next.delete(campaignId)
      else next.add(campaignId)
      return next
    })
  }

  function deleteCampaign(campaign: Campaign) {
    setSelectedIds((current) => {
      const next = new Set(current)
      next.delete(campaign.id)
      return next
    })
    onDelete(campaign)
  }

  function openCampaign(campaign: Campaign) {
    onEdit(campaign)
  }

  function changeVisibleMonth(offset: number) {
    setVisibleMonth(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + offset, 1)
    )
  }

  function showCurrentMonth() {
    setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1))
  }

  const isViewingCurrentMonth =
    visibleMonth.getFullYear() === today.getFullYear() &&
    visibleMonth.getMonth() === today.getMonth()

  return (
    <section className='space-y-5' aria-labelledby='all-campaigns-title'>
      <header className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1
            id='all-campaigns-title'
            className='text-2xl font-semibold tracking-tight'
          >
            All campaigns
          </h1>
          <p className='mt-1 text-sm text-muted-foreground'>
            Create, organize, and track every email sent from Murika.
          </p>
        </div>
        <div className='flex flex-col gap-2 min-[420px]:flex-row'>
          <Button type='button' variant='outline' onClick={onViewAnalytics}>
            <BarChart3 aria-hidden='true' />
            View analytics
          </Button>
          <Button type='button' onClick={onCreate}>
            <Plus aria-hidden='true' />
            Create
          </Button>
        </div>
      </header>

      <Card className='overflow-hidden rounded-2xl p-0'>
        <div
          className='flex items-center border-b px-2 sm:px-4'
          role='tablist'
          aria-label='Campaign view'
        >
          <Button
            type='button'
            role='tab'
            variant='ghost'
            aria-selected={view === 'list'}
            aria-controls='campaign-list-panel'
            id='campaign-list-tab'
            className={cn(
              'relative h-12 rounded-none px-3 text-muted-foreground hover:bg-transparent hover:text-foreground sm:px-4',
              view === 'list' &&
                'text-foreground after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-primary'
            )}
            onClick={() => setView('list')}
          >
            <LayoutList aria-hidden='true' />
            List
          </Button>
          <Button
            type='button'
            role='tab'
            variant='ghost'
            aria-selected={view === 'calendar'}
            aria-controls='campaign-calendar-panel'
            id='campaign-calendar-tab'
            className={cn(
              'relative h-12 rounded-none px-3 text-muted-foreground hover:bg-transparent hover:text-foreground sm:px-4',
              view === 'calendar' &&
                'text-foreground after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-primary'
            )}
            onClick={() => setView('calendar')}
          >
            <CalendarDays aria-hidden='true' />
            Calendar
          </Button>
        </div>

        <div className='border-b p-4 sm:p-5'>
          <div className='flex flex-col gap-3 xl:flex-row xl:items-center'>
            <div className='relative min-w-0 flex-1'>
              <Search
                className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground'
                aria-hidden='true'
              />
              <Input
                type='search'
                value={search}
                className='h-10 pr-10 pl-9'
                placeholder='Search campaigns'
                aria-label='Search campaigns'
                onChange={(event) => setSearch(event.target.value)}
              />
              {search && (
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  className='absolute top-1/2 right-1 size-8 -translate-y-1/2 text-muted-foreground'
                  aria-label='Clear campaign search'
                  onClick={() => setSearch('')}
                >
                  <X aria-hidden='true' />
                </Button>
              )}
            </div>

            <div className='grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-3 xl:flex'>
              <Select
                value={typeFilter}
                onValueChange={(value) => setTypeFilter(value as TypeFilter)}
              >
                <SelectTrigger
                  className='h-10 w-full bg-background shadow-none xl:w-40'
                  aria-label='Filter by campaign type'
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All types</SelectItem>
                  <SelectItem value='regular'>Regular email</SelectItem>
                  <SelectItem value='multivariate'>Multivariate</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={statusFilter}
                onValueChange={(value) =>
                  setStatusFilter(value as StatusFilter)
                }
              >
                <SelectTrigger
                  className='h-10 w-full bg-background shadow-none xl:w-40'
                  aria-label='Filter by campaign status'
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All statuses</SelectItem>
                  <SelectItem value='draft'>Draft</SelectItem>
                  <SelectItem value='sending'>Sending</SelectItem>
                  <SelectItem value='scheduled'>Scheduled</SelectItem>
                  <SelectItem value='sent'>Sent</SelectItem>
                </SelectContent>
              </Select>

              <Select value={folderFilter} onValueChange={setFolderFilter}>
                <SelectTrigger
                  className='h-10 w-full bg-background shadow-none xl:w-44'
                  aria-label='Filter by campaign folder'
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All folders</SelectItem>
                  {folders.map((folder) => (
                    <SelectItem key={folder} value={folder}>
                      {folder}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className='mt-4 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between'>
            <div className='flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground'>
              <span aria-live='polite'>
                {filteredCampaigns.length === campaigns.length
                  ? `${NUMBER_FORMATTER.format(campaigns.length)} campaign${campaigns.length === 1 ? '' : 's'}`
                  : `${NUMBER_FORMATTER.format(filteredCampaigns.length)} of ${NUMBER_FORMATTER.format(campaigns.length)} campaigns`}
              </span>
              {hasActiveFilters && (
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  className='h-7 px-2 text-foreground'
                  onClick={clearFilters}
                >
                  <X aria-hidden='true' />
                  Clear filters
                </Button>
              )}
            </div>

            <div className='flex items-center gap-2'>
              <span className='shrink-0 text-sm text-muted-foreground'>
                Sort by
              </span>
              <Select
                value={sort}
                onValueChange={(value) => setSort(value as SortOption)}
              >
                <SelectTrigger
                  size='sm'
                  className='min-w-40 bg-background shadow-none'
                  aria-label='Sort campaigns'
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align='end'>
                  <SelectItem value='edited-desc'>Recently edited</SelectItem>
                  <SelectItem value='edited-asc'>Oldest edited</SelectItem>
                  <SelectItem value='name-asc'>Name A–Z</SelectItem>
                  <SelectItem value='name-desc'>Name Z–A</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {view === 'list' ? (
          <div
            id='campaign-list-panel'
            role='tabpanel'
            aria-labelledby='campaign-list-tab'
          >
            {selectedIds.size > 0 && (
              <div className='flex flex-col gap-3 border-b bg-primary/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5'>
                <p className='text-sm font-medium' aria-live='polite'>
                  {selectedIds.size} campaign
                  {selectedIds.size === 1 ? '' : 's'} selected
                </p>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  className='self-start sm:self-auto'
                  onClick={() => setSelectedIds(new Set())}
                >
                  Clear selection
                </Button>
              </div>
            )}

            {filteredCampaigns.length === 0 ? (
              <EmptyCampaigns
                hasCampaigns={campaigns.length > 0}
                onCreate={onCreate}
                onReset={clearFilters}
              />
            ) : (
              <>
                <div className='hidden md:block'>
                  <Table>
                    <caption className='sr-only'>
                      Campaigns matching the current search and filters
                    </caption>
                    <TableHeader className='bg-muted/40'>
                      <TableRow className='hover:bg-transparent'>
                        <TableHead className='w-12 pl-5'>
                          <Checkbox
                            checked={
                              allRowsSelected
                                ? true
                                : someRowsSelected
                                  ? 'indeterminate'
                                  : false
                            }
                            aria-label='Select all visible campaigns'
                            onCheckedChange={toggleAllRows}
                          />
                        </TableHead>
                        <TableHead>Campaign</TableHead>
                        <TableHead className='w-32'>Status</TableHead>
                        <TableHead className='hidden xl:table-cell'>
                          Audience
                        </TableHead>
                        <TableHead>Activity</TableHead>
                        <TableHead className='hidden lg:table-cell'>
                          Performance
                        </TableHead>
                        <TableHead className='w-32 pr-5 text-right'>
                          <span className='sr-only'>Actions</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredCampaigns.map((campaign) => {
                        const moment = getCampaignMoment(campaign)
                        const isSelected = selectedIds.has(campaign.id)

                        return (
                          <TableRow
                            key={campaign.id}
                            data-state={isSelected ? 'selected' : undefined}
                          >
                            <TableCell className='pl-5'>
                              <Checkbox
                                checked={isSelected}
                                aria-label={`Select ${campaign.name}`}
                                onCheckedChange={() => toggleRow(campaign.id)}
                              />
                            </TableCell>
                            <TableCell className='max-w-72 py-4'>
                              <div className='flex min-w-0 items-start gap-3'>
                                <div className='mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground'>
                                  <Mail className='size-4' aria-hidden='true' />
                                </div>
                                <div className='min-w-0'>
                                  <button
                                    type='button'
                                    className='block max-w-full truncate text-left font-medium hover:text-primary hover:underline hover:underline-offset-4'
                                    onClick={() => openCampaign(campaign)}
                                  >
                                    {campaign.name}
                                  </button>
                                  <p className='mt-1 truncate text-xs text-muted-foreground'>
                                    {campaign.subject || 'No subject yet'}
                                  </p>
                                  <p className='mt-1 text-xs text-muted-foreground'>
                                    {TYPE_LABELS[campaign.type]} ·{' '}
                                    {getCampaignFolder(campaign)}
                                  </p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={campaign.status} />
                            </TableCell>
                            <TableCell className='hidden xl:table-cell'>
                              <div className='max-w-48'>
                                <p className='truncate font-medium'>
                                  {campaign.audienceName}
                                </p>
                                <p className='mt-1 flex items-center gap-1 text-xs text-muted-foreground'>
                                  <UsersRound
                                    className='size-3.5'
                                    aria-hidden='true'
                                  />
                                  {NUMBER_FORMATTER.format(campaign.recipients)}{' '}
                                  recipients
                                </p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <p className='font-medium'>
                                {moment?.label ?? 'Updated'}
                              </p>
                              <p className='mt-1 text-xs text-muted-foreground'>
                                {moment
                                  ? DATE_TIME_FORMATTER.format(moment.date)
                                  : formatDateTime(campaign.updatedAt)}
                              </p>
                            </TableCell>
                            <TableCell className='hidden lg:table-cell'>
                              {campaign.status === 'sent' ? (
                                <div className='space-y-1'>
                                  <p className='font-medium'>
                                    {RATE_FORMATTER.format(campaign.openRate)}%
                                    opened
                                  </p>
                                  <p className='text-xs text-muted-foreground'>
                                    {RATE_FORMATTER.format(campaign.clickRate)}%
                                    clicked
                                  </p>
                                </div>
                              ) : (
                                <span className='text-muted-foreground'>—</span>
                              )}
                            </TableCell>
                            <TableCell className='pr-5'>
                              <CampaignActions
                                campaign={campaign}
                                onOpen={openCampaign}
                                onDuplicate={onDuplicate}
                                onDelete={deleteCampaign}
                                onViewReport={onViewReport}
                              />
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>

                <div className='divide-y md:hidden'>
                  <div className='flex items-center gap-3 bg-muted/30 px-4 py-3'>
                    <Checkbox
                      checked={
                        allRowsSelected
                          ? true
                          : someRowsSelected
                            ? 'indeterminate'
                            : false
                      }
                      aria-label='Select all visible campaigns'
                      onCheckedChange={toggleAllRows}
                    />
                    <span className='text-sm font-medium'>Select all</span>
                  </div>
                  {filteredCampaigns.map((campaign) => {
                    const moment = getCampaignMoment(campaign)
                    const isSelected = selectedIds.has(campaign.id)

                    return (
                      <article
                        key={campaign.id}
                        className={cn(
                          'space-y-4 p-4 transition-colors',
                          isSelected && 'bg-muted/60'
                        )}
                      >
                        <div className='flex items-start gap-3'>
                          <Checkbox
                            checked={isSelected}
                            className='mt-1'
                            aria-label={`Select ${campaign.name}`}
                            onCheckedChange={() => toggleRow(campaign.id)}
                          />
                          <div className='min-w-0 flex-1'>
                            <div className='flex items-start justify-between gap-3'>
                              <button
                                type='button'
                                className='min-w-0 truncate text-left font-semibold hover:text-primary'
                                onClick={() => openCampaign(campaign)}
                              >
                                {campaign.name}
                              </button>
                              <StatusBadge status={campaign.status} />
                            </div>
                            <p className='mt-1 truncate text-sm text-muted-foreground'>
                              {campaign.subject || 'No subject yet'}
                            </p>
                          </div>
                        </div>

                        <dl className='grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-muted/40 p-3 text-sm'>
                          <div>
                            <dt className='text-xs text-muted-foreground'>
                              Audience
                            </dt>
                            <dd className='mt-1 truncate font-medium'>
                              {campaign.audienceName}
                            </dd>
                          </div>
                          <div>
                            <dt className='text-xs text-muted-foreground'>
                              Recipients
                            </dt>
                            <dd className='mt-1 font-medium'>
                              {NUMBER_FORMATTER.format(campaign.recipients)}
                            </dd>
                          </div>
                          <div className='col-span-2'>
                            <dt className='text-xs text-muted-foreground'>
                              {moment?.label ?? 'Updated'}
                            </dt>
                            <dd className='mt-1 font-medium'>
                              {moment
                                ? DATE_TIME_FORMATTER.format(moment.date)
                                : formatDateTime(campaign.updatedAt)}
                            </dd>
                          </div>
                        </dl>

                        <CampaignActions
                          campaign={campaign}
                          onOpen={openCampaign}
                          onDuplicate={onDuplicate}
                          onDelete={deleteCampaign}
                          onViewReport={onViewReport}
                          grow
                        />
                      </article>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        ) : (
          <div
            id='campaign-calendar-panel'
            role='tabpanel'
            aria-labelledby='campaign-calendar-tab'
            className='p-4 sm:p-5'
          >
            <div className='mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between'>
              <div>
                <h2 className='text-lg font-semibold'>
                  {MONTH_FORMATTER.format(visibleMonth)}
                </h2>
                <p className='mt-1 text-sm text-muted-foreground'>
                  Campaigns appear on their scheduled, sent, or last-edited
                  date.
                </p>
              </div>
              <div className='flex flex-wrap items-center gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  size='icon'
                  aria-label='Previous month'
                  title='Previous month'
                  onClick={() => changeVisibleMonth(-1)}
                >
                  <ChevronLeft aria-hidden='true' />
                </Button>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  disabled={isViewingCurrentMonth}
                  onClick={showCurrentMonth}
                >
                  Current month
                </Button>
                <Button
                  type='button'
                  variant='outline'
                  size='icon'
                  aria-label='Next month'
                  title='Next month'
                  onClick={() => changeVisibleMonth(1)}
                >
                  <ChevronRight aria-hidden='true' />
                </Button>
              </div>
            </div>

            <p className='mb-4 text-xs text-muted-foreground sm:hidden'>
              Scroll horizontally to see the entire month.
            </p>

            <div className='overflow-x-auto rounded-xl border'>
              <table className='w-full min-w-[760px] table-fixed border-collapse'>
                <caption className='sr-only'>
                  Campaign calendar for {MONTH_FORMATTER.format(visibleMonth)}
                </caption>
                <thead className='bg-muted/50'>
                  <tr>
                    {weekdayLabels.map((weekday) => (
                      <th
                        key={weekday}
                        scope='col'
                        className='border-r px-3 py-2.5 text-left text-xs font-medium text-muted-foreground last:border-r-0'
                      >
                        {weekday}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {calendarWeeks.map((week, weekIndex) => (
                    <tr key={`week-${weekIndex}`}>
                      {week.map((date, dayIndex) => {
                        if (!date) {
                          return (
                            <td
                              key={`empty-${weekIndex}-${dayIndex}`}
                              className='h-32 border-t border-r bg-muted/20 p-2 align-top last:border-r-0'
                              aria-hidden='true'
                            />
                          )
                        }

                        const dateKey = toDateKey(date)
                        const dayCampaigns = campaignsByDay.get(dateKey) ?? []
                        const visibleDayCampaigns = dayCampaigns.slice(0, 3)
                        const hiddenCampaignCount =
                          dayCampaigns.length - visibleDayCampaigns.length
                        const isToday = dateKey === toDateKey(today)

                        return (
                          <td
                            key={dateKey}
                            className={cn(
                              'h-32 border-t border-r p-2 align-top last:border-r-0',
                              isToday && 'bg-primary/5'
                            )}
                          >
                            <time
                              dateTime={dateKey}
                              aria-current={isToday ? 'date' : undefined}
                              className={cn(
                                'mb-2 flex size-7 items-center justify-center rounded-full text-xs font-medium',
                                isToday && 'bg-primary text-primary-foreground'
                              )}
                            >
                              {date.getDate()}
                            </time>
                            <div className='space-y-1.5'>
                              {visibleDayCampaigns.map((campaign) => {
                                const moment = getCampaignMoment(campaign)
                                return (
                                  <button
                                    key={campaign.id}
                                    type='button'
                                    className={cn(
                                      'block w-full truncate rounded-md border px-2 py-1.5 text-left text-xs font-medium transition-colors hover:ring-2 hover:ring-ring/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                      campaign.status === 'sent' &&
                                        'border-primary bg-primary text-primary-foreground',
                                      campaign.status === 'scheduled' &&
                                        'border-primary/30 bg-primary/10 text-primary',
                                      campaign.status === 'sending' &&
                                        'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300',
                                      campaign.status === 'draft' &&
                                        'border-border bg-muted text-foreground'
                                    )}
                                    aria-label={`${campaign.name}, ${STATUS_LABELS[campaign.status]}${moment ? `, ${DATE_TIME_FORMATTER.format(moment.date)}` : ''}`}
                                    title={campaign.name}
                                    onClick={() => openCampaign(campaign)}
                                  >
                                    {campaign.name}
                                  </button>
                                )
                              })}
                              {hiddenCampaignCount > 0 && (
                                <p className='px-1 text-xs font-medium text-muted-foreground'>
                                  +{hiddenCampaignCount} more
                                </p>
                              )}
                            </div>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {calendarCampaignCount === 0 && (
              <div className='mt-4 flex items-start gap-3 rounded-xl border border-dashed bg-muted/30 p-4'>
                <Clock3
                  className='mt-0.5 size-5 text-muted-foreground'
                  aria-hidden='true'
                />
                <div>
                  <p className='text-sm font-medium'>
                    No campaign activity this month
                  </p>
                  <p className='mt-1 text-sm text-muted-foreground'>
                    {hasActiveFilters
                      ? 'Clear or adjust the filters to check for more campaign activity.'
                      : 'Scheduled, sent, and edited campaigns will appear here.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>
    </section>
  )
}

export type { CampaignsPageProps }
