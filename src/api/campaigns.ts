import { apiClient } from './client'
import type {
  AudienceDTO,
  CampaignActionResultDTO,
  CampaignCalendarParams,
  CampaignChecklistDTO,
  CampaignChecklistItemDTO,
  CampaignDTO,
  CampaignRecipientActivityDTO,
  CampaignRecipientActivityFilter,
  CampaignRecipientActivityPageDTO,
  CampaignRecipientDTO,
  CampaignRecipientPreviewDTO,
  CampaignReportDTO,
  CampaignStatus,
  CampaignTargetingDTO,
  CampaignTrackingDTO,
  CampaignType,
  CreateCampaignDTO,
  CreateTemplateDTO,
  EmailTemplateDTO,
  EmailTemplateFormat,
  MarketingContactPageDTO,
  ScheduleCampaignDTO,
  TestCampaignDTO,
  UpdateAudienceDTO,
  UpdateCampaignDTO,
  UpdateTemplateDTO,
} from './types/campaigns'

const CAMPAIGNS_URL = '/v1/marketing/campaigns'
const AUDIENCES_URL = '/v1/marketing/audiences'
const CONTACTS_URL = '/v1/marketing/contacts'
const TEMPLATES_URL = '/v1/marketing/templates'

const ENVELOPE_KEYS = new Set([
  'data',
  'payload',
  'result',
  'response',
  'message',
  'statusCode',
  'status',
  'success',
  'meta',
  'pagination',
  'total',
  'totalPages',
  'page',
  'limit',
  'hasNextPage',
  'hasPrevPage',
  'timestamp',
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function hasOwn(record: Record<string, unknown>, key: string) {
  return Object.prototype.hasOwnProperty.call(record, key)
}

function isEnvelope(record: Record<string, unknown>, key: string) {
  if (!hasOwn(record, key)) return false
  if (hasOwn(record, 'statusCode') || hasOwn(record, 'success')) return true

  const keys = Object.keys(record)
  return (
    keys.length === 1 || keys.every((candidate) => ENVELOPE_KEYS.has(candidate))
  )
}

/**
 * Removes the response envelopes used across Murika services. The loop is
 * bounded so malformed or self-referential values cannot recurse forever.
 */
export function unwrapMarketingPayload(value: unknown): unknown {
  let current = value

  for (let depth = 0; depth < 6; depth += 1) {
    if (!isRecord(current)) return current

    const wrapperKey = ['data', 'payload', 'result', 'response'].find((key) =>
      isEnvelope(current as Record<string, unknown>, key)
    )
    if (!wrapperKey) return current

    const next = current[wrapperKey]
    if (next === current) return current
    current = next
  }

  return current
}

/** Finds an array in a direct response, an API envelope, or a named list. */
export function unwrapMarketingList(
  value: unknown,
  listKeys: readonly string[] = []
): unknown[] {
  let current = unwrapMarketingPayload(value)

  for (let depth = 0; depth < 6; depth += 1) {
    if (Array.isArray(current)) return current
    if (!isRecord(current)) return []

    const record = current
    const candidates = [
      ...listKeys,
      'items',
      'results',
      'data',
      'rows',
      'records',
    ]
    const key = candidates.find((candidate) => Array.isArray(record[candidate]))
    if (key) return record[key] as unknown[]

    const nestedKey = candidates.find((candidate) =>
      isRecord(record[candidate])
    )
    if (!nestedKey) return []

    current = unwrapMarketingPayload(record[nestedKey])
  }

  return []
}

function readString(
  record: Record<string, unknown>,
  ...keys: string[]
): string | undefined {
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) return value
  }
  return undefined
}

function readNumber(
  record: Record<string, unknown>,
  ...keys: string[]
): number | undefined {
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

function readBoolean(
  record: Record<string, unknown>,
  ...keys: string[]
): boolean | undefined {
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'boolean') return value
    if (value === 'true' || value === 1) return true
    if (value === 'false' || value === 0) return false
  }
  return undefined
}

function readStringArray(
  record: Record<string, unknown>,
  ...keys: string[]
): string[] | undefined {
  for (const key of keys) {
    const value = record[key]
    if (!Array.isArray(value)) continue

    return value.filter((item): item is string => typeof item === 'string')
  }
  return undefined
}

function normalizeCampaignType(value: unknown): CampaignType {
  const type = typeof value === 'string' ? value.toUpperCase() : 'REGULAR'
  if (type === 'AUTOMATION' || type === 'TRANSACTIONAL') return type
  return 'REGULAR'
}

function normalizeCampaignStatus(value: unknown): CampaignStatus {
  return typeof value === 'string' && value.trim()
    ? (value.toUpperCase() as CampaignStatus)
    : 'DRAFT'
}

