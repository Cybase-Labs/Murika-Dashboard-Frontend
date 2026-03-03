import { ViewResourcePage } from '@/features/content/resources/view-resource'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/_authenticated/content/resources/$resourceId/',
)({
  component: ViewResourcePage,
})
