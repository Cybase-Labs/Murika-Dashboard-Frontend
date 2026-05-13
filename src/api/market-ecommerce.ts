// src/api/market-ecommerce.ts

import type {
    ApiResponse,
    MarketEcommerceCategoryDTO,
    MarketEcommerceCategoryPayload,
} from '@/api/types/market-ecommerce'
import { apiClient } from './client'

<<<<<<< HEAD
<<<<<<< HEAD

=======
>>>>>>> d8988c9c04b8466fa4531b4897db19f43e7e55c3
=======
>>>>>>> f74c44cfa6bac2abc088d649bd63ce2e5f64bef9
const BASE_URL = '/v1/market-ecommerce/categories'

export function getMarketEcommerceCategories() {
    return apiClient
        .get<ApiResponse<MarketEcommerceCategoryDTO[]>>(BASE_URL)
        .then((res) => res.data.data)
}

export function createMarketEcommerceCategory(payload: MarketEcommerceCategoryPayload) {
    return apiClient.post<ApiResponse<MarketEcommerceCategoryDTO>>(BASE_URL, payload).then((res) => res.data)
}

export function updateMarketEcommerceCategory(id: string, payload: MarketEcommerceCategoryPayload) {
    return apiClient.put<ApiResponse<MarketEcommerceCategoryDTO>>(`${BASE_URL}/${id}`, payload).then((res) => res.data)
}

export function deleteMarketEcommerceCategory(id: string) {
    return apiClient.delete<ApiResponse<{ message: string }>>(`${BASE_URL}/${id}`).then((res) => res.data)
<<<<<<< HEAD
<<<<<<< HEAD
}

// src/api/market-ecommerce.ts

import type {
    PaginatedApiResponse,
    MarketEcommerceColorDTO,
    MarketEcommerceColorPayload,
    MarketEcommerceSizeDTO,
    MarketEcommerceSizePayload,
} from '@/api/types/market-ecommerce'

const COLORS_URL = '/v1/market-ecommerce/colors'
const SIZES_URL = '/v1/market-ecommerce/sizes'

export type MarketEcommerceListParams = {
    page?: number
    limit?: number
    search?: string
}

export type DeleteResponse = ApiResponse<{
    message: string
}>
/**
 * Colors
 */
export const getMarketEcommerceColors = async (
    params?: MarketEcommerceListParams
): Promise<PaginatedApiResponse<MarketEcommerceColorDTO>> => {
    const response = await apiClient.get<PaginatedApiResponse<MarketEcommerceColorDTO>>(
        COLORS_URL,
        { params }
    )

    return response.data
}

export const getAllMarketEcommerceColors = async (
    search?: string
): Promise<ApiResponse<MarketEcommerceColorDTO[]>> => {
    const response = await apiClient.get<ApiResponse<MarketEcommerceColorDTO[]>>(
        `${COLORS_URL}/all`,
        {
            params: search ? { search } : undefined,
        }
    )

    return response.data
}

export const getMarketEcommerceColorById = async (
    id: string
): Promise<ApiResponse<MarketEcommerceColorDTO>> => {
    const response = await apiClient.get<ApiResponse<MarketEcommerceColorDTO>>(
        `${COLORS_URL}/${id}`
    )

    return response.data
}

export const createMarketEcommerceColor = async (
    payload: MarketEcommerceColorPayload
): Promise<ApiResponse<MarketEcommerceColorDTO>> => {
    const response = await apiClient.post<ApiResponse<MarketEcommerceColorDTO>>(
        COLORS_URL,
        payload
    )

    return response.data
}

export const updateMarketEcommerceColor = async (
    id: string,
    payload: MarketEcommerceColorPayload
): Promise<ApiResponse<MarketEcommerceColorDTO>> => {
    const response = await apiClient.put<ApiResponse<MarketEcommerceColorDTO>>(
        `${COLORS_URL}/${id}`,
        payload
    )

    return response.data
}

export const deleteMarketEcommerceColor = async (
    id: string
): Promise<DeleteResponse> => {
    const response = await apiClient.delete<DeleteResponse>(`${COLORS_URL}/${id}`)

    return response.data
}

/**
 * Sizes
 */
export const getMarketEcommerceSizes = async (
    params?: MarketEcommerceListParams
): Promise<PaginatedApiResponse<MarketEcommerceSizeDTO>> => {
    const response = await apiClient.get<PaginatedApiResponse<MarketEcommerceSizeDTO>>(
        SIZES_URL,
        { params }
    )

    return response.data
}

export const getAllMarketEcommerceSizes = async (
    search?: string
): Promise<ApiResponse<MarketEcommerceSizeDTO[]>> => {
    const response = await apiClient.get<ApiResponse<MarketEcommerceSizeDTO[]>>(
        `${SIZES_URL}/all`,
        {
            params: search ? { search } : undefined,
        }
    )

    return response.data
}

export const getMarketEcommerceSizeById = async (
    id: string
): Promise<ApiResponse<MarketEcommerceSizeDTO>> => {
    const response = await apiClient.get<ApiResponse<MarketEcommerceSizeDTO>>(
        `${SIZES_URL}/${id}`
    )

    return response.data
}

export const createMarketEcommerceSize = async (
    payload: MarketEcommerceSizePayload
): Promise<ApiResponse<MarketEcommerceSizeDTO>> => {
    const response = await apiClient.post<ApiResponse<MarketEcommerceSizeDTO>>(
        SIZES_URL,
        payload
    )

    return response.data
}

export const updateMarketEcommerceSize = async (
    id: string,
    payload: MarketEcommerceSizePayload
): Promise<ApiResponse<MarketEcommerceSizeDTO>> => {
    const response = await apiClient.put<ApiResponse<MarketEcommerceSizeDTO>>(
        `${SIZES_URL}/${id}`,
        payload
    )

    return response.data
}

export const deleteMarketEcommerceSize = async (
    id: string
): Promise<DeleteResponse> => {
    const response = await apiClient.delete<DeleteResponse>(`${SIZES_URL}/${id}`)

    return response.data
=======
>>>>>>> d8988c9c04b8466fa4531b4897db19f43e7e55c3
=======
>>>>>>> f74c44cfa6bac2abc088d649bd63ce2e5f64bef9
}