function normalizeTargeting(value: unknown): CampaignTargetingDTO | undefined {
  if (!isRecord(value)) return undefined

  const type = readString(value, 'type')?.toUpperCase()
  return {
    ...(type === 'ALL' || type === 'FILTERED' ? { type } : {}),
    ...(readStringArray(value, 'tagIds', 'tag_ids') !== undefined
      ? { tagIds: readStringArray(value, 'tagIds', 'tag_ids') }
      : {}),
    ...(readStringArray(value, 'excludeTagIds', 'exclude_tag_ids') !== undefined
      ? {
          excludeTagIds: readStringArray(
            value,
            'excludeTagIds',
            'exclude_tag_ids'
          ),
        }
      : {}),
    ...(readStringArray(value, 'segmentIds', 'segment_ids') !== undefined
      ? { segmentIds: readStringArray(value, 'segmentIds', 'segment_ids') }
      : {}),
    ...(readStringArray(value, 'excludeSegmentIds', 'exclude_segment_ids') !==
    undefined
      ? {
          excludeSegmentIds: readStringArray(
            value,
            'excludeSegmentIds',
            'exclude_segment_ids'
          ),
        }
      : {}),
    ...(readStringArray(value, 'contactIds', 'contact_ids') !== undefined
      ? { contactIds: readStringArray(value, 'contactIds', 'contact_ids') }
      : {}),
    ...(readStringArray(value, 'excludeContactIds', 'exclude_contact_ids') !==
    undefined
      ? {
          excludeContactIds: readStringArray(
            value,
            'excludeContactIds',
            'exclude_contact_ids'
          ),
        }
      : {}),
  }
}

function normalizeTracking(value: unknown): CampaignTrackingDTO | undefined {
  if (!isRecord(value)) return undefined
  return {
    ...value,
    ...(readBoolean(value, 'openTracking', 'open_tracking') !== undefined
      ? {
          openTracking: readBoolean(value, 'openTracking', 'open_tracking'),
        }
      : {}),
    ...(readBoolean(value, 'clickTracking', 'click_tracking') !== undefined
      ? {
          clickTracking: readBoolean(value, 'clickTracking', 'click_tracking'),
        }
      : {}),
  }
}

export function normalizeAudience(value: unknown): AudienceDTO | null {
  const payload = unwrapMarketingPayload(value)
  if (!isRecord(payload)) return null

  const nested = payload.audience
  if (nested !== undefined && nested !== payload)
    return normalizeAudience(nested)

  const id = readString(payload, 'id', 'audienceId', 'audience_id', 'uuid')
  const name = readString(payload, 'name', 'audienceName', 'audience_name')
  if (!id || !name) return null

  return {
    ...payload,
    id,
    name,
    description: readString(payload, 'description') ?? null,
    defaultSenderName:
      readString(payload, 'defaultSenderName', 'default_sender_name') ?? null,
    defaultSenderEmail:
      readString(payload, 'defaultSenderEmail', 'default_sender_email') ?? null,
    replyToEmail: readString(payload, 'replyToEmail', 'reply_to_email') ?? null,
    ...(readNumber(
      payload,
      'contactCount',
      'contact_count',
      'contactsCount',
      'contacts_count',
      'totalContacts',
      'total_contacts'
    ) !== undefined
      ? {
          contactCount: readNumber(
            payload,
            'contactCount',
            'contact_count',
            'contactsCount',
            'contacts_count',
            'totalContacts',
            'total_contacts'
          ),
        }
      : {}),
    ...(readString(payload, 'createdAt', 'created_at')
      ? { createdAt: readString(payload, 'createdAt', 'created_at') }
      : {}),
    ...(readString(payload, 'updatedAt', 'updated_at')
      ? { updatedAt: readString(payload, 'updatedAt', 'updated_at') }
      : {}),
  }
}

