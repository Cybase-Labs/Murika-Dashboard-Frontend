export type CampaignType = 'REGULAR' | 'AUTOMATION' | 'TRANSACTIONAL'

export type CampaignTargetingType = 'ALL' | 'FILTERED'

export type CampaignStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'SENDING'
  | 'SENT'
  | 'FAILED'
  | 'CANCELLED'
  | 'ARCHIVED'
  | (string & {})

export type CampaignRecipientStatus =
  | 'PENDING'
  | 'QUEUED'
  | 'SENT'
  | 'DELIVERED'
  | 'BOUNCED'
  | 'FAILED'
  | 'OPENED'
  | 'CLICKED'
  | 'UNSUBSCRIBED'
  | (string & {})

export type CampaignEditorJson = Record<string, unknown>

export interface CampaignTrackingDTO extends Record<string, unknown> {
  openTracking?: boolean
  clickTracking?: boolean
}

/** Request shape documented as CampaignTargetingDto in the Murika Swagger spec. */
export interface CampaignTargetingDTO {
  type?: CampaignTargetingType
  tagIds?: string[]
  excludeTagIds?: string[]
  segmentIds?: string[]
  excludeSegmentIds?: string[]
  contactIds?: string[]
  excludeContactIds?: string[]
}

/** Request shape documented as CreateCampaignDto in the Murika Swagger spec. */
export interface CreateCampaignDTO {
  name: string
  type?: CampaignType
  folder?: string
  audienceId: string
  targeting?: CampaignTargetingDTO
  senderName: string
  senderEmail: string
  replyToEmail: string
  subject?: string
  previewText?: string
  html?: string
  plainText?: string
  editorJson?: CampaignEditorJson
  templateId?: string
  tracking?: CampaignTrackingDTO
}

/** Every UpdateCampaignDto field is optional in the Murika Swagger spec. */
export type UpdateCampaignDTO = Partial<CreateCampaignDTO>

/** Request shape documented as TestCampaignDto in the Murika Swagger spec. */
export interface TestCampaignDTO {
  email: string
  personalization?: Record<string, unknown>
}

/** Request shape documented as ScheduleCampaignDto in the Murika Swagger spec. */
export interface ScheduleCampaignDTO {
  scheduledAt: string
}

export interface CampaignCalendarParams {
  from: string
  to: string
  audienceId: string
}

/**
 * Campaign success responses are not described by a response schema in Swagger.
 * These fields cover the request contract plus common server-generated values,
 * while the index signature preserves future backend fields.
 */
export interface CampaignDTO extends Record<string, unknown> {
  id: string
  name: string
  type: CampaignType
  status: CampaignStatus
  folder?: string | null
  audienceId?: string | null
  audience?: AudienceDTO | null
  targeting?: CampaignTargetingDTO | null
  senderName?: string | null
  senderEmail?: string | null
  replyToEmail?: string | null
  subject?: string | null
  previewText?: string | null
  html?: string | null
  plainText?: string | null
  editorJson?: CampaignEditorJson | null
  templateId?: string | null
  tracking?: CampaignTrackingDTO | null
  recipientCount?: number
  analytics?: {
    recipients?: number
    sent?: number
    delivered?: number
    failed?: number
  }
  createdAt?: string
  updatedAt?: string
  scheduledAt?: string | null
  sentAt?: string | null
}

/** Minimal audience shape used by the campaign composer. */
export interface AudienceDTO extends Record<string, unknown> {
  id: string
  name: string
  description?: string | null
  defaultSenderName?: string | null
  defaultSenderEmail?: string | null
  replyToEmail?: string | null
  contactCount?: number
  createdAt?: string
  updatedAt?: string
}

export interface CreateAudienceDTO {
  name: string
  description?: string | null
  defaultSenderName?: string | null
  defaultSenderEmail?: string | null
  replyToEmail?: string | null
}

export type UpdateAudienceDTO = Partial<CreateAudienceDTO>

export interface MarketingContactDTO extends Record<string, unknown> {
  id: string
  email?: string | null
  firstName?: string | null
  lastName?: string | null
  fullName?: string | null
  status?: string | null
  createdAt?: string | null
  updatedAt?: string | null
}

