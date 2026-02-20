import { ManageCategoriesPage } from '@/features/content/categories'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/content/categories/')({
  component: ManageCategoriesPage,
})
