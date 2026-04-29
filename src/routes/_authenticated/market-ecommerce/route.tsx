import { MarketEcommerceCategoriesPage } from '@/features/market-ecommerce/categories'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/market-ecommerce')({
  component: () => {
    return <MarketEcommerceCategoriesPage />
  },
})