export interface MarketingContactPageDTO {
  items: MarketingContactDTO[]
  page: number
  limit: number
  total: number
  pages: number
}

export interface CampaignRecipientDTO extends Record<string, unknown> {
  id?: string
  contactId?: string
  email?: string
  firstName?: string | null
  lastName?: string | null
  name?: string | null
  status?: CampaignRecipientStatus
  sentAt?: string | null
  deliveredAt?: string | null
  openedAt?: string | null
  clickedAt?: string | null
}

export interface CampaignRecipientPreviewDTO extends Record<string, unknown> {
  recipients: CampaignRecipientDTO[]
  total: number
  finalSendable?: number
  totalMatched?: number
  duplicatesRemoved?: number
  unsubscribedExcluded?: number
  invalidEmailExcluded?: number
  suppressedExcluded?: number
  targetingExcluded?: number
  unverifiedEmailExcluded?: number
}

/** Row returned by GET /marketing/campaigns/:id/analytics/activity. */
export interface CampaignRecipientActivityDTO extends Record<string, unknown> {
  recipientId: string
  email: string
  firstName?: string | null
  lastName?: string | null
  status?: CampaignRecipientStatus
  opens?: number
  clicks?: number
  unsubscribes?: number
  lastOpenedAt?: string | null
  lastClickedAt?: string | null
  unsubscribedAt?: string | null
}

export interface CampaignRecipientActivityPageDTO {
  items: CampaignRecipientActivityDTO[]
  total: number
  page: number
  limit: number
  pages: number
}

export type CampaignRecipientActivityFilter =
  | 'ALL'
  | 'OPENED'
  | 'CLICKED'
  | 'UNSUBSCRIBED'
  | 'NOT_OPENED'
  | 'NOT_CLICKED'
  | 'BOUNCED'
  | 'FAILED'

export interface CampaignChecklistItemDTO extends Record<string, unknown> {
  key: string
  label: string
  complete: boolean
  message?: string
}

export interface CampaignChecklistDTO extends Record<string, unknown> {
  ready: boolean
  items: CampaignChecklistItemDTO[]
}

export interface CampaignReportDTO extends Record<string, unknown> {
  campaignId?: string
  status?: CampaignStatus
  totalRecipients?: number
  queued?: number
  sent?: number
  delivered?: number
  bounced?: number
  failed?: number
  opened?: number
  clicked?: number
  unsubscribed?: number
  openRate?: number
  clickRate?: number
  createdAt?: string
  updatedAt?: string
}

export interface CampaignActionResultDTO extends Record<string, unknown> {
  success: boolean
  message?: string
  campaign?: CampaignDTO
}

export type EmailTemplateFormat = 'DESIGN' | 'HTML'

export interface EmailTemplateDTO extends Record<string, unknown> {
  id: string
  name: string
  category?: string | null
  folder?: string | null
  format: EmailTemplateFormat
  editorJson?: CampaignEditorJson | null
  html?: string | null
  plainText?: string | null
  createdAt?: string
  updatedAt?: string
}

/** Request shape documented as CreateTemplateDto in the Murika Swagger spec. */
export interface CreateTemplateDTO {
  name: string
  category?: string
  folder?: string
  format?: EmailTemplateFormat
  editorJson: CampaignEditorJson
  html: string
  plainText?: string
}

/** Every UpdateTemplateDto field is optional in the Murika Swagger spec. */
export type UpdateTemplateDTO = Partial<CreateTemplateDTO>

export interface MarketingApiEnvelope<T> {
  data: T
  message?: string
  statusCode?: number
  success?: boolean
}

// Aliases keep the exported names aligned with the casing used in Swagger.
export type CampaignTargetingDto = CampaignTargetingDTO
export type CreateCampaignDto = CreateCampaignDTO
export type UpdateCampaignDto = UpdateCampaignDTO
export type TestCampaignDto = TestCampaignDTO
export type ScheduleCampaignDto = ScheduleCampaignDTO
export type CreateTemplateDto = CreateTemplateDTO
export type UpdateTemplateDto = UpdateTemplateDTO
