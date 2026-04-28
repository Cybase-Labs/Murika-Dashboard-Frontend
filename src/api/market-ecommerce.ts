// src/api/market-ecommerce.ts

import type {
    ApiResponse,
    MarketEcommerceCategoryDTO,
    MarketEcommerceCategoryPayload,
} from '@/api/types/market-ecommerce'
import { apiClient } from './client'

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
}