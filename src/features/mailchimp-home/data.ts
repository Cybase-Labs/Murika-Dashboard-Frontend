import type { AudienceTag, Campaign } from './types'

function relativeIso(days: number, hour = 9) {
  const date = new Date()
  date.setHours(hour, 0, 0, 0)
  date.setDate(date.getDate() + days)
  return date.toISOString()
}

export const initialCampaigns: Campaign[] = [
  {
    id: 'draft-1',
    name: 'Untitled campaign',
    type: 'regular',
    status: 'draft',
    subject: '',
    previewText: '',
    body: '',
    fromName: 'Murika',
    fromEmail: 'hello@murika.rw',
    replyToEmail: 'hello@murika.rw',
    audienceId: 'community',
    audienceName: 'Murika community',
    recipients: 0,
    createdAt: relativeIso(-2),
    updatedAt: relativeIso(-2),
    openRate: 0,
    clickRate: 0,
    folder: 'Drafts',
    tags: [],
  },
  {
    id: 'draft-2',
    name: 'Email Campaign - Mar...',
    type: 'regular',
    status: 'scheduled',
    subject: 'Spring update',
    previewText: 'See what is new this month.',
    body: 'A quick community update and event preview.',
    fromName: 'Murika',
    fromEmail: 'hello@murika.rw',
    replyToEmail: 'hello@murika.rw',
    audienceId: 'community',
    audienceName: 'Murika community',
    recipients: 250,
    createdAt: relativeIso(-11),
    updatedAt: relativeIso(-1),
    scheduledFor: relativeIso(2),
    openRate: 41.2,
    clickRate: 8.7,
    folder: 'Scheduled',
    tags: ['Newsletter'],
  },
  {
    id: 'draft-3',
    name: 'Member welcome note',
    type: 'regular',
    status: 'sent',
    subject: 'Welcome to Murika',
    previewText: 'We’re glad you joined.',
    body: 'Thanks for joining the community. Here is what to expect next.',
    fromName: 'Murika',
    fromEmail: 'hello@murika.rw',
    replyToEmail: 'hello@murika.rw',
    audienceId: 'members',
    audienceName: 'Members',
    recipients: 420,
    createdAt: relativeIso(-27),
    updatedAt: relativeIso(-4),
    sentAt: relativeIso(-4),
    openRate: 57.4,
    clickRate: 12.1,
    folder: 'Sent',
    tags: ['New members'],
  },
]

export const initialAudienceTags: AudienceTag[] = [
  {
    id: 'tag-community',
    name: 'Community',
    contacts: 135,
    createdAt: relativeIso(-42),
  },
  {
    id: 'tag-events',
    name: 'Events',
    contacts: 74,
    createdAt: relativeIso(-21),
  },
  {
    id: 'tag-opportunities',
    name: 'Opportunities',
    contacts: 92,
    createdAt: relativeIso(-18),
  },
  {
    id: 'tag-newsletter',
    name: 'Newsletter',
    contacts: 118,
    createdAt: relativeIso(-12),
  },
  {
    id: 'tag-new-members',
    name: 'New members',
    contacts: 31,
    createdAt: relativeIso(-5),
  },
]

export const templateCategories = [
  'All',
  'Announcement',
  'Invite to event',
  'Newsletter',
  'Sell products',
  'Thank you',
  'Welcome',
] as const
