import { NewResourcePage } from '@/features/content/resources/new-resource'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/_authenticated/content/resources/new-resource',
)({
  component: NewResourcePage,
})
