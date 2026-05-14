// src/features/payments/videos.tsx

import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
    ChevronLeft,
    ChevronRight,
    Loader2,
    PlayCircle,
    SearchIcon,
    Tags,
    WalletCards,
} from 'lucide-react'

import {
    getAllVodVideos,
    type VodVideoDTO,
} from '@/api/payment-references'
import { ReferencePaymentsDialog } from './components/reference-payments-dialog'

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

const PAGE_LIMIT = 6

const PALETTE = {
    primary: '#f71849',
    purple: '#9867f6',
    deepPurple: '#582898',
}

function formatMoney(amount?: string | number, currency = 'RWF') {
    return `${currency} ${Number(amount || 0).toLocaleString()}`
}

function formatDate(value?: string) {
    if (!value) return '—'

    try {
        return new Intl.DateTimeFormat('en-RW', {
            dateStyle: 'medium',
            timeStyle: 'short',
        }).format(new Date(value))
    } catch {
        return value
    }
}

function getVideoPreview(video: VodVideoDTO) {
    const playbackId = video.publicPlaybackId || video.signedPlaybackId
    return playbackId ? `https://image.mux.com/${playbackId}/thumbnail.jpg?time=1` : ''
}

function VideoPaymentCard({
    video,
    onViewPayments,
}: {
    video: VodVideoDTO
    onViewPayments: () => void
}) {
    const preview = getVideoPreview(video)

    return (
        <article className='flex flex-col gap-3 rounded-xl border border-border/70 bg-background p-3 shadow-sm transition hover:border-primary/40 md:flex-row md:items-center'>
            <div className='h-24 w-full shrink-0 overflow-hidden rounded-lg bg-muted md:w-32'>
                {preview ? (
                    <img src={preview} alt={video.title} className='h-full w-full object-cover' />
                ) : (
                    <div className='flex h-full w-full items-center justify-center text-muted-foreground'>
                        <PlayCircle className='h-10 w-10' />
                    </div>
                )}
            </div>

            <div className='flex min-w-0 flex-1 items-start gap-3'>
                <div
                    className='flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-white shadow-sm'
                    style={{ backgroundColor: PALETTE.purple }}
                >
                    <PlayCircle className='h-6 w-6' />
                </div>

                <div className='min-w-0 flex-1'>
                    <div className='flex flex-wrap gap-2'>
                        <Badge
                            variant='outline'
                            className={
                                video.isPaidContent
                                    ? 'border-primary/20 bg-primary/10 text-primary'
                                    : 'border-green-100 bg-green-50 text-green-700'
                            }
                        >
                            {video.isPaidContent ? 'Paid video' : 'Free video'}
                        </Badge>

                        {video.amount ? (
                            <Badge variant='secondary'>
                                {formatMoney(video.amount, video.currency || 'RWF')}
                            </Badge>
                        ) : null}
                    </div>

                    <h3 className='mt-3 line-clamp-1 text-base font-bold'>
                        {video.title}
                    </h3>

                    <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>
                        {video.description || 'No description provided.'}
                    </p>

                    <div className='mt-3 flex flex-wrap gap-2'>
                        {(video.tags || []).slice(0, 4).map((tag) => (
                            <span
                                key={tag}
                                className='inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold uppercase text-muted-foreground'
                            >
                                <Tags className='h-3 w-3' />
                                {tag}
                            </span>
                        ))}
                    </div>

                    <p className='mt-3 text-xs text-muted-foreground'>
                        Created {formatDate(video.createdAt)}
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

export function VideoPaymentsPage() {
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [selectedVideo, setSelectedVideo] = useState<VodVideoDTO | null>(null)

    const videosQuery = useQuery({
        queryKey: ['payment-videos'],
        queryFn: getAllVodVideos,
    })

    const videos = videosQuery.data?.data ?? []

    const filteredVideos = useMemo(() => {
        const keyword = searchTerm.trim().toLowerCase()

        if (!keyword) return videos

        return videos.filter((video) => {
            return (
                video.title?.toLowerCase().includes(keyword) ||
                video.description?.toLowerCase().includes(keyword) ||
                video.tags?.some((tag) => tag.toLowerCase().includes(keyword))
            )
        })
    }, [videos, searchTerm])

    const totalPages = Math.max(1, Math.ceil(filteredVideos.length / PAGE_LIMIT))

    const paginatedVideos = useMemo(() => {
        const start = (page - 1) * PAGE_LIMIT
        return filteredVideos.slice(start, start + PAGE_LIMIT)
    }, [filteredVideos, page])

    const handleSearchChange = (value: string) => {
        setSearchTerm(value)
        setPage(1)
    }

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
                                    Video Payments
                                </h1>

                                <p className='mt-2 max-w-2xl text-sm text-muted-foreground'>
                                    Select a VOD video to check all payments where the video ID is used as the reference ID.
                                </p>
                            </div>

                            <Card className='border-border/70 bg-background shadow-none'>
                                <CardContent className='flex items-center gap-4 p-4'>
                                    <div
                                        className='flex h-10 w-10 items-center justify-center rounded-lg text-white'
                                        style={{ backgroundColor: PALETTE.purple }}
                                    >
                                        <PlayCircle className='h-5 w-5' />
                                    </div>

                                    <div>
                                        <p className='text-xs text-muted-foreground'>Videos</p>
                                        <p className='text-2xl font-bold'>{filteredVideos.length}</p>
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
                                <CardTitle>Videos</CardTitle>
                                <CardDescription>
                                    Click “Check payments” to open filtered VOD payments.
                                </CardDescription>
                            </div>

                            <div className='relative'>
                                <SearchIcon className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                                <Input
                                    value={searchTerm}
                                    onChange={(event) => handleSearchChange(event.target.value)}
                                    placeholder='Search videos...'
                                    className='h-9 w-full rounded-xl pl-9 sm:w-72'
                                />
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className='p-4'>
                        {videosQuery.isLoading ? (
                            <div className='flex items-center gap-2 rounded-xl border border-dashed p-8 text-sm text-muted-foreground'>
                                <Loader2 className='h-4 w-4 animate-spin' />
                                Loading videos...
                            </div>
                        ) : paginatedVideos.length === 0 ? (
                            <div className='rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground'>
                                No videos found.
                            </div>
                        ) : (
                            <>
                                <div className='space-y-2'>
                                    {paginatedVideos.map((video) => (
                                        <VideoPaymentCard
                                            key={video.id}
                                            video={video}
                                            onViewPayments={() => setSelectedVideo(video)}
                                        />
                                    ))}
                                </div>

                                <div className='mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between'>
                                    <p className='text-xs text-muted-foreground'>
                                        Page {page} of {totalPages}. Total {filteredVideos.length} records.
                                    </p>

                                    <div className='flex gap-2'>
                                        <Button
                                            size='sm'
                                            variant='outline'
                                            className='rounded-xl'
                                            disabled={page <= 1}
                                            onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                                        >
                                            <ChevronLeft className='mr-1 h-4 w-4' />
                                            Previous
                                        </Button>

                                        <Button
                                            size='sm'
                                            variant='outline'
                                            className='rounded-xl'
                                            disabled={page >= totalPages}
                                            onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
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
                open={Boolean(selectedVideo)}
                onOpenChange={(open) => {
                    if (!open) setSelectedVideo(null)
                }}
                referenceType='VOD'
                referenceId={selectedVideo?.id}
                title={selectedVideo?.title}
            />
        </>
    )
}
