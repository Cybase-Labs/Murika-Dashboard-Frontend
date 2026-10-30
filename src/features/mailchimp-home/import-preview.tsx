const previewLabels: Record<string, string> = {
  totalMatchingUsers: 'Matching users',
  matchedUsers: 'Matching users',
  totalMatched: 'Matching users',
  totalUsers: 'Matching users',
  total: 'Matching users',
  matched: 'Matching users',
  totalRows: 'Total rows',
  rowCount: 'Total rows',
  validEmailAddresses: 'Valid emails',
  validRows: 'Valid rows',
  valid: 'Valid rows',
  newContacts: 'New contacts',
  createdContacts: 'New contacts',
  created: 'New contacts',
  alreadyInAudience: 'Already in audience',
  alreadyInAudienceCount: 'Already in audience',
  existingContacts: 'Existing contacts',
  existingContactsRequiringUpdate: 'To update',
  updatedContacts: 'To update',
  willUpdate: 'To update',
  updated: 'Updated',
  imported: 'Imported',
  totalImported: 'Imported',
  excludedInvalidEmail: 'Invalid emails',
  invalidRows: 'Invalid emails',
  invalid: 'Invalid emails',
  skipped: 'Skipped',
  subscribed: 'Subscribed',
  notEligibleForMarketingSends: 'Not eligible',
  eligibleUsers: 'Eligible users',
  eligibleCount: 'Eligible users',
  willImport: 'Will import',
  importableCount: 'Will import',
  importCount: 'Will import',
}

const preferredKeys = [
  'totalMatchingUsers',
  'matchedUsers',
  'totalMatched',
  'totalUsers',
  'total',
  'matched',
  'totalRows',
  'rowCount',
  'validEmailAddresses',
  'validRows',
  'valid',
  'newContacts',
  'createdContacts',
  'created',
  'alreadyInAudience',
  'alreadyInAudienceCount',
  'existingContacts',
  'existingContactsRequiringUpdate',
  'updatedContacts',
  'willUpdate',
  'excludedInvalidEmail',
  'invalidRows',
  'invalid',
  'skipped',
  'subscribed',
  'notEligibleForMarketingSends',
  'eligibleUsers',
  'eligibleCount',
  'willImport',
  'importableCount',
  'importCount',
  'imported',
  'totalImported',
  'updated',
]

export function humanizeKey(key: string) {
  const words = key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .trim()
    .toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function previewLabel(key: string) {
  return previewLabels[key] ?? humanizeKey(key)
}

export type PreviewStat = { key: string; label: string; value: number }

export function previewStats(
  data: Record<string, unknown>,
  limit = 8
): PreviewStat[] {
  const stats: PreviewStat[] = []
  const usedKeys = new Set<string>()
  const usedLabels = new Set<string>()
  const push = (key: string) => {
    if (usedKeys.has(key)) return
    const value = data[key]
    if (typeof value !== 'number' || !Number.isFinite(value)) return
    const label = previewLabel(key)
    if (usedLabels.has(label)) return
    usedKeys.add(key)
    usedLabels.add(label)
    stats.push({ key, label, value })
  }
  for (const key of preferredKeys) push(key)
  for (const key of Object.keys(data)) push(key)
  return stats.slice(0, limit)
}

const text = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number'
    ? String(value).trim()
    : ''

export function contactName(row: Record<string, unknown>) {
  for (const key of ['name', 'fullName', 'full_name', 'displayName'])
    if (text(row[key])) return text(row[key])
  const parts = [
    text(row.firstName ?? row.first_name ?? row.firstname),
    text(row.lastName ?? row.last_name ?? row.lastname),
  ].filter(Boolean)
  return parts.join(' ')
}

function initialsFor(name: string, email: string) {
  const source = name || email.split('@')[0] || ''
  const words = source.split(/[\s._+\-]+/).filter(Boolean)
  if (!words.length) return '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[words.length - 1][0]).toUpperCase()
}

export function ContactAvatar({
  name,
  email = '',
}: {
  name: string
  email?: string
}) {
  return (
    <span aria-hidden='true' className='mc-avatar'>
      {initialsFor(name, email)}
    </span>
  )
}
