import {
  LayoutDashboard,
  UsersIcon,
  ListIcon,
  UserCheck2,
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
  HammerIcon,
  ShoppingCart,
  UsersRound,
  MessageSquareWarning,
  SlidersHorizontal,
  Ruler,
  Brush,
  CreditCard,
  Package,
  PlayCircle,
  Radio,
  Mail,
  Megaphone,
  LayoutTemplate,
  TrophyIcon,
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
          title: 'Users & Profiles',
          icon: UsersIcon,
          url: '/users',
        },
        {
          title: 'Verification center',
          icon: UserCheck2,
          url: '/verification-center',
        },
        {
          title: 'Moderation & Reports',
          icon: ListIcon,
          url: '/moderation',
        },
        {
          title: 'Community',
          icon: UsersRound,
          items: [
            {
              title: 'Groups',
              url: '/community/groups',
              icon: UsersRound,
            },
            {
              title: 'Reports',
              url: '/community/reports',
              icon: MessageSquareWarning,
            },
            {
              title: 'Settings',
              url: '/community/settings',
              icon: SlidersHorizontal,
            },
          ],
        },
        {
          title: 'Content',
          icon: FilesIcon,
          items: [
            {
              title: 'Featured Content',
              url: '/content/featured',
              icon: StarIcon,
            },
            {
              title: 'Knowledge Hub',
              url: '/content/resources',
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
            },
            {
              title: 'Video Payments',
              url: '/payments/videos',
              icon: PlayCircle,
            },
          ],
        },
        {
          title: 'Jobs & Marketplace',
          icon: HammerIcon,
          url: '/jobs-marketplace',
        },
        {
          title: 'Challenges',
          icon: Megaphone,
          items: [
            {
              title: 'Manage Challenges',
              url: '/challenges',
              icon: Megaphone,
            },
            {
              title: 'Applications',
              url: '/challenges/applications',
              icon: UsersIcon,
            },
            {
              title: 'Submissions',
              url: '/challenges/submissions',
              icon: FilesIcon,
            },
            {
              title: 'Evaluations',
              url: '/challenges/evaluations',
              icon: StarIcon,
            },
            {
              title: 'Awards',
              url: '/challenges/awards',
              icon: TrophyIcon,
            },
            {
              title: 'Home Hero Config',
              url: '/challenges/home-hero',
              icon: Palette,
            },
            // About Hero Config disabled for now — only the Home hero section is used
            // {
            //   title: 'About Hero Config',
            //   url: '/challenges/about-hero',
            //   icon: Palette,
            // },
          ],
        },
        {
          title: 'Market Ecommerce',
          icon: ShoppingCart,
          items: [
            {
              title: 'Categories',
              url: '/market-ecommerce/categories',
              icon: ListIcon,
            },
            {
              title: 'Colors',
              url: '/market-ecommerce/colors',
              icon: Brush,
            },
            {
              title: 'Sizes',
              url: '/market-ecommerce/sizes',
              icon: Ruler,
            },
            {
              title: 'Product Payments',
              url: '/payments/products',
              icon: Package,
            },
          ],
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
            {
              title: 'Stream Payments',
              url: '/payments/events',
              icon: Radio,
            },
          ],
        },
        {
          title: 'Payments',
          icon: CreditCard,
          url: '/payments',
        },
        {
          title: 'Murika mail system',
          icon: Mail,
          items: [
            {
              title: 'Overview',
              url: '/mailchimp-dashboard?tab=home',
              icon: LayoutDashboard,
            },
            {
              title: 'Campaigns',
              url: '/mailchimp-dashboard?tab=campaigns&page=overview',
              icon: Megaphone,
              items: [
                {
                  title: 'Templates',
                  url: '/mailchimp-dashboard?tab=campaigns&page=templates',
                  icon: LayoutTemplate,
                },
              ],
            },
            {
              title: 'Audience',
              url: '/mailchimp-dashboard/audience/contacts',
              icon: UsersRound,
              items: [
                {
                  title: 'Tags',
                  url: '/mailchimp-dashboard/audience/tags',
                  icon: TagIcon,
                },
              ],
            },
          ],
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
            },
          ],
        },
      ],
    },
    {
      title: 'Settings',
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
