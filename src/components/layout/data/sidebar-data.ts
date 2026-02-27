import {
  LayoutDashboard,
  UsersIcon,
  ListIcon,
  UserCheck2,
  ExternalLinkIcon,
  Calendar1Icon,
  Bell,
  HelpCircle,
  Palette,
  Settings,
  Wrench,
  WifiSyncIcon,
  FilesIcon,
  LogsIcon,
  AppWindowMacIcon,
  LampDeskIcon,
  TicketCheckIcon,
  CalendarOffIcon,
  CalendarDays,
  StarIcon,
  NewspaperIcon,
  NotebookPenIcon,
  TagIcon,
  CogIcon,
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
          title: 'Home',
          url: '/',
          icon: LayoutDashboard,
        },
        {
          title: 'Users',
          icon: UsersIcon,
          url: '/users',
        },
        {
          title: 'Verification',
          icon: UserCheck2,
          url: '/verification-center',
        },
        {
          title: 'Moderation',
          icon: ListIcon,
          url: '/moderation',
        },
        {
          title: 'Content',
          icon: FilesIcon,
          items: [
            {
              title: 'Featured',
              url: '/content/featured',
              icon: StarIcon,
            },
            {
              title: 'Knowledge Hub',
              url: '/content/knowledge-hub',
              icon: NewspaperIcon,
            },
            {
              title: 'Categories',
              url: '/content/categories',
              icon: ListIcon,
            },
            {
              title: 'Skills',
              url: '/content/skills',
              icon: NotebookPenIcon,
            },
            {
              title: 'Tags',
              url: '/content/tags',
              icon: TagIcon,
            }
          ],
        },
        {
          title: 'Marketplace',
          icon: ExternalLinkIcon,
          url: '/jobs-marketplace',
        },
        {
          title: 'Events',
          icon: Calendar1Icon,
          items: [
            {
              title: 'Events',
              url: '/events',
              icon: CalendarDays,
            },
            {
              title: 'Flagged Events',
              url: '/events/flagged',
              icon: CalendarOffIcon,
            },
            {
              title: 'Ticket Settings',
              url: '/events/ticket-settings',
              icon: TicketCheckIcon,
            },
          ]
        },
        {
          title: 'Support',
          icon: AppWindowMacIcon,
          items: [
            {
              title: 'Helpdesk',
              url: '/support',
              icon: LampDeskIcon,
            },
            {
              title: 'Broadcasts',
              url: '/support/broadcasts',
              icon: WifiSyncIcon,
            },
            {
              title: 'Templates',
              url: '/support/templates',
              icon: FilesIcon,
            },
            {
              title: 'Audit Logs',
              url: '/support/audit-logs',
              icon: LogsIcon,
            },
            {
              title: 'System Status',
              url: '/support/system-status',
              icon: AppWindowMacIcon,
            }
          ]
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
              title: 'App settings',
              url: '/settings',
              icon: CogIcon,
            },
            {
              title: 'Access Control',
              url: '/settings/access-control',
              icon: Wrench,
            },
            {
              title: 'Security',
              url: '/settings/security',
              icon: Palette,
            },
            {
              title: 'Export Data',
              url: '/settings/export-data',
              icon: Bell,
            }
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
