import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { UsersPage } from '@/features/users'
import { EStatus } from '@/api/types/common'
import { EUserRole } from '@/api/types/auth'

const usersSearchSchema = z.object({
  page: z.number().optional().catch(1),
  pageSize: z.number().optional().catch(10),
  // Facet filters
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
  role: z
    .array(z.enum(Object.values(EUserRole) as [string, ...string[]]))
    .optional()
    .catch([]),
  // Per-column text filter (example for username)
  username: z.string().optional().catch(''),
})

export const Route = createFileRoute('/_authenticated/users/')({
  validateSearch: usersSearchSchema,
  component: UsersPage,
})
