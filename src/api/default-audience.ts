import { createAudience, listAudiences, updateAudience } from './campaigns'
import { contactListApi } from './contact-list'
import type { AudienceDTO } from './types/campaigns'

export const DEFAULT_AUDIENCE_NAME = 'Audience'
export const DEFAULT_AUDIENCE_SENDER_NAME = 'Murika'
export const DEFAULT_AUDIENCE_SENDER_EMAIL = 'contact@murika.rw'

type ContactRecord = Awaited<ReturnType<typeof contactListApi.contacts>>[number]

const normalizeName = (value: string) => value.trim().toLowerCase()

export function isDefaultAudience(audience: Pick<AudienceDTO, 'name'>) {
  return normalizeName(audience.name) === normalizeName(DEFAULT_AUDIENCE_NAME)
}

async function audienceContactCount(audience: AudienceDTO) {
  if (typeof audience.contactCount === 'number') return audience.contactCount

  try {
    return (await contactListApi.stats(audience.id)).total ?? 0
  } catch {
    return 0
  }
}

async function choosePrimaryAudience(audiences: AudienceDTO[]) {
  const ranked = await Promise.all(
    audiences.map(async (audience, index) => ({
      audience,
      index,
      contacts: await audienceContactCount(audience),
    }))
  )

  ranked.sort(
    (left, right) => right.contacts - left.contacts || left.index - right.index
  )
  return ranked[0]?.audience
}

const IMPORT_CHUNK_SIZE = 10_000

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`
}

function subscriptionStatus(contact: ContactRecord) {
  const normalized = contact.status
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_')
  if (
    normalized === 'SUBSCRIBED' ||
    normalized === 'UNSUBSCRIBED' ||
    normalized === 'NON_SUBSCRIBED' ||
    normalized === 'PENDING_CONFIRMATION'
  )
    return normalized

  // Contacts created by the admin before statuses were returned by the API
  // were explicitly consented and subscribed during creation.
  return 'SUBSCRIBED'
}

const importMapping = {
  '0': 'email',
  '1': 'firstName',
  '2': 'lastName',
  '3': 'phone',
  '4': 'location',
  '5': 'company',
  '6': 'birthday',
  '7': 'subscriptionStatus',
}

function contactImportRow(contact: ContactRecord) {
  return [
    contact.email.trim(),
    contact.first,
    contact.last,
    contact.phone,
    contact.address,
    contact.company,
    contact.birthday,
    subscriptionStatus(contact),
  ]
    .map(csvCell)
    .join(',')
}

async function mergeAudienceContacts(
  targetAudienceId: string,
  sourceAudiences: AudienceDTO[]
) {
  if (!sourceAudiences.length) return

  const targetContacts = await contactListApi.contacts(targetAudienceId, '')
  const knownEmails = new Set(
    targetContacts.map((contact) => contact.email.trim().toLowerCase())
  )
  const contactsToLink = new Map<string, ContactRecord>()

  for (const audience of sourceAudiences) {
    const contacts = await contactListApi.contacts(audience.id, '')
    contacts.forEach((contact) => {
      const email = contact.email.trim().toLowerCase()
      if (email && !knownEmails.has(email)) contactsToLink.set(email, contact)
    })
  }

  const queue = [...contactsToLink.values()]
  if (!queue.length) return

  for (let index = 0; index < queue.length; index += IMPORT_CHUNK_SIZE) {
    const contacts = queue.slice(index, index + IMPORT_CHUNK_SIZE)
    await contactListApi.importContacts(targetAudienceId, {
      rawText: [
        'email,firstName,lastName,phone,location,company,birthday,subscriptionStatus',
        ...contacts.map(contactImportRow),
      ].join('\n'),
      delimiter: 'COMMA',
      hasHeader: true,
      mapping: importMapping,
      updateExisting: true,
      tagIds: [],
      tagNames: [],
    })
  }
}

/**
 * Resolves the one audience used by the admin mail workspace.
 *
 * When older installations have several audiences, the audience containing
 * the most contacts becomes the default. Contacts from the remaining active
 * audiences are linked to it before it is renamed, so a failed migration can
 * be retried safely without leaving an apparently complete default audience.
 */
export async function ensureDefaultAudience(): Promise<AudienceDTO> {
  const audiences = await listAudiences()
  const existingDefault = audiences.find(isDefaultAudience)
  if (existingDefault) {
    await mergeAudienceContacts(
      existingDefault.id,
      audiences.filter((audience) => audience.id !== existingDefault.id)
    )
    return existingDefault
  }

  const primaryAudience = await choosePrimaryAudience(audiences)
  if (!primaryAudience) {
    const created = await createAudience({
      name: DEFAULT_AUDIENCE_NAME,
      description: 'Default audience for all Murika marketing contacts.',
      defaultSenderName: DEFAULT_AUDIENCE_SENDER_NAME,
      defaultSenderEmail: DEFAULT_AUDIENCE_SENDER_EMAIL,
      replyToEmail: DEFAULT_AUDIENCE_SENDER_EMAIL,
    })
    if (!created) throw new Error('The default Audience could not be created.')
    return created
  }

  await mergeAudienceContacts(
    primaryAudience.id,
    audiences.filter((audience) => audience.id !== primaryAudience.id)
  )

  const updated = await updateAudience(primaryAudience.id, {
    name: DEFAULT_AUDIENCE_NAME,
    defaultSenderName:
      primaryAudience.defaultSenderName || DEFAULT_AUDIENCE_SENDER_NAME,
    defaultSenderEmail:
      primaryAudience.defaultSenderEmail || DEFAULT_AUDIENCE_SENDER_EMAIL,
    replyToEmail: primaryAudience.replyToEmail || DEFAULT_AUDIENCE_SENDER_EMAIL,
  })
  if (!updated) throw new Error('The default Audience could not be saved.')
  return updated
}
