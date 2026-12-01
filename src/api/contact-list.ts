import { isAxiosError } from 'axios'
import type { Contact } from '@/features/mailchimp-home/contacts'
import { normalizeContactList } from './campaigns'
import { apiClient } from './client'

const base = '/v1/marketing'
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
const text = (value: unknown) => (typeof value === 'string' ? value : '')
const count = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : null
function unwrap(value: unknown): unknown {
  const row = record(value)
  return 'data' in row &&
    !(
      'total' in row ||
      'meta' in row ||
      'pagination' in row ||
      'totalPages' in row
    )
    ? row.data
    : value
}
export function contactListPage(value: unknown) {
  const unwrapped = unwrap(value)
  const row = record(unwrapped)
  const items = Array.isArray(unwrapped) ? unwrapped : (row.data ?? row.items)
  if (!Array.isArray(items))
    throw new Error('The service returned an unexpected contact list.')
  const meta = { ...record(row.pagination), ...record(row.meta), ...row }
  return {
    items: items as unknown[],
    total: count(meta.total ?? meta.totalCount),
    pages: count(meta.totalPages ?? meta.total_pages),
    limit: count(meta.limit ?? meta.pageSize),
  }
}
export function contactFromApi(value: unknown): Contact {
  const outer = record(value)
  const row = { ...outer, ...record(outer.contact) }
  const user = record(row.user ?? row.account)
  const nestedProfile = record(
    user.profile ?? user.creativeProfile ?? user.creative_profile
  )
  const profile = {
    ...user,
    ...nestedProfile,
    ...record(row.creativeProfile ?? row.creative_profile),
    ...record(row.profile),
  }
  const attributes = {
    ...record(profile.attributes),
    ...record(profile.metadata),
    ...record(row.attributes),
    ...record(row.mergeFields),
    ...record(row.merge_fields),
    ...record(row.metadata),
  }
  const status = text(
    row.subscription_status ?? row.subscriptionStatus ?? row.status
  )
  const fullName = text(
    row.fullName ??
      row.full_name ??
      row.name ??
      row.names ??
      row.displayName ??
      row.officialName ??
      row.official_name ??
      profile.fullName ??
      profile.full_name ??
      profile.name ??
      profile.names ??
      profile.displayName ??
      profile.officialName ??
      profile.official_name ??
      profile.stageName ??
      profile.stage_name ??
      attributes.fullName ??
      attributes.full_name ??
      attributes.name
  )
  const firstName = text(
    row.first_name ??
      row.firstName ??
      row.firstname ??
      row.givenName ??
      row.given_name ??
      profile.first_name ??
      profile.firstName ??
      profile.firstname ??
      profile.givenName ??
      profile.given_name ??
      attributes.first_name ??
      attributes.firstName ??
      attributes.firstname
  )
  const lastName = text(
    row.last_name ??
      row.lastName ??
      row.lastname ??
      row.familyName ??
      row.family_name ??
      row.surname ??
      profile.last_name ??
      profile.lastName ??
      profile.lastname ??
      profile.familyName ??
      profile.family_name ??
      profile.surname ??
      attributes.last_name ??
      attributes.lastName ??
      attributes.lastname
  )
  const fullNameParts = fullName.split(/\s+/).filter(Boolean)
  const fallbackFirstName = fullNameParts[0] ?? ''
  const fallbackLastName = fullNameParts.slice(1).join(' ')
  const resolvedFirstName = firstName || fallbackFirstName
  const resolvedLastName = lastName || (!firstName ? fallbackLastName : '')
  const labels: Record<string, string> = {
    SUBSCRIBED: 'Subscribed',
    UNSUBSCRIBED: 'Unsubscribed',
    NON_SUBSCRIBED: 'Non-subscribed',
    PENDING_CONFIRMATION: 'Pending confirmation',
  }
  const tags = row.tags ?? row.contact_tags ?? row.contactTags
  return {
    id:
      text(
        row.id ??
          row.contactId ??
          row.contact_id ??
          row.marketingContactId ??
          row.marketing_contact_id
      ) || undefined,
    email: text(
      row.email ??
        row.emailAddress ??
        row.email_address ??
        profile.email ??
        profile.emailAddress ??
        profile.email_address
    ),
    first: resolvedFirstName,
    last: resolvedLastName,
    address: text(row.location ?? row.address),
    phone: text(row.phone),
    birthday: text(attributes.birthday ?? row.birthday),
    company: text(attributes.company ?? row.company),
    status: labels[status] || status,
    tag: (Array.isArray(tags) ? tags : [])
      .map((value) => {
        const item = record(value)
        return text(record(item.tag).name ?? item.name)
      })
      .filter(Boolean)
      .join('|'),
    source: text(row.source),
    rating: count(row.rating) === null ? '' : String(row.rating),
    added: text(row.created_at ?? row.createdAt),
    changed: text(row.updated_at ?? row.updatedAt),
  }
}
export function contactStatsFromApi(value: unknown) {
  const row = record(unwrap(value))
  return {
    total: count(row.totalContacts ?? row.total_contacts ?? row.total),
    subscribed: count(
      row.subscribedContacts ??
        row.subscribed_contacts ??
        row.totalSubscribed ??
        row.subscribed ??
        row.emailSubscribers ??
        record(row.subscriptionCounts).SUBSCRIBED
    ),
  }
}
export function contactReadError(error: unknown) {
  if (isAxiosError(error)) {
    if (error.response?.status === 401)
      return 'Please sign in again to load contacts.'
    if (error.response?.status === 403)
      return 'An admin or moderator account is required to view these contacts.'
    if (!error.response)
      return 'Unable to reach the contact service. Please try again.'
  }
  return error instanceof Error ? error.message : 'Unable to load contacts.'
}