export function normalizeCampaign(value: unknown): CampaignDTO | null {
  const payload = unwrapMarketingPayload(value)
  if (!isRecord(payload)) return null

  const nested = payload.campaign
  if (nested !== undefined && nested !== payload)
    return normalizeCampaign(nested)

  const id = readString(payload, 'id', 'campaignId', 'campaign_id', 'uuid')
  if (!id) return null

  const audience = normalizeAudience(payload.audience)
  const targeting = normalizeTargeting(payload.targeting)
  const tracking = normalizeTracking(payload.tracking)
  const editorJson = isRecord(payload.editorJson)
    ? payload.editorJson
    : isRecord(payload.editor_json)
      ? payload.editor_json
      : undefined

  return {
    ...payload,
    id,
    name:
      readString(payload, 'name', 'campaignName', 'campaign_name', 'title') ??
      'Untitled campaign',
    type: normalizeCampaignType(payload.type),
    status: normalizeCampaignStatus(payload.status),
    folder: readString(payload, 'folder') ?? null,
    audienceId:
      readString(payload, 'audienceId', 'audience_id') ?? audience?.id ?? null,
    audience,
    targeting: targeting ?? null,
    senderName:
      readString(
        payload,
        'senderName',
        'sender_name',
        'fromName',
        'from_name'
      ) ?? null,
    senderEmail:
      readString(
        payload,
        'senderEmail',
        'sender_email',
        'fromEmail',
        'from_email'
      ) ?? null,
    replyToEmail: readString(payload, 'replyToEmail', 'reply_to_email') ?? null,
    subject: readString(payload, 'subject') ?? null,
    previewText:
      readString(payload, 'previewText', 'preview_text', 'preheader') ?? null,
    html: readString(payload, 'html', 'htmlContent', 'html_content') ?? null,
    plainText:
      readString(payload, 'plainText', 'plain_text', 'textContent') ?? null,
    editorJson: editorJson ?? null,
    templateId: readString(payload, 'templateId', 'template_id') ?? null,
    tracking: tracking ?? null,
    ...(readNumber(
      payload,
      'recipientCount',
      'recipient_count',
      'recipientsCount',
      'recipients_count',
      'totalRecipients',
      'total_recipients',
      'finalSendable',
      'final_sendable',
      'totalMatched',
      'total_matched'
    ) !== undefined
      ? {
          recipientCount: readNumber(
            payload,
            'recipientCount',
            'recipient_count',
            'recipientsCount',
            'recipients_count',
            'totalRecipients',
            'total_recipients',
            'finalSendable',
            'final_sendable',
            'totalMatched',
            'total_matched'
          ),
        }
      : {}),
    ...(readString(payload, 'createdAt', 'created_at')
      ? { createdAt: readString(payload, 'createdAt', 'created_at') }
      : {}),
    ...(readString(payload, 'updatedAt', 'updated_at')
      ? { updatedAt: readString(payload, 'updatedAt', 'updated_at') }
      : {}),
    scheduledAt:
      readString(payload, 'scheduledAt', 'scheduled_at', 'scheduledFor') ??
      null,
    sentAt: readString(payload, 'sentAt', 'sent_at') ?? null,
  }
}

export function normalizeCampaignList(value: unknown): CampaignDTO[] {
  return unwrapMarketingList(value, ['campaigns'])
    .map(normalizeCampaign)
    .filter((campaign): campaign is CampaignDTO => campaign !== null)
}

export function normalizeAudienceList(value: unknown): AudienceDTO[] {
  return unwrapMarketingList(value, ['audiences'])
    .map(normalizeAudience)
    .filter((audience): audience is AudienceDTO => audience !== null)
}

export function normalizeContact(
  value: unknown
): import('./types/campaigns').MarketingContactDTO | null {
  const unwrapped = unwrapMarketingPayload(value)
  if (!isRecord(unwrapped)) return null

  const nested = unwrapped.contact ?? unwrapped.item ?? unwrapped.data
  const payload =
    nested !== unwrapped && isRecord(nested)
      ? { ...unwrapped, ...nested }
      : unwrapped

  const userCandidate = payload.user ?? payload.account
  const user = isRecord(userCandidate) ? userCandidate : null
  const nestedProfileCandidate =
    user?.profile ?? user?.creativeProfile ?? user?.creative_profile
  const nestedProfile = isRecord(nestedProfileCandidate)
    ? nestedProfileCandidate
    : null
  const directProfileCandidate =
    payload.profile ?? payload.creativeProfile ?? payload.creative_profile
  const directProfile = isRecord(directProfileCandidate)
    ? directProfileCandidate
    : null
  const profile =
    user || nestedProfile || directProfile
      ? { ...(user ?? {}), ...(nestedProfile ?? {}), ...(directProfile ?? {}) }
      : null

  const id = readString(
    payload,
    'id',
    'contactId',
    'contact_id',
    'marketingContactId',
    'marketing_contact_id',
    'uuid'
  )
  const email =
    readString(payload, 'email', 'emailAddress', 'email_address') ??
    (profile
      ? readString(profile, 'email', 'emailAddress', 'email_address')
      : undefined)
  if (!id || !email) return null

  const firstName =
    readString(payload, 'firstName', 'first_name', 'givenName', 'given_name') ??
    (profile
      ? readString(
          profile,
          'firstName',
          'first_name',
          'givenName',
          'given_name'
        )
      : undefined)
  const lastName =
    readString(
      payload,
      'lastName',
      'last_name',
      'familyName',
      'family_name',
      'surname'
    ) ??
    (profile
      ? readString(
          profile,
          'lastName',
          'last_name',
          'familyName',
          'family_name',
          'surname'
        )
      : undefined)
  const fullName =
    readString(
      payload,
      'fullName',
      'full_name',
      'name',
      'names',
      'officialName',
      'official_name'
    ) ??
    (profile
      ? readString(
          profile,
          'fullName',
          'full_name',
          'name',
          'names',
          'officialName',
          'official_name',
          'stageName',
          'stage_name'
        )
      : undefined) ??
    (([firstName, lastName].filter(Boolean).join(' ') || undefined) as
      string | undefined)
  const fullNameParts = fullName?.split(/\s+/).filter(Boolean) ?? []
  const resolvedFirstName = firstName ?? fullNameParts[0]
  const resolvedLastName =
    lastName ??
    (!firstName ? fullNameParts.slice(1).join(' ') || undefined : undefined)

  return {
    ...payload,
    id,
    email,
    ...(resolvedFirstName ? { firstName: resolvedFirstName } : {}),
    ...(resolvedLastName ? { lastName: resolvedLastName } : {}),
    ...(fullName ? { fullName } : {}),
    ...(readString(
      payload,
      'status',
      'subscriptionStatus',
      'subscription_status'
    )
      ? {
          status: readString(
            payload,
            'status',
            'subscriptionStatus',
            'subscription_status'
          ),
        }
      : {}),
    ...(readString(payload, 'createdAt', 'created_at')
      ? { createdAt: readString(payload, 'createdAt', 'created_at') }
      : {}),
    ...(readString(payload, 'updatedAt', 'updated_at')
      ? { updatedAt: readString(payload, 'updatedAt', 'updated_at') }
      : {}),
  }
}

