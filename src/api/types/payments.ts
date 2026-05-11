// src/api/types/payments.ts

export type PaymentReferenceType = 'LIVESTREAM' | 'VOD' | 'PRODUCT' | 'GIFT'

export type PaymentStatus =
    | 'SUCCESS'
    | 'SUCCESSFUL'
    | 'PENDING'
    | 'FAILED'
    | 'CANCELLED'
    | 'PAID'
    | string

export type PaymentProviderRawItem = {
    code?: string
    amount?: number
    created_at?: string
    deleted_at?: string | null
    updated_at?: string
    company_name?: string
    payment_code?: number
    payment_type?: string
    payment_status?: string
    external_payment_code?: string
    [key: string]: unknown
}

export type PaymentDTO = {
    id: string
    referenceType: PaymentReferenceType | string
    referenceId: string
    userId: string
    amount: string
    currency: string
    status: PaymentStatus
    provider: string
    providerPaymentId?: string | null
    providerRaw?: PaymentProviderRawItem[]
    idempotencyKey?: string | null
    phone?: string | null
    paymentCode?: string | null
    createdAt: string
    updatedAt: string
}

export type GetPaymentsParams = {
    referenceTypes?: string
    status?: string
    referenceId?: string
    page?: number
    limit?: number
}

export type PaymentsResponse = {
    statusCode: number
    message: string
    data: PaymentDTO[]
    page?: number
    limit?: number
    total?: number
    totalPages?: number
    hasNextPage?: boolean
    hasPrevPage?: boolean
}

export type PollPaymentResponse = {
    statusCode: number
    message: string
    data: PaymentDTO | Record<string, unknown>
}