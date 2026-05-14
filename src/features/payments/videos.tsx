import { useMemo, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
    ChevronLeft,
    ChevronRight,
    Film,
    Loader2,
    PlayCircle,
    ReceiptText,
    SearchIcon,
    Sparkles,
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

const ACTION_BUTTON_CLASS =
    'h-11 rounded-xl bg-[#f71849] px-5 font-semibold text-white shadow-[0_10px_24px_rgba(247,24,73,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#df153f] hover:shadow-[0_16px_34px_rgba(247,24,73,0.30)]'

const PAGINATION_BUTTON_CLASS =
    'h-9 rounded-xl border-border/80 bg-background px-3 text-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#f71849]/35 hover:bg-[#f71849]/[0.04] hover:text-[#f71849]'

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
    return playbackId
        ? `https://image.mux.com/${playbackId}/thumbnail.jpg?time=1`
        : ''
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
                <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-[#9867f6]/12 text-[#582898]'>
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

function VideoPaymentCard({
    video,
    onViewPayments,
}: {
    video: VodVideoDTO
    onViewPayments: () => void
}) {
    const preview = getVideoPreview(video)

    return (
        <article className='group relative overflow-hidden rounded-2xl border border-border/70 bg-background p-3 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#f71849]/35 hover:bg-[#f71849]/[0.025] hover:shadow-[0_18px_45px_rgba(15,23,42,0.12)]'>
            <span className='pointer-events-none absolute inset-y-4 left-0 w-1 rounded-r-full bg-[#f71849] opacity-0 transition-opacity duration-300 group-hover:opacity-100' />

            <div className='flex flex-col gap-4 md:flex-row md:items-center'>
                <div className='relative h-32 w-full shrink-0 overflow-hidden rounded-xl bg-muted md:h-28 md:w-40'>
                    {preview ? (
                        <img
                            src={preview}
                            alt={video.title}
                            className='h-full w-full object-cover transition-transform duration-500 group-hover:scale-105'
                        />
                    ) : (
                        <div className='flex h-full w-full items-center justify-center text-muted-foreground'>
                            <PlayCircle className='h-10 w-10' />
                        </div>
                    )}

                    <div className='absolute inset-0 bg-gradient-to-tr from-black/25 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100' />
                </div>

                <div className='flex min-w-0 flex-1 items-start gap-3'>
                    <div className='min-w-0 flex-1'>
                        <div className='flex flex-wrap gap-2'>
                            <Badge
                                variant='outline'
                                className={
                                    video.isPaidContent
                                        ? 'rounded-full border-[#f71849]/20 bg-[#f71849]/10 px-3 py-1 text-[#f71849]'
                                        : 'rounded-full border-emerald-100 bg-emerald-50 px-3 py-1 text-emerald-700'
                                }
                            >
                                {video.isPaidContent ? 'Paid video' : 'Free video'}
                            </Badge>

                            {video.amount ? (
                                <Badge
                                    variant='secondary'
                                    className='rounded-full bg-slate-100 px-3 py-1 text-slate-700 dark:bg-slate-900 dark:text-slate-200'
                                >
                                    {formatMoney(video.amount, video.currency || 'RWF')}
                                </Badge>
                            ) : null}
                        </div>

                        <h3 className='mt-3 line-clamp-1 text-lg font-bold tracking-tight'>
                            {video.title}
                        </h3>

                        <p className='mt-1 line-clamp-2 max-w-4xl text-sm leading-6 text-muted-foreground'>
                            {video.description || 'No description added yet.'}
                        </p>

                        <div className='mt-3 flex flex-wrap gap-2'>
                            {(video.tags || []).slice(0, 4).map((tag) => (
                                <span
                                    key={tag}
                                    className='inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground transition-colors duration-300 group-hover:bg-[#9867f6]/10 group-hover:text-[#582898]'
                                >
                                    <Tags className='h-3 w-3' />
                                    {tag}
                                </span>
                            ))}
                        </div>

                        <p className='mt-3 text-xs font-medium text-muted-foreground'>
                            Created {formatDate(video.createdAt)}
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

    const paidVideos = useMemo(
        () => filteredVideos.filter((video) => video.isPaidContent).length,
        [filteredVideos]
    )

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

            <Main className='flex flex-1 flex-col gap-5 bg-muted/20'>
                {/* <section className='relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-[#f71849]/[0.06] via-background to-[#9867f6]/[0.08] p-5 shadow-sm sm:p-6'>
                    <div className='pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#9867f6]/15 blur-3xl' />
                    <div className='pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-[#f71849]/10 blur-3xl' />

                    <div className='relative grid gap-5 lg:grid-cols-[1fr_360px] lg:items-center'>
                        <div>
                            <div className='mb-4 inline-flex items-center gap-2 rounded-full border border-[#f71849]/15 bg-background/70 px-3 py-1 text-xs font-semibold text-[#f71849] shadow-sm backdrop-blur'>
                                <Sparkles className='h-3.5 w-3.5' />
                                VOD payment references
                            </div>

                            <h1 className='max-w-3xl text-2xl font-bold tracking-tight sm:text-3xl'>
                                Video Payments
                            </h1>

                            <p className='mt-3 max-w-2xl text-sm leading-6 text-muted-foreground'>
                                Select a VOD video and open payments where the video ID is used as the reference ID.
                            </p>
                        </div>

                        <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-1'>
                            <MetricCard
                                icon={<Film className='h-5 w-5' />}
                                label='Videos'
                                value={filteredVideos.length}
                                helper='Matching the current search'
                            />

                            <MetricCard
                                icon={<ReceiptText className='h-5 w-5' />}
                                label='Paid videos'
                                value={paidVideos}
                                helper='Ready for payment review'
                            />
                        </div>
                    </div>
                </section> */}

                <Card className='overflow-hidden rounded-3xl border-border/70 bg-background shadow-sm'>
                    <CardHeader className='border-b bg-background/80 p-4 sm:p-5'>
                        <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
                            <div>
                                <CardTitle className='text-lg'>Videos</CardTitle>
                                <CardDescription>
                                    Use the action button on each row to view filtered VOD payments.
                                </CardDescription>
                            </div>

                            <div className='relative'>
                                <SearchIcon className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                                <Input
                                    value={searchTerm}
                                    onChange={(event) => handleSearchChange(event.target.value)}
                                    placeholder='Search videos...'
                                    className='h-10 w-full rounded-2xl border-border/80 bg-muted/30 pl-9 transition-all focus-visible:ring-[#9867f6]/30 sm:w-80'
                                />
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className='p-4 sm:p-5'>
                        {videosQuery.isLoading ? (
                            <div className='flex items-center gap-2 rounded-2xl border border-dashed bg-muted/20 p-8 text-sm text-muted-foreground'>
                                <Loader2 className='h-4 w-4 animate-spin' />
                                Loading videos...
                            </div>
                        ) : paginatedVideos.length === 0 ? (
                            <div className='rounded-2xl border border-dashed bg-muted/20 p-10 text-center text-sm text-muted-foreground'>
                                No videos found.
                            </div>
                        ) : (
                            <>
                                <div className='space-y-3'>
                                    {paginatedVideos.map((video) => (
                                        <VideoPaymentCard
                                            key={video.id}
                                            video={video}
                                            onViewPayments={() => setSelectedVideo(video)}
                                        />
                                    ))}
                                </div>

                                <div className='mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between'>
                                    <p className='text-xs font-medium text-muted-foreground'>
                                        Page {page} of {totalPages}. Total {filteredVideos.length} records.
                                    </p>

                                    <div className='flex gap-2'>
                                        <Button
                                            size='sm'
                                            variant='outline'
                                            className={PAGINATION_BUTTON_CLASS}
                                            disabled={page <= 1}
                                            onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                                        >
                                            <ChevronLeft className='mr-1 h-4 w-4' />
                                            Previous
                                        </Button>

                                        <Button
                                            size='sm'
                                            variant='outline'
                                            className={PAGINATION_BUTTON_CLASS}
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