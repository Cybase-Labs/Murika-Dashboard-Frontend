import { ResourcesHome } from '@/features/resources'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/resources/')({
  component: ResourcesHome,
})