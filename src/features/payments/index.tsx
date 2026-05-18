// src/features/payments/index.tsx
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  BadgeCheck,
  ChevronDown,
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
  SlidersHorizontal,
  WalletCards,
  X,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { getPayments, pollPaymentStatus } from '@/api/payments'
import type {
  PaymentDTO,
  PaymentReferenceType,
  PaymentStatus,
} from '@/api/types/payments'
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

type PaymentFilterType = 'ALL' | PaymentReferenceType

const PAGE_LIMIT = 20

const PALETTE = {
  primary: '#f71849',
  orange: '#f98d21',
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
  {
    label: 'All Payments',
    value: 'ALL',
    icon: WalletCards,
    color: PALETTE.primary,
  },
  { label: 'Live', value: 'LIVE', icon: Radio, color: PALETTE.orange },
  { label: 'VOD', value: 'VOD', icon: PlayCircle, color: PALETTE.purple },
  {
    label: 'Product',
    value: 'PRODUCT',
    icon: Package,
    color: PALETTE.deepPurple,
  },
  { label: 'Gift', value: 'GIFT', icon: Gift, color: PALETTE.lime },
]

const statusFilters: PaymentStatus[] = [
  'PENDING',
  'SUCCESS',
  'FAILED',
  'REFUNDED',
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
  return ['SUCCESS', 'SUCCESSFUL', 'PAID'].includes(
    String(status || '').toUpperCase()
  )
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

  if (value === 'REFUNDED') {
    return {
      className: 'border-blue-100 bg-blue-50 text-blue-700',
      icon: RefreshCcw,
      label: 'REFUNDED',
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

  if (value === 'LIVE') {
    return {
      icon: Radio,
      color: PALETTE.orange,
    }
  }

  if (value === 'VOD') {
    return {
      icon: PlayCircle,
      color: PALETTE.purple,
    }
  }

  if (value === 'PRODUCT') {
    return {
      icon: Package,
      color: PALETTE.deepPurple,
    }
  }

  if (value === 'GIFT') {
    return {
      icon: Gift,
      color: PALETTE.lime,
    }
  }

  return {
    icon: CreditCard,
    color: PALETTE.primary,
  }
}

function getReferenceLabel(value: PaymentFilterType) {
  return referenceTabs.find((tab) => tab.value === value)?.label || value
}

function copyText(value?: string | null) {
  if (!value) return

  navigator.clipboard
    .writeText(value)
    .then(() => toast.success('Copied'))
    .catch(() => toast.error('Could not copy'))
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
    <Card className='border-border/70 bg-background shadow-none'>
      <CardContent className='flex items-center justify-between gap-3 p-4'>
        <div className='min-w-0'>
          <p className='text-xs font-medium text-muted-foreground'>{title}</p>
          <p className='mt-1 truncate text-xl font-semibold'>{value}</p>
          {helper ? (
            <p className='mt-1 text-xs text-muted-foreground'>{helper}</p>
          ) : null}
        </div>

        <div
          className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white'
          style={{ backgroundColor: color }}
        >
          <Icon size={19} />
        </div>
      </CardContent>
    </Card>
  )
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
}) {
  return (
    <label className='block min-w-0'>
      <span className='mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
        {label}
      </span>

      <span className='relative block'>
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className='h-11 w-full appearance-none rounded-xl border border-border/70 bg-background px-3 pr-9 text-sm font-medium text-foreground shadow-sm outline-none transition focus:border-primary/50 focus:ring-2 focus:ring-primary/10'
        >
          {children}
        </select>

        <ChevronDown className='pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
      </span>
    </label>
  )
}

function ActiveFilterChip({
  label,
  onClear,
}: {
  label: string
  onClear: () => void
}) {
  return (
    <button
      type='button'
      onClick={onClear}
      className='inline-flex max-w-full items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:border-primary/30 hover:bg-muted hover:text-foreground'
    >
      <span className='truncate'>{label}</span>
      <X className='h-3.5 w-3.5 shrink-0' />
    </button>
  )
}

