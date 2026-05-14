import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
    BadgeCheck,
    ChevronLeft,
    ChevronRight,
    Loader2,
    ReceiptText,
    XCircle,
} from 'lucide-react'

import { getPayments } from '@/api/payments'
import type { PaymentReferenceType } from '@/api/types/payments'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'

const PAGE_LIMIT = 8

type ReferencePaymentsDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    referenceId?: string
    referenceType?: PaymentReferenceType
    title?: string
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

function isSuccess(status?: string) {
    return ['SUCCESS', 'SUCCESSFUL', 'PAID'].includes(String(status || '').toUpperCase())
}

function statusClass(status?: string) {
    const value = String(status || '').toUpperCase()

    if (isSuccess(value)) return 'border-green-100 bg-green-50 text-green-700'
    if (['FAILED', 'CANCELLED'].includes(value)) return 'border-red-100 bg-red-50 text-red-700'
    return 'border-orange-100 bg-orange-50 text-orange-700'
}

export function ReferencePaymentsDialog({
    open,
    onOpenChange,
    referenceId,
    referenceType,
    title,
}: ReferencePaymentsDialogProps) {
    const [page, setPage] = useState(1)
    const enabled = open && Boolean(referenceId && referenceType)

    const paymentsQuery = useQuery({
        queryKey: ['reference-payments-dialog', referenceType, referenceId, page],
        queryFn: () =>
            getPayments({
                page,
                limit: PAGE_LIMIT,
                referenceId,
                referenceTypes: referenceType,
            }),
        enabled,
    })

    const payments = paymentsQuery.data?.data ?? []
    const total = paymentsQuery.data?.total ?? payments.length
    const totalPages = paymentsQuery.data?.totalPages ?? 1

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!nextOpen) setPage(1)
                onOpenChange(nextOpen)
            }}
        >
            <DialogContent className='max-h-[min(760px,calc(100svh-2rem))] overflow-hidden sm:max-w-4xl'>
                <DialogHeader>
                    <DialogTitle>{title ? `Payments for ${title}` : 'Reference payments'}</DialogTitle>
                    <DialogDescription>
                        {referenceType || 'Reference'} payments filtered by the selected record.
                    </DialogDescription>
                </DialogHeader>

                <div className='min-h-0 overflow-y-auto pr-1'>
                    {paymentsQuery.isLoading ? (
                        <div className='flex items-center gap-2 rounded-xl border border-dashed p-8 text-sm text-muted-foreground'>
                            <Loader2 className='h-4 w-4 animate-spin' />
                            Loading payments...
                        </div>
                    ) : paymentsQuery.isError ? (
                        <div className='rounded-xl border border-red-100 bg-red-50 p-8 text-sm text-red-700'>
                            Failed to load payments for this record.
                        </div>
                    ) : payments.length === 0 ? (
                        <div className='flex flex-col items-center justify-center rounded-xl border border-dashed p-10 text-center'>
                            <div className='mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-muted'>
                                <ReceiptText className='h-5 w-5 text-muted-foreground' />
                            </div>
                            <p className='text-sm font-medium'>No payments found</p>
                            <p className='mt-1 text-xs text-muted-foreground'>
                                This record has no matching payments yet.
                            </p>
                        </div>
                    ) : (
                        <div className='space-y-2'>
                            {payments.map((payment) => {
                                const StatusIcon = isSuccess(payment.status) ? BadgeCheck : XCircle

                                return (
                                    <article
                                        key={payment.id}
                                        className='rounded-xl border border-border/70 bg-background p-3'
                                    >
                                        <div className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
                                            <div>
                                                <div className='flex flex-wrap items-center gap-2'>
                                                    <p className='text-base font-semibold'>
                                                        {formatMoney(payment.amount, payment.currency)}
                                                    </p>
                                                    <Badge variant='outline' className={statusClass(payment.status)}>
                                                        <StatusIcon className='mr-1 h-3 w-3' />
                                                        {payment.status || 'PENDING'}
                                                    </Badge>
                                                </div>
                                                <p className='mt-1 text-sm text-muted-foreground'>
                                                    {payment.provider || 'Provider not available'} · {formatDate(payment.createdAt)}
                                                </p>
                                            </div>

                                            <div className='grid gap-1 text-sm sm:text-right'>
                                                <span className='text-muted-foreground'>Phone</span>
                                                <span className='font-medium'>{payment.phone || 'Not provided'}</span>
                                            </div>
                                        </div>

                                        <div className='mt-3 grid gap-3 border-t pt-3 text-xs sm:grid-cols-3'>
                                            <div>
                                                <p className='text-muted-foreground'>Payment code</p>
                                                <p className='mt-1 font-medium'>{payment.paymentCode || 'Not provided'}</p>
                                            </div>
                                            <div>
                                                <p className='text-muted-foreground'>Reference type</p>
                                                <p className='mt-1 font-medium'>{payment.referenceType || 'Not available'}</p>
                                            </div>
                                            <div>
                                                <p className='text-muted-foreground'>Updated</p>
                                                <p className='mt-1 font-medium'>{formatDate(payment.updatedAt)}</p>
                                            </div>
                                        </div>
                                    </article>
                                )
                            })}
                        </div>
                    )}
                </div>

                <div className='flex flex-col gap-3 border-t pt-3 sm:flex-row sm:items-center sm:justify-between'>
                    <p className='text-xs text-muted-foreground'>
                        Page {page} of {totalPages}. Total {total} records.
                    </p>

                    <div className='flex gap-2'>
                        <Button
                            size='sm'
                            variant='outline'
                            className='rounded-lg'
                            disabled={!paymentsQuery.data?.hasPrevPage || paymentsQuery.isFetching}
                            onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                        >
                            <ChevronLeft className='mr-1 h-4 w-4' />
                            Previous
                        </Button>
                        <Button
                            size='sm'
                            variant='outline'
                            className='rounded-lg'
                            disabled={!paymentsQuery.data?.hasNextPage || paymentsQuery.isFetching}
                            onClick={() => setPage((prev) => prev + 1)}
                        >
                            Next
                            <ChevronRight className='ml-1 h-4 w-4' />
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
