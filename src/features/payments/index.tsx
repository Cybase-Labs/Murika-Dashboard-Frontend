// src/features/payments/index.tsx

import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
    BadgeCheck,
    CalendarClock,
    ChevronLeft,
    ChevronRight,
    Copy,
    CreditCard,
    Gift,
    Loader2,
    Package,
    PlayCircle,
    Radio,
    ReceiptText,
    RefreshCcw,
    SearchIcon,
    ShieldCheck,
    Sparkles,
    WalletCards,
    XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

import { getEvents } from '@/api/events'
import { getPayments, pollPaymentStatus } from '@/api/payments'
import {
    getAllVodVideos,
    getPaymentProducts,
    type EcommerceProductDTO,
    type VodVideoDTO,
} from '@/api/payment-references'
import type { EventDTO } from '@/api/types/events'
import type { PaymentDTO, PaymentReferenceType } from '@/api/types/payments'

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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

type PaymentFilterType = 'ALL' | PaymentReferenceType
type ReferenceSection = 'events' | 'videos' | 'products'

const PAGE_LIMIT = 20

const PALETTE = {
    primary: '#f71849',
    orange: '#f98d21',
    yellow: '#fed41e',
    lime: '#aee50b',
    purple: '#9867f6',
    deepPurple: '#582898',
}

const referenceTabs: Array<{
    label: string
    value: PaymentFilterType
    icon: typeof WalletCards
    color: string
}> = [
        { label: 'All Payments', value: 'ALL', icon: WalletCards, color: PALETTE.primary },
        { label: 'Livestream', value: 'LIVESTREAM', icon: Radio, color: PALETTE.orange },
        { label: 'VOD', value: 'VOD', icon: PlayCircle, color: PALETTE.purple },
        { label: 'Product', value: 'PRODUCT', icon: Package, color: PALETTE.deepPurple },
        { label: 'Gift', value: 'GIFT', icon: Gift, color: PALETTE.lime },
    ]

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

function isSuccess(status?: string) {
    return ['SUCCESS', 'SUCCESSFUL', 'PAID'].includes(String(status || '').toUpperCase())
}

function statusStyle(status?: string) {
    const value = String(status || '').toUpperCase()

    if (isSuccess(value)) {
        return {
            className: 'border-green-100 bg-green-50 text-green-700',
            icon: BadgeCheck,
            label: value || 'SUCCESS',
        }
    }

    if (['FAILED', 'CANCELLED'].includes(value)) {
        return {
            className: 'border-red-100 bg-red-50 text-red-700',
            icon: XCircle,
            label: value || 'FAILED',
        }
    }

    return {
        className: 'border-orange-100 bg-orange-50 text-[#f98d21]',
        icon: RefreshCcw,
        label: value || 'PENDING',
    }
}

function referenceStyle(referenceType?: string) {
    const value = String(referenceType || '').toUpperCase()

    if (value === 'LIVESTREAM') {
        return { icon: Radio, color: PALETTE.orange, bg: 'bg-orange-50', text: 'text-[#f98d21]' }
    }

    if (value === 'VOD') {
        return { icon: PlayCircle, color: PALETTE.purple, bg: 'bg-purple-50', text: 'text-[#9867f6]' }
    }

    if (value === 'PRODUCT') {
        return { icon: Package, color: PALETTE.deepPurple, bg: 'bg-violet-50', text: 'text-[#582898]' }
    }

    if (value === 'GIFT') {
        return { icon: Gift, color: PALETTE.lime, bg: 'bg-lime-50', text: 'text-lime-700' }
    }

    return { icon: CreditCard, color: PALETTE.primary, bg: 'bg-rose-50', text: 'text-[#f71849]' }
}

function copyText(value?: string | null) {
    if (!value) return

    navigator.clipboard
        .writeText(value)
        .then(() => toast.success('Copied'))
        .catch(() => toast.error('Could not copy'))
}

