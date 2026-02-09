import { UserCheck, Users, User } from 'lucide-react'
import { EStatus, EUserRole } from '@/api/types/auth'

export const callTypes = new Map<EStatus, string>([
  [EStatus.ACTIVE, 'bg-teal-100/30 text-teal-900 dark:text-teal-200 border-teal-200'],
  [EStatus.INACTIVE, 'bg-neutral-300/40 border-neutral-300'],
  [
    EStatus.DELETED,
    'bg-destructive/10 dark:bg-destructive/50 text-destructive dark:text-primary border-destructive/10',
  ],
])

export const roles = [
  {
    label: 'Admin',
    value: EUserRole.ADMIN,
    icon: UserCheck,
  },
  {
    label: 'Moderator',
    value: EUserRole.MODERATOR,
    icon: Users,
  },
  {
    label: 'User',
    value: EUserRole.USER,
    icon: User,
  },
] as const