function PaymentMobileCard({
  payment,
  onPoll,
  isPolling,
}: {
  payment: PaymentDTO
  onPoll: (id: string) => void | Promise<void>
  isPolling: boolean
}) {
  const status = statusStyle(payment.status)
  const StatusIcon = status.icon
  const ref = referenceStyle(payment.referenceType)
  const RefIcon = ref.icon

  return (
    <div className='rounded-2xl border border-border/70 bg-background p-4 shadow-sm md:hidden'>
      <div className='flex items-start justify-between gap-3'>
        <div className='min-w-0'>
          <p className='text-xs text-muted-foreground'>Amount</p>
          <p className='mt-1 text-base font-semibold'>
            {formatMoney(payment.amount, payment.currency)}
          </p>

          {payment.paymentCode ? (
            <p className='mt-1 break-all text-xs text-muted-foreground'>
              Code: {payment.paymentCode}
            </p>
          ) : null}
        </div>

        <Badge variant='outline' className={`${status.className} shrink-0`}>
          <StatusIcon className='mr-1 h-3 w-3' />
          {status.label}
        </Badge>
      </div>

      <div className='mt-4 grid gap-3 text-sm'>
        <div className='flex items-center gap-2'>
          <span
            className='flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white'
            style={{ backgroundColor: ref.color }}
          >
            <RefIcon className='h-4 w-4' />
          </span>

          <div className='min-w-0'>
            <p className='text-xs text-muted-foreground'>Reference</p>
            <p className='truncate font-medium'>
              {payment.referenceType || 'REFERENCE'}
            </p>
          </div>
        </div>

        <div className='grid grid-cols-2 gap-3'>
          <div className='min-w-0 rounded-xl bg-muted/35 p-3'>
            <p className='text-xs text-muted-foreground'>Phone</p>
            <p className='mt-1 truncate font-medium'>
              {payment.phone || 'Not provided'}
            </p>
          </div>

          <div className='min-w-0 rounded-xl bg-muted/35 p-3'>
            <p className='text-xs text-muted-foreground'>Provider</p>
            <p className='mt-1 truncate font-medium'>
              {payment.provider || 'Not available'}
            </p>
          </div>
        </div>

        <div className='rounded-xl bg-muted/35 p-3'>
          <p className='text-xs text-muted-foreground'>Created</p>
          <p className='mt-1 font-medium'>{formatDate(payment.createdAt)}</p>
        </div>
      </div>

      <div className='mt-4 grid grid-cols-2 gap-2'>
        <Button
          size='sm'
          variant='outline'
          className='h-10 rounded-xl text-xs'
          onClick={() => onPoll(payment.id)}
          disabled={isPolling}
        >
          {isPolling ? (
            <Loader2 className='mr-1 h-3.5 w-3.5 animate-spin' />
          ) : (
            <RefreshCcw className='mr-1 h-3.5 w-3.5' />
          )}
          Poll
        </Button>

        <Button
          size='sm'
          variant='outline'
          className='h-10 rounded-xl text-xs'
          onClick={() => copyText(payment.paymentCode)}
          disabled={!payment.paymentCode}
        >
          <Copy className='mr-1 h-3.5 w-3.5' />
          Code
        </Button>
      </div>
    </div>
  )
}

