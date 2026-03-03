import { EditResourcePage } from '@/features/content/resources/edit-resource'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/_authenticated/content/resources/$resourceId/edit',
)({
  component: EditResourcePage,
})
