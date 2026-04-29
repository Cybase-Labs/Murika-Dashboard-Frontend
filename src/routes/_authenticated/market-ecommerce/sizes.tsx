// src/routes/_authenticated/market-ecommerce/sizes.tsx

import { createFileRoute } from '@tanstack/react-router'
import { MarketEcommerceSizesPage } from '@/features/market-ecommerce/sizes'

export const Route = createFileRoute('/_authenticated/market-ecommerce/sizes')({
  component: MarketEcommerceSizesPage,
})