function getEventStreamReferenceId(event: EventDTO): string {
    const raw = event as unknown as Record<string, any>

    return (
        raw?.stream?.id ||
        raw?.livestream?.id ||
        raw?.liveStream?.id ||
        raw?.eventStream?.id ||
        raw?.streamId ||
        raw?.livestreamId ||
        raw?.liveStreamId ||
        raw?.id
    )
}

function eventHasStreamInfo(event: EventDTO): boolean {
    const raw = event as unknown as Record<string, any>

    return Boolean(
        raw?.stream?.id ||
        raw?.livestream?.id ||
        raw?.liveStream?.id ||
        raw?.eventStream?.id ||
        raw?.streamId ||
        raw?.livestreamId ||
        raw?.liveStreamId ||
        raw?.hasLivestream ||
        raw?.isLivestream ||
        raw?.format === 'ONLINE' ||
        raw?.format === 'HYBRID'
    )
}

function productImage(product: EcommerceProductDTO) {
    return product.gallery?.[0]?.imageUrl || product.variants?.[0]?.imageUrl || ''
}

function MetricCard({
    title,
    value,
    icon: Icon,
    color,
    helper,
}: {
    title: string
    value: string | number
    icon: typeof WalletCards
    color: string
    helper?: string
}) {
    return (
        <Card className='border-border/60 bg-background/80 shadow-none backdrop-blur'>
            <CardContent className='flex items-center justify-between gap-4 p-4'>
                <div>
                    <p className='text-xs text-muted-foreground'>{title}</p>
                    <p className='mt-1 text-2xl font-bold'>{value}</p>
                    {helper ? <p className='mt-1 text-xs text-muted-foreground'>{helper}</p> : null}
                </div>

                <div
                    className='flex h-11 w-11 items-center justify-center rounded-2xl text-white'
                    style={{ backgroundColor: color }}
                >
                    <Icon size={19} />
                </div>
            </CardContent>
        </Card>
    )
}