function PaymentsTable({
  payments,
  onPoll,
  pollingPaymentIds,
}: {
  payments: PaymentDTO[]
  onPoll: (id: string) => void | Promise<void>
  pollingPaymentIds: Set<string>
}) {
  return (
    <>
      <div className='grid gap-3 md:hidden'>
        {payments.map((payment) => (
          <PaymentMobileCard
            key={payment.id}
            payment={payment}
            onPoll={onPoll}
            isPolling={pollingPaymentIds.has(payment.id)}
          />
        ))}
      </div>

      <div className='hidden rounded-xl border border-border/70 md:block'>
        <div className='w-full overflow-x-auto'>
          <Table className='min-w-[980px]'>
            <TableHeader>
              <TableRow className='bg-muted/30 hover:bg-muted/30'>
                <TableHead className='w-[160px]'>Amount</TableHead>
                <TableHead className='w-[140px]'>Status</TableHead>
                <TableHead className='w-[180px]'>Reference</TableHead>
                <TableHead className='w-[150px]'>Phone</TableHead>
                <TableHead className='w-[150px]'>Provider</TableHead>
                <TableHead className='w-[190px]'>Created</TableHead>
                <TableHead className='w-[170px] text-end'>Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {payments.map((payment) => {
                const status = statusStyle(payment.status)
                const StatusIcon = status.icon
                const ref = referenceStyle(payment.referenceType)
                const RefIcon = ref.icon
                const isPolling = pollingPaymentIds.has(payment.id)

                return (
                  <TableRow key={payment.id} className='group hover:bg-muted/40'>
                    <TableCell>
                      <div className='font-semibold'>
                        {formatMoney(payment.amount, payment.currency)}
                      </div>

                      {payment.paymentCode ? (
                        <div className='max-w-[145px] truncate text-xs text-muted-foreground'>
                          {payment.paymentCode}
                        </div>
                      ) : null}
                    </TableCell>

                    <TableCell>
                      <Badge variant='outline' className={status.className}>
                        <StatusIcon className='mr-1 h-3 w-3' />
                        {status.label}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <div className='flex items-center gap-2'>
                        <span
                          className='flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white'
                          style={{ backgroundColor: ref.color }}
                        >
                          <RefIcon className='h-4 w-4' />
                        </span>

                        <div className='min-w-0'>
                          <div className='truncate text-sm font-medium'>
                            {payment.referenceType || 'REFERENCE'}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <span className='block max-w-[140px] truncate'>
                        {payment.phone || 'Not provided'}
                      </span>
                    </TableCell>

                    <TableCell>
                      <span className='block max-w-[140px] truncate'>
                        {payment.provider || 'Not available'}
                      </span>
                    </TableCell>

                    <TableCell>{formatDate(payment.createdAt)}</TableCell>

                    <TableCell>
                      <div className='flex justify-end gap-2'>
                        <Button
                          size='sm'
                          variant='outline'
                          className='h-8 rounded-lg text-xs'
                          onClick={() => onPoll(payment.id)}
                          disabled={isPolling}
                        >
                          {isPolling ? (
                            <Loader2 className='mr-1 h-3.5 w-3.5 animate-spin' />
                          ) : (
                            <RefreshCcw className='mr-1 h-3.5 w-3.5' />
                          )}
                          Poll
                        </Button>

                        {payment.paymentCode ? (
                          <Button
                            size='sm'
                            variant='outline'
                            className='h-8 rounded-lg text-xs'
                            onClick={() => copyText(payment.paymentCode)}
                          >
                            <Copy className='mr-1 h-3.5 w-3.5' />
                            Code
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  )
}

export function PaymentsPage() {
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [referenceType, setReferenceType] = useState<PaymentFilterType>('ALL')
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | ''>('')
  const [referenceId, setReferenceId] = useState('')
  const [phoneSearch, setPhoneSearch] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [pollingPaymentIds, setPollingPaymentIds] = useState<Set<string>>(
    () => new Set()
  )

  const referenceTypesParam =
    referenceType === 'ALL' ? undefined : referenceType

  useEffect(() => {
    if (typeof window === 'undefined') return

    const params = new URLSearchParams(window.location.search)

    const urlReferenceType = params.get('referenceType')
    const urlReferenceId = params.get('referenceId')

    if (
      urlReferenceType === 'LIVE' ||
      urlReferenceType === 'VOD' ||
      urlReferenceType === 'PRODUCT' ||
      urlReferenceType === 'GIFT'
    ) {
      setReferenceType(urlReferenceType)
    }

    if (urlReferenceId) {
      setReferenceId(urlReferenceId)
      setFiltersOpen(true)
    }

    if (urlReferenceType || urlReferenceId) {
      setPage(1)
    }
  }, [])

  const paymentsQuery = useQuery({
    queryKey: [
      'payments',
      page,
      PAGE_LIMIT,
      referenceTypesParam,
      statusFilter,
      referenceId,
    ],
    queryFn: () =>
      getPayments({
        page,
        limit: PAGE_LIMIT,
        referenceTypes: referenceTypesParam,
        status: statusFilter || undefined,
        referenceId: referenceId || undefined,
      }),
  })

  const handlePollPayment = async (id: string) => {
    setPollingPaymentIds((current) => new Set(current).add(id))

    try {
      await pollPaymentStatus(id)
      toast.success('Provider status checked')
      await queryClient.invalidateQueries({ queryKey: ['payments'] })
    } catch {
      toast.error('Could not poll provider status')
    } finally {
      setPollingPaymentIds((current) => {
        const next = new Set(current)
        next.delete(id)
        return next
      })
    }
  }

  const payments = paymentsQuery.data?.data ?? []

  const filteredPayments = useMemo(() => {
    const phoneKeyword = phoneSearch.trim().toLowerCase()

    if (!phoneKeyword) return payments

    return payments.filter((payment) =>
      payment.phone?.toLowerCase().includes(phoneKeyword)
    )
  }, [payments, phoneSearch])

  const successfulPayments = filteredPayments.filter((payment) =>
    isSuccess(payment.status)
  )

  const totalRevenue = successfulPayments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0
  )

  const total = paymentsQuery.data?.total ?? filteredPayments.length
  const totalPages = paymentsQuery.data?.totalPages ?? Math.max(1, page)
  const hasNextPage = Boolean(paymentsQuery.data?.hasNextPage)
  const hasPrevPage = Boolean(paymentsQuery.data?.hasPrevPage)

  const activeFilterCount = [
    statusFilter,
    referenceType !== 'ALL',
    referenceId.trim(),
    phoneSearch.trim(),
  ].filter(Boolean).length

  const hasActiveFilters = activeFilterCount > 0

  const clearFilters = () => {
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

      <Main fixed className='flex flex-col gap-4 sm:gap-6'>
        <section className='rounded-xl border border-border/70 bg-background'>
          <div className='p-4 sm:p-5'>
            <div className='flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between'>
              <div className='max-w-3xl'>
                <h1 className='text-xl font-semibold tracking-tight sm:text-2xl'>
                  Payments
                </h1>

                <p className='mt-1 max-w-2xl text-sm text-muted-foreground'>
                  Track payment records, provider status, and filtered payment
                  references.
                </p>
              </div>

              <Button
                variant='outline'
                className='h-10 w-full rounded-xl px-4 sm:w-auto'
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

            <div className='mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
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

              {hasActiveFilters ? (
                <MetricCard
                  title='Active Filters'
                  value={activeFilterCount}
                  icon={CreditCard}
                  color={PALETTE.purple}
                />
              ) : null}
            </div>
          </div>
        </section>

        <Card className='border-border/70 bg-background shadow-none'>
          <CardHeader className='border-b bg-background p-4 sm:p-5'>
            <div className='flex flex-col gap-4'>
              <div className='flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between'>
                <div>
                  <CardTitle className='text-base sm:text-lg'>
                    Readable Payment Records
                  </CardTitle>

                  <CardDescription className='mt-1'>
                    Use the status dropdown first. Show more filters only when
                    you need reference, phone, or payment type.
                  </CardDescription>
                </div>

                <div className='flex flex-col gap-2 sm:flex-row'>
                  <Button
                    type='button'
                    variant='outline'
                    className='h-10 rounded-xl'
                    onClick={() => setFiltersOpen((current) => !current)}
                  >
                    <SlidersHorizontal className='mr-2 h-4 w-4' />
                    {filtersOpen ? 'Hide filters' : 'Show filters'}
                    {activeFilterCount ? (
                      <span className='ml-2 rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground'>
                        {activeFilterCount}
                      </span>
                    ) : null}
                  </Button>

                  {hasActiveFilters ? (
                    <Button
                      type='button'
                      variant='outline'
                      className='h-10 rounded-xl'
                      onClick={clearFilters}
                    >
                      Clear
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className='rounded-2xl border border-border/70 bg-muted/20 p-3 sm:p-4'>
                <div className='grid gap-3 md:grid-cols-[minmax(0,20rem)_auto] md:items-end md:justify-between'>
                  <FilterSelect
                    label='Status'
                    value={statusFilter || 'ALL'}
                    onChange={(value) => {
                      setPage(1)
                      setStatusFilter(
                        value === 'ALL' ? '' : (value as PaymentStatus)
                      )
                    }}
                  >
                    <option value='ALL'>All statuses</option>
                    {statusFilters.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </FilterSelect>

                  <Button
                    type='button'
                    variant='outline'
                    className='h-11 rounded-xl md:min-w-[150px]'
                    onClick={() => setFiltersOpen((current) => !current)}
                  >
                    <SlidersHorizontal className='mr-2 h-4 w-4' />
                    {filtersOpen ? 'Hide more' : 'More filters'}
                  </Button>
                </div>

                {filtersOpen ? (
                  <div className='mt-4 grid gap-3 border-t border-border/70 pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(14rem,18rem)]'>
                    <div className='min-w-0'>
                      <span className='mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
                        Reference ID
                      </span>

                      <div className='relative'>
                        <SearchIcon className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                        <Input
                          value={referenceId}
                          onChange={(event) => {
                            setPage(1)
                            setReferenceId(event.target.value)
                          }}
                          placeholder='Search reference ID'
                          className='h-11 w-full rounded-xl bg-background pl-9 text-sm'
                        />
                      </div>
                    </div>

                    <div className='min-w-0'>
                      <span className='mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
                        Phone number
                      </span>

                      <div className='relative'>
                        <SearchIcon className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                        <Input
                          value={phoneSearch}
                          onChange={(event) =>
                            setPhoneSearch(event.target.value)
                          }
                          placeholder='Search phone number'
                          className='h-11 w-full rounded-xl bg-background pl-9 text-sm'
                        />
                      </div>
                    </div>

                    <FilterSelect
                      label='Payment type'
                      value={referenceType}
                      onChange={(value) => {
                        setPage(1)
                        setReferenceType(value as PaymentFilterType)
                      }}
                    >
                      {referenceTabs.map((tab) => (
                        <option key={tab.value} value={tab.value}>
                          {tab.label}
                        </option>
                      ))}
                    </FilterSelect>
                  </div>
                ) : null}

                {hasActiveFilters ? (
                  <div className='mt-4 flex flex-wrap gap-2'>
                    {statusFilter ? (
                      <ActiveFilterChip
                        label={`Status: ${statusFilter}`}
                        onClear={() => {
                          setPage(1)
                          setStatusFilter('')
                        }}
                      />
                    ) : null}

                    {referenceType !== 'ALL' ? (
                      <ActiveFilterChip
                        label={`Type: ${getReferenceLabel(referenceType)}`}
                        onClear={() => {
                          setPage(1)
                          setReferenceType('ALL')
                        }}
                      />
                    ) : null}

                    {referenceId.trim() ? (
                      <ActiveFilterChip
                        label={`Reference: ${referenceId}`}
                        onClear={() => {
                          setPage(1)
                          setReferenceId('')
                        }}
                      />
                    ) : null}

                    {phoneSearch.trim() ? (
                      <ActiveFilterChip
                        label={`Phone: ${phoneSearch}`}
                        onClear={() => setPhoneSearch('')}
                      />
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </CardHeader>

          <CardContent className='space-y-4 p-4 sm:p-5'>
            {paymentsQuery.isLoading ? (
              <div className='flex items-center gap-2 rounded-xl border border-dashed p-8 text-sm text-muted-foreground'>
                <Loader2 className='h-4 w-4 animate-spin' />
                Loading payments...
              </div>
            ) : paymentsQuery.isError ? (
              <div className='rounded-xl border border-red-100 bg-red-50 p-8 text-sm text-red-700'>
                Failed to load payments. Please check the API or try again.
              </div>
            ) : filteredPayments.length === 0 ? (
              <div className='flex flex-col items-center justify-center rounded-xl border border-dashed p-10 text-center'>
                <div className='mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-muted'>
                  <ReceiptText className='h-5 w-5 text-muted-foreground' />
                </div>

                <p className='text-sm font-medium'>No payments found</p>

                <p className='mt-1 max-w-sm text-xs text-muted-foreground'>
                  Change the filters or open payments from a product, video, or
                  stream event record.
                </p>
              </div>
            ) : (
              <>
                <PaymentsTable
                  payments={filteredPayments}
                  pollingPaymentIds={pollingPaymentIds}
                  onPoll={handlePollPayment}
                />

                <div className='flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between'>
                  <p className='text-xs text-muted-foreground'>
                    Showing page {page} of {totalPages}. Total {total} records.
                  </p>

                  <div className='grid grid-cols-2 gap-2 sm:flex sm:items-center'>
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
      </Main>
    </>
  )
}