/**
 * The marketing service has returned contacts inside different envelope keys
 * over time. Walk the response and keep every object that can be normalized as
 * a contact instead of treating an unfamiliar envelope as an empty list.
 */
function findContacts(
  value: unknown,
  depth = 0
): import('./types/campaigns').MarketingContactDTO[] {
  if (depth > 8 || value === null || value === undefined) return []

  if (Array.isArray(value)) {
    return value.flatMap((item) => findContacts(item, depth + 1))
  }

  if (!isRecord(value)) return []

  const contact = normalizeContact(value)
  if (contact) return [contact]

  return Object.values(value).flatMap((item) => findContacts(item, depth + 1))
}

export function normalizeContactList(
  value: unknown
): import('./types/campaigns').MarketingContactDTO[] {
  const knownList = unwrapMarketingList(value, [
    'contacts',
    'items',
    'records',
    'rows',
    'subscribers',
    'members',
  ])
    .map(normalizeContact)
    .filter(
      (contact): contact is import('./types/campaigns').MarketingContactDTO =>
        contact !== null
    )

  const contacts = knownList.length > 0 ? knownList : findContacts(value)
  const uniqueContacts = new Map<
    string,
    import('./types/campaigns').MarketingContactDTO
  >()
  for (const contact of contacts) {
    uniqueContacts.set(contact.id, contact)
  }
  return [...uniqueContacts.values()]
}

function normalizeRecipient(value: unknown): CampaignRecipientDTO | null {
  if (!isRecord(value)) return null
  const email = readString(value, 'email', 'emailAddress', 'email_address')
  const id = readString(value, 'id', 'recipientId', 'recipient_id')
  const contactId = readString(value, 'contactId', 'contact_id')
  if (!email && !id && !contactId) return null

  const status = readString(value, 'status')
  return {
    ...value,
    ...(id ? { id } : {}),
    ...(contactId ? { contactId } : {}),
    ...(email ? { email } : {}),
    ...(readString(value, 'firstName', 'first_name')
      ? { firstName: readString(value, 'firstName', 'first_name') }
      : {}),
    ...(readString(value, 'lastName', 'last_name')
      ? { lastName: readString(value, 'lastName', 'last_name') }
      : {}),
    ...(readString(value, 'name', 'fullName', 'full_name')
      ? { name: readString(value, 'name', 'fullName', 'full_name') }
      : {}),
    ...(status ? { status: status.toUpperCase() } : {}),
    ...(readString(value, 'sentAt', 'sent_at')
      ? { sentAt: readString(value, 'sentAt', 'sent_at') }
      : {}),
    ...(readString(value, 'deliveredAt', 'delivered_at')
      ? { deliveredAt: readString(value, 'deliveredAt', 'delivered_at') }
      : {}),
    ...(readString(value, 'openedAt', 'opened_at')
      ? { openedAt: readString(value, 'openedAt', 'opened_at') }
      : {}),
    ...(readString(value, 'clickedAt', 'clicked_at')
      ? { clickedAt: readString(value, 'clickedAt', 'clicked_at') }
      : {}),
  }
}

export function normalizeRecipientPreview(
  value: unknown
): CampaignRecipientPreviewDTO {  const payload = unwrapMarketingPayload(value)
  const record = isRecord(payload) ? payload : {}
  const recipientValues = Array.isArray(payload)
    ? payload
    : unwrapMarketingList(payload, ['recipients', 'contacts'])
  const recipients = recipientValues
    .map(normalizeRecipient)
    .filter(
      (recipient): recipient is CampaignRecipientDTO => recipient !== null
    )

  return {
    ...record,
    recipients,
    total:
      readNumber(
        record,
        'finalSendable',
        'final_sendable',
        'eligibleRecipients',
        'eligible_recipients',
        'eligibleCount',
        'eligible_count',
        'total',
        'count',
        'recipientCount',
        'recipient_count',
        'estimatedCount',
        'estimated_count',
        'totalMatched',
        'total_matched'
      ) ?? recipients.length,
  }
}

