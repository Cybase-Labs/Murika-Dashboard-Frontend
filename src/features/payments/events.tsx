import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MoreHorizontal,
  SearchIcon,
  WalletCards,
} from 'lucide-react'
import { filesBaseURL } from '@/api/client'
import { getEvents } from '@/api/events'
import type { EventDTO } from '@/api/types/events'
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { ExpandableDescription } from './expandable-description'
import { openReferencePayments } from './open-reference-payments'

const PAGE_LIMIT = 6

const PAGINATION_BUTTON_CLASS =
  'h-9 rounded-xl border-border/80 bg-background px-3 text-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#f71849]/35 hover:bg-[#f71849]/[0.04] hover:text-[#f71849]'

type StreamPaymentEvent = {
  event: EventDTO
  referenceId: string
}

function getRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object') return null
  return value as Record<string, unknown>
}

function readId(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) {
    return value.trim()
  }

  const record = getRecord(value)
  const id = record?.id

  if (typeof id === 'string' && id.trim()) {
    return id.trim()
  }

  return undefined
}

function formatDate(value?: string) {
  if (!value) return 'Date not set'

  try {
    return new Intl.DateTimeFormat('en-RW', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value))
  } catch {
    return value
  }
}

function getEventStreamReferenceId(event: EventDTO): string | undefined {
  const raw = event as Record<string, unknown>

  return (
    readId(raw.stream) ||
    readId(raw.livestream) ||
    readId(raw.liveStream) ||
    readId(raw.eventStream) ||
    readId(raw.streamId) ||
    readId(raw.livestreamId) ||
    readId(raw.liveStreamId) ||
    readId(raw.eventStreamId)
  )
}

function getEventCover(event: EventDTO) {
  if (event.coverImageFileId) {
    return `${filesBaseURL}/v1/files/stream/id/${event.coverImageFileId}`
  }

  return ''
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message
  return 'Something went wrong while loading stream events.'
}

function EventStreamPaymentRow({
  event,
  referenceId,
}: {
  event: EventDTO
  referenceId: string
}) {
  const cover = getEventCover(event)

  return (
    <TableRow className='group hover:bg-[#f98d21]/[0.04]'>
      <TableCell className='w-[46%] min-w-[320px] py-3'>
        <div className='flex items-center gap-3'>
          <div className='h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-muted'>
            {cover ? (
              <img
                src={cover}
                alt={event.title}
                className='h-full w-full object-cover transition-transform duration-300 group-hover:scale-105'
              />
            ) : (
              <div className='flex h-full w-full items-center justify-center text-muted-foreground'>
                <CalendarDays className='h-6 w-6' />
              </div>
            )}
          </div>
          <div className='min-w-0'>
            <div className='truncate font-semibold'>{event.title}</div>
            <ExpandableDescription
              text={event.description}
              fallback={`${event.city || 'Location not set'} · ${event.format || 'Format not set'}`}
            />
          </div>
        </div>
      </TableCell>
      <TableCell>
        <Badge className='rounded-full bg-[#f98d21]/10 px-3 py-1 text-[#c8640c] hover:bg-[#f98d21]/10'>
          Live
        </Badge>
      </TableCell>
      <TableCell>
        <Badge
          variant='outline'
          className='rounded-full border-border/80 bg-muted/40 px-3 py-1 text-muted-foreground'
        >
          {event.status || 'No status'}
        </Badge>
      </TableCell>
      <TableCell>{formatDate(event.startAt)}</TableCell>
      <TableCell className='text-end'>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant='ghost' size='icon' className='h-8 w-8 rounded-lg'>
              <MoreHorizontal className='h-4 w-4' />
              <span className='sr-only'>Open stream event actions</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end'>
            <DropdownMenuItem
              onClick={() => openReferencePayments('LIVE', referenceId)}
            >
              <WalletCards className='mr-2 h-4 w-4' />
              View payments
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  )
}

