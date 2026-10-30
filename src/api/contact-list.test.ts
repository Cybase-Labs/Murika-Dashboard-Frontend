import assert from 'node:assert/strict'
import { createAudience, getAudience, updateAudience } from './campaigns'
import { apiClient } from './client'
import {
  contactFromApi,
  contactListApi,
  contactListPage,
  contactReadError,
  contactStatsFromApi,
  contactWriteError,
  marketingTagsFromApi,
} from './contact-list'

let requests = 0
apiClient.defaults.adapter = async (config) => {
  assert.equal(config.method, 'get')
  assert.equal(config.params.audienceId, 'audience-a')
  assert.equal(config.params.search, 'phone-search')
  assert.equal(config.params.limit, 50)
  assert.equal(config.params.archived, 'ACTIVE')
  requests++
  return {
    config,
    status: 200,
    statusText: 'OK',
    headers: {},
    data: {
      data: [
        {
          email: `contact${config.params.page}@example.com`,
          first_name: 'Test',
          subscription_status: 'SUBSCRIBED',
        },
      ],
      total: 2,
      totalPages: 2,
    },
  }
}
const contacts = await contactListApi.contacts('audience-a', 'phone-search')
assert.equal(requests, 2)
assert.equal(contacts.length, 2)
assert.equal(contacts[0].status, 'Subscribed')
assert.equal(contacts[0].first, 'Test')
const audiencePayload = {
  name: 'Murika Creatives',
  description: 'Contacts who opted in to updates.',
  defaultSenderName: 'Murika Team',
  defaultSenderEmail: 'hello@murika.rw',
  replyToEmail: 'support@murika.rw',
}
apiClient.defaults.adapter = async (config) => {
  assert.equal(config.method, 'post')
  assert.equal(config.url, '/v1/marketing/audiences')
  assert.deepEqual(JSON.parse(String(config.data)), audiencePayload)
  return {
    config,
    status: 201,
    statusText: 'Created',
    headers: {},
    data: { id: 'audience-new', name: audiencePayload.name, status: 'ACTIVE' },
  }
}
assert.equal((await createAudience(audiencePayload)).id, 'audience-new')
apiClient.defaults.adapter = async (config) => {
  assert.equal(config.method, 'get')
  assert.equal(config.url, '/v1/marketing/audiences/audience-a')
  return {
    config,
    status: 200,
    statusText: 'OK',
    headers: {},
    data: {
      id: 'audience-a',
      name: audiencePayload.name,
      description: audiencePayload.description,
      default_sender_name: audiencePayload.defaultSenderName,
      default_sender_email: audiencePayload.defaultSenderEmail,
      reply_to_email: audiencePayload.replyToEmail,
    },
  }
}
assert.equal(
  (await getAudience('audience-a')).defaultSenderEmail,
  'hello@murika.rw'
)
apiClient.defaults.adapter = async (config) => {
  assert.equal(config.method, 'patch')
  assert.equal(config.url, '/v1/marketing/audiences/audience-a')
  assert.deepEqual(JSON.parse(String(config.data)), audiencePayload)
  return { config, status: 200, statusText: 'OK', headers: {}, data: {} }
}
await updateAudience('audience-a', audiencePayload)
apiClient.defaults.adapter = async (config) => {
  assert.equal(config.method, 'get')
  assert.equal(config.url, '/v1/marketing/audiences')
  assert.deepEqual(config.params, { status: 'ACTIVE' })
  return {
    config,
    status: 200,
    statusText: 'OK',
    headers: {},
    data: [
      {
        id: 'audience-a',
        name: 'Murika Creatives',
        description: 'Contacts who opted in to updates.',
        default_sender_name: 'Murika Team',
        default_sender_email: 'hello@murika.rw',
        reply_to_email: 'support@murika.rw',
      },
    ],
  }
}
assert.deepEqual(await contactListApi.audiences(), [
  {
    id: 'audience-a',
    name: 'Murika Creatives',
    description: 'Contacts who opted in to updates.',
    defaultSenderName: 'Murika Team',
    defaultSenderEmail: 'hello@murika.rw',
    replyToEmail: 'support@murika.rw',
  },
])
let archiveFilter = ''
apiClient.defaults.adapter = async (config) => {
  archiveFilter = String(config.params.archived)
  return {
    config,
    status: 200,
    statusText: 'OK',
    headers: {},
    data: { data: [], total: 0, totalPages: 0 },
  }
}
assert.deepEqual(
  await contactListApi.contacts('audience-a', '', undefined, 'ARCHIVED'),
  []
)
assert.equal(archiveFilter, 'ARCHIVED')
const newContact = {
  email: 'new@example.com',
  firstName: 'New',
  lastName: 'Contact',
  location: 'Kigali',
  metadata: { birthday: '08/15', company: '63 Inc' },
  subscriptionStatus: 'SUBSCRIBED' as const,
  consentSource: 'ADMIN' as const,
  consentProof: {
    formVersion: 'admin-contact-form',
    acceptedAt: '2026-10-27T08:00:00.000Z',
  },
}
apiClient.defaults.adapter = async (config) => {
  assert.equal(config.method, 'post')
  assert.equal(config.url, '/v1/marketing/contacts')
  assert.deepEqual(config.params, { audienceId: 'audience-a' })
  assert.deepEqual(JSON.parse(String(config.data)), newContact)
  return { config, status: 201, statusText: 'Created', headers: {}, data: {} }
}
await contactListApi.create('audience-a', newContact)
const updatedContact = {
  email: 'existing@example.com',
  firstName: 'Updated',
  updateExisting: true,
}
apiClient.defaults.adapter = async (config) => {
  assert.equal(config.method, 'post')
  assert.equal(config.url, '/v1/marketing/contacts')
  assert.deepEqual(config.params, { audienceId: 'audience-a' })
  assert.deepEqual(JSON.parse(String(config.data)), updatedContact)
  return { config, status: 200, statusText: 'OK', headers: {}, data: {} }
}
await contactListApi.create('audience-a', updatedContact)
const importPayload = {
  rawText: 'Email Address,First Name\nnew@example.com,New',
  delimiter: 'COMMA' as const,
  hasHeader: true,
  mapping: { '0': 'email', '1': 'firstName' },
  updateExisting: false,
  tagIds: ['tag-a'],
  tagNames: [],
}
const importRequests: { method: string; url: string; data?: unknown }[] = []
apiClient.defaults.adapter = async (config) => {
  importRequests.push({
    method: String(config.method),
    url: String(config.url),
    data: config.data ? JSON.parse(String(config.data)) : undefined,
  })
  const url = String(config.url)
  const data = url.endsWith('/parse')
    ? {
        delimiter: 'COMMA',
        rowCount: 1,
        supportedFields: ['email', 'firstName', 'ignore'],
        columns: [
          {
            index: 0,
            name: 'Email Address',
            suggestedField: 'email',
            sample: ['new@example.com'],
          },
          {
            index: 1,
            name: 'First Name',
            suggestedField: 'firstName',
            sample: ['New'],
          },
        ],
      }
    : url.endsWith('/preview')
      ? { totalRows: 1, validRows: 1, invalidRows: 0 }
      : { importId: 'import-a', imported: 1, created: 1, updated: 0 }
  return { config, status: 200, statusText: 'OK', headers: {}, data }
}
assert.deepEqual(
  await contactListApi.parseContactImport('audience-a', {
    rawText: importPayload.rawText,
    delimiter: 'AUTO',
    hasHeader: true,
  }),
  {
    delimiter: 'COMMA',
    rowCount: 1,
    supportedFields: ['email', 'firstName', 'ignore'],
    columns: [
      {
        index: 0,
        name: 'Email Address',
        suggestedField: 'email',
        sample: ['new@example.com'],
      },
      {
        index: 1,
        name: 'First Name',
        suggestedField: 'firstName',
        sample: ['New'],
      },
    ],
  }
)
assert.deepEqual(
  await contactListApi.previewContactImport('audience-a', importPayload),
  { totalRows: 1, validRows: 1, invalidRows: 0 }
)
assert.deepEqual(
  await contactListApi.executeContactImport('audience-a', importPayload),
  { importId: 'import-a', imported: 1, created: 1, updated: 0 }
)
assert.deepEqual(
  importRequests.map(({ method, url }) => [method, url]),
  [
    ['post', '/v1/marketing/audiences/audience-a/contact-imports/parse'],
    ['post', '/v1/marketing/audiences/audience-a/contact-imports/preview'],
    ['post', '/v1/marketing/audiences/audience-a/contact-imports'],
  ]
)
assert.deepEqual(importRequests[0].data, {
  rawText: importPayload.rawText,
  delimiter: 'AUTO',
  hasHeader: true,
})
assert.deepEqual(importRequests[1].data, importPayload)
assert.deepEqual(importRequests[2].data, importPayload)
const existingUserPayload = {
  source: 'EXISTING_USERS' as const,
  skillIds: ['skill-a', 'skill-b'],
  matchMode: 'ALL' as const,
  roleFilters: ['CREATIVE'],
  statusFilters: ['ACTIVE'],
  location: 'Kigali',
  includeUserIds: ['user-a'],
  excludeUserIds: ['user-b'],
  tagIds: ['tag-a'],
  registeredFrom: '2026-01-01T00:00:00.000Z',
  registeredTo: '2026-01-31T23:59:59.999Z',
}
const existingImportRequests: {
  method: string
  url: string
  data?: unknown
}[] = []
apiClient.defaults.adapter = async (config) => {
  existingImportRequests.push({
    method: String(config.method),
    url: String(config.url),
    data: config.data ? JSON.parse(String(config.data)) : undefined,
  })
  const data = String(config.url).endsWith('/predefined')
    ? {
        data: [
          { id: 'skill-a', skill_name: 'Design', is_active: true },
          { id: 'skill-inactive', skill_name: 'Inactive', is_active: false },
        ],
      }
    : String(config.url).endsWith('/preview')
      ? { matchedUsers: 4, eligibleUsers: 3 }
      : String(config.url).endsWith('/imports')
        ? { importId: 'import/a', status: 'QUEUED' }
        : { importId: 'import/a', status: 'COMPLETED', imported: 3 }
  return { config, status: 200, statusText: 'OK', headers: {}, data }
}
assert.deepEqual(await contactListApi.predefinedSkills(), [
  { id: 'skill-a', name: 'Design' },
])
assert.deepEqual(
  await contactListApi.previewExistingUserImport(
    'audience-a',
    existingUserPayload
  ),
  { matchedUsers: 4, eligibleUsers: 3 }
)
assert.deepEqual(
  await contactListApi.executeExistingUserImport(
    'audience-a',
    existingUserPayload
  ),
  { importId: 'import/a', status: 'QUEUED' }
)
assert.deepEqual(await contactListApi.importResult('import/a'), {
  importId: 'import/a',
  status: 'COMPLETED',
  imported: 3,
})
assert.deepEqual(
  existingImportRequests.map(({ method, url }) => [method, url]),
  [
    ['get', '/v1/skills/predefined'],
    ['post', '/v1/marketing/audiences/audience-a/imports/preview'],
    ['post', '/v1/marketing/audiences/audience-a/imports'],
    ['get', '/v1/marketing/imports/import%2Fa'],
  ]
)
assert.deepEqual(existingImportRequests[1].data, existingUserPayload)
assert.deepEqual(existingImportRequests[2].data, existingUserPayload)
const actionRequests: {
  method: string
  url: string
  params?: Record<string, unknown>
  data?: Record<string, unknown>
}[] = []
apiClient.defaults.adapter = async (config) => {
  actionRequests.push({
    method: String(config.method),
    url: String(config.url),
    params: config.params,
    data: config.data ? JSON.parse(String(config.data)) : undefined,
  })
  if (String(config.url).endsWith('/contacts/export')) {
    assert.equal(config.responseType, 'blob')
    return {
      config,
      status: 200,
      statusText: 'OK',
      headers: {
        'content-type': 'text/csv',
        'content-disposition':
          "attachment; filename*=UTF-8''murika%20contacts.csv",
      },
      data: new Blob(['email\ntest@example.com\n'], { type: 'text/csv' }),
    }
  }
  return {
    config,
    status: 200,
    statusText: 'OK',
    headers: {},
    data: {
      data: {
        items: [
          {
            id: 'tag-a',
            name: 'Members',
            created_at: '2026-10-22T10:00:00.000Z',
            audience_id: 'audience-a',
            description: 'All members',
            color: '#7C3AED',
            _count: { contacts: 7 },
          },
          {
            tag_id: 'tag-b',
            tag_name: 'VIP',
            createdOn: '2026-10-23T10:00:00.000Z',
            audience: { id: 'audience-b' },
            contacts_count: '3',
          },
        ],
      },
    },
  }
}
assert.deepEqual(await contactListApi.tags(), [
  {
    id: 'tag-a',
    name: 'Members',
    date: '2026-10-22T10:00:00.000Z',
    audienceId: 'audience-a',
    description: 'All members',
    color: '#7C3AED',
    contactCount: 7,
  },
  {
    id: 'tag-b',
    name: 'VIP',
    date: '2026-10-23T10:00:00.000Z',
    audienceId: 'audience-b',
    contactCount: 3,
  },
])
assert.equal(actionRequests[0].params, undefined)
assert.deepEqual(
  marketingTagsFromApi({
    tags: [
      {
        tag: { id: 'tag-c', name: 'Press' },
        created_at: '2026-10-24T10:00:00.000Z',
        contactCount: 0,
      },
    ],
  }),
  [
    {
      id: 'tag-c',
      name: 'Press',
      date: '2026-10-24T10:00:00.000Z',
      contactCount: 0,
    },
  ]
)
assert.deepEqual(
  marketingTagsFromApi([
    {
      id: 'tag-d',
      name: 'Partners',
      createdAt: '2026-10-25T10:00:00.000Z',
    },
  ]),
  [
    {
      id: 'tag-d',
      name: 'Partners',
      date: '2026-10-25T10:00:00.000Z',
    },
  ]
)
assert.deepEqual(
  marketingTagsFromApi({
    data: {
      tags: [
        {
          id: 'tag-e',
          name: 'Guests',
          date: '2026-10-26T10:00:00.000Z',
          contacts: [{ id: 'contact-a' }, { id: 'contact-b' }],
        },
      ],
    },
  }),
  [
    {
      id: 'tag-e',
      name: 'Guests',
      date: '2026-10-26T10:00:00.000Z',
      contactCount: 2,
    },
  ]
)
assert.throws(
  () => marketingTagsFromApi({ data: [{ name: 'Missing ID' }] }),
  /without an ID or name/
)
assert.throws(
  () => marketingTagsFromApi({ results: [{ id: 'tag-f' }] }),
  /without an ID or name/
)
await contactListApi.createTag({
  audienceId: 'audience-a',
  name: 'Conference Lead',
})
await contactListApi.archive('contact-a')
await contactListApi.restore('contact-a')
await contactListApi.assignTag('tag-a', ['contact-a', 'contact-b'])
await contactListApi.removeTag('tag-a', 'contact-b')
await contactListApi.updateSubscription(
  'test@example.com',
  'audience-a',
  'SUBSCRIBED'
)
await contactListApi.updateSubscription(
  'test@example.com',
  'audience-a',
  'UNSUBSCRIBED'
)
const exportedContacts = await contactListApi.exportContacts('audience-a')
assert.deepEqual(
  actionRequests.map(({ method, url }) => [method, url]),
  [
    ['get', '/v1/marketing/tags'],
    ['post', '/v1/marketing/tags'],
    ['delete', '/v1/marketing/contacts/contact-a'],
    ['post', '/v1/marketing/contacts/contact-a/unarchive'],
    ['post', '/v1/marketing/tags/tag-a/contacts'],
    ['delete', '/v1/marketing/tags/tag-a/contacts/contact-b'],
    ['post', '/v1/marketing/subscriptions'],
    ['post', '/v1/marketing/subscriptions'],
    ['get', '/v1/marketing/audiences/audience-a/contacts/export'],
  ]
)
assert.equal(exportedContacts.filename, 'murika contacts.csv')
assert.equal(await exportedContacts.blob.text(), 'email\ntest@example.com\n')
assert.deepEqual(actionRequests[4].data, {
  contactIds: ['contact-a', 'contact-b'],
})
assert.deepEqual(actionRequests[1].data, {
  audienceId: 'audience-a',
  name: 'Conference Lead',
})
assert.equal(actionRequests[6].data?.status, 'SUBSCRIBED')
assert.equal(actionRequests[6].data?.source, 'ADMIN')
assert.equal(
  typeof (actionRequests[6].data?.proof as Record<string, unknown>).acceptedAt,
  'string'
)
assert.equal(actionRequests[7].data?.status, 'UNSUBSCRIBED')
assert.equal(actionRequests[7].data?.proof, undefined)
assert.deepEqual(
  contactStatsFromApi({
    data: { total_contacts: 20, subscribed_contacts: 12 },
  }),
  { total: 20, subscribed: 12 }
)
assert.deepEqual(contactStatsFromApi({}), { total: null, subscribed: null })
assert.equal(
  contactListPage({ data: [], meta: { total: 0, totalPages: 0 } }).total,
  0
)
assert.throws(() => contactListPage({ message: 'bad response' }))
assert.equal(
  contactFromApi({
    id: 'contact-a',
    email: 'test@example.com',
    metadata: { company: 'Studio' },
    tags: [{ tag: { name: 'Member' } }],
  }).id,
  'contact-a'
)
assert.equal(
  contactFromApi({
    email: 'test@example.com',
    tags: [{ tag: { name: 'Member' } }],
  }).tag,
  'Member'
)
apiClient.defaults.adapter = async (config) => ({
  config,
  status: 200,
  statusText: 'OK',
  headers: {},
  data: { data: [{ email: 'same@example.com' }], totalPages: 2 },
})
await assert.rejects(
  contactListApi.contacts('audience-a', ''),
  /overlapping pages/
)
assert.match(
  contactReadError({ isAxiosError: true, response: { status: 401 } }),
  /sign in/
)
assert.match(
  contactReadError({ isAxiosError: true, response: { status: 403 } }),
  /admin or moderator/
)
assert.match(
  contactWriteError({ isAxiosError: true, response: { status: 409 } }),
  /conflicts with current contact data/
)
console.log(
  'Contact API checks passed: listing, create/update, CSV and Murika-user imports, audience tags, bulk tags, subscriptions, archive/restore, and errors.'
)