function responseErrorMessage(value: unknown) {
  const body = record(value)
  const message = body.message
  if (Array.isArray(message)) {
    const messages = message
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter(Boolean)
    return messages.join(' ')
  }
  return typeof message === 'string' ? message.trim() : ''
}

export function contactWriteError(error: unknown) {
  if (isAxiosError(error)) {
    const serverMessage = responseErrorMessage(error.response?.data)
    if (serverMessage) return serverMessage
    if (error.response?.status === 400)
      return 'The contact service rejected this change. Check the selected contacts and try again.'
    if (error.response?.status === 401)
      return 'Please sign in again to manage contacts.'
    if (error.response?.status === 403)
      return 'An admin or moderator account is required to manage contacts.'
    if (error.response?.status === 409)
      return 'The service could not apply this change because it conflicts with current contact data.'
    if (error.response?.status && error.response.status >= 500)
      return 'The contact service could not save this change. Please try again.'
    if (!error.response)
      return 'Unable to reach the contact service. Please try again.'
  }
  return error instanceof Error ? error.message : 'Unable to save this change.'
}

export function tagWriteError(error: unknown) {
  if (isAxiosError(error)) {
    const serverMessage = responseErrorMessage(error.response?.data)
    if (serverMessage) return serverMessage
    if (error.response?.status === 400)
      return 'The tag could not be created. Check the tag name and try again.'
    if (error.response?.status === 409)
      return 'A tag with this name already exists.'
  }
  return contactWriteError(error)
}
export type AudienceTag = {
  id: string
  name: string
  date: string
  audienceId?: string
  description?: string
  color?: string
  contactCount?: number
}

function tagListItems(value: unknown, depth = 0): unknown[] {
  if (Array.isArray(value)) return value
  if (depth >= 4)
    throw new Error('The service returned an unexpected tag list.')

  const row = record(value)
  for (const key of ['data', 'items', 'tags', 'results', 'result']) {
    if (!(key in row)) continue
    const candidate = row[key]
    if (Array.isArray(candidate)) return candidate
    if (candidate && typeof candidate === 'object')
      try {
        return tagListItems(candidate, depth + 1)
      } catch {
        /* Try the next supported response envelope. */
      }
  }

  throw new Error('The service returned an unexpected tag list.')
}

function optionalText(value: unknown) {
  const result = text(value).trim()
  return result || undefined
}

function optionalCount(value: unknown) {
  const numeric =
    typeof value === 'string' && value.trim() ? Number(value) : value
  return typeof numeric === 'number' && Number.isFinite(numeric) && numeric >= 0
    ? numeric
    : undefined
}