function normalizeRecipientActivity(
  value: unknown
): CampaignRecipientActivityDTO | null {
  if (!isRecord(value)) return null
  const recipientId = readString(value, 'recipientId', 'recipient_id', 'id')
  const email = readString(value, 'email')
  if (!recipientId && !email) return null

  const status = readString(value, 'status')?.toUpperCase()
  return {
    ...value,
    recipientId: recipientId ?? '',
    email: email ?? '',
    firstName: readString(value, 'firstName', 'first_name') ?? null,
    lastName: readString(value, 'lastName', 'last_name') ?? null,
    ...(status ? { status } : {}),
    opens: readNumber(value, 'opens', 'openCount', 'open_count') ?? 0,
    clicks: readNumber(value, 'clicks', 'clickCount', 'click_count') ?? 0,
    unsubscribes:
      readNumber(value, 'unsubscribes', 'unsubscribeCount') ?? 0,
    lastOpenedAt:
      readString(value, 'lastOpenedAt', 'last_opened_at') ?? null,
    lastClickedAt:
      readString(value, 'lastClickedAt', 'last_clicked_at') ?? null,
    unsubscribedAt:
      readString(value, 'unsubscribedAt', 'unsubscribed_at') ?? null,
  }
}

function normalizeChecklistItem(
  value: unknown,
  index: number
): CampaignChecklistItemDTO | null {
  if (!isRecord(value)) return null
  const key =
    readString(value, 'key', 'id', 'code', 'name') ?? `check-${index + 1}`

  return {
    ...value,
    key,
    label: readString(value, 'label', 'title', 'name') ?? key,
    complete:
      readBoolean(value, 'complete', 'completed', 'valid', 'passed', 'ready') ??
      false,
    ...(readString(value, 'message', 'description', 'error')
      ? { message: readString(value, 'message', 'description', 'error') }
      : {}),
  }
}

export function normalizeChecklist(value: unknown): CampaignChecklistDTO {
  const payload = unwrapMarketingPayload(value)
  const record = isRecord(payload) ? payload : {}
  const values = unwrapMarketingList(payload, ['items', 'checks', 'checklist'])
  const items = values
    .map(normalizeChecklistItem)
    .filter((item): item is CampaignChecklistItemDTO => item !== null)

  if (items.length === 0 && isRecord(payload)) {
    Object.entries(payload).forEach(([key, itemValue]) => {
      if (typeof itemValue === 'boolean') {
        items.push({ key, label: key, complete: itemValue })
      }
    })
  }

  return {
    ...record,
    items,
    ready:
      readBoolean(record, 'ready', 'canSend', 'can_send', 'valid', 'passed') ??
      (items.length > 0 && items.every((item) => item.complete)),
  }
}

export function normalizeCampaignReport(value: unknown): CampaignReportDTO {
  const payload = unwrapMarketingPayload(value)
  const outer = isRecord(payload) ? payload : {}
  const reportCandidate =
    outer.report ??
    outer.analytics ??
    outer.metrics ??
    outer.summary ??
    outer.stats
  const nested = isRecord(reportCandidate) ? reportCandidate : outer
  const campaign = isRecord(outer.campaign) ? outer.campaign : {}
  const performance = isRecord(outer.emailPerformance)
    ? outer.emailPerformance
    : {}
  const recipientActivity = isRecord(outer.recipientActivity)
    ? outer.recipientActivity
    : {}
  const recipientSummary = isRecord(recipientActivity.summary)
    ? recipientActivity.summary
    : {}
  const deliverability = isRecord(outer.deliverability)
    ? outer.deliverability
    : {}
  const additionalDetails = isRecord(outer.additionalDetails)
    ? outer.additionalDetails
    : {}
  const metrics = {
    ...campaign,
    ...additionalDetails,
    ...deliverability,
    ...recipientSummary,
    ...performance,
    ...nested,
  }

  return {
    ...outer,
    ...(readString(metrics, 'campaignId', 'campaign_id', 'id')
      ? { campaignId: readString(metrics, 'campaignId', 'campaign_id', 'id') }
      : {}),
    ...(readString(metrics, 'status')
      ? { status: normalizeCampaignStatus(metrics.status) }
      : {}),
    ...(readString(metrics, 'createdAt', 'created_at')
      ? { createdAt: readString(metrics, 'createdAt', 'created_at') }
      : {}),
    ...(readString(metrics, 'updatedAt', 'updated_at', 'generatedAt')
      ? {
          updatedAt: readString(
            metrics,
            'updatedAt',
            'updated_at',
            'generatedAt'
          ),
        }
      : {}),
    ...normalizeReportNumbers(metrics),
  }
}

function normalizeReportNumbers(
  record: Record<string, unknown>
): Pick<
  CampaignReportDTO,
  | 'totalRecipients'
  | 'queued'
  | 'sent'
  | 'delivered'
  | 'bounced'
  | 'failed'
  | 'opened'
  | 'clicked'
  | 'unsubscribed'
  | 'openRate'
  | 'clickRate'
