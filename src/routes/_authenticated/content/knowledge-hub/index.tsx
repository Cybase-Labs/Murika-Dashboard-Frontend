import { KnowledgeHubHome } from '@/features/content/knowledge-hub'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/content/knowledge-hub/')({
  component: KnowledgeHubHome,
})