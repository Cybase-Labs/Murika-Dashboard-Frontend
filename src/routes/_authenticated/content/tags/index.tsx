import { TagsHome } from '@/features/content/tags'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/content/tags/')({
  component: TagsHome,
})
