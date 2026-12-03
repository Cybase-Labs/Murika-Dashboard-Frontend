import type {
  AudienceDTO,
  CampaignDTO,
  CampaignType as ApiCampaignType,
  CreateCampaignDTO,
  UpdateCampaignDTO,
} from '@/api/types/campaigns'
import { normalizeTemplateBlocks } from './template-document'
import type {
  Campaign,
  CampaignAudience,
  CampaignCreateInput,
  CampaignStatus,
  CampaignType,
} from './types'

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function readString(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) return value
  }

  return undefined
}

function readNumber(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'number' && Number.isFinite(value)) return value
    if (typeof value === 'string' && value.trim()) {
      const parsed = Number(value)
      if (Number.isFinite(parsed)) return parsed
    }
  }

  return undefined
}

function normalizeRate(value: number | undefined) {
  if (value === undefined || value < 0) return 0
  return value > 0 && value <= 1 ? value * 100 : value
}

function safeDate(value: unknown, fallback: string) {
  if (typeof value !== 'string') return fallback
  return Number.isNaN(new Date(value).getTime()) ? fallback : value
}

function stripHtml(value: string) {
  return value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .trim()
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function textToHtml(value: string) {
  return value
    .trim()
    .split(/\n{2,}/)
    .filter(Boolean)
    .map(
      (paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, '<br>')}</p>`
    )
    .join('')
}

function toUiType(value: ApiCampaignType): CampaignType {
  if (value === 'AUTOMATION') return 'automation'
  if (value === 'TRANSACTIONAL') return 'transactional'
  return 'regular'
}

function toApiType(value: CampaignType): ApiCampaignType {
  if (value === 'automation') return 'AUTOMATION'
  if (value === 'transactional') return 'TRANSACTIONAL'
  return 'REGULAR'
}

function toUiStatus(campaign: CampaignDTO): CampaignStatus {
  const value = String(campaign.status ?? '').toUpperCase()

  if (['SENT', 'DELIVERED', 'COMPLETED'].includes(value)) return 'sent'
  if (['SENDING', 'QUEUED', 'PROCESSING', 'IN_PROGRESS'].includes(value))
    return 'sending'
  if (value === 'SCHEDULED') return 'scheduled'
  if (value === 'FAILED') return 'failed'
  if (['CANCELLED', 'CANCELED', 'ARCHIVED'].includes(value)) return 'cancelled'
  if (campaign.sentAt) return 'sent'
  if (campaign.scheduledAt) return 'scheduled'
  return 'draft'
}

function toUiFolder(campaign: CampaignDTO, status: CampaignStatus) {
  const folder = campaign.folder?.trim()
  if (folder && !/^drafts?$/i.test(folder)) return folder

  if (status === 'sending') return 'Sending'
  if (status === 'sent') return 'Sent'
  if (status === 'scheduled') return 'Scheduled'
  if (status === 'failed') return 'Failed'
  if (status === 'cancelled') return 'Cancelled'
  return folder || 'Unfiled'
}

function readTags(value: unknown) {
  if (!Array.isArray(value)) return []

  return value.flatMap((item) => {
    if (typeof item === 'string') return [item]
    if (!isRecord(item)) return []
    const label = readString(item, 'name', 'label', 'id')
    return label ? [label] : []
  })
}

export function toCampaignAudience(audience: AudienceDTO): CampaignAudience {
  const record = audience as Record<string, unknown>

  return {
    id: audience.id,
    name: audience.name,
    recipientCount:
      audience.contactCount ??
      readNumber(
        record,
        'recipientCount',
        'recipientsCount',
        'memberCount',
        'subscriberCount'
      ) ??
      0,
    senderName: audience.defaultSenderName ?? '',
    senderEmail: audience.defaultSenderEmail ?? '',
    replyToEmail: audience.replyToEmail ?? '',
  }
}

export function toCampaign(
  campaign: CampaignDTO,
  audiences: CampaignAudience[]
): Campaign {
  const record = campaign as Record<string, unknown>
  const now = new Date().toISOString()
  const status = toUiStatus(campaign)
  const storedAudienceId = campaign.audienceId ?? campaign.audience?.id ?? ''
  const defaultAudience = audiences[0]
  const audience =
    status === 'draft' && defaultAudience
      ? defaultAudience
      : audiences.find((item) => item.id === storedAudienceId)
  const audienceId = audience?.id ?? storedAudienceId
  const audienceChanged = Boolean(
    storedAudienceId && audienceId && storedAudienceId !== audienceId
  )
  const editorJson = isRecord(campaign.editorJson) ? campaign.editorJson : {}
  const templateBlocks =
    Array.isArray(editorJson.blocks) && editorJson.blocks.length > 0
      ? normalizeTemplateBlocks(editorJson.blocks, '', '')
      : undefined
  const report = isRecord(record.report) ? record.report : record
  const body =
    campaign.plainText ??
    readString(editorJson, 'body', 'plainText', 'plain_text') ??
    (campaign.html ? stripHtml(campaign.html) : '')
  const analyticsRecipients = campaign.analytics?.recipients
  const reportedRecipients =
    campaign.recipientCount ??
    (analyticsRecipients && analyticsRecipients > 0
      ? analyticsRecipients
      : readNumber(
          report,
          'sendableRecipients',
          'sendable_recipients',
          'selectedRecipients',
          'selected_recipients',
          'finalEligibleRecipients',
          'totalRecipients',
          'finalSendable',
          'final_sendable',
          'totalMatched',
          'total_matched',
          'delivered',
          'recipients'
        ))
  const explicitlySelectedRecipients =
    campaign.targeting?.contactIds?.length ?? 0
  const hasFilteredTargeting = Boolean(
    campaign.targeting?.type === 'FILTERED' ||
    campaign.targeting?.tagIds?.length ||
    campaign.targeting?.excludeTagIds?.length ||
    campaign.targeting?.contactIds?.length
  )

  return {
    id: campaign.id,
    name: campaign.name,
    type: toUiType(campaign.type),
    status,
    subject: campaign.subject ?? '',
    previewText: campaign.previewText ?? '',
    body,
    ...(campaign.html ? { emailHtml: campaign.html } : {}),
    ...(templateBlocks?.length ? { templateBlocks } : {}),
    fromName: campaign.senderName ?? audience?.senderName ?? '',
    fromEmail: campaign.senderEmail ?? audience?.senderEmail ?? '',
    replyToEmail: campaign.replyToEmail ?? audience?.replyToEmail ?? '',
    audienceId,
    audienceName: audience?.name ?? campaign.audience?.name ?? 'Audience',
    ...(campaign.targeting
      ? {
          targeting: {
            type: campaign.targeting.type,
            tagIds: audienceChanged ? [] : campaign.targeting.tagIds,
            excludeTagIds: audienceChanged
              ? []
              : campaign.targeting.excludeTagIds,
            contactIds: campaign.targeting.contactIds,
          },
        }
      : {}),
    recipients:
      reportedRecipients ??
      (hasFilteredTargeting
        ? explicitlySelectedRecipients
        : (audience?.recipientCount ?? 0)),
    createdAt: safeDate(campaign.createdAt, now),
    updatedAt: safeDate(campaign.updatedAt, campaign.createdAt ?? now),
    ...(campaign.scheduledAt
      ? { scheduledFor: safeDate(campaign.scheduledAt, now) }
      : {}),
    ...(campaign.sentAt ? { sentAt: safeDate(campaign.sentAt, now) } : {}),
    openRate: normalizeRate(readNumber(report, 'openRate', 'open_rate')),
    clickRate: normalizeRate(readNumber(report, 'clickRate', 'click_rate')),
    folder: toUiFolder(campaign, status),
    tags: readTags(record.tags),
    ...(campaign.templateId
      ? { templateId: campaign.templateId }
      : readString(editorJson, 'templateKey', 'templateId')
        ? {
            templateId: readString(editorJson, 'templateKey', 'templateId'),
          }
        : {}),
  }
}

export function toCreateCampaignDto(
  input: CampaignCreateInput
): CreateCampaignDTO {
  if (!input.audienceId) {
    throw new TypeError('An audience is required by the campaign API')
  }

  return {
    name: input.name.trim(),
    type: toApiType(input.type),
    folder: 'Drafts',
    audienceId: input.audienceId,
    targeting: { type: 'FILTERED', contactIds: [] },
    senderName: input.senderName.trim(),
    senderEmail: input.senderEmail.trim(),
    replyToEmail: input.senderEmail.trim(),
    tracking: { openTracking: true, clickTracking: true },
  }
}

export function toUpdateCampaignDto(campaign: Campaign): UpdateCampaignDTO {
  const localTemplateId = campaign.templateId?.trim()

  return {
    name: campaign.name.trim(),
    type: toApiType(campaign.type),
    folder: campaign.folder.trim() || undefined,
    audienceId: campaign.audienceId || undefined,
    targeting: campaign.targeting ?? { type: 'FILTERED', contactIds: [] },
    senderName: campaign.fromName.trim(),
    senderEmail: campaign.fromEmail.trim(),
    replyToEmail: campaign.fromEmail.trim(),
    subject: campaign.subject,
    previewText: campaign.previewText,
    plainText: campaign.body,
    html: campaign.emailHtml || textToHtml(campaign.body),
    editorJson: {
      version: campaign.templateBlocks?.length ? 2 : 1,
      body: campaign.body,
      ...(campaign.templateBlocks?.length
        ? { blocks: campaign.templateBlocks }
        : {}),
      ...(localTemplateId ? { templateKey: localTemplateId } : {}),
    },
    ...(localTemplateId && UUID_PATTERN.test(localTemplateId)
      ? { templateId: localTemplateId }
      : {}),
    tracking: { openTracking: true, clickTracking: true },
  }
}
