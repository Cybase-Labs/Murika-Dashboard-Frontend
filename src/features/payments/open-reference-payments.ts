// src/features/payments/open-reference-payments.ts

import type { PaymentReferenceType } from '@/api/types/payments'

export function openReferencePayments(referenceType: PaymentReferenceType, referenceId: string) {
    const params = new URLSearchParams()

    params.set('referenceType', referenceType)
    params.set('referenceId', referenceId)

    window.location.href = `/payments?${params.toString()}`
}