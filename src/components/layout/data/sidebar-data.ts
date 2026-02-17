import {
  LayoutDashboard,
  Monitor,
  HelpCircle,
  BookOpenText,
  Bell,
  Palette,
  Settings,
  Wrench,
  UserCog,
  User2,
  UsersIcon,
  BookUserIcon,
  ListIcon,
  UserCheck2,
  BookAIcon,
  GraduationCapIcon,
  ExternalLinkIcon,
} from 'lucide-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: 'satnaing',
    email: 'satnaingdev@gmail.com',
    avatar: '/avatars/shadcn.jpg',
  },
  teams: [],
  navGroups: [
    {
      title: 'General',
      items: [
        {
          title: 'Dashboard',
          url: '/',
          icon: LayoutDashboard,
        },
        {
          title: 'Users',
          url: '/users',
          icon: User2,
        },
        {
          title: 'Portfolios',
          icon: BookUserIcon,
          items: [
            {
              title: 'Profiles',
              url: '/profiles',
              icon: UsersIcon,
            },
            {
              title: 'Categories',
              url: '/profiles/categories',
              icon: ListIcon,
            },
            {
              title: 'Skills',
              url: '/profiles/skills',
              icon: GraduationCapIcon,
            },
            {
              title: 'Media Platforms',
              url: '/profiles/media-platforms',
              icon: ExternalLinkIcon,
            },
            {
              title: 'Verification',
              url: '/profiles/verification',
              icon: UserCheck2,
            },
            {
              title: 'Legal Documents',
              url: '/profiles/legal-documents',
              icon: BookAIcon,
            }
          ],
        },
        {
          title: 'Resources',
          url: '/resources',
          icon: BookOpenText,
        },
      ],
    },
    {
      title: 'Other',
      items: [
        {
          title: 'Settings',
          icon: Settings,
          items: [
            {
              title: 'Profile',
              url: '/settings',
              icon: UserCog,
            },
            {
              title: 'Account',
              url: '/settings/account',
              icon: Wrench,
            },
            {
              title: 'Appearance',
              url: '/settings/appearance',
              icon: Palette,
            },
            {
              title: 'Notifications',
              url: '/settings/notifications',
              icon: Bell,
            },
            {
              title: 'Display',
              url: '/settings/display',
              icon: Monitor,
            },
          ],
        },
        {
          title: 'Help Center',
          url: '/help-center',
          icon: HelpCircle,
        },
      ],
    },
  ],
}
