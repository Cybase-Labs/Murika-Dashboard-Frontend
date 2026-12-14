import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { UsersPage } from '@/features/users'
import { EStatus } from '@/api/types/common'
import { EUserRole } from '@/api/types/auth'
import { EProfileUserType } from '@/api/types/portfolio'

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
  // Profile management table filters
  search: z.string().optional().catch(''),
  email: z.string().optional().catch(''),
  profile_status: z
    .array(
      z.union([
        z.literal(EStatus.ACTIVE),
        z.literal(EStatus.INACTIVE),
        z.literal(EStatus.DELETED),
      ])
    )
    .optional()
    .catch([]),
  user_type: z
    .array(z.enum(Object.values(EProfileUserType) as [string, ...string[]]))
    .optional()
    .catch([]),
  profile_completed: z
    .array(z.enum(['true', 'false']))
    .optional()
    .catch([]),
  start_date: z.string().optional().catch(''),
  end_date: z.string().optional().catch(''),
})

export const Route = createFileRoute('/_authenticated/users/')({
  validateSearch: usersSearchSchema,
  component: UsersPage,
})
