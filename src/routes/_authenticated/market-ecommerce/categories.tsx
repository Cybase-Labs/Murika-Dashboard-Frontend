// src/routes/_authenticated/market-ecommerce/categories.tsx

import { createFileRoute } from '@tanstack/react-router'
import { MarketEcommerceCategoriesPage } from '@/features/market-ecommerce/categories'

export const Route = createFileRoute('/_authenticated/market-ecommerce/categories')({
  component: MarketEcommerceCategoriesPage,
})
