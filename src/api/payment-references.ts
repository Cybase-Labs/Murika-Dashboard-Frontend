// src/api/payment-references.ts

import { apiClient } from '@/api/client'

export type ApiResponse<T> = {
    statusCode: number
    message: string
    data: T
}

export type PaginatedResponse<T> = {
    statusCode: number
    message: string
    data: T[]
    page: number
    limit: number
    total: number
    totalPages: number
    hasNextPage: boolean
    hasPrevPage: boolean
}

export type VodVideoDTO = {
    id: string
    muxAssetId?: string | null
    userId?: string
    title: string
    description?: string
    tags?: string[]
    amount?: number
    currency?: string
    isPaidContent?: boolean
    publicPlaybackId?: string | null
    signedPlaybackId?: string | null
    createdAt?: string
    updatedAt?: string
}

export type EcommerceProductDTO = {
    id: string
    userId?: string
    creativeProfileId?: string
    title: string
    description?: string
    quantity?: number
    price?: string
    gallery?: Array<{
        imageUrl?: string
        imageId?: string
    }>
    tags?: string[]
    variants?: Array<{
        sizeId?: string
        colorId?: string
        price?: number
        variant_quantity?: number
        imageUrl?: string
        imageId?: string
        size?: {
            id: string
            name: string
        }
        color?: {
            id: string
            name: string
        }
    }>
    material?: string
    deliveryInfo?: string
    isActive?: boolean
}

export type GetProductsParams = {
    page?: number
    limit?: number
    search?: string
    categoryId?: string
    creativeProfileId?: string
    minPrice?: number
    maxPrice?: number
}

export async function getAllVodVideos(): Promise<ApiResponse<VodVideoDTO[]>> {
    const response = await apiClient.get<ApiResponse<VodVideoDTO[]>>('/v1/events/videos/all')

    return response.data
}

export async function getPaymentProducts(
    params?: GetProductsParams
): Promise<PaginatedResponse<EcommerceProductDTO>> {
    const response = await apiClient.get<PaginatedResponse<EcommerceProductDTO>>(
        '/v1/market-ecommerce/products',
        {
            params: {
                page: params?.page || 1,
                limit: params?.limit || 20,
                search: params?.search || undefined,
                categoryId: params?.categoryId || undefined,
                creativeProfileId: params?.creativeProfileId || undefined,
                minPrice: params?.minPrice || undefined,
                maxPrice: params?.maxPrice || undefined,
            },
        }
    )

    return response.data
}