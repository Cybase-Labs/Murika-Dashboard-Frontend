import { useMemo, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Radio,
  ReceiptText,
  SearchIcon,
  Sparkles,
  WalletCards,
} from 'lucide-react'

import { filesBaseURL } from '@/api/client'
import { getEvents } from '@/api/events'
import type { EventDTO } from '@/api/types/events'

import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'

import { ReferencePaymentsDialog } from './components/reference-payments-dialog'

const PAGE_LIMIT = 6

const ACTION_BUTTON_CLASS =
  'h-11 rounded-xl bg-[#f71849] px-5 font-semibold text-white shadow-[0_10px_24px_rgba(247,24,73,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#df153f] hover:shadow-[0_16px_34px_rgba(247,24,73,0.30)]'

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

function MetricCard({
  icon,
  label,
  value,
  helper,
}: {
  icon: ReactNode
  label: string
  value: string | number
  helper: string
}) {
  return (
    <div className='rounded-2xl border border-border/70 bg-background/80 p-4 shadow-sm backdrop-blur'>
      <div className='flex items-center gap-3'>
        <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-[#f98d21]/12 text-[#c8640c]'>
          {icon}
        </div>

        <div>
          <p className='text-xs font-medium text-muted-foreground'>{label}</p>
          <p className='text-2xl font-bold tracking-tight'>{value}</p>
        </div>
      </div>

      <p className='mt-3 text-xs text-muted-foreground'>{helper}</p>
    </div>
  )
}

function EventStreamPaymentRow({
  event,
  onViewPayments,
}: {
  event: EventDTO
  onViewPayments: () => void
}) {
  const cover = getEventCover(event)

  return (
    <article className='group relative overflow-hidden rounded-2xl border border-border/70 bg-background p-3 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#f71849]/35 hover:bg-[#f71849]/[0.025] hover:shadow-[0_18px_45px_rgba(15,23,42,0.12)]'>
      <span className='pointer-events-none absolute inset-y-4 left-0 w-1 rounded-r-full bg-[#f98d21] opacity-0 transition-opacity duration-300 group-hover:opacity-100' />

      <div className='flex flex-col gap-4 md:flex-row md:items-center'>
        <div className='relative h-32 w-full shrink-0 overflow-hidden rounded-xl bg-muted md:h-28 md:w-40'>
          {cover ? (
            <img
              src={cover}
              alt={event.title}
              className='h-full w-full object-cover transition-transform duration-500 group-hover:scale-105'
            />
          ) : (
            <div className='flex h-full w-full items-center justify-center text-muted-foreground'>
              <CalendarDays className='h-10 w-10' />
            </div>
          )}

          <div className='absolute inset-0 bg-gradient-to-tr from-black/25 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100' />
        </div>

        <div className='flex min-w-0 flex-1 items-start gap-3'>
          <div className='flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f98d21] text-white shadow-[0_12px_26px_rgba(249,141,33,0.28)] transition-transform duration-300 group-hover:scale-105'>
            <Radio className='h-6 w-6' />
          </div>

          <div className='min-w-0 flex-1'>
            <div className='flex flex-wrap gap-2'>
              <Badge className='rounded-full bg-[#f98d21]/10 px-3 py-1 text-[#c8640c] hover:bg-[#f98d21]/10'>
                Livestream
              </Badge>

              <Badge
                variant='outline'
                className='rounded-full border-border/80 bg-muted/40 px-3 py-1 text-muted-foreground'
              >
                {event.status || 'No status'}
              </Badge>
            </div>

            <h3 className='mt-3 line-clamp-1 text-lg font-bold tracking-tight'>
              {event.title}
            </h3>

            <p className='mt-1 line-clamp-1 max-w-4xl text-sm leading-6 text-muted-foreground'>
              {event.city || 'Location not set'} · {event.format || 'Format not set'}
            </p>

            <p className='mt-3 text-xs font-medium text-muted-foreground'>
              Starts {formatDate(event.startAt)}
            </p>
          </div>
        </div>

        <div className='flex shrink-0 justify-end md:pl-4'>
          <Button className={ACTION_BUTTON_CLASS} onClick={onViewPayments}>
            <WalletCards className='mr-2 h-4 w-4' />
            View payments
          </Button>
        </div>
      </div>
    </article>
  )
}

export function EventStreamPaymentsPage() {
  const [page, setPage] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedEvent, setSelectedEvent] = useState<StreamPaymentEvent | null>(null)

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
        <section className='relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-[#f98d21]/[0.07] via-background to-[#f71849]/[0.06] p-5 shadow-sm sm:p-6'>
          <div className='pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#f98d21]/15 blur-3xl' />
          <div className='pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-[#f71849]/10 blur-3xl' />

          <div className='relative grid gap-5 lg:grid-cols-[1fr_360px] lg:items-center'>
            <div>
              <div className='mb-4 inline-flex items-center gap-2 rounded-full border border-[#f98d21]/20 bg-background/70 px-3 py-1 text-xs font-semibold text-[#c8640c] shadow-sm backdrop-blur'>
                <Sparkles className='h-3.5 w-3.5' />
                Livestream payment references
              </div>

              <h1 className='max-w-3xl text-2xl font-bold tracking-tight sm:text-3xl'>
                Stream Event Payments
              </h1>

              <p className='mt-3 max-w-2xl text-sm leading-6 text-muted-foreground'>
                Select a stream event and open payments filtered by its real livestream reference.
              </p>
            </div>

            <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-1'>
              <MetricCard
                icon={<Radio className='h-5 w-5' />}
                label='Event records'
                value={total}
                helper='Available from the current result set'
              />

              <MetricCard
                icon={<ReceiptText className='h-5 w-5' />}
                label='Visible stream rows'
                value={streamEvents.length}
                helper='Rows with a valid livestream reference'
              />
            </div>
          </div>
        </section>

        <Card className='overflow-hidden rounded-3xl border-border/70 bg-background shadow-sm'>
          <CardHeader className='border-b bg-background/80 p-4 sm:p-5'>
            <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
              <div>
                <CardTitle className='text-lg'>Events with stream</CardTitle>
                <CardDescription>
                  Use the row action to view payments for one livestream reference.
                </CardDescription>
              </div>

              <div className='relative'>
                <SearchIcon className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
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
                      ? 'space-y-3 opacity-70 transition-opacity'
                      : 'space-y-3'
                  }
                >
                  {streamEvents.map(({ event, referenceId }) => (
                    <EventStreamPaymentRow
                      key={`${event.id}-${referenceId}`}
                      event={event}
                      onViewPayments={() => setSelectedEvent({ event, referenceId })}
                    />
                  ))}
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
                      disabled={!eventsQuery.data?.hasPrevPage || eventsQuery.isFetching}
                      onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                    >
                      <ChevronLeft className='mr-1 h-4 w-4' />
                      Previous
                    </Button>

                    <Button
                      size='sm'
                      variant='outline'
                      className={PAGINATION_BUTTON_CLASS}
                      disabled={!eventsQuery.data?.hasNextPage || eventsQuery.isFetching}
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

      <ReferencePaymentsDialog
        open={Boolean(selectedEvent)}
        onOpenChange={(open: boolean) => {
          if (!open) setSelectedEvent(null)
        }}
        referenceType='LIVESTREAM'
        referenceId={selectedEvent?.referenceId}
        title={selectedEvent?.event.title}
      />
    </>
  )
}