function PaymentCard({
    payment,
    onPoll,
    polling,
}: {
    payment: PaymentDTO
    onPoll: (id: string) => void
    polling: boolean
}) {
    const status = statusStyle(payment.status)
    const StatusIcon = status.icon

    const ref = referenceStyle(payment.referenceType)
    const RefIcon = ref.icon

    const rawStatus = payment.providerRaw?.[0]?.payment_status
    const providerAmount = payment.providerRaw?.[0]?.amount

    return (
        <article className='overflow-hidden rounded-3xl border border-border/60 bg-background shadow-sm transition hover:-translate-y-0.5 hover:shadow-md'>
            <div className='p-4'>
                <div className='flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between'>
                    <div className='flex items-start gap-3'>
                        <div
                            className='flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm'
                            style={{ backgroundColor: ref.color }}
                        >
                            <RefIcon size={22} />
                        </div>

                        <div>
                            <div className='flex flex-wrap items-center gap-2'>
                                <h3 className='text-xl font-bold'>
                                    {formatMoney(payment.amount, payment.currency)}
                                </h3>

                                <Badge variant='outline' className={`rounded-full ${status.className}`}>
                                    <StatusIcon className='mr-1 h-3 w-3' />
                                    {status.label}
                                </Badge>
                            </div>

                            <p className='mt-1 text-sm text-muted-foreground'>
                                {payment.provider || 'Provider not available'} · {formatDate(payment.createdAt)}
                            </p>

                            <div className='mt-3 flex flex-wrap gap-2'>
                                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${ref.bg} ${ref.text}`}>
                                    {payment.referenceType || 'REFERENCE'}
                                </span>

                                {payment.paymentCode ? (
                                    <span className='rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold uppercase text-muted-foreground'>
                                        {payment.paymentCode}
                                    </span>
                                ) : null}

                                {rawStatus ? (
                                    <span className='rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold uppercase text-muted-foreground'>
                                        Provider: {rawStatus}
                                    </span>
                                ) : null}
                            </div>
                        </div>
                    </div>

                    <div className='flex flex-wrap justify-start gap-2 lg:justify-end'>
                        <Button
                            size='sm'
                            variant='outline'
                            className='h-9 rounded-xl text-xs'
                            onClick={() => onPoll(payment.id)}
                            disabled={polling}
                        >
                            {polling ? (
                                <Loader2 className='mr-1 h-3.5 w-3.5 animate-spin' />
                            ) : (
                                <RefreshCcw className='mr-1 h-3.5 w-3.5' />
                            )}
                            Poll status
                        </Button>

                        {payment.paymentCode ? (
                            <Button
                                size='sm'
                                variant='outline'
                                className='h-9 rounded-xl text-xs'
                                onClick={() => copyText(payment.paymentCode)}
                            >
                                <Copy className='mr-1 h-3.5 w-3.5' />
                                Code
                            </Button>
                        ) : null}

                        {payment.phone ? (
                            <Button
                                size='sm'
                                variant='outline'
                                className='h-9 rounded-xl text-xs'
                                onClick={() => copyText(payment.phone)}
                            >
                                <Copy className='mr-1 h-3.5 w-3.5' />
                                Phone
                            </Button>
                        ) : null}
                    </div>
                </div>
            </div>

            <div className='grid gap-3 border-t border-border/60 bg-muted/20 p-4 text-sm sm:grid-cols-2 xl:grid-cols-4'>
                <div>
                    <p className='text-xs font-medium text-muted-foreground'>Customer phone</p>
                    <p className='mt-1 font-semibold'>{payment.phone || 'Not provided'}</p>
                </div>

                <div>
                    <p className='text-xs font-medium text-muted-foreground'>Payment code</p>
                    <p className='mt-1 font-semibold'>{payment.paymentCode || 'Not provided'}</p>
                </div>

                <div>
                    <p className='text-xs font-medium text-muted-foreground'>Provider</p>
                    <p className='mt-1 font-semibold'>{payment.provider || 'Not available'}</p>
                </div>

                <div>
                    <p className='text-xs font-medium text-muted-foreground'>Provider amount</p>
                    <p className='mt-1 font-semibold'>
                        {providerAmount ? formatMoney(providerAmount, payment.currency) : formatMoney(payment.amount, payment.currency)}
                    </p>
                </div>

                <div>
                    <p className='text-xs font-medium text-muted-foreground'>Created</p>
                    <p className='mt-1 font-semibold'>{formatDate(payment.createdAt)}</p>
                </div>

                <div>
                    <p className='text-xs font-medium text-muted-foreground'>Last updated</p>
                    <p className='mt-1 font-semibold'>{formatDate(payment.updatedAt)}</p>
                </div>

                <div>
                    <p className='text-xs font-medium text-muted-foreground'>Raw provider status</p>
                    <p className='mt-1 font-semibold'>{rawStatus || 'Not available'}</p>
                </div>

                <div>
                    <p className='text-xs font-medium text-muted-foreground'>Reference type</p>
                    <p className='mt-1 font-semibold'>{payment.referenceType || 'Not available'}</p>
                </div>
            </div>
        </article>
    )
}

function ReferenceCard({
    type,
    title,
    subtitle,
    amount,
    image,
    meta,
    onClick,
}: {
    type: PaymentReferenceType
    title: string
    subtitle?: string
    amount?: string
    image?: string
    meta?: string
    onClick: () => void
}) {
    const ref = referenceStyle(type)
    const Icon = ref.icon

    return (
        <button
            type='button'
            onClick={onClick}
            className='group overflow-hidden rounded-3xl border border-border/60 bg-background text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md'
        >
            {image ? (
                <div className='aspect-[16/9] overflow-hidden bg-muted'>
                    <img
                        src={image}
                        alt={title}
                        className='h-full w-full object-cover transition duration-500 group-hover:scale-105'
                    />
                </div>
            ) : null}

            <div className='p-4'>
                <div className='flex items-start gap-3'>
                    <div
                        className='flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white'
                        style={{ backgroundColor: ref.color }}
                    >
                        <Icon className='h-5 w-5' />
                    </div>

                    <div className='min-w-0'>
                        <div className='flex flex-wrap items-center gap-2'>
                            <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${ref.bg} ${ref.text}`}>
                                {type}
                            </span>

                            {amount ? (
                                <span className='rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold uppercase text-muted-foreground'>
                                    {amount}
                                </span>
                            ) : null}
                        </div>

                        <h3 className='mt-2 line-clamp-1 text-sm font-bold'>{title}</h3>

                        {subtitle ? (
                            <p className='mt-1 line-clamp-2 text-xs text-muted-foreground'>{subtitle}</p>
                        ) : null}

                        {meta ? (
                            <p className='mt-3 text-xs font-medium text-muted-foreground'>{meta}</p>
                        ) : null}
                    </div>
                </div>
            </div>
        </button>
    )
}

