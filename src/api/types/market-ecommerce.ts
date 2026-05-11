// src/api/types/market-ecommerce.ts

export type ApiResponse<T> = {
  statusCode: number
  message: string
  data: T
}

export type PaginatedApiResponse<T> = {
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

export type MarketEcommerceCategoryDTO = {
  id: string
  name: string
  description: string
  isActive: boolean
}

export type MarketEcommerceCategoryPayload = {
  name: string
  description: string
  isActive: boolean
}

export type MarketEcommerceColorDTO = {
  id: string
  name: string
}

export type MarketEcommerceColorPayload = {
  name: string
}

export type MarketEcommerceSizeDTO = {
  id: string
  name: string
}

export type MarketEcommerceSizePayload = {
  name: string
}