> {
  const fields = {
    totalRecipients: [
      'totalRecipients',
      'total_recipients',
      'recipientCount',
      'recipient_count',
      'recipients',
      'selectedRecipients',
      'selected_recipients',
      'sendableRecipients',
      'sendable_recipients',
      'finalEligibleRecipients',
      'final_eligible_recipients',
      'selected',
    ],
    queued: ['queued', 'queuedCount', 'queued_count'],
    sent: ['sent', 'sentCount', 'sent_count', 'accepted'],
    delivered: [
      'delivered',
      'deliveredCount',
      'delivered_count',
      'deliveredRecipients',
      'delivered_recipients',
    ],
    bounced: ['bounced', 'bounces', 'bounceCount', 'bounce_count'],
    failed: ['failed', 'failedCount', 'failed_count'],
    opened: [
      'opened',
      'openedCount',
      'opened_count',
      'openCount',
      'open_count',
      'uniqueOpens',
      'unique_opens',
      'uniqueOpened',
      'unique_opened',
      'opens',
    ],
    clicked: [
      'clicked',
      'clickedCount',
      'clicked_count',
      'clickCount',
      'click_count',
      'uniqueClicks',
      'unique_clicks',
      'clicks',
    ],
    unsubscribed: [
      'unsubscribed',
      'unsubscribes',
      'unsubscribeCount',
      'unsubscribe_count',
    ],
    openRate: ['openRate', 'open_rate'],
    clickRate: [
      'clickRate',
      'click_rate',
      'clickThroughRate',
      'click_through_rate',
    ],
  } as const

  return Object.fromEntries(
    Object.entries(fields).flatMap(([key, aliases]) => {
      const number = readNumber(record, ...aliases)
      return number === undefined ? [] : [[key, number]]
    })
  )
}

export function normalizeCampaignAction(
  value: unknown
): CampaignActionResultDTO {
  const envelope = isRecord(value) ? value : {}
  const payload = unwrapMarketingPayload(value)
  const record = isRecord(payload) ? payload : {}
  const campaign = normalizeCampaign(record.campaign ?? record)
  const statusCode = readNumber(envelope, 'statusCode')
  const explicitSuccess =
    readBoolean(record, 'success') ?? readBoolean(envelope, 'success')

  return {
    ...record,
    success:
      explicitSuccess ??
      (statusCode === undefined || (statusCode >= 200 && statusCode < 300)),
    ...((readString(record, 'message') ?? readString(envelope, 'message'))
      ? {
          message:
            readString(record, 'message') ?? readString(envelope, 'message'),
        }
      : {}),
    ...(campaign ? { campaign } : {}),
  }
}

function normalizeTemplateFormat(value: unknown): EmailTemplateFormat {
  const format = typeof value === 'string' ? value.trim().toUpperCase() : ''
  return format === 'HTML' ? 'HTML' : 'DESIGN'
}

function readTemplateText(
  record: Record<string, unknown>,
  ...keys: string[]
): string | undefined {
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string') return value
  }
  return undefined
}

function normalizeTemplateEditorJson(
  record: Record<string, unknown>
): import('./types/campaigns').CampaignEditorJson | undefined {
  const value = record.editorJson ?? record.editor_json
  if (isRecord(value)) return value

  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value)
      if (isRecord(parsed)) return parsed
    } catch {
      // Some older responses returned invalid JSON strings. Treat them as
      // absent instead of failing the complete template list.
    }
  }

  return undefined
}

export function normalizeTemplate(value: unknown): EmailTemplateDTO | null {
  const payload = unwrapMarketingPayload(value)
  if (!isRecord(payload)) return null

  const nested = payload.template ?? payload.item ?? payload.data
  if (nested !== undefined && nested !== payload)
    return normalizeTemplate(nested)

  const id = readString(payload, 'id', 'templateId', 'template_id', 'uuid')
  if (!id) return null

  const editorJson = normalizeTemplateEditorJson(payload)

  return {
    ...payload,
    id,
    name:
      readString(payload, 'name', 'title', 'templateName', 'template_name') ??
      'Untitled template',
    category: readString(payload, 'category') ?? null,
    folder: readString(payload, 'folder') ?? null,
    format: normalizeTemplateFormat(
      payload.format ?? payload.templateFormat ?? payload.template_format
    ),
    editorJson: editorJson ?? null,
    html:
      readTemplateText(payload, 'html', 'htmlContent', 'html_content') ?? null,
    plainText:
      readTemplateText(payload, 'plainText', 'plain_text', 'text') ?? null,
    ...(readString(payload, 'createdAt', 'created_at')
      ? { createdAt: readString(payload, 'createdAt', 'created_at') }
      : {}),
    ...(readString(payload, 'updatedAt', 'updated_at')
      ? { updatedAt: readString(payload, 'updatedAt', 'updated_at') }
      : {}),
  }
}

export function normalizeTemplateList(value: unknown): EmailTemplateDTO[] {
  return unwrapMarketingList(value, ['templates', 'items'])
    .map(normalizeTemplate)
    .filter((template): template is EmailTemplateDTO => template !== null)
}

