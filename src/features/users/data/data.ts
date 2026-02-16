import { UserCheck, Users, User } from 'lucide-react'
import { EUserRole } from '@/api/types/auth'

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