export function marketingTagsFromApi(value: unknown): AudienceTag[] {
  return tagListItems(value).map((value) => {
    const outer = record(value)
    const row = { ...outer, ...record(outer.tag) }
    const audienceId = optionalText(
      row.audienceId ?? row.audience_id ?? record(row.audience).id
    )
    const description = optionalText(row.description)
    const color = optionalText(row.color)
    const contactCount = optionalCount(
      row.contactCount ??
        row.contact_count ??
        row.contactsCount ??
        row.contacts_count ??
        row.totalContacts ??
        row.total_contacts ??
        record(row._count).contacts ??
        record(row.counts).contacts ??
        (Array.isArray(row.contacts) ? row.contacts.length : undefined)
    )
    const id = optionalText(row.id ?? row.tagId ?? row.tag_id)
    const name = optionalText(row.name ?? row.tagName ?? row.tag_name)

    if (!id || !name)
      throw new Error('The service returned a tag without an ID or name.')

    return {
      id,
      name,
      date: text(
        row.date ??
          row.created_at ??
          row.createdAt ??
          row.created_on ??
          row.createdOn
      ),
      ...(audienceId ? { audienceId } : {}),
      ...(description ? { description } : {}),
      ...(color ? { color } : {}),
      ...(contactCount === undefined ? {} : { contactCount }),
    }
  })
}
export type NewAudienceTag = {
  audienceId: string
  name: string
  description?: string
  color?: string
}
export type ContactExportFile = {
  blob: Blob
  filename: string
}
export type ContactPage = {
  items: Contact[]
  page: number
  limit: number
  total: number | null
  pages: number
}
export type ContactImportDelimiter = 'AUTO' | 'COMMA' | 'TAB' | 'SEMICOLON'
export type MarketingConsentPayload = {
  subscriptionStatus: 'SUBSCRIBED'
  consentSource: 'ADMIN'
  consentProof: { formVersion: string; acceptedAt: string }
}
export type BaseContactImportPayload = {
  rawText: string
  delimiter: ContactImportDelimiter
  hasHeader: boolean
  mapping: Record<string, string>
  updateExisting: boolean
  tagIds: string[]
  tagNames: string[]
}
export type ContactImportPayload = BaseContactImportPayload &
  MarketingConsentPayload
