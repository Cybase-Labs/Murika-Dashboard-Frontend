// src/api/payments.ts

import { apiClient } from '@/api/client'
import type {
    GetPaymentsParams,
    PaymentsResponse,
    PollPaymentResponse,
} from '@/api/types/payments'

const PAYMENTS_URL = '/v1/payments'

export async function getPayments(
    params?: GetPaymentsParams
): Promise<PaymentsResponse> {
    const response = await apiClient.get<PaymentsResponse>(PAYMENTS_URL, {
        params: {
            referenceTypes: params?.referenceTypes || undefined,
            status: params?.status || undefined,
            referenceId: params?.referenceId || undefined,
            page: params?.page || 1,
            limit: params?.limit || 20,
        },
    })

    return response.data
}

export async function pollPaymentStatus(id: string): Promise<PollPaymentResponse> {
    const response = await apiClient.get<PollPaymentResponse>(`${PAYMENTS_URL}/poll/${id}`)

    return response.data
}