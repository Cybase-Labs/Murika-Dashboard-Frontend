import { NewResourcePage } from '@/features/content/knowledge-hub/new-resource'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/_authenticated/content/knowledge-hub/new-resource',
)({
  component: NewResourcePage,
})
