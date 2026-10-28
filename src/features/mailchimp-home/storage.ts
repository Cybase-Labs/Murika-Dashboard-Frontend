import { initialAudienceTags, initialCampaigns } from './data'
import type { AudienceTag, Campaign } from './types'

const CAMPAIGNS_KEY = 'murika-campaigns-v2'
const LEGACY_CAMPAIGNS_KEY = 'murika-mailchimp-drafts'
const TAGS_KEY = 'murika-audience-tags-v1'

function isCampaign(value: unknown): value is Campaign {
  if (!value || typeof value !== 'object') return false

  const campaign = value as Partial<Campaign>
  const isOptionalString = (field: unknown) =>
    field === undefined || typeof field === 'string'
  const isValidDate = (field: unknown) =>
    typeof field === 'string' && !Number.isNaN(new Date(field).getTime())
  const isOptionalValidDate = (field: unknown) =>
    field === undefined || isValidDate(field)

  return (
    typeof campaign.id === 'string' &&
    typeof campaign.name === 'string' &&
    (campaign.type === 'regular' ||
      campaign.type === 'multivariate' ||
      campaign.type === 'automation' ||
      campaign.type === 'transactional') &&
    typeof campaign.subject === 'string' &&
    typeof campaign.previewText === 'string' &&
    typeof campaign.body === 'string' &&
    typeof campaign.fromName === 'string' &&
    typeof campaign.fromEmail === 'string' &&
    typeof campaign.replyToEmail === 'string' &&
    typeof campaign.audienceId === 'string' &&
    typeof campaign.audienceName === 'string' &&
    typeof campaign.recipients === 'number' &&
    Number.isFinite(campaign.recipients) &&
    isValidDate(campaign.createdAt) &&
    isValidDate(campaign.updatedAt) &&
    isOptionalValidDate(campaign.scheduledFor) &&
    isOptionalValidDate(campaign.sentAt) &&
    typeof campaign.openRate === 'number' &&
    Number.isFinite(campaign.openRate) &&
    typeof campaign.clickRate === 'number' &&
    Number.isFinite(campaign.clickRate) &&
    typeof campaign.folder === 'string' &&
    Array.isArray(campaign.tags) &&
    campaign.tags.every((tag) => typeof tag === 'string') &&
    isOptionalString(campaign.templateId) &&
    (campaign.status === 'draft' ||
      campaign.status === 'sending' ||
      campaign.status === 'scheduled' ||
      campaign.status === 'sent' ||
      campaign.status === 'failed' ||
      campaign.status === 'cancelled')
  )
}

function migrateLegacyCampaigns(value: unknown): Campaign[] | null {
  if (!Array.isArray(value)) return null

  const now = new Date().toISOString()
  const migrated = value.flatMap((item): Campaign[] => {
    if (!item || typeof item !== 'object') return []
    const draft = item as Record<string, unknown>
    if (
      typeof draft.id !== 'string' ||
      typeof draft.name !== 'string' ||
      typeof draft.subject !== 'string' ||
      typeof draft.body !== 'string'
    ) {
      return []
    }

    return [
      {
        id: draft.id,
        name: draft.name,
        type: 'regular',
        status: 'draft',
        subject: draft.subject,
        previewText: '',
        body: draft.body,
        fromName: 'Murika',
        fromEmail: 'hello@murika.rw',
        replyToEmail: 'hello@murika.rw',
        audienceId: 'community',
        audienceName: 'Murika community',
        recipients: 135,
        createdAt: now,
        updatedAt: now,
        openRate: 0,
        clickRate: 0,
        folder: 'Drafts',
        tags: [],
      },
    ]
  })

  return migrated.length ? migrated : null
}

export function loadCampaigns(): Campaign[] {
  if (typeof window === 'undefined') return initialCampaigns

  try {
    const saved = JSON.parse(
      window.localStorage.getItem(CAMPAIGNS_KEY) || 'null'
    )
    if (Array.isArray(saved) && saved.every(isCampaign)) return saved

    const legacy = JSON.parse(
      window.localStorage.getItem(LEGACY_CAMPAIGNS_KEY) || 'null'
    )
    const migrated = migrateLegacyCampaigns(legacy)
    if (migrated) return [...migrated, ...initialCampaigns]
  } catch {
    // Fall back to the safe starter data if browser storage is unavailable.
  }

  return initialCampaigns
}

export function saveCampaigns(campaigns: Campaign[]) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(CAMPAIGNS_KEY, JSON.stringify(campaigns))
  } catch {
    // State remains available for the current session.
  }
}

function isAudienceTag(value: unknown): value is AudienceTag {
  if (!value || typeof value !== 'object') return false
  const tag = value as Partial<AudienceTag>
  return (
    typeof tag.id === 'string' &&
    typeof tag.name === 'string' &&
    typeof tag.contacts === 'number' &&
    Number.isFinite(tag.contacts) &&
    typeof tag.createdAt === 'string' &&
    !Number.isNaN(new Date(tag.createdAt).getTime())
  )
}

export function loadAudienceTags(): AudienceTag[] {
  if (typeof window === 'undefined') return initialAudienceTags

  try {
    const saved = JSON.parse(window.localStorage.getItem(TAGS_KEY) || 'null')
    if (Array.isArray(saved) && saved.every(isAudienceTag)) return saved
  } catch {
    // Fall back to the safe starter data if browser storage is unavailable.
  }

  return initialAudienceTags
}

export function saveAudienceTags(tags: AudienceTag[]) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(TAGS_KEY, JSON.stringify(tags))
  } catch {
    // State remains available for the current session.
  }
}
