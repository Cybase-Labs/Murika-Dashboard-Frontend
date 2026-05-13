// src/features/payments/videos.tsx

import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
    ChevronLeft,
    ChevronRight,
    Loader2,
    PlayCircle,
    SearchIcon,
    Sparkles,
    Tags,
    WalletCards,
} from 'lucide-react'

import {
    getAllVodVideos,
    type VodVideoDTO,
} from '@/api/payment-references'
import { openReferencePayments } from './open-reference-payments'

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

const PAGE_LIMIT = 8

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

function VideoPaymentCard({ video }: { video: VodVideoDTO }) {
    return (
        <article className='rounded-3xl border border-border/60 bg-background p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md'>
            <div className='flex items-start gap-3'>
                <div
                    className='flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm'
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

                    <div className='mt-4 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between'>
                        <p className='text-xs text-muted-foreground'>
                            Created {formatDate(video.createdAt)}
                        </p>

                        <Button
                            className='rounded-xl text-white'
                            style={{ backgroundColor: PALETTE.primary }}
                            onClick={() => openReferencePayments('VOD', video.id)}
                        >
                            <WalletCards className='mr-2 h-4 w-4' />
                            Check payments
                        </Button>
                    </div>
                </div>
            </div>
        </article>
    )
}

export function VideoPaymentsPage() {
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)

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

            <Main className='flex min-h-screen flex-1 flex-col gap-5 bg-gradient-to-b from-background via-muted/10 to-background sm:gap-6'>
                <section className='overflow-hidden rounded-3xl border border-border/60 bg-background shadow-sm'>
                    <div className='relative p-5 sm:p-6'>
                        <div className='absolute inset-0 bg-gradient-to-br from-purple-500/10 via-rose-500/5 to-orange-500/10' />

                        <div className='relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
                            <div>
                                <h1 className='text-2xl font-bold tracking-tight sm:text-3xl'>
                                    Video Payments
                                </h1>

                                <p className='mt-2 max-w-2xl text-sm text-muted-foreground'>
                                    Select a VOD video to check all payments where the video ID is used as the reference ID.
                                </p>
                            </div>

                            <Card className='border-border/60 bg-background/80 shadow-none'>
                                <CardContent className='flex items-center gap-4 p-4'>
                                    <div
                                        className='flex h-11 w-11 items-center justify-center rounded-2xl text-white'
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

                <Card className='border-border/60 bg-background shadow-sm'>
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
                            <div className='flex items-center gap-2 rounded-2xl border border-dashed p-8 text-sm text-muted-foreground'>
                                <Loader2 className='h-4 w-4 animate-spin' />
                                Loading videos...
                            </div>
                        ) : paginatedVideos.length === 0 ? (
                            <div className='rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground'>
                                No videos found.
                            </div>
                        ) : (
                            <>
                                <div className='grid gap-4 lg:grid-cols-2'>
                                    {paginatedVideos.map((video) => (
                                        <VideoPaymentCard key={video.id} video={video} />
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
        </>
    )
}