export function PaymentsPage() {
    const queryClient = useQueryClient()

    const [activeTab, setActiveTab] = useState<'payments' | 'references'>('payments')
    const [referenceSection, setReferenceSection] = useState<ReferenceSection>('events')

    const [page, setPage] = useState(1)
    const [referenceType, setReferenceType] = useState<PaymentFilterType>('ALL')
    const [statusFilter, setStatusFilter] = useState('')
    const [referenceId, setReferenceId] = useState('')
    const [phoneSearch, setPhoneSearch] = useState('')

    const [eventSearch, setEventSearch] = useState('')
    const [videoSearch, setVideoSearch] = useState('')
    const [productSearch, setProductSearch] = useState('')
    const [productPage, setProductPage] = useState(1)

    const referenceTypesParam = referenceType === 'ALL' ? undefined : referenceType
    useEffect(() => {
        if (typeof window === 'undefined') return

        const params = new URLSearchParams(window.location.search)

        const urlReferenceType = params.get('referenceType')
        const urlReferenceId = params.get('referenceId')

        if (
            urlReferenceType === 'LIVESTREAM' ||
            urlReferenceType === 'VOD' ||
            urlReferenceType === 'PRODUCT' ||
            urlReferenceType === 'GIFT'
        ) {
            setReferenceType(urlReferenceType)
        }

        if (urlReferenceId) {
            setReferenceId(urlReferenceId)
        }

        if (urlReferenceType || urlReferenceId) {
            setPage(1)
        }
    }, [])
    const paymentsQuery = useQuery({
        queryKey: ['payments', page, PAGE_LIMIT, referenceTypesParam, statusFilter, referenceId],
        queryFn: () =>
            getPayments({
                page,
                limit: PAGE_LIMIT,
                referenceTypes: referenceTypesParam,
                status: statusFilter || undefined,
                referenceId: referenceId || undefined,
            }),
    })

    const eventsQuery = useQuery({
        queryKey: ['payments', 'references', 'events', eventSearch],
        queryFn: () =>
            getEvents({
                page: 1,
                limit: 50,
                search: eventSearch || undefined,
            }),
    })

    const videosQuery = useQuery({
        queryKey: ['payments', 'references', 'videos'],
        queryFn: getAllVodVideos,
    })

    const productsQuery = useQuery({
        queryKey: ['payments', 'references', 'products', productPage, productSearch],
        queryFn: () =>
            getPaymentProducts({
                page: productPage,
                limit: 12,
                search: productSearch || undefined,
            }),
    })

    const pollMutation = useMutation({
        mutationFn: pollPaymentStatus,
        onSuccess: () => {
            toast.success('Provider status checked')
            queryClient.invalidateQueries({ queryKey: ['payments'] })
        },
        onError: () => {
            toast.error('Could not poll provider status')
        },
    })

    const payments = paymentsQuery.data?.data ?? []

    const filteredPayments = useMemo(() => {
        const phoneKeyword = phoneSearch.trim().toLowerCase()

        if (!phoneKeyword) return payments

        return payments.filter((payment) => payment.phone?.toLowerCase().includes(phoneKeyword))
    }, [payments, phoneSearch])

    const successfulPayments = filteredPayments.filter((payment) => isSuccess(payment.status))
    const totalRevenue = successfulPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0)

    const total = paymentsQuery.data?.total ?? filteredPayments.length
    const totalPages = paymentsQuery.data?.totalPages ?? Math.max(1, page)
    const hasNextPage = Boolean(paymentsQuery.data?.hasNextPage)
    const hasPrevPage = Boolean(paymentsQuery.data?.hasPrevPage)

    const livestreamEvents = useMemo(() => {
        const events = eventsQuery.data?.data ?? []
        return events.filter((event: EventDTO) => eventHasStreamInfo(event))
    }, [eventsQuery.data?.data])

    const paidVideos = useMemo(() => {
        const videos = videosQuery.data?.data ?? []
        const keyword = videoSearch.trim().toLowerCase()

        return videos.filter((video) => {
            const matchesSearch =
                !keyword ||
                video.title?.toLowerCase().includes(keyword) ||
                video.description?.toLowerCase().includes(keyword)

            return matchesSearch
        })
    }, [videosQuery.data?.data, videoSearch])

    const products = productsQuery.data?.data ?? []

    const selectReference = ({
        id,
        type,
    }: {
        id: string
        type: PaymentReferenceType
    }) => {
        setReferenceId(id)
        setReferenceType(type)
        setPage(1)
        setActiveTab('payments')
    }

    const clearReference = () => {
        setReferenceId('')
        setReferenceType('ALL')
        setStatusFilter('')
        setPhoneSearch('')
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

            <Main className='flex flex-1 flex-col gap-5 bg-gradient-to-b from-background via-muted/10 to-background sm:gap-6'>
                <section className='overflow-hidden rounded-3xl border border-border/60 bg-background shadow-sm'>
                    <div className='relative p-5 sm:p-6'>
                        <div className='absolute inset-0 bg-gradient-to-br from-rose-500/10 via-orange-500/5 to-purple-500/10' />

                        <div className='relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
                            <div className='max-w-3xl'>

                                <h1 className='text-2xl font-bold tracking-tight sm:text-3xl'>
                                    Payments Overview
                                </h1>

                                <p className='mt-2 max-w-2xl text-sm text-muted-foreground'>
                                    Review readable payment details across livestreams, videos, products, and gifts. Select a record from Events, Videos, or Products to check its payments by reference ID.
                                </p>
                            </div>

                            <Button
                                variant='outline'
                                className='h-10 rounded-xl px-4'
                                onClick={() => paymentsQuery.refetch()}
                                disabled={paymentsQuery.isFetching}
                            >
                                {paymentsQuery.isFetching ? (
                                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                                ) : (
                                    <RefreshCcw className='mr-2 h-4 w-4' />
                                )}
                                Refresh
                            </Button>
                        </div>

                        <div className='relative mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
                            <MetricCard
                                title='Successful Revenue'
                                value={formatMoney(totalRevenue, 'RWF')}
                                helper='Loaded records'
                                icon={WalletCards}
                                color={PALETTE.primary}
                            />

                            <MetricCard
                                title='Successful Payments'
                                value={successfulPayments.length}
                                icon={ShieldCheck}
                                color={PALETTE.lime}
                            />

                            <MetricCard
                                title='Loaded Payments'
                                value={filteredPayments.length}
                                icon={ReceiptText}
                                color={PALETTE.orange}
                            />

                            <MetricCard
                                title='Selected Reference'
                                value={referenceId ? 'Active' : 'All'}
                                icon={CreditCard}
                                color={PALETTE.purple}
                            />
                        </div>
                    </div>
                </section>

                <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'payments' | 'references')}>
                    <TabsList className='bg-muted/60'>
                        <TabsTrigger value='payments'>Payments</TabsTrigger>
                        <TabsTrigger value='references'>Events, Videos & Products</TabsTrigger>
                    </TabsList>

                    <TabsContent value='payments' className='mt-4'>
                        <Card className='border-border/60 bg-background shadow-sm'>
                            <CardHeader className='border-b bg-background/80'>
                                <div className='flex flex-col gap-4'>
                                    <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
                                        <div>
                                            <CardTitle className='text-base'>Readable Payment Records</CardTitle>
                                            <CardDescription>
                                                UUIDs are hidden from the card. Use the actions only when you need to copy or poll data.
                                            </CardDescription>
                                        </div>

                                        <div className='flex flex-col gap-2 sm:flex-row'>
                                            <div className='relative'>
                                                <SearchIcon className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                                                <Input
                                                    value={referenceId}
                                                    onChange={(event) => {
                                                        setPage(1)
                                                        setReferenceId(event.target.value)
                                                    }}
                                                    placeholder='Reference ID from event/video/product...'
                                                    className='h-9 w-full rounded-xl pl-9 sm:w-80'
                                                />
                                            </div>

                                            <Input
                                                value={phoneSearch}
                                                onChange={(event) => setPhoneSearch(event.target.value)}
                                                placeholder='Search phone...'
                                                className='h-9 w-full rounded-xl sm:w-48'
                                            />

                                            <Input
                                                value={statusFilter}
                                                onChange={(event) => {
                                                    setPage(1)
                                                    setStatusFilter(event.target.value.toUpperCase())
                                                }}
                                                placeholder='SUCCESS, PENDING...'
                                                className='h-9 w-full rounded-xl sm:w-48'
                                            />
                                        </div>
                                    </div>

                                    <div className='flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
                                        {referenceTabs.map((tab) => {
                                            const Icon = tab.icon
                                            const active = referenceType === tab.value

                                            return (
                                                <button
                                                    key={tab.value}
                                                    type='button'
                                                    onClick={() => {
                                                        setPage(1)
                                                        setReferenceType(tab.value)
                                                    }}
                                                    className={`flex shrink-0 items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-bold transition ${active
                                                        ? 'border-transparent text-white shadow-sm'
                                                        : 'border-border/60 bg-background text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                                                        }`}
                                                    style={active ? { backgroundColor: tab.color } : undefined}
                                                >
                                                    <Icon className='h-4 w-4' />
                                                    {tab.label}
                                                </button>
                                            )
                                        })}

                                        {(referenceId || statusFilter || phoneSearch) ? (
                                            <button
                                                type='button'
                                                onClick={clearReference}
                                                className='shrink-0 rounded-2xl border border-border/60 bg-background px-4 py-2 text-xs font-bold text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                                            >
                                                Clear filters
                                            </button>
                                        ) : null}
                                    </div>
                                </div>
                            </CardHeader>

                            <CardContent className='p-4'>
                                {paymentsQuery.isLoading ? (
                                    <div className='flex items-center gap-2 rounded-2xl border border-dashed p-8 text-sm text-muted-foreground'>
                                        <Loader2 className='h-4 w-4 animate-spin' />
                                        Loading payments...
                                    </div>
                                ) : paymentsQuery.isError ? (
                                    <div className='rounded-2xl border border-red-100 bg-red-50 p-8 text-sm text-red-700'>
                                        Failed to load payments. Please check the API or try again.
                                    </div>
                                ) : filteredPayments.length === 0 ? (
                                    <div className='flex flex-col items-center justify-center rounded-2xl border border-dashed p-10 text-center'>
                                        <div className='mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted'>
                                            <ReceiptText className='h-5 w-5 text-muted-foreground' />
                                        </div>

                                        <p className='text-sm font-medium'>No payments found</p>

                                        <p className='mt-1 max-w-sm text-xs text-muted-foreground'>
                                            Select an event, video, or product from the references tab, or change the filters.
                                        </p>

                                        <Button
                                            variant='outline'
                                            className='mt-4 rounded-xl'
                                            onClick={() => setActiveTab('references')}
                                        >
                                            Browse references
                                        </Button>
                                    </div>
                                ) : (
                                    <>
                                        <div className='space-y-4'>
                                            {filteredPayments.map((payment) => (
                                                <PaymentCard
                                                    key={payment.id}
                                                    payment={payment}
                                                    polling={pollMutation.isPending}
                                                    onPoll={(id) => pollMutation.mutate(id)}
                                                />
                                            ))}
                                        </div>

                                        <div className='mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between'>
                                            <p className='text-xs text-muted-foreground'>
                                                Showing page {page} of {totalPages}. Total {total} records.
                                            </p>

                                            <div className='flex items-center gap-2'>
                                                <Button
                                                    variant='outline'
                                                    size='sm'
                                                    className='rounded-xl'
                                                    disabled={!hasPrevPage || paymentsQuery.isFetching}
                                                    onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                                                >
                                                    <ChevronLeft size={14} className='mr-1' />
                                                    Previous
                                                </Button>

                                                <Button
                                                    variant='outline'
                                                    size='sm'
                                                    className='rounded-xl'
                                                    disabled={!hasNextPage || paymentsQuery.isFetching}
                                                    onClick={() => setPage((prev) => prev + 1)}
                                                >
                                                    Next
                                                    <ChevronRight size={14} className='ml-1' />
                                                </Button>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value='references' className='mt-4'>
                        <Card className='border-border/60 bg-background shadow-sm'>
                            <CardHeader>
                                <CardTitle>Find Payments by Record</CardTitle>
                                <CardDescription>
                                    Click an event, video, or product to use its ID as the payment referenceId filter.
                                </CardDescription>
                            </CardHeader>

                            <CardContent>
                                <Tabs value={referenceSection} onValueChange={(value) => setReferenceSection(value as ReferenceSection)}>
                                    <TabsList className='bg-muted/60'>
                                        <TabsTrigger value='events'>Events with Stream</TabsTrigger>
                                        <TabsTrigger value='videos'>Videos</TabsTrigger>
                                        <TabsTrigger value='products'>Products</TabsTrigger>
                                    </TabsList>

                                    <TabsContent value='events' className='mt-4 space-y-4'>
                                        <Input
                                            value={eventSearch}
                                            onChange={(event) => setEventSearch(event.target.value)}
                                            placeholder='Search events...'
                                            className='max-w-md rounded-xl'
                                        />

                                        {eventsQuery.isLoading ? (
                                            <div className='flex items-center gap-2 rounded-2xl border border-dashed p-8 text-sm text-muted-foreground'>
                                                <Loader2 className='h-4 w-4 animate-spin' />
                                                Loading events...
                                            </div>
                                        ) : livestreamEvents.length === 0 ? (
                                            <div className='rounded-2xl border border-dashed p-8 text-sm text-muted-foreground'>
                                                No events with stream information found.
                                            </div>
                                        ) : (
                                            <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
                                                {livestreamEvents.map((event: EventDTO) => {
                                                    const refId = getEventStreamReferenceId(event)

                                                    return (
                                                        <ReferenceCard
                                                            key={event.id}
                                                            type='LIVESTREAM'
                                                            title={event.title}
                                                            subtitle={`${(event as any).city || 'Location not set'} · ${(event as any).status || 'No status'}`}
                                                            amount={(event as any).currency && (event as any).amount ? formatMoney((event as any).amount, (event as any).currency) : undefined}
                                                            meta={`Starts ${formatDate((event as any).startAt)}`}
                                                            onClick={() => selectReference({ id: refId, type: 'LIVESTREAM' })}
                                                        />
                                                    )
                                                })}
                                            </div>
                                        )}
                                    </TabsContent>

                                    <TabsContent value='videos' className='mt-4 space-y-4'>
                                        <Input
                                            value={videoSearch}
                                            onChange={(event) => setVideoSearch(event.target.value)}
                                            placeholder='Search videos...'
                                            className='max-w-md rounded-xl'
                                        />

                                        {videosQuery.isLoading ? (
                                            <div className='flex items-center gap-2 rounded-2xl border border-dashed p-8 text-sm text-muted-foreground'>
                                                <Loader2 className='h-4 w-4 animate-spin' />
                                                Loading videos...
                                            </div>
                                        ) : paidVideos.length === 0 ? (
                                            <div className='rounded-2xl border border-dashed p-8 text-sm text-muted-foreground'>
                                                No videos found.
                                            </div>
                                        ) : (
                                            <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
                                                {paidVideos.map((video: VodVideoDTO) => (
                                                    <ReferenceCard
                                                        key={video.id}
                                                        type='VOD'
                                                        title={video.title}
                                                        subtitle={video.description || 'No description provided'}
                                                        amount={video.amount ? formatMoney(video.amount, video.currency || 'RWF') : undefined}
                                                        meta={video.isPaidContent ? 'Paid content' : 'Free content'}
                                                        onClick={() => selectReference({ id: video.id, type: 'VOD' })}
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </TabsContent>

                                    <TabsContent value='products' className='mt-4 space-y-4'>
                                        <Input
                                            value={productSearch}
                                            onChange={(event) => {
                                                setProductPage(1)
                                                setProductSearch(event.target.value)
                                            }}
                                            placeholder='Search products...'
                                            className='max-w-md rounded-xl'
                                        />

                                        {productsQuery.isLoading ? (
                                            <div className='flex items-center gap-2 rounded-2xl border border-dashed p-8 text-sm text-muted-foreground'>
                                                <Loader2 className='h-4 w-4 animate-spin' />
                                                Loading products...
                                            </div>
                                        ) : products.length === 0 ? (
                                            <div className='rounded-2xl border border-dashed p-8 text-sm text-muted-foreground'>
                                                No products found.
                                            </div>
                                        ) : (
                                            <>
                                                <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
                                                    {products.map((product: EcommerceProductDTO) => (
                                                        <ReferenceCard
                                                            key={product.id}
                                                            type='PRODUCT'
                                                            title={product.title}
                                                            subtitle={product.description || product.material || 'No description provided'}
                                                            amount={product.price ? formatMoney(product.price, 'RWF') : undefined}
                                                            image={productImage(product)}
                                                            meta={`${product.quantity ?? 0} in stock · ${product.isActive ? 'Active' : 'Inactive'}`}
                                                            onClick={() => selectReference({ id: product.id, type: 'PRODUCT' })}
                                                        />
                                                    ))}
                                                </div>

                                                <div className='mt-5 flex items-center justify-between border-t pt-4'>
                                                    <p className='text-xs text-muted-foreground'>
                                                        Page {productsQuery.data?.page ?? productPage} of {productsQuery.data?.totalPages ?? 1}
                                                    </p>

                                                    <div className='flex gap-2'>
                                                        <Button
                                                            size='sm'
                                                            variant='outline'
                                                            className='rounded-xl'
                                                            disabled={!productsQuery.data?.hasPrevPage}
                                                            onClick={() => setProductPage((prev) => Math.max(prev - 1, 1))}
                                                        >
                                                            Previous
                                                        </Button>

                                                        <Button
                                                            size='sm'
                                                            variant='outline'
                                                            className='rounded-xl'
                                                            disabled={!productsQuery.data?.hasNextPage}
                                                            onClick={() => setProductPage((prev) => prev + 1)}
                                                        >
                                                            Next
                                                        </Button>
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </TabsContent>
                                </Tabs>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </Main>
        </>
    )
}