apiClient.defaults.adapter = async (config) => {
  assert.equal(config.method, 'get')
  if (config.url?.endsWith('/import-options/skills')) {
    assert.equal(config.params.search, 'photo')
    return {
      config,
      status: 200,
      statusText: 'OK',
      headers: {},
      data: [{ id: 'skill-a', name: 'Photography' }],
    }
  }
  assert.equal(config.url, '/v1/marketing/filter-options')
  assert.equal(config.params.audienceId, 'audience-a')
  return {
    config,
    status: 200,
    statusText: 'OK',
    headers: {},
    data: { locations: ['Kigali'] },
  }
}
assert.deepEqual(await contactListApi.importSkills('photo'), [
  { id: 'skill-a', name: 'Photography' },
])
assert.deepEqual(await contactListApi.importFilterOptions('audience-a'), {
  locations: ['Kigali'],
})
console.log('Skills import options and audience-scoped filters passed.')

const tagCalls: {
  method: string | undefined
  url: string | undefined
  data: unknown
}[] = []
apiClient.defaults.adapter = async (config) => {
  tagCalls.push({
    method: config.method,
    url: config.url,
    data: config.data ? JSON.parse(config.data) : undefined,
  })
  return {
    config,
    status: 200,
    statusText: 'OK',
    headers: {},
    data: { id: 'tag-one', name: 'Renamed' },
  }
}
await contactListApi.renameTag('tag-one', 'Renamed')
await contactListApi.tag('tag-one')
await contactListApi.deleteTag('tag-one')
assert.deepEqual(
  tagCalls.map((call) => call.method),
  ['patch', 'get', 'delete']
)
assert.ok(tagCalls.every((call) => call.url === '/v1/marketing/tags/tag-one'))
assert.deepEqual(tagCalls[0].data, { name: 'Renamed' })
console.log('Tag rename, details and delete request checks passed.')

apiClient.defaults.adapter = async (config) => {
  assert.equal(config.method, 'post')
  assert.equal(config.url, '/v1/marketing/contacts')
  assert.equal(config.params.audienceId, 'audience-a')
  assert.deepEqual(JSON.parse(config.data).tagIds, ['tag-one', 'tag-two'])
  return {
    config,
    status: 201,
    statusText: 'Created',
    headers: {},
    data: { id: 'contact-one' },
  }
}
await contactListApi.create('audience-a', {
  email: 'test@example.com',
  tagIds: ['tag-one', 'tag-two'],
})
console.log('Contact creation includes selected backend tag IDs.')
