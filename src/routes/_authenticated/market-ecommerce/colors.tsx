// src/routes/_authenticated/market-ecommerce/colors.tsx

import { createFileRoute } from '@tanstack/react-router'
import { MarketEcommerceColorsPage } from '@/features/market-ecommerce/colors'

export const Route = createFileRoute('/_authenticated/market-ecommerce/colors')({
  component: MarketEcommerceColorsPage,
})