export type ContactImportParse = {
  delimiter: ContactImportDelimiter
  rowCount: number
  supportedFields: string[]
  columns: {
    index: number
    name: string
    suggestedField: string
    sample: string[]
  }[]
}
export type PredefinedSkillOption = { id: string; name: string }
export type ExistingUserImportPayload = {
  source: 'EXISTING_USERS'
  skillIds: string[]
  matchMode: 'ANY' | 'ALL'
  roleFilters?: string[]
  statusFilters?: string[]
  location?: string
  includeUserIds?: string[]
  excludeUserIds?: string[]
  tagIds?: string[]
  registeredFrom?: string
  registeredTo?: string
}
export function contactImportReference(value: unknown) {
  const row = record(value)
  return text(
    row.importId ?? row.import_id ?? row.jobId ?? row.job_id ?? row.id
  )
}
export function contactImportIsPending(value: unknown) {
  const row = record(value)
  const status = text(row.status ?? row.state)
    .trim()
    .toUpperCase()
  if (!status) return false
  return ![
    'COMPLETED',
    'COMPLETED_WITH_ERRORS',
    'SUCCESS',
    'SUCCEEDED',
    'FINISHED',
    'FAILED',
    'CANCELLED',
    'CANCELED',
  ].includes(status)
}
export type NewContact = {
  tagIds?: string[]
  email: string
  firstName?: string
  lastName?: string
  phone?: string
  location?: string
  company?: string
  birthday?: string
  metadata?: Record<string, string>
  subscriptionStatus?: 'SUBSCRIBED' | 'NON_SUBSCRIBED' | 'UNSUBSCRIBED'
  consentSource?: 'ADMIN'
  consentProof?: { formVersion: string; acceptedAt: string }
  updateExisting?: boolean
}
export const contactListApi = {
  audiences: async (signal?: AbortSignal) => {
    const response = await apiClient.get(base + '/audiences', {
      params: { status: 'ACTIVE' },
      signal,
    })
    return contactListPage(response.data).items.map((value) => {
      const row = record(value)
      if (!text(row.id)) throw new Error('An audience is missing its ID.')
      return { id: text(row.id), name: text(row.name) }
    })
  },
  stats: async (audienceId: string, signal?: AbortSignal) =>
    contactStatsFromApi(
      (
        await apiClient.get(
          `${base}/audiences/${encodeURIComponent(audienceId)}/stats`,
          { signal }
        )
      ).data
    ),
  exportContacts: async (audienceId: string): Promise<ContactExportFile> => {
    const response = await apiClient.get(
      `${base}/audiences/${encodeURIComponent(audienceId)}/contacts/export`,
      { responseType: 'blob' }
    )
    const contentType =
      text(response.headers['content-type']) || 'text/csv;charset=utf-8'
    const blob =
      response.data instanceof Blob
        ? response.data
        : new Blob([String(response.data)], { type: contentType })
    const disposition = text(response.headers['content-disposition'])
    const encodedName = disposition.match(
      /filename\*\s*=\s*UTF-8''([^;]+)/i
    )?.[1]
    const plainName = disposition.match(/filename\s*=\s*"?([^";]+)"?/i)?.[1]
    let headerName = encodedName || plainName || ''
    if (encodedName) {
      try {
        headerName = decodeURIComponent(encodedName)
      } catch {
        headerName = encodedName
      }
    }
    const safeHeaderName = headerName.split(/[\\/]/).pop()?.trim()

    return {
      blob,
      filename:
        safeHeaderName ||
        `contacts-${new Date().toISOString().slice(0, 10)}.csv`,
    }
  },
  create: async (audienceId: string, contact: NewContact) =>
    apiClient.post(base + '/contacts', contact, {
      params: { audienceId },
    }),
  tags: async (signal?: AbortSignal): Promise<AudienceTag[]> => {
    const response = await apiClient.get(base + '/tags', { signal })
    return marketingTagsFromApi(response.data)
  },
  tag: async (id: string, signal?: AbortSignal) =>
    record(
      unwrap(
        (
          await apiClient.get(`${base}/tags/${encodeURIComponent(id)}`, {
            signal,
          })
        ).data
      )
    ),
  tagContacts: async (id: string, signal?: AbortSignal): Promise<Contact[]> => {
    const contacts: Contact[] = []
    const seen = new Set<string>()

    for (let page = 1; ; page += 1) {
      const response = await apiClient.get(
        `${base}/tags/${encodeURIComponent(id)}/contacts`,
        { params: { page, limit: 100 }, signal }
      )
      const result = contactListPage(response.data)
      const rows = result.items.map(contactFromApi)

      rows.forEach((contact) => {
        const key = contact.id || contact.email.toLowerCase()
        if (!seen.has(key)) {
          seen.add(key)
          contacts.push(contact)
        }
      })

      if (!rows.length) break
      if (result.pages !== null && page >= result.pages) break
      if (result.total !== null && contacts.length >= result.total) break
      if (result.pages === null && result.total === null && rows.length < 100)
        break
    }

    return contacts
  },
  renameTag: async (id: string, name: string) =>
    apiClient.patch(`${base}/tags/${encodeURIComponent(id)}`, { name }),
  deleteTag: async (id: string) =>
    apiClient.delete(`${base}/tags/${encodeURIComponent(id)}`),
  createTag: async (tag: NewAudienceTag) => apiClient.post(base + '/tags', tag),
  importSkills: async (
    search: string,
    signal?: AbortSignal
  ): Promise<PredefinedSkillOption[]> => {
    const response = await apiClient.get(base + '/import-options/skills', {
      params: { search },
      signal,
    })
    return contactListPage(response.data).items.map((value) => {
      const row = record(value)
      const id = text(row.id ?? row.skillId ?? row.skill_id)
      const name = text(row.name ?? row.skill_name ?? row.skillName)
      if (!id || !name)
        throw new Error('The skills response is missing an ID or name.')
      return { id, name }
    })
  },
  importFilterOptions: async (audienceId: string, signal?: AbortSignal) =>
    record(
      unwrap(
        (
          await apiClient.get(base + '/filter-options', {
            params: { audienceId },
            signal,
          })
        ).data
      )
    ),
  predefinedSkills: async (
    signal?: AbortSignal
  ): Promise<PredefinedSkillOption[]> => {
    const response = await apiClient.get('/v1/skills/predefined', { signal })
    return contactListPage(response.data)
      .items.filter((value) => {
        const row = record(value)
        return row.is_active !== false && row.isActive !== false
      })
      .map((value) => {
        const row = record(value)
        const id = text(row.id)
        const name = text(row.skill_name ?? row.skillName ?? row.name)
        if (!id || !name)
          throw new Error(
            'The skills service returned a skill without an ID or name.'
          )
        return { id, name }
      })
  },
  previewExistingUserImport: async (
    audienceId: string,
    payload: ExistingUserImportPayload
  ): Promise<Record<string, unknown>> => {
    const response = await apiClient.post(
      `${base}/audiences/${encodeURIComponent(audienceId)}/imports/preview`,
      payload
    )
    const row = record(unwrap(response.data))
    if (!Object.keys(row).length)
      throw new Error('The service returned an unexpected user import preview.')
    return row
  },
  executeExistingUserImport: async (
    audienceId: string,
    payload: ExistingUserImportPayload
  ): Promise<Record<string, unknown>> => {
    const response = await apiClient.post(
      `${base}/audiences/${encodeURIComponent(audienceId)}/imports`,
      payload
    )
    const row = record(unwrap(response.data))
    if (!Object.keys(row).length)
      throw new Error('The service returned an unexpected user import result.')
    return row
  },
  importResult: async (
    importId: string,
    signal?: AbortSignal
  ): Promise<Record<string, unknown>> => {
    const response = await apiClient.get(
      `${base}/imports/${encodeURIComponent(importId)}`,
      { signal }
    )
    const row = record(unwrap(response.data))
    if (!Object.keys(row).length)
      throw new Error(
        'The service returned an unexpected import history result.'
      )
    return row
  },
  parseContactImport: async (
    audienceId: string,
    input: Pick<ContactImportPayload, 'rawText' | 'delimiter' | 'hasHeader'>
  ): Promise<ContactImportParse> => {
    const response = await apiClient.post(
      `${base}/audiences/${encodeURIComponent(audienceId)}/contact-imports/parse`,
      input
    )
    const row = record(unwrap(response.data))
    if (
      typeof row.rowCount !== 'number' ||
      !Array.isArray(row.columns) ||
      !Array.isArray(row.supportedFields)
    )
      throw new Error('The service returned an unexpected import parse result.')
    const delimiter = text(row.delimiter) as ContactImportDelimiter
    if (!['AUTO', 'COMMA', 'TAB', 'SEMICOLON'].includes(delimiter))
      throw new Error('The service returned an unsupported import delimiter.')
    return {
      delimiter,
      rowCount: row.rowCount,
      supportedFields: row.supportedFields.filter(
        (value): value is string => typeof value === 'string'
      ),
      columns: row.columns.map((value) => {
        const column = record(value)
        if (typeof column.index !== 'number')
          throw new Error(
            'The service returned an import column without an index.'
          )
        return {
          index: column.index,
          name: text(column.name),
          suggestedField: text(column.suggestedField) || 'ignore',
          sample: Array.isArray(column.sample)
            ? column.sample.filter(
                (sample): sample is string => typeof sample === 'string'
              )
            : [],
        }
      }),
    }
  },
  previewContactImport: async (
    audienceId: string,
    payload: ContactImportPayload
  ): Promise<Record<string, unknown>> => {
    const response = await apiClient.post(
      `${base}/audiences/${encodeURIComponent(audienceId)}/contact-imports/preview`,
      payload
    )
    const row = record(unwrap(response.data))
    if (!Object.keys(row).length)
      throw new Error('The service returned an unexpected import preview.')
    return row
  },
  importContacts: async (
    audienceId: string,
    payload: BaseContactImportPayload
  ): Promise<Record<string, unknown>> => {
    const response = await apiClient.post(
      `${base}/audiences/${encodeURIComponent(audienceId)}/contact-imports`,
      payload
    )
    const row = record(unwrap(response.data))
    if (!Object.keys(row).length)
      throw new Error('The service returned an unexpected import result.')
    return row
  },
  executeContactImport: async (
    audienceId: string,
    payload: ContactImportPayload
  ): Promise<Record<string, unknown>> =>
    contactListApi.importContacts(audienceId, payload),
  archive: async (contactId: string) =>
    apiClient.delete(`${base}/contacts/${encodeURIComponent(contactId)}`),
  restore: async (contactId: string) =>
    apiClient.post(
      `${base}/contacts/${encodeURIComponent(contactId)}/unarchive`
    ),
  assignTag: async (tagId: string, contactIds: string[]) =>
    apiClient.post(`${base}/tags/${encodeURIComponent(tagId)}/contacts`, {
      contactIds,
    }),
  removeTag: async (tagId: string, contactId: string) =>
    apiClient.delete(
      `${base}/tags/${encodeURIComponent(tagId)}/contacts/${encodeURIComponent(contactId)}`
    ),
  updateSubscription: async (
    email: string,
    audienceId: string,
    status: 'SUBSCRIBED' | 'UNSUBSCRIBED'
  ) =>
    apiClient.post(base + '/subscriptions', {
      email,
      audienceId,
      status,
      source: 'ADMIN',
      ...(status === 'SUBSCRIBED'
        ? {
            proof: {
              formVersion: 'admin-bulk-action',
              acceptedAt: new Date().toISOString(),
            },
          }
        : {}),
    }),
  allContacts: async (search: string, signal?: AbortSignal) => {
    const contacts: Contact[] = []
    const seen = new Set<string>()
    const limit = 100

    for (let page = 1; ; page += 1) {
      const response = await apiClient.get(base + '/contacts', {
        params: {
          page,
          limit,
          archived: 'ACTIVE',
          ...(search.trim() ? { search: search.trim() } : {}),
        },
        signal,
      })
      let result: ReturnType<typeof contactListPage>
      try {
        result = contactListPage(response.data)
      } catch {
        const items = normalizeContactList(response.data)
        result = {
          items,
          total: items.length,
          pages: 1,
          limit: items.length,
        }
      }
      const rows = result.items.map(contactFromApi)
      let added = 0

      rows.forEach((contact) => {
        const key = contact.id || contact.email.toLowerCase()
        if (key && !seen.has(key)) {
          seen.add(key)
          contacts.push(contact)
          added += 1
        }
      })

      if (!rows.length || !added) break
      if (result.pages !== null && page >= result.pages) break
      if (result.total !== null && contacts.length >= result.total) break
      if (
        result.pages === null &&
        result.total === null &&
        rows.length < (result.limit || limit)
      )
        break
    }

    const term = search.trim().toLowerCase()

    if (!term) return contacts
    return contacts.filter((contact) =>
      [contact.email, contact.first, contact.last, contact.company].some(
        (value) => value.toLowerCase().includes(term)
      )
    )
  },
  contacts: async (
    audienceId: string,
    search: string,
    signal?: AbortSignal,
    archived: 'ACTIVE' | 'ARCHIVED' = 'ACTIVE'
  ): Promise<Contact[]> => {
    const contacts: Contact[] = []
    const seen = new Set<string>()
    for (let page = 1; ; page++) {
      const result = await contactListApi.contactsPage(
        audienceId,
        search,
        page,
        50,
        signal,
        archived
      )
      let added = 0
      for (const item of result.items) {
        const key = item.id || item.email.toLowerCase()
        if (!seen.has(key)) {
          seen.add(key)
          contacts.push(item)
          added += 1
        }
      }

      // Some deployments repeat the first page for every page number. Stop at
      // the first repeated page instead of failing the entire contact screen.
      if (!result.items.length || !added) return contacts
      if (
        page >= result.pages ||
        (result.total !== null && contacts.length >= result.total)
      )
        return contacts
    }
  },
  contactsPage: async (
    audienceId: string,
    search: string,
    page = 1,
    limit = 50,
    signal?: AbortSignal,
    archived: 'ACTIVE' | 'ARCHIVED' = 'ACTIVE'
  ): Promise<ContactPage> => {
    const safePage = Math.max(1, Math.floor(page))
    const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)))
    const response = await apiClient.get(base + '/contacts', {
      params: {
        audienceId,
        page: safePage,
        limit: safeLimit,
        archived,
        ...(search.trim() ? { search: search.trim() } : {}),
      },
      signal,
    })
    const result = contactListPage(response.data)
    const items = result.items.map(contactFromApi)
    if (items.some((item) => !item.email))
      throw new Error('A contact is missing its email address.')

    const resolvedLimit = result.limit || safeLimit
    const pages =
      result.pages ??
      (result.total !== null
        ? Math.max(1, Math.ceil(result.total / resolvedLimit))
        : items.length < resolvedLimit
          ? safePage
          : safePage + 1)

    return {
      items,
      page: safePage,
      limit: resolvedLimit,
      total: result.total,
      pages,
    }
  },
}
