// src/features/payments/events.tsx

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Loader2,
    Radio,
    SearchIcon,
    WalletCards,
} from 'lucide-react'

import { filesBaseURL } from '@/api/client'
import { getEvents } from '@/api/events'
import type { EventDTO } from '@/api/types/events'
import { ReferencePaymentsDialog } from './components/reference-payments-dialog'

import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

const PAGE_LIMIT = 6

const PALETTE = {
    primary: '#f71849',
    orange: '#f98d21',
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

function getEventStreamReferenceId(event: EventDTO): string {
    const raw = event as Record<string, unknown>

    return String(
        (raw.stream as { id?: string } | undefined)?.id ||
        (raw.livestream as { id?: string } | undefined)?.id ||
        (raw.liveStream as { id?: string } | undefined)?.id ||
        (raw.eventStream as { id?: string } | undefined)?.id ||
        raw.streamId ||
        raw.livestreamId ||
        raw.liveStreamId ||
        raw.id
    )
}

function eventHasStreamInfo(event: EventDTO): boolean {
    const raw = event as Record<string, unknown>

    return Boolean(
        (raw.stream as { id?: string } | undefined)?.id ||
        (raw.livestream as { id?: string } | undefined)?.id ||
        (raw.liveStream as { id?: string } | undefined)?.id ||
        (raw.eventStream as { id?: string } | undefined)?.id ||
        raw.streamId ||
        raw.livestreamId ||
        raw.liveStreamId ||
        raw.hasLivestream ||
        raw.isLivestream ||
        raw.format === 'ONLINE' ||
        raw.format === 'HYBRID'
    )
}

function getEventCover(event: EventDTO) {
    if (event.coverImageUrl) return event.coverImageUrl
    if (event.coverImageFileId) return `${filesBaseURL}/v1/files/stream/id/${event.coverImageFileId}`
    return ''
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
        <article className='flex flex-col gap-3 rounded-xl border border-border/70 bg-background p-3 shadow-sm transition hover:border-primary/40 md:flex-row md:items-center'>
            <div className='h-24 w-full shrink-0 overflow-hidden rounded-lg bg-muted md:w-32'>
                {cover ? (
                    <img src={cover} alt={event.title} className='h-full w-full object-cover' />
                ) : (
                    <div className='flex h-full w-full items-center justify-center text-muted-foreground'>
                        <CalendarDays className='h-10 w-10' />
                    </div>
                )}
            </div>

            <div className='flex min-w-0 flex-1 items-start gap-3'>
                <div
                    className='flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-white shadow-sm'
                    style={{ backgroundColor: PALETTE.orange }}
                >
                    <Radio className='h-6 w-6' />
                </div>

                <div className='min-w-0 flex-1'>
                    <div className='flex flex-wrap gap-2'>
                        <Badge variant='secondary'>Livestream</Badge>
                        <Badge variant='outline'>{event.status || 'No status'}</Badge>
                    </div>

                    <h3 className='mt-2 truncate text-base font-semibold'>{event.title}</h3>

                    <p className='mt-1 line-clamp-1 text-sm text-muted-foreground'>
                        {event.city || 'Location not set'} · {event.format || 'Format not set'}
                    </p>

                    <p className='mt-3 text-xs text-muted-foreground'>
                        Starts {formatDate(event.startAt)}
                    </p>
                </div>
            </div>

            <div className='flex shrink-0 justify-end'>
                <Button
                    className='rounded-lg text-white'
                    style={{ backgroundColor: PALETTE.primary }}
                    onClick={onViewPayments}
                >
                    <WalletCards className='mr-2 h-4 w-4' />
                    View payments
                </Button>
            </div>
        </article>
    )
}

export function EventStreamPaymentsPage() {
    const [page, setPage] = useState(1)
    const [searchTerm, setSearchTerm] = useState('')
    const [selectedEvent, setSelectedEvent] = useState<EventDTO | null>(null)

    const eventsQuery = useQuery({
        queryKey: ['payment-events-stream', page, PAGE_LIMIT, searchTerm],
        queryFn: () =>
            getEvents({
                page,
                limit: PAGE_LIMIT,
                search: searchTerm || undefined,
            }),
    })

    const events = (eventsQuery.data?.data ?? []).filter(eventHasStreamInfo)
    const total = eventsQuery.data?.total ?? events.length
    const totalPages = eventsQuery.data?.totalPages ?? 1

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

            <Main className='flex flex-1 flex-col gap-4 bg-background sm:gap-5'>
                <section className='rounded-xl border border-border/70 bg-background'>
                    <div className='p-4 sm:p-5'>
                        <div className='flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
                            <div>
                                <h1 className='text-xl font-semibold tracking-tight sm:text-2xl'>
                                    Stream Event Payments
                                </h1>

                                <p className='mt-2 max-w-2xl text-sm text-muted-foreground'>
                                    Select a stream event to open payments filtered by its livestream reference.
                                </p>
                            </div>

                            <Card className='border-border/70 bg-background shadow-none'>
                                <CardContent className='flex items-center gap-4 p-4'>
                                    <div
                                        className='flex h-10 w-10 items-center justify-center rounded-lg text-white'
                                        style={{ backgroundColor: PALETTE.orange }}
                                    >
                                        <Radio className='h-5 w-5' />
                                    </div>

                                    <div>
                                        <p className='text-xs text-muted-foreground'>Stream events</p>
                                        <p className='text-2xl font-bold'>{total}</p>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </section>

                <Card className='border-border/70 bg-background shadow-none'>
                    <CardHeader className='border-b'>
                        <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
                            <div>
                                <CardTitle>Events with stream</CardTitle>
                                <CardDescription>
                                    Use the row action to view payments for one event stream.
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
                                    className='h-9 w-full rounded-xl pl-9 sm:w-72'
                                />
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className='p-4'>
                        {eventsQuery.isLoading ? (
                            <div className='flex items-center gap-2 rounded-xl border border-dashed p-8 text-sm text-muted-foreground'>
                                <Loader2 className='h-4 w-4 animate-spin' />
                                Loading stream events...
                            </div>
                        ) : events.length === 0 ? (
                            <div className='rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground'>
                                No stream events found.
                            </div>
                        ) : (
                            <>
                                <div className='space-y-2'>
                                    {events.map((event) => (
                                        <EventStreamPaymentRow
                                            key={event.id}
                                            event={event}
                                            onViewPayments={() => setSelectedEvent(event)}
                                        />
                                    ))}
                                </div>

                                <div className='mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between'>
                                    <p className='text-xs text-muted-foreground'>
                                        Page {page} of {totalPages}. Total {total} records.
                                    </p>

                                    <div className='flex gap-2'>
                                        <Button
                                            size='sm'
                                            variant='outline'
                                            className='rounded-xl'
                                            disabled={!eventsQuery.data?.hasPrevPage}
                                            onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                                        >
                                            <ChevronLeft className='mr-1 h-4 w-4' />
                                            Previous
                                        </Button>

                                        <Button
                                            size='sm'
                                            variant='outline'
                                            className='rounded-xl'
                                            disabled={!eventsQuery.data?.hasNextPage}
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
                onOpenChange={(open) => {
                    if (!open) setSelectedEvent(null)
                }}
                referenceType='LIVESTREAM'
                referenceId={selectedEvent ? getEventStreamReferenceId(selectedEvent) : undefined}
                title={selectedEvent?.title}
            />
        </>
    )
}
