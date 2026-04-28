// src/api/types/market-ecommerce.ts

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

export type ApiResponse<T> = {
  statusCode: number
  message: string
  data: T
}