function requireCampaign(value: unknown, operation: string): CampaignDTO {
  const campaign = normalizeCampaign(value)
  if (campaign) return campaign
  throw new TypeError(`Murika ${operation} response did not contain a campaign`)
}

export async function createCampaign(
  dto: CreateCampaignDTO
): Promise<CampaignDTO | null> {
  const response = await apiClient.post<unknown>(CAMPAIGNS_URL, dto)
  return normalizeCampaign(response.data)
}

export async function listCampaigns(): Promise<CampaignDTO[]> {
  const response = await apiClient.get<unknown>(CAMPAIGNS_URL)
  return normalizeCampaignList(response.data)
}

export async function getCampaignCalendar(
  params: CampaignCalendarParams
): Promise<CampaignDTO[]> {
  const response = await apiClient.get<unknown>(`${CAMPAIGNS_URL}/calendar`, {
    params,
  })
  return normalizeCampaignList(response.data)
}

export async function exportCampaignReports(): Promise<Blob> {
  const response = await apiClient.get<Blob>(
    `${CAMPAIGNS_URL}/reports/export`,
    { responseType: 'blob' }
  )
  return response.data
}

export async function getCampaign(id: string): Promise<CampaignDTO> {
  const response = await apiClient.get<unknown>(`${CAMPAIGNS_URL}/${id}`)
  return requireCampaign(response.data, 'get campaign')
}

export async function updateCampaign(
  id: string,
  dto: UpdateCampaignDTO
): Promise<CampaignDTO | null> {
  const response = await apiClient.patch<unknown>(`${CAMPAIGNS_URL}/${id}`, dto)
  return normalizeCampaign(response.data)
}

export async function deleteCampaign(
  id: string
): Promise<CampaignActionResultDTO> {
  const response = await apiClient.delete<unknown>(`${CAMPAIGNS_URL}/${id}`)
  return normalizeCampaignAction(response.data)
}

export async function duplicateCampaign(
  id: string
): Promise<CampaignDTO | null> {
  const response = await apiClient.post<unknown>(
    `${CAMPAIGNS_URL}/${id}/duplicate`
  )
  return normalizeCampaign(response.data)
}

export async function sendCampaignTest(
  id: string,
  dto: TestCampaignDTO
): Promise<CampaignActionResultDTO> {
  const response = await apiClient.post<unknown>(
    `${CAMPAIGNS_URL}/${id}/test`,
    dto
  )
  return normalizeCampaignAction(response.data)
}

export async function previewCampaignRecipients(
  id: string
): Promise<CampaignRecipientPreviewDTO> {
  const response = await apiClient.post<unknown>(
    `${CAMPAIGNS_URL}/${id}/recipients/preview`
  )
  return normalizeRecipientPreview(response.data)
}

export async function getCampaignChecklist(
  id: string
): Promise<CampaignChecklistDTO> {
  const response = await apiClient.get<unknown>(
    `${CAMPAIGNS_URL}/${id}/checklist`
  )
  return normalizeChecklist(response.data)
}

export async function sendCampaign(
  id: string
): Promise<CampaignActionResultDTO> {
  const response = await apiClient.post<unknown>(`${CAMPAIGNS_URL}/${id}/send`)
  return normalizeCampaignAction(response.data)
}

export async function scheduleCampaign(
  id: string,
  dto: ScheduleCampaignDTO
): Promise<CampaignActionResultDTO> {
  const response = await apiClient.post<unknown>(
    `${CAMPAIGNS_URL}/${id}/schedule`,
    dto
  )
  return normalizeCampaignAction(response.data)
}

export async function cancelCampaign(
  id: string
): Promise<CampaignActionResultDTO> {
  const response = await apiClient.post<unknown>(
    `${CAMPAIGNS_URL}/${id}/cancel`
  )
  return normalizeCampaignAction(response.data)
}

export async function listCampaignRecipients(
  id: string
): Promise<CampaignRecipientDTO[]> {
  const response = await apiClient.get<unknown>(
    `${CAMPAIGNS_URL}/${id}/recipients`
  )
  return normalizeRecipientPreview(response.data).recipients
}

export async function listCampaignRecipientActivity(
  id: string,
  options: {
    activity?: CampaignRecipientActivityFilter
    page?: number
    limit?: number
  } = {}
): Promise<CampaignRecipientActivityPageDTO> {
  const page = Math.max(1, Math.floor(options.page ?? 1))
  const limit = Math.min(200, Math.max(1, Math.floor(options.limit ?? 200)))
  const response = await apiClient.get<unknown>(
    `${CAMPAIGNS_URL}/${id}/analytics/activity`,
    {
      params: {
        ...(options.activity && options.activity !== 'ALL'
          ? { activity: options.activity }
          : {}),
        page,
        limit,
      },
    }
  )
  const items = unwrapMarketingList(response.data, ['data', 'items'])
    .map(normalizeRecipientActivity)
    .filter(
      (item): item is CampaignRecipientActivityDTO => item !== null
    )
  const root = isRecord(response.data) ? response.data : {}
  const nested = isRecord(root.data) ? root.data : {}
  const meta = { ...root, ...nested }
  const total =
    readNumber(meta, 'total', 'total_items', 'totalItems', 'count') ??
    items.length
  const pages =
    readNumber(meta, 'totalPages', 'total_pages', 'pages') ??
    Math.max(1, Math.ceil(total / limit))

  return {
    items,
    total,
    page: readNumber(meta, 'page') ?? page,
    limit: readNumber(meta, 'limit') ?? limit,
    pages: Math.max(1, pages),
  }
}