export function EventStreamPaymentsPage() {
  const [page, setPage] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')

  const eventsQuery = useQuery({
    queryKey: ['payment-events-stream', page, PAGE_LIMIT, searchTerm],
    queryFn: () =>
      getEvents({
        page,
        limit: PAGE_LIMIT,
        search: searchTerm.trim() || undefined,
      }),
  })

  const streamEvents = useMemo<StreamPaymentEvent[]>(() => {
    return (eventsQuery.data?.data ?? [])
      .map((event) => ({
        event,
        referenceId: getEventStreamReferenceId(event),
      }))
      .filter((item): item is StreamPaymentEvent => Boolean(item.referenceId))
  }, [eventsQuery.data?.data])

  const total = eventsQuery.data?.total ?? streamEvents.length
  const totalPages = Math.max(eventsQuery.data?.totalPages ?? 1, 1)

  return (
    <>
      <Header fixed>
        <Search />

        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-5 bg-muted/20'>
        <Card className='overflow-hidden rounded-3xl border-border/70 bg-background shadow-sm'>
          <CardHeader className='border-b bg-background/80 p-4 sm:p-5'>
            <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
              <div>
                <CardTitle className='text-lg'>Events with stream</CardTitle>
                <CardDescription>
                  Use the row action to view payments for one livestream
                  reference.
                </CardDescription>
              </div>

              <div className='relative'>
                <SearchIcon className='absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                <Input
                  value={searchTerm}
                  onChange={(event) => {
                    setPage(1)
                    setSearchTerm(event.target.value)
                  }}
                  placeholder='Search events...'
                  className='h-10 w-full rounded-2xl border-border/80 bg-muted/30 pl-9 transition-all focus-visible:ring-[#f98d21]/30 sm:w-80'
                />
              </div>
            </div>
          </CardHeader>

          <CardContent className='p-4 sm:p-5'>
            {eventsQuery.isLoading ? (
              <div className='flex items-center gap-2 rounded-2xl border border-dashed bg-muted/20 p-8 text-sm text-muted-foreground'>
                <Loader2 className='h-4 w-4 animate-spin' />
                Loading stream events...
              </div>
            ) : eventsQuery.isError ? (
              <div className='flex items-start gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 p-5 text-sm text-destructive'>
                <AlertCircle className='mt-0.5 h-4 w-4 shrink-0' />
                <div>
                  <p className='font-semibold'>Failed to load events.</p>
                  <p className='mt-1 text-destructive/80'>
                    {getErrorMessage(eventsQuery.error)}
                  </p>
                </div>
              </div>
            ) : streamEvents.length === 0 ? (
              <div className='rounded-2xl border border-dashed bg-muted/20 p-10 text-center text-sm text-muted-foreground'>
                No stream events with a valid livestream reference were found.
              </div>
            ) : (
              <>
                <div
                  className={
                    eventsQuery.isFetching
                      ? 'rounded-xl border border-border/70 opacity-70 transition-opacity'
                      : 'rounded-xl border border-border/70'
                  }
                >
                  <Table>
                    <TableHeader>
                      <TableRow className='bg-muted/30 hover:bg-muted/30'>
                        <TableHead className='w-[46%]'>Event</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Starts</TableHead>
                        <TableHead className='text-end'>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {streamEvents.map(({ event, referenceId }) => (
                        <EventStreamPaymentRow
                          key={`${event.id}-${referenceId}`}
                          event={event}
                          referenceId={referenceId}
                        />
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className='mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between'>
                  <p className='text-xs font-medium text-muted-foreground'>
                    Page {page} of {totalPages}. Total {total} records.
                  </p>

                  <div className='flex gap-2'>
                    <Button
                      size='sm'
                      variant='outline'
                      className={PAGINATION_BUTTON_CLASS}
                      disabled={
                        !eventsQuery.data?.hasPrevPage || eventsQuery.isFetching
                      }
                      onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                    >
                      <ChevronLeft className='mr-1 h-4 w-4' />
                      Previous
                    </Button>

                    <Button
                      size='sm'
                      variant='outline'
                      className={PAGINATION_BUTTON_CLASS}
                      disabled={
                        !eventsQuery.data?.hasNextPage || eventsQuery.isFetching
                      }
                      onClick={() => setPage((prev) => prev + 1)}
                    >
                      Next
                      <ChevronRight className='ml-1 h-4 w-4' />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>
    </>
  )
}
