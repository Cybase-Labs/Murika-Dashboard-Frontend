import { KnowledgeHubHome } from '@/features/content/resources'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/content/resources/')({
  component: KnowledgeHubHome,
})