export async function getCampaignReport(
  id: string
): Promise<CampaignReportDTO> {
  const response = await apiClient.get<unknown>(`${CAMPAIGNS_URL}/${id}/report`)
  return normalizeCampaignReport(response.data)
}

export async function getCampaignAnalytics(
  id: string
): Promise<CampaignReportDTO> {
  const response = await apiClient.get<unknown>(
    `${CAMPAIGNS_URL}/${id}/analytics`
  )
  return normalizeCampaignReport(response.data)
}

export async function listAudiences(): Promise<AudienceDTO[]> {
  const response = await apiClient.get<unknown>(AUDIENCES_URL)
  return normalizeAudienceList(response.data)
}

export async function createAudience(
  dto: import('./types/campaigns').CreateAudienceDTO
): Promise<AudienceDTO | null> {
  const response = await apiClient.post<unknown>(AUDIENCES_URL, dto)
  return normalizeAudience(response.data)
}

export async function updateAudience(
  id: string,
  dto: UpdateAudienceDTO
): Promise<AudienceDTO | null> {
  const response = await apiClient.patch<unknown>(
    `${AUDIENCES_URL}/${encodeURIComponent(id)}`,
    dto
  )
  return normalizeAudience(response.data)
}

export async function listContacts(
  audienceId?: string
): Promise<import('./types/campaigns').MarketingContactDTO[]> {
  return (await listContactsPage(audienceId)).items
}

export async function listContactsPage(
  audienceId?: string,
  page = 1,
  limit = 50
): Promise<MarketingContactPageDTO> {
  const safePage = Math.max(1, Math.floor(page))
  const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)))
  const response = await apiClient.get<unknown>(CONTACTS_URL, {
    // Contacts change frequently. A unique URL avoids a cached 304 while also
    // keeping this a simple CORS request with no extra request headers.
    params: {
      _t: Date.now(),
      page: safePage,
      limit: safeLimit,
      ...(audienceId ? { audienceId } : {}),
    },
  })
  const items = normalizeContactList(response.data)
  const root = isRecord(response.data) ? response.data : {}
  const data = isRecord(root.data) ? root.data : {}
  const meta = {
    ...root,
    ...data,
    ...(isRecord(root.meta) ? root.meta : {}),
    ...(isRecord(root.pagination) ? root.pagination : {}),
    ...(isRecord(data.meta) ? data.meta : {}),
    ...(isRecord(data.pagination) ? data.pagination : {}),
  }
  const resolvedLimit =
    readNumber(meta, 'limit', 'pageSize', 'page_size') ?? safeLimit
  const total =
    readNumber(meta, 'total', 'totalCount', 'total_count') ??
    (safePage - 1) * resolvedLimit + items.length
  const pages =
    readNumber(meta, 'totalPages', 'total_pages', 'pages', 'pageCount') ??
    (items.length < resolvedLimit
      ? safePage
      : Math.max(safePage + 1, Math.ceil(total / resolvedLimit)))

  return {
    items,
    page: safePage,
    limit: resolvedLimit,
    total,
    pages: Math.max(1, pages),
  }
}

export async function listTemplates(): Promise<EmailTemplateDTO[]> {
  const response = await apiClient.get<unknown>(TEMPLATES_URL, {
    params: { _t: Date.now() },
  })
  return normalizeTemplateList(response.data)
}

export async function createTemplate(
  dto: CreateTemplateDTO
): Promise<EmailTemplateDTO | null> {
  const response = await apiClient.post<unknown>(TEMPLATES_URL, dto)
  return normalizeTemplate(response.data)
}

export async function getTemplate(id: string): Promise<EmailTemplateDTO> {
  const response = await apiClient.get<unknown>(`${TEMPLATES_URL}/${id}`)
  const template = normalizeTemplate(response.data)
  if (template) return template
  throw new TypeError('Murika get template response did not contain a template')
}

export async function updateTemplate(
  id: string,
  dto: UpdateTemplateDTO
): Promise<EmailTemplateDTO | null> {
  const response = await apiClient.patch<unknown>(`${TEMPLATES_URL}/${id}`, dto)
  return normalizeTemplate(response.data)
}

export async function deleteTemplate(id: string): Promise<void> {
  await apiClient.delete(`${TEMPLATES_URL}/${id}`)
}
