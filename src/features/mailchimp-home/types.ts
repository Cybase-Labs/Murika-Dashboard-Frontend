export type MailchimpTab = 'home' | 'campaigns' | 'audience'

export type CampaignPage =
  'overview' | 'create' | 'editor' | 'templates' | 'details' | 'analytics'

export type CampaignStatus =
  'draft' | 'sending' | 'scheduled' | 'sent' | 'failed' | 'cancelled'
export type CampaignType =
  'regular' | 'multivariate' | 'automation' | 'transactional'
export type CampaignView = 'list' | 'calendar'

export type CampaignAudience = {
  id: string
  name: string
  recipientCount: number
  senderName: string
  senderEmail: string
  replyToEmail: string
}

export type Campaign = {
  id: string
  name: string
  type: CampaignType
  status: CampaignStatus
  subject: string
  previewText: string
  body: string
  emailHtml?: string
  templateBlocks?: EmailTemplateBlock[]
  fromName: string
  fromEmail: string
  replyToEmail: string
  audienceId: string
  audienceName: string
  targeting?: {
    type?: 'ALL' | 'FILTERED'
    tagIds?: string[]
    excludeTagIds?: string[]
    contactIds?: string[]
  }
  recipients: number
  createdAt: string
  updatedAt: string
  scheduledFor?: string
  sentAt?: string
  openRate: number
  clickRate: number
  folder: string
  tags: string[]
  templateId?: string
}

export type CampaignCreateInput = {
  name: string
  type: CampaignType
  audienceId?: string
  senderName: string
  senderEmail: string
}

export type AudienceTag = {
  id: string
  name: string
  contacts: number
  createdAt: string
}

export type EmailTemplate = {
  id: string
  name: string
  category: string
  folder?: string
  format?: 'DESIGN' | 'HTML'
  description: string
  eyebrow: string
  headline: string
  body: string
  accent: string
  blocks: EmailTemplateBlock[]
  html: string
  plainText: string
}

export type EmailTextStyle = {
  fontFamily?: string
  fontSize?: number
  color?: string
  highlight?: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strikethrough?: boolean
}

export type EmailImageSizeMode = 'original' | 'fill' | 'scale'

export type EmailTemplateBlock =
  | ({
      id: string
      type: 'heading'
      content: string
      level: 1 | 2 | 3
      align: 'left' | 'center' | 'right'
    } & EmailTextStyle)
  | ({
      id: string
      type: 'paragraph'
      content: string
      align: 'left' | 'center' | 'right'
    } & EmailTextStyle)
  | {
      id: string
      type: 'image'
      src: string
      alt: string
      href: string
      width?: number
      sizeMode?: EmailImageSizeMode
      openInNewTab?: boolean
    }
  | {
      id: string
      type: 'button'
      label: string
      url: string
      align: 'left' | 'center' | 'right'
    }
  | {
      id: string
      type: 'divider'
    }
  | {
      id: string
      type: 'spacer'
      height: number
    }
  | ({
      id: string
      type: 'footer'
      content: string
      align: 'left' | 'center' | 'right'
    } & EmailTextStyle)

export type CampaignDraftInput = Pick<
  Campaign,
  'name' | 'type' | 'subject' | 'previewText' | 'body' | 'templateId'
>
