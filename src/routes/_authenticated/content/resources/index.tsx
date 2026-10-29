import { KnowledgeHubHome } from '@/features/content/resources'
import { EStatus } from '@/api/types/common'
import { createFileRoute } from '@tanstack/react-router'
import z from 'zod'

const resourcesSearchSchema = z.object({
  page: z.number().optional().catch(1),
  pageSize: z.number().optional().catch(10),
  search: z.string().optional().catch(''),
  status: z
    .array(
      z.union([
        z.literal(EStatus.ACTIVE),
        z.literal(EStatus.INACTIVE),
        z.literal(EStatus.DELETED),
      ])
    )
    .optional()
    .catch([]),
})

export const Route = createFileRoute('/_authenticated/content/resources/')({
  validateSearch: resourcesSearchSchema,
  component: KnowledgeHubHome,
})