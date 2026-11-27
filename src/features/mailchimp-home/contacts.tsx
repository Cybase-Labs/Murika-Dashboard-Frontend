import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Download,
  Search,
  Settings,
  SlidersHorizontal,
  ChevronDown,
  Star,
  ArrowUp,
  ArrowDown,
  Tag,
  Mail,
  Archive,
  MoreVertical,
  Trash2,
  RotateCcw,
  GripVertical,
  Loader2,
  UserPlus,
  UsersRound,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { createAudience } from '@/api/campaigns'
import {
  contactListApi,
  contactReadError,
  contactWriteError,
} from '@/api/contact-list'
import { getOrCreateMailchimpAudienceId } from '@/api/mailchimp'
import type { CreateAudienceDTO } from '@/api/types/campaigns'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { ContactFilter } from './contact-filter'
import {
  MARKETING_TAGS_QUERY_KEY,
  useContactList,
  useMarketingTags,
} from './use-contact-list'

export type Contact = {
  id?: string
  email: string
  first: string
  last: string
  address: string
  phone: string
  birthday: string
  company: string
  status: string
  tag: string
  source: string
  rating: string
  added: string
  changed: string
}
type ContactColumn = keyof Omit<Contact, 'id'>
type AudienceUtilityPanel =
  'settings' | 'fields' | 'groups' | 'import-history' | 'export-history' | null
type AudiencePage = 'settings' | 'fields' | 'groups'
const initialContacts: Contact[] = [
  ['candy.basomingera@rcb.rw', 'Candy Basomingera', 'Candy Basomingera'],
  ['fatuma.nzage@imbank.co.rw', 'Fatuma Nzage', 'Fatuma Nzage'],
  [
    'enshimiyimana@ogs.gov.rw',
    'Emmanuel Nshimiyimana',
    'Emmanuel Nshimiyimana',
  ],
  ['flora.limukii@spironet.com', 'Flora Limkii', 'Flora Limkii'],
  ['arunkumarbhandari@spironet.com', 'Arun Bhandari', 'Arun Bhandari'],
  ['abyuma@minict.gov.rw', 'Arnold BYUMA', 'Arnold BYUMA'],
  ['benigne.atete@spironet.com', 'Atete Benigne', 'Atete Benigne'],
  ['sirelkhatim@ilo.org', 'Fatima Elsanousi', 'Fatima'],
  ['sage.umutoniwabo@trac.africa', 'Umutoniwabo Sage', 'Umutoniwabo Sage'],
  ['r.ndatinya@irembo.com', 'Ronald Ndatinya', 'Ronald Ndatinya'],
  ['mirimo@ilo.org', 'Mirimo Germain', 'Mirimo Germain'],
].map(([email, first, last]) => ({
  email,
  first,
  last,
  address: '',
  phone: '',
  birthday: '',
  company: '',
  status: 'Subscribed',
  tag:
    email === 'enshimiyimana@ogs.gov.rw'
      ? 'Member|End year email|63 Signal'
      : 'Contact Import December 24 2025 12:05 pm|End year email|63 Signal',
  source: 'Import',
  rating: email === 'arunkumarbhandari@spironet.com' ? '1' : '2',
  added:
    email === 'enshimiyimana@ogs.gov.rw'
      ? '04/15/2025 3:52 AM'
      : '12/24/2025 4:50 AM',
  changed: '07/20/2026 10:00 AM',
}))
const columns = {
  email: 'Email Address',
  first: 'First Name',
  last: 'Last Name',
  address: 'Address',
  phone: 'Phone Number',
  birthday: 'Birthday',
  company: 'Company',
  tag: 'Tags',
  status: 'Email Marketing',
  source: 'Source',
  rating: 'Rating',
  added: 'Contact Date Added',
  changed: 'Last Changed',
} as const
const columnWidths: Record<ContactColumn, number> = {
  email: 290,
  first: 180,
  last: 180,
  address: 180,
  phone: 160,
  birthday: 130,
  company: 180,
  tag: 320,
  status: 170,
  source: 220,
  rating: 150,
  added: 190,
  changed: 190,
}
const selectionColumnWidth = 56
function downloadContacts(rows: Contact[], filename: string) {
  const keys: ContactColumn[] = [
    'email',
    'first',
    'last',
    'address',
    'phone',
    'birthday',
    'company',
    'tag',
    'status',
    'source',
    'rating',
    'added',
    'changed',
  ]
  const quote = (value: string) =>
    `"${(/^[=+@\-\t\r]/.test(value) ? "'" + value : value).replace(/"/g, '""')}"`
  const csv = [
    keys.map((key) => columns[key]),
    ...rows.map((contact) =>
      keys.map((key) =>
        key === 'status' && filename.startsWith('archived-')
          ? 'Archived'
          : contact[key]
      )
    ),
  ]
    .map((row) => row.map(quote).join(','))
    .join('\r\n')
  downloadFile(new Blob([csv], { type: 'text/csv;charset=utf-8' }), filename)
}
function downloadFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function readContacts(): Contact[] {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem('murika-mailchimp-contacts') || 'null'
    )
    if (
      Array.isArray(saved) &&
      saved.every(
        (item) =>
          item &&
          [
            'email',
            'first',
            'last',
            'address',
            'phone',
            'status',
            'tag',
            'source',
          ].every((key) => typeof item[key] === 'string')
      )
    )
      return saved.map((item) => ({
        ...item,
        birthday: typeof item.birthday === 'string' ? item.birthday : '',
        company: typeof item.company === 'string' ? item.company : '',
        source: item.source === 'Manual' ? 'Admin Add' : item.source,
        rating: item.rating ?? '0',
        added: item.added ?? '',
        changed: item.changed ?? '',
      }))
  } catch {
    /* Use reference contacts if storage is unavailable. */
  }
  return initialContacts
}
const statusOptions = [
  {
    value: 'Subscribed',
    label: 'Subscribed',
    description: 'Opted in to email marketing',
  },
  {
    value: 'Unsubscribed',
    label: 'Unsubscribed',
    description: 'Opted out after subscribing',
  },
  {
    value: 'Non-subscribed',
    label: 'Non-subscribed',
    description: 'Never opted in to email marketing',
  },
  {
    value: 'Cleaned',
    label: 'Cleaned',
    description: 'Email address is invalid or bounced',
  },
]
type Segment = { name: string; status: string }
function readSegments(): Segment[] {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem('murika-mailchimp-segments') || '[]'
    )
    if (
      Array.isArray(saved) &&
      saved.every(
        (item) =>
          item &&
          typeof item.name === 'string' &&
          typeof item.status === 'string'
      )
    )
      return saved
  } catch {
    /* Keep working with session segments. */
  }
  return []
}
export function AudienceContacts({
  onAnalytics,
  onManageTags,
  onImport,
  onAudiencePage,
}: {
  onAnalytics: () => void
  onManageTags: () => void
  onImport?: () => void
  onAudiencePage?: (page: AudiencePage) => void
}) {
  const [query, setQuery] = useState('')
  const [showArchived, setShowArchived] = useState(false)
  const live = useContactList(query, showArchived ? 'ARCHIVED' : 'ACTIVE')
  const queryClient = useQueryClient()
  const contacts = live.contacts.data ?? []
  const totalContactCount = live.stats.data?.total ?? contacts.length
  const subscribedContactCount =
    live.stats.data?.subscribed ??
    contacts.filter((contact) => contact.status === 'Subscribed').length
  const tags = useMarketingTags(live.audienceId, !!live.audienceId)
  const [newContactTags, setNewContactTags] = useState<string[]>([])
  useEffect(() => {
    // A tag selection cannot be carried between audiences.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNewContactTags([])
  }, [live.audienceId])
  const readOnly = true
  const readOnlyMessage = 'Contact file imports are not connected yet.'
  const [addressDirection, setAddressDirection] = useState<'asc' | 'desc'>(
    'asc'
  )
  const [status, setStatus] = useState<string[]>([])
  const [tag, setTag] = useState<string[]>([])
  const [source, setSource] = useState<string[]>([])
  const [segment, setSegment] = useState<string[]>([])
  const [advanced, setAdvanced] = useState(false)
  const [name, setName] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [bulkAction, setBulkAction] = useState<
    'tag' | 'subscribe' | 'unsubscribe' | 'archive' | 'restore' | null
  >(null)
  const [bulkTags, setBulkTags] = useState<string[]>([])
  const [bulkTagSearch, setBulkTagSearch] = useState('')
  const [tagMode, setTagMode] = useState('add')
  useEffect(() => {
    // Rows selected under another filter or audience are no longer actionable.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelected([])
  }, [query, live.audienceId, showArchived])
  const [bulkNotice, setBulkNotice] = useState('')
  const [savingBulkAction, setSavingBulkAction] = useState(false)
  const [exportingContacts, setExportingContacts] = useState(false)
  const [visibleColumns, setVisibleColumns] = useState<string[]>([
    'email',
    'first',
    'last',
    'status',
    'tag',
    'source',
    'added',
  ])
  const [columnsOpen, setColumnsOpen] = useState(false)
  const [columnOrder, setColumnOrder] = useState<string[]>(Object.keys(columns))
  const [draftOrder, setDraftOrder] = useState<string[]>(Object.keys(columns))
  const [draftColumns, setDraftColumns] = useState<string[]>(visibleColumns)
  const draggingColumn = useRef<string | null>(null)
  function moveColumn(key: string, target: string) {
    if (key === 'email' || target === 'email' || key === target) return
    setDraftOrder((previous) => {
      const next = previous.filter((value) => value !== key)
      next.splice(previous.indexOf(target), 0, key)
      return next
    })
  }
  const [adding, setAdding] = useState(false)
  const [creatingAudience, setCreatingAudience] = useState(false)
  const [savingContact, setSavingContact] = useState(false)
  const [error, setError] = useState('')
  const [audienceForm, setAudienceForm] = useState<CreateAudienceDTO>({
    name: '',
    description: '',
    defaultSenderName: '',
    defaultSenderEmail: '',
    replyToEmail: '',
  })
  const [manage, setManage] = useState<
    'import' | 'segments' | 'integrations' | null
  >(null)
  const [audienceUtilityPanel, setAudienceUtilityPanel] =
    useState<AudienceUtilityPanel>(null)
  const [segments, setSegments] = useState(readSegments)
  const [importRows, setImportRows] = useState<Contact[]>([])
  const [importNotice, setImportNotice] = useState('')
  const [reading, setReading] = useState(false)
  const [importConsent, setImportConsent] = useState(false)
  const createAudienceMutation = useMutation({
    mutationFn: async (dto: CreateAudienceDTO) => {
      const created = await createAudience(dto)
      if (!created) {
        throw new Error('The audience could not be created.')
      }
      return created
    },
    onSuccess: async (createdAudience) => {
      setCreatingAudience(false)
      setAudienceForm({
        name: '',
        description: '',
        defaultSenderName: '',
        defaultSenderEmail: '',
        replyToEmail: '',
      })
      live.selectAudience(createdAudience.id)
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['contact-list', 'audiences'],
        }),
        queryClient.invalidateQueries({ queryKey: ['marketing', 'audiences'] }),
      ])
      toast.success(`Audience “${createdAudience.name}” created.`)
    },
    onError: (error: Error) => {
      setError(error.message || 'The audience could not be created.')
    },
  })
  const availableTags = [...new Set((tags.data ?? []).map((item) => item.name))]
  function updateContacts(next: Contact[]) {
    if (readOnly) {
      setError(readOnlyMessage)
      return
    }
    try {
      localStorage.setItem('murika-mailchimp-contacts', JSON.stringify(next))
    } catch {
      /* Retain session changes. */
    }
  }
  async function applyBulkAction() {
    if (!bulkAction || !live.audienceId || savingBulkAction) return
    setError('')
    const selectedContacts = contacts.filter((contact) =>
      selected.includes(contact.email)
    )
    if (selectedContacts.length !== selected.length) {
      setError(
        'Some selected contacts are no longer in this audience. Refresh and try again.'
      )
      return
    }
    const selectedWithIds = selectedContacts.filter(
      (contact): contact is Contact & { id: string } => !!contact.id
    )
    if (selectedWithIds.length !== selectedContacts.length) {
      setError(
        'The service did not return contact IDs. Refresh the list and try again.'
      )
      return
    }

    const contactIds = selectedWithIds.map((contact) => contact.id)
    const selectedTags = (tags.data ?? []).filter((item) =>
      bulkTags.includes(item.name)
    )
    if (bulkAction === 'tag' && selectedTags.length !== bulkTags.length) {
      setError(
        'Some selected tags are unavailable for this audience. Refresh and try again.'
      )
      return
    }

    const operations: Promise<unknown>[] = []
    if (bulkAction === 'archive') {
      operations.push(...contactIds.map((id) => contactListApi.archive(id)))
    } else if (bulkAction === 'restore') {
      operations.push(...contactIds.map((id) => contactListApi.restore(id)))
    } else if (bulkAction === 'subscribe' || bulkAction === 'unsubscribe') {
      const status = bulkAction === 'subscribe' ? 'SUBSCRIBED' : 'UNSUBSCRIBED'
      operations.push(
        ...selectedContacts.map((contact) =>
          contactListApi.updateSubscription(
            contact.email,
            live.audienceId,
            status
          )
        )
      )
    } else if (bulkAction === 'tag' && tagMode === 'add') {
      operations.push(
        ...selectedTags.map((item) =>
          contactListApi.assignTag(item.id, contactIds)
        )
      )
    } else if (bulkAction === 'tag') {
      operations.push(
        ...selectedWithIds.flatMap((contact) =>
          selectedTags
            .filter((item) => contact.tag.split('|').includes(item.name))
            .map((item) => contactListApi.removeTag(item.id, contact.id))
        )
      )
    }
    if (!operations.length) {
      setError('No matching contact tags need to be removed.')
      return
    }

    setError('')
    setSavingBulkAction(true)
    try {
      const results = await Promise.allSettled(operations)
      const succeeded = results.filter(
        (result) => result.status === 'fulfilled'
      ).length
      const failed = results.length - succeeded
      if (succeeded) {
        await queryClient.invalidateQueries({
          queryKey: ['contact-list', live.audienceId],
        })
        if (bulkAction === 'tag') {
          await queryClient.invalidateQueries({
            queryKey: MARKETING_TAGS_QUERY_KEY,
          })
        }
      }
      if (failed) {
        const firstFailure = results.find(
          (result): result is PromiseRejectedResult =>
            result.status === 'rejected'
        )
        setError(contactWriteError(firstFailure?.reason))
        setBulkNotice(
          `${succeeded} of ${operations.length} bulk updates succeeded. Failed changes remain selected.`
        )
        return
      }

      const count = selectedContacts.length
      const message =
        bulkAction === 'archive'
          ? `${count} contacts archived.`
          : bulkAction === 'restore'
            ? `${count} contacts restored.`
            : bulkAction === 'tag'
              ? `Tags updated for ${count} contacts.`
              : `Email subscription updated for ${count} contacts.`
      setBulkNotice(message)
      setBulkAction(null)
      setSelected([])
    } finally {
      setSavingBulkAction(false)
    }
  }
  async function readImport(file?: File) {
    setImportRows([])
    setImportNotice('')
    setReading(true)
    try {
      if (!file) return
      const { read, utils } = await import('xlsx')
      const workbook = read(await file.arrayBuffer(), { type: 'array' })
      const rows = utils.sheet_to_json<Record<string, unknown>>(
        workbook.Sheets[workbook.SheetNames[0]],
        { defval: '' }
      )
      const seen = new Set(contacts.map((c) => c.email.toLowerCase()))
      const next: Contact[] = []
      for (const row of rows) {
        const normalized = Object.fromEntries(
          Object.entries(row).map(([key, value]) => [
            key.toLowerCase().replace(/[^a-z]/g, ''),
            String(value).trim(),
          ])
        )
        const email = normalized.emailaddress || normalized.email || ''
        if (
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
          seen.has(email.toLowerCase())
        )
          continue
        seen.add(email.toLowerCase())
        const now = new Date().toLocaleString('en-US')
        next.push({
          email,
          first: normalized.firstname || '',
          last: normalized.lastname || '',
          address: normalized.address || '',
          phone: normalized.phonenumber || normalized.phone || '',
          birthday: normalized.birthday || '',
          company: normalized.company || '',
          tag: normalized.tags || '',
          status: 'Non-subscribed',
          source: 'Import',
          rating: '0',
          added: now,
          changed: now,
        })
      }
      setImportRows(next)
      setImportNotice(
        `${next.length} new contacts ready to import. ${rows.length - next.length} duplicate or invalid rows skipped.`
      )
    } catch {
      setImportNotice(
        'Unable to read this file. Choose a CSV or Excel file with an Email Address column.'
      )
    } finally {
      setReading(false)
    }
  }
  const visible = contacts.filter(
    (c) =>
      (!status.length || status.includes(c.status)) &&
      (!tag.length || tag.some((value) => c.tag.split('|').includes(value))) &&
      (!source.length || source.includes(c.source)) &&
      (!segment.length ||
        segments.some(
          (item) => segment.includes(item.name) && item.status === c.status
        )) &&
      (!advanced ||
        `${c.first} ${c.last}`.toLowerCase().includes(name.toLowerCase()))
  )
  const tableColumns: ContactColumn[] = showArchived
    ? ['email', 'first', 'last', 'status', 'changed']
    : (columnOrder as ContactColumn[]).filter((key) =>
        visibleColumns.includes(key)
      )
  visible.sort(
    (a, b) =>
      a.address.localeCompare(b.address) * (addressDirection === 'asc' ? 1 : -1)
  )
  const allSelected =
    visible.length > 0 && visible.every((c) => selected.includes(c.email))
  const contactsLoading = live.contacts.isPending || live.searching
  const contactsRefreshing = live.contacts.isFetching && !contactsLoading
  const hasActiveFilters =
    !!query ||
    status.length > 0 ||
    tag.length > 0 ||
    source.length > 0 ||
    segment.length > 0 ||
    !!name
  function clearContactFilters() {
    setQuery('')
    setStatus([])
    setTag([])
    setSource([])
    setSegment([])
    setName('')
    setAdvanced(false)
  }
  async function exportContacts() {
    if (showArchived) {
      downloadContacts(
        contacts,
        `archived-contacts-${new Date().toISOString().slice(0, 10)}.csv`
      )
      setBulkNotice(`${contacts.length} archived contacts exported.`)
      return
    }
    if (!live.audienceId) {
      setBulkNotice('Choose an audience before exporting contacts.')
      return
    }
    if (exportingContacts) return

    setExportingContacts(true)
    setBulkNotice('')
    try {
      const file = await contactListApi.exportContacts(live.audienceId)
      downloadFile(file.blob, file.filename)
      setBulkNotice(`${file.filename} downloaded.`)
    } catch (cause) {
      setBulkNotice(
        `Contacts could not be exported. ${contactReadError(cause)}`
      )
    } finally {
      setExportingContacts(false)
    }
  }
  async function addContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const form = event.currentTarget
    const data = new FormData(form)
    const value = (key: string) => String(data.get(key) ?? '').trim()
    const email = value('email')
    const existing = contacts.find(
      (contact) => contact.email.toLowerCase() === email.toLowerCase()
    )
    const updateExisting = data.get('updateExisting') === 'on'
    if (existing && !updateExisting) {
      setError(
        'This email address is already in your audience. Select the update profile option to save changes.'
      )
      return
    }
    const consent = data.get('consent') === 'on'
    const birthday = value('birthday')
    const company = value('company')
    const firstName = value('first')
    const lastName = value('last')
    const phone = value('phone')
    const location = value('address')
    const metadata = {
      ...(birthday ? { birthday } : {}),
      ...(company ? { company } : {}),
    }
    if (
      newContactTags.length > 100 ||
      newContactTags.some(
        (id) => !(tags.data ?? []).some((tag) => tag.id === id)
      )
    ) {
      setError(
        'Choose up to 100 tags from this audience. Refresh tags and try again.'
      )
      return
    }
    const acceptedAt = new Date().toISOString()
    setSavingContact(true)
    try {
      const targetAudienceId = await getOrCreateMailchimpAudienceId(
        live.audienceId,
        live.options
      )
      await contactListApi.create(targetAudienceId, {
        email,
        ...(newContactTags.length ? { tagIds: [...newContactTags] } : {}),
        ...(firstName ? { firstName } : {}),
        ...(lastName ? { lastName } : {}),
        ...(phone ? { phone } : {}),
        ...(location ? { location } : {}),
        ...(Object.keys(metadata).length ? { metadata } : {}),
        ...(consent
          ? { subscriptionStatus: 'SUBSCRIBED' as const }
          : !updateExisting
            ? { subscriptionStatus: 'NON_SUBSCRIBED' as const }
            : {}),
        ...(consent
          ? {
              consentSource: 'ADMIN',
              consentProof: {
                formVersion: 'admin-contact-form',
                acceptedAt,
              },
            }
          : {}),
        updateExisting,
      })
      if (!live.audienceId) {
        live.selectAudience(targetAudienceId)
        await queryClient.invalidateQueries({
          queryKey: ['contact-list', 'audiences'],
        })
      }
      await queryClient.invalidateQueries({
        queryKey: ['contact-list', targetAudienceId],
      })
      if (newContactTags.length) {
        await queryClient.invalidateQueries({
          queryKey: MARKETING_TAGS_QUERY_KEY,
        })
      }
      form.reset()
      setNewContactTags([])
      setAdding(false)
    } catch (saveError) {
      setError(contactWriteError(saveError))
    } finally {
      setSavingContact(false)
    }
  }
  return (
    <section className='mc-contacts-page'>
      <div className='mc-contacts-heading'>
        <div className='mc-contacts-title'>
          <span className='mc-contacts-title-icon' aria-hidden='true'>
            <UsersRound size={20} />
          </span>
          <div>
            <h2>Contacts</h2>
            <p>Manage, organize, and prepare your contacts for campaigns.</p>
          </div>
        </div>
        <div className='mc-contact-pagebar-actions'>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className='mc-button mc-contact-audience-menu-trigger'
                aria-label='Audience options'
              >
                <MoreVertical size={18} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='mc-contact-add-menu'>
              <DropdownMenuItem
                onSelect={() =>
                  onAudiencePage
                    ? onAudiencePage('settings')
                    : setAudienceUtilityPanel('settings')
                }
              >
                Audience settings
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() =>
                  onAudiencePage
                    ? onAudiencePage('fields')
                    : setAudienceUtilityPanel('fields')
                }
              >
                Audience fields and merge tags
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  setShowArchived(false)
                  setSelected([])
                  setStatus(['Subscribed'])
                }}
              >
                Unsubscribe emails
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() =>
                  onAudiencePage
                    ? onAudiencePage('groups')
                    : setAudienceUtilityPanel('groups')
                }
              >
                Groups
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  setStatus([])
                  setShowArchived(true)
                  setSelected([])
                }}
              >
                Archived contacts
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => setAudienceUtilityPanel('import-history')}
              >
                Import history
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => setAudienceUtilityPanel('export-history')}
              >
                Export history
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <button
            type='button'
            className='mc-button'
            onClick={() => setCreatingAudience(true)}
          >
            <UsersRound size={17} />
            Create audience
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className='mc-button mc-button-primary'>
                <UserPlus size={17} />
                Add contacts
                <ChevronDown size={18} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='mc-contact-add-menu'>
              <DropdownMenuItem
                onSelect={() => {
                  setImportRows([])
                  setImportNotice('')
                  setImportConsent(false)
                  if (onImport) onImport()
                  else setManage('import')
                }}
              >
                Import contacts
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  setNewContactTags([])
                  void tags.refetch()
                  setAdding(true)
                  setError('')
                }}
              >
                Add a single contact
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setManage('integrations')}>
                View all integrations
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div id='mc-contacts-main' className='mc-contacts-content'>
        {showArchived && (
          <section className='mc-archived-contact-heading'>
            <h2>Archived contacts</h2>
            <div className='mc-archived-contact-summary'>
              <strong>
                {live.contacts.isPending
                  ? 'Loading archived contacts…'
                  : `${contacts.length.toLocaleString()} archived contacts`}
              </strong>
              <button
                className='mc-button'
                onClick={() => {
                  setShowArchived(false)
                  setSelected([])
                  setBulkNotice('')
                }}
              >
                <X size={17} />
                Exit archive
              </button>
            </div>
          </section>
        )}
        {live.options.length > 1 && (
          <label className='mc-contact-audience-choice'>
            Audience{' '}
            <select
              aria-label='Choose audience'
              value={live.audienceId}
              onChange={(event) => {
                live.selectAudience(event.target.value)
                setQuery('')
                setSelected([])
                setStatus([])
                setTag([])
                setSource([])
                setSegment([])
                setName('')
                setAdvanced(false)
                setShowArchived(false)
              }}
            >
              <option value='' disabled>
                Choose an audience
              </option>
              {live.options.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {live.audiences.isPending && (
          <p role='status' className='mc-contact-inline-status'>
            <Loader2 size={15} className='animate-spin' />
            Loading audiences…
          </p>
        )}
        {live.audiences.isSuccess && !live.options.length && (
          <p className='mc-contact-note'>
            No audiences are available for contact management. Account contacts
            are still shown below.
          </p>
        )}
        {[live.audiences, live.contacts, live.stats]
          .filter((item) => item.isError)
          .map((item, index) => (
            <p key={index} role='alert' className='mc-contact-read-error'>
              {contactReadError(item.error)}{' '}
              <button className='mc-button' onClick={() => void item.refetch()}>
                Try again
              </button>
            </p>
          ))}

        {!showArchived && (
          <section className='mc-contact-controls-card'>
            <div className='mc-contact-filters'>
              <label className='mc-contact-search'>
                <Search size={18} />
                <input
                  aria-label='Search contacts'
                  placeholder='Search contacts'
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <ContactFilter
                label='Segments'
                options={segments.map((item) => ({
                  value: item.name,
                  label: item.name,
                }))}
                selected={segment}
                onChange={setSegment}
                footer='Manage segments'
                onManage={() => {
                  setError('')
                  setManage('segments')
                }}
              />
              <ContactFilter
                label='Subscription status'
                options={statusOptions}
                selected={status}
                onChange={setStatus}
                searchable={false}
                heading='Email'
              />
              <ContactFilter
                label='Tags'
                options={availableTags.map((value) => ({
                  value,
                  label: value,
                }))}
                selected={tag}
                onChange={setTag}
                footer='Manage tags'
                onManage={onManageTags}
              />
              <ContactFilter
                label='Signup source'
                options={['Admin Add', 'Hosted Signup Form', 'Import'].map(
                  (value) => ({ value, label: value })
                )}
                selected={source}
                onChange={setSource}
              />
              <button
                className='mc-button mc-contact-text-button'
                aria-expanded={advanced}
                onClick={() => setAdvanced(!advanced)}
              >
                <SlidersHorizontal size={17} />
                Advanced
              </button>
              {hasActiveFilters && (
                <button
                  className='mc-button mc-contact-clear-filters'
                  onClick={clearContactFilters}
                >
                  Clear filters
                </button>
              )}
            </div>
            {advanced && (
              <div className='mc-contact-advanced'>
                <label>
                  <span>Name contains</span>
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder='Search by first or last name'
                  />
                </label>
                <button
                  className='mc-button'
                  onClick={() => {
                    setName('')
                    setAdvanced(false)
                  }}
                >
                  Close
                </button>
              </div>
            )}
            <div className='mc-contact-summary'>
              <div className='mc-contact-summary-metrics'>
                <div>
                  <UsersRound size={18} />
                  <span>
                    <strong>{totalContactCount}</strong>
                    <small>Total contacts</small>
                  </span>
                </div>
                <div>
                  <Mail size={18} />
                  <span>
                    <strong>{subscribedContactCount}</strong>
                    <small>Email subscribers</small>
                  </span>
                </div>
              </div>
              <button
                className='mc-button mc-contact-text-button'
                onClick={onAnalytics}
              >
                See audience analytics
              </button>
            </div>
          </section>
        )}
        <div className='mc-contact-table-panel'>
          <div className='mc-contact-table-actions'>
            <div className='mc-contact-bulk-actions'>
              {contactsRefreshing && (
                <span className='mc-contact-refreshing' role='status'>
                  <Loader2 size={14} className='animate-spin' />
                  Refreshing…
                </span>
              )}
              {selected.length > 0 && (
                <>
                  <span
                    className='mc-contact-selected-count'
                    aria-live='polite'
                  >
                    {selected.length} selected
                  </span>
                  <button
                    className='mc-button mc-contact-text-button'
                    onClick={() => {
                      setBulkTags([])
                      setBulkTagSearch('')
                      setTagMode('add')
                      setBulkAction('tag')
                    }}
                  >
                    <Tag size={16} />
                    Tag contacts
                  </button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className='mc-button mc-contact-text-button'>
                        <Mail size={16} />
                        Email subscription
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='start' className='mc-menu'>
                      <DropdownMenuItem
                        onSelect={() => setBulkAction('subscribe')}
                      >
                        Subscribe
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => setBulkAction('unsubscribe')}
                      >
                        Unsubscribe
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  {showArchived ? (
                    <button
                      className='mc-button mc-contact-text-button'
                      onClick={() => setBulkAction('restore')}
                    >
                      <RotateCcw size={16} />
                      Restore contacts
                    </button>
                  ) : (
                    <button
                      className='mc-button mc-contact-text-button'
                      onClick={() => setBulkAction('archive')}
                    >
                      <Archive size={16} />
                      Archive
                    </button>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        className='mc-button mc-contact-text-button mc-contact-more'
                        aria-label='More contact actions'
                      >
                        <MoreVertical size={18} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align='center'
                      className='mc-contact-more-menu'
                    >
                      <DropdownMenuItem
                        disabled
                        title='Permanent deletion is not supported by the contact API.'
                      >
                        <Trash2 size={17} />
                        Delete permanently (unavailable)
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              )}
            </div>
            {!showArchived && (
              <Popover
                open={columnsOpen}
                onOpenChange={(open) => {
                  if (open) {
                    setDraftColumns([...visibleColumns])
                    setDraftOrder([...columnOrder])
                  }
                  setColumnsOpen(open)
                }}
              >
                <PopoverTrigger asChild>
                  <button className='mc-button mc-contact-text-button'>
                    <Settings size={18} />
                    Columns
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align='end'
                  side='bottom'
                  sideOffset={20}
                  className='mc-columns-panel'
                  aria-label='Columns'
                >
                  <div className='mc-columns-heading'>
                    <h2>Columns</h2>
                    <button
                      type='button'
                      aria-label='Close columns'
                      onClick={() => setColumnsOpen(false)}
                    >
                      <X size={18} />
                    </button>
                  </div>
                  <p>Customize how columns appear.</p>
                  <div className='mc-columns-options'>
                    {draftOrder.map((key) => (
                      <div
                        key={key}
                        className='mc-columns-option'
                        onDragOver={(event) => {
                          if (key !== 'email') event.preventDefault()
                        }}
                        onDrop={(event) => {
                          event.preventDefault()
                          if (draggingColumn.current)
                            moveColumn(draggingColumn.current, key)
                          draggingColumn.current = null
                        }}
                      >
                        <label>
                          <input
                            type='checkbox'
                            checked={draftColumns.includes(key)}
                            disabled={key === 'email'}
                            onChange={(event) =>
                              setDraftColumns((previous) =>
                                event.target.checked
                                  ? [...previous, key]
                                  : previous.filter((value) => value !== key)
                              )
                            }
                          />
                          <span>{columns[key as ContactColumn]}</span>
                        </label>
                        {key !== 'email' && (
                          <button
                            type='button'
                            className='mc-columns-grip'
                            draggable
                            aria-label={`Reorder ${columns[key as ContactColumn]}`}
                            title='Drag to reorder, or use the up and down arrow keys'
                            onDragStart={(event) => {
                              draggingColumn.current = key
                              event.dataTransfer.effectAllowed = 'move'
                              event.dataTransfer.setData('text/plain', key)
                            }}
                            onDragEnd={() => {
                              draggingColumn.current = null
                            }}
                            onKeyDown={(event) => {
                              if (
                                event.key !== 'ArrowUp' &&
                                event.key !== 'ArrowDown'
                              )
                                return
                              event.preventDefault()
                              const target =
                                draftOrder[
                                  draftOrder.indexOf(key) +
                                    (event.key === 'ArrowUp' ? -1 : 1)
                                ]
                              if (target) moveColumn(key, target)
                            }}
                          >
                            <GripVertical size={22} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <button
                    type='button'
                    className='mc-columns-apply'
                    onClick={() => {
                      setVisibleColumns(
                        draftOrder.filter((key) => draftColumns.includes(key))
                      )
                      setColumnOrder([...draftOrder])
                      setColumnsOpen(false)
                    }}
                  >
                    Apply
                  </button>
                </PopoverContent>
              </Popover>
            )}
            <button
              type='button'
              className='mc-button mc-contact-text-button'
              disabled={exportingContacts}
              aria-busy={exportingContacts}
              onClick={() => void exportContacts()}
            >
              {exportingContacts ? (
                <Loader2 size={18} className='animate-spin' />
              ) : (
                <Download size={18} />
              )}
              {exportingContacts
                ? 'Exporting…'
                : showArchived
                  ? 'Export all archived'
                  : 'Export all contacts'}
            </button>
          </div>
          <div
            className='mc-contact-table-scroll'
            tabIndex={0}
            role='region'
            aria-label='Contacts table'
          >
            <table
              className='mc-contact-table'
              style={{
                width:
                  selectionColumnWidth +
                  tableColumns.reduce(
                    (total, key) => total + columnWidths[key],
                    0
                  ),
              }}
            >
              <colgroup>
                <col style={{ width: selectionColumnWidth }} />
                {tableColumns.map((key) => (
                  <col key={key} style={{ width: columnWidths[key] }} />
                ))}
              </colgroup>
              <thead>
                <tr>
                  <th>
                    <input
                      type='checkbox'
                      aria-label='Select all visible contacts'
                      checked={allSelected}
                      onChange={() =>
                        setSelected(
                          allSelected
                            ? selected.filter(
                                (email) =>
                                  !visible.some((c) => c.email === email)
                              )
                            : [
                                ...new Set([
                                  ...selected,
                                  ...visible.map((c) => c.email),
                                ]),
                              ]
                        )
                      }
                    />
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          className='mc-contact-selection-menu'
                          aria-label='Selection options'
                        >
                          <ChevronDown size={13} />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align='start'>
                        <DropdownMenuItem
                          onSelect={() =>
                            setSelected(visible.map((c) => c.email))
                          }
                        >
                          Select all visible contacts
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setSelected([])}>
                          Deselect all contacts
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </th>
                  {tableColumns.map((key) => (
                    <th
                      key={key}
                      scope='col'
                      data-column={key}
                      aria-sort={
                        key === 'address'
                          ? addressDirection === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                    >
                      {showArchived && key === 'status' ? (
                        'Contact Status'
                      ) : key === 'address' ? (
                        <button
                          className='mc-contact-sort'
                          onClick={() =>
                            setAddressDirection((previous) =>
                              previous === 'asc' ? 'desc' : 'asc'
                            )
                          }
                        >
                          {columns[key]}
                          {addressDirection === 'asc' ? (
                            <ArrowUp size={17} />
                          ) : (
                            <ArrowDown size={17} />
                          )}
                        </button>
                      ) : (
                        columns[key]
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {contactsLoading &&
                  !contacts.length &&
                  [0, 1, 2, 3, 4].map((row) => (
                    <tr key={`loading-${row}`} aria-hidden='true'>
                      <td>
                        <span className='mc-contact-skeleton mc-contact-skeleton-check' />
                      </td>
                      {tableColumns.map((key, index) => (
                        <td key={key} data-column={key}>
                          <span
                            className='mc-contact-skeleton'
                            style={{
                              width: `${Math.max(34, 78 - index * 7)}%`,
                            }}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                {visible.map((c) => (
                  <tr key={c.email}>
                    <td>
                      <input
                        type='checkbox'
                        aria-label={`Select ${c.email}`}
                        checked={selected.includes(c.email)}
                        onChange={() =>
                          setSelected((previous) =>
                            previous.includes(c.email)
                              ? previous.filter((email) => email !== c.email)
                              : [...previous, c.email]
                          )
                        }
                      />
                    </td>
                    {tableColumns.map((key) => (
                      <td
                        key={key}
                        data-column={key}
                        title={
                          key === 'tag'
                            ? c.tag.split('|').filter(Boolean).join(', ')
                            : c[key]
                        }
                      >
                        {key === 'email' ? (
                          <a href={`mailto:${c.email}`}>{c.email}</a>
                        ) : key === 'status' ? (
                          <span
                            className={`mc-contact-status ${c.status === 'Subscribed' ? 'is-subscribed' : ''}`}
                          >
                            {showArchived ? 'Archived' : c.status}
                          </span>
                        ) : key === 'tag' ? (
                          <div className='mc-contact-tags'>
                            {c.tag
                              .split('|')
                              .filter(Boolean)
                              .slice(0, 2)
                              .map((t) => (
                                <span key={t}>{t}</span>
                              ))}
                            {c.tag.split('|').filter(Boolean).length > 2 && (
                              <small
                                title={c.tag.split('|').slice(2).join(', ')}
                              >
                                + {c.tag.split('|').length - 2}
                              </small>
                            )}
                          </div>
                        ) : key === 'rating' ? (
                          <span
                            className='mc-contact-rating'
                            aria-label={`${c.rating} out of 5 stars`}
                          >
                            {[1, 2, 3, 4, 5].map((value) => (
                              <Star
                                key={value}
                                size={19}
                                fill='currentColor'
                                className={
                                  value <= Number(c.rating) ? 'is-filled' : ''
                                }
                              />
                            ))}
                          </span>
                        ) : key === 'source' && c.source === 'Import' ? (
                          'List Import from File Upload'
                        ) : (
                          c[key]
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
                {!contactsLoading && !visible.length && (
                  <tr>
                    <td
                      className='mc-contact-empty-cell'
                      colSpan={tableColumns.length + 1}
                    >
                      <div className='mc-contact-empty-state'>
                        <span aria-hidden='true'>
                          <UsersRound size={21} />
                        </span>
                        <strong>
                          {live.contacts.isError
                            ? 'Contacts could not be loaded'
                            : showArchived && !live.audienceId
                              ? 'Choose an audience'
                              : hasActiveFilters
                                ? 'No matching contacts'
                                : 'No contacts yet'}
                        </strong>
                        <p>
                          {live.contacts.isError
                            ? 'Try loading the contact service again.'
                            : showArchived && !live.audienceId
                              ? 'Select an audience above to view its archived contacts.'
                              : hasActiveFilters
                                ? 'Clear your filters or try another search.'
                                : 'Add a contact or import an existing contact list.'}
                        </p>
                        {hasActiveFilters && (
                          <button
                            className='mc-button'
                            onClick={clearContactFilters}
                          >
                            Clear filters
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className='mc-contact-table-footer'>
            <span>
              {visible.length.toLocaleString()} contact
              {visible.length === 1 ? '' : 's'} shown
            </span>
            {live.audienceId && (
              <span>
                {live.options.find((item) => item.id === live.audienceId)?.name}
              </span>
            )}
          </div>
        </div>
        {bulkNotice && (
          <p role='status' className='mc-contact-bulk-notice'>
            {bulkNotice}
          </p>
        )}
        {!showArchived && (
          <div className='mc-contact-archive-switch'>
            <button
              className='mc-button mc-contact-text-button'
              onClick={() => {
                setShowArchived(!showArchived)
                setSelected([])
              }}
            >
              {showArchived
                ? 'Back to active contacts'
                : 'View archived contacts'}
            </button>
            {showArchived && <span>Showing archived contacts</span>}
          </div>
        )}
      </div>
      <Dialog
        open={bulkAction !== null}
        onOpenChange={(open) => {
          if (!open) setBulkAction(null)
        }}
      >
        <DialogContent className='mc-dialog'>
          <DialogHeader>
            <DialogTitle>
              {bulkAction === 'tag'
                ? 'Tag contacts'
                : bulkAction === 'archive'
                  ? 'Archive contacts'
                  : bulkAction === 'restore'
                    ? 'Restore contacts'
                    : bulkAction === 'subscribe'
                      ? 'Subscribe contacts'
                      : 'Unsubscribe contacts'}
            </DialogTitle>
            <DialogDescription>
              {bulkAction === 'tag'
                ? `Update tags for ${selected.length} selected contacts.`
                : bulkAction === 'archive'
                  ? `Archive ${selected.length} contacts? You can restore them from archived contacts.`
                  : bulkAction === 'restore'
                    ? `Restore ${selected.length} archived contacts to the active audience?`
                    : bulkAction === 'subscribe'
                      ? `Confirm that these ${selected.length} contacts have given permission to receive marketing emails.`
                      : `Unsubscribe ${selected.length} contacts from marketing emails?`}
            </DialogDescription>
          </DialogHeader>
          {bulkAction === 'tag' && (
            <div className='mc-contact-form'>
              <label>
                Action
                <select
                  value={tagMode}
                  onChange={(event) => setTagMode(event.target.value)}
                >
                  <option value='add'>Add tags</option>
                  <option value='remove'>Remove tags</option>
                </select>
              </label>
              <label>
                Search tags
                <input
                  value={bulkTagSearch}
                  onChange={(event) => setBulkTagSearch(event.target.value)}
                />
              </label>
              <div className='mc-bulk-tag-options'>
                {tags.isPending ? (
                  <p role='status'>Loading audience tags…</p>
                ) : tags.isError ? (
                  <p role='alert'>{contactReadError(tags.error)}</p>
                ) : !tags.data?.length ? (
                  <p>No tags are available for this audience yet.</p>
                ) : (
                  (tags.data ?? [])
                    .filter((item) =>
                      item.name
                        .toLowerCase()
                        .includes(bulkTagSearch.toLowerCase())
                    )
                    .map((item) => (
                      <label key={item.id}>
                        <input
                          type='checkbox'
                          checked={bulkTags.includes(item.name)}
                          onChange={() =>
                            setBulkTags((previous) =>
                              previous.includes(item.name)
                                ? previous.filter(
                                    (value) => value !== item.name
                                  )
                                : [...previous, item.name]
                            )
                          }
                        />
                        {item.name}
                      </label>
                    ))
                )}
              </div>
            </div>
          )}
          {error && <p role='alert'>{error}</p>}
          <div className='mc-bulk-dialog-actions'>
            <button className='mc-button' onClick={() => setBulkAction(null)}>
              Cancel
            </button>
            <button
              className='mc-button mc-button-primary'
              disabled={
                savingBulkAction ||
                !selected.length ||
                (bulkAction === 'tag' &&
                  (!bulkTags.length || tags.isPending || tags.isError))
              }
              onClick={applyBulkAction}
            >
              {bulkAction === 'tag'
                ? 'Apply tags'
                : bulkAction === 'archive'
                  ? 'Archive contacts'
                  : bulkAction === 'restore'
                    ? 'Restore contacts'
                    : bulkAction === 'subscribe'
                      ? 'Confirm subscription'
                      : 'Unsubscribe contacts'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog
        open={audienceUtilityPanel !== null}
        onOpenChange={(open) => {
          if (!open) setAudienceUtilityPanel(null)
        }}
      >
        <DialogContent className='mc-dialog'>
          <DialogHeader>
            <DialogTitle>
              {audienceUtilityPanel === 'settings'
                ? 'Audience settings'
                : audienceUtilityPanel === 'fields'
                  ? 'Audience fields and merge tags'
                  : audienceUtilityPanel === 'groups'
                    ? 'Groups'
                    : audienceUtilityPanel === 'import-history'
                      ? 'Import history'
                      : 'Export history'}
            </DialogTitle>
            <DialogDescription>
              {audienceUtilityPanel === 'settings'
                ? `Selected audience: ${live.options.find((item) => item.id === live.audienceId)?.name ?? 'None'}.`
                : audienceUtilityPanel === 'fields'
                  ? 'This UI panel is not connected to saved audience fields or merge tags yet.'
                  : audienceUtilityPanel === 'groups'
                    ? 'This UI panel is not connected to saved audience groups yet.'
                    : audienceUtilityPanel === 'import-history'
                      ? 'Import history is not available in this UI yet.'
                      : 'Export history is not available in this UI yet.'}
            </DialogDescription>
          </DialogHeader>
          {audienceUtilityPanel === 'settings' && (
            <p className='mc-contact-utility-note'>
              Settings shown here are for the selected audience. Changes are not
              saved.
            </p>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={manage !== null}
        onOpenChange={(open) => {
          if (!open) setManage(null)
        }}
      >
        <DialogContent className='mc-dialog'>
          <DialogHeader>
            <DialogTitle>
              {manage === 'import'
                ? 'Import contacts'
                : manage === 'segments'
                  ? 'Manage segments'
                  : 'Integrations'}
            </DialogTitle>
            <DialogDescription>
              {manage === 'import'
                ? 'Upload a CSV or Excel file with Email Address, First Name, and Last Name columns.'
                : manage === 'segments'
                  ? 'Save a group of contacts by their email subscription status.'
                  : 'No integrations are connected to this audience.'}
            </DialogDescription>
          </DialogHeader>
          {manage === 'import' && (
            <div className='mc-contact-form'>
              <label>
                Contact file
                <input
                  type='file'
                  accept='.csv,.xlsx,.xls'
                  disabled={reading}
                  onChange={(event) => void readImport(event.target.files?.[0])}
                />
              </label>
              <label className='mc-contact-consent'>
                <input
                  type='checkbox'
                  checked={importConsent}
                  onChange={(event) => setImportConsent(event.target.checked)}
                />
                These contacts gave permission to receive marketing emails.
              </label>
              <p role='status'>
                {reading ? 'Reading contacts…' : importNotice}
              </p>
              <button
                className='mc-button mc-button-primary'
                disabled={reading || !importRows.length}
                onClick={() => {
                  updateContacts([
                    ...contacts,
                    ...importRows.map((c) => ({
                      ...c,
                      status: importConsent ? 'Subscribed' : 'Non-subscribed',
                    })),
                  ])
                  setManage(null)
                }}
              >
                Import {importRows.length || ''} contacts
              </button>
            </div>
          )}
          {manage === 'segments' && (
            <>
              <div className='mc-segment-list'>
                {segments.length ? (
                  segments.map((item) => (
                    <div key={item.name}>
                      <span>
                        <strong>{item.name}</strong>
                        <small>{item.status}</small>
                      </span>
                      <button
                        className='mc-button'
                        onClick={() => {
                          const next = segments.filter(
                            (s) => s.name !== item.name
                          )
                          setSegments(next)
                          setSegment((previous) =>
                            previous.filter((name) => name !== item.name)
                          )
                          try {
                            localStorage.setItem(
                              'murika-mailchimp-segments',
                              JSON.stringify(next)
                            )
                          } catch {
                            /* Retain session changes. */
                          }
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  ))
                ) : (
                  <p>No saved segments yet.</p>
                )}
              </div>
              <form
                className='mc-contact-form'
                onSubmit={(event) => {
                  event.preventDefault()
                  const data = new FormData(event.currentTarget)
                  const name = String(data.get('name')).trim()
                  if (
                    !name ||
                    segments.some(
                      (item) => item.name.toLowerCase() === name.toLowerCase()
                    )
                  ) {
                    setError('Enter a unique segment name.')
                    return
                  }
                  const next = [
                    ...segments,
                    { name, status: String(data.get('status')) },
                  ]
                  setSegments(next)
                  try {
                    localStorage.setItem(
                      'murika-mailchimp-segments',
                      JSON.stringify(next)
                    )
                  } catch {
                    /* Retain session changes. */
                  }
                  setError('')
                  event.currentTarget.reset()
                }}
              >
                <label>
                  Segment name
                  <input name='name' required />
                </label>
                <label>
                  Subscription status
                  <select name='status'>
                    {statusOptions.map((option) => (
                      <option key={option.value}>{option.value}</option>
                    ))}
                  </select>
                </label>
                {error && <p role='alert'>{error}</p>}
                <button className='mc-button mc-button-primary'>
                  Save segment
                </button>
              </form>
            </>
          )}
          {manage === 'integrations' && (
            <p>
              Contact syncing and file imports will be available once those
              integrations are connected. You can add contacts manually for now.
            </p>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={creatingAudience} onOpenChange={setCreatingAudience}>
        <DialogContent className='mc-dialog'>
          <DialogHeader>
            <DialogTitle>Create audience</DialogTitle>
            <DialogDescription>
              Set up a new contact audience for your marketing campaigns.
            </DialogDescription>
          </DialogHeader>
          <form
            className='mc-form-grid'
            onSubmit={(event) => {
              event.preventDefault()
              const payload: CreateAudienceDTO = {
                name: audienceForm.name.trim(),
                description: audienceForm.description?.trim() || null,
                defaultSenderName:
                  audienceForm.defaultSenderName?.trim() || null,
                defaultSenderEmail:
                  audienceForm.defaultSenderEmail?.trim() || null,
                replyToEmail: audienceForm.replyToEmail?.trim() || null,
              }
              if (!payload.name) {
                setError('Audience name is required.')
                return
              }
              setError('')
              createAudienceMutation.mutate(payload)
            }}
          >
            <div className='mc-form-field'>
              <label htmlFor='audience-name'>Audience name</label>
              <input
                id='audience-name'
                value={audienceForm.name}
                onChange={(event) =>
                  setAudienceForm((previous) => ({
                    ...previous,
                    name: event.target.value,
                  }))
                }
                required
              />
            </div>
            <div className='mc-form-field'>
              <label htmlFor='audience-description'>Description</label>
              <textarea
                id='audience-description'
                rows={4}
                value={audienceForm.description ?? ''}
                onChange={(event) =>
                  setAudienceForm((previous) => ({
                    ...previous,
                    description: event.target.value,
                  }))
                }
              />
            </div>
            <div className='mc-form-field'>
              <label htmlFor='audience-default-sender-name'>
                Default sender name
              </label>
              <input
                id='audience-default-sender-name'
                value={audienceForm.defaultSenderName ?? ''}
                onChange={(event) =>
                  setAudienceForm((previous) => ({
                    ...previous,
                    defaultSenderName: event.target.value,
                  }))
                }
              />
            </div>
            <div className='mc-form-field'>
              <label htmlFor='audience-default-sender-email'>
                Default sender email
              </label>
              <input
                id='audience-default-sender-email'
                type='email'
                value={audienceForm.defaultSenderEmail ?? ''}
                onChange={(event) =>
                  setAudienceForm((previous) => ({
                    ...previous,
                    defaultSenderEmail: event.target.value,
                  }))
                }
              />
            </div>
            <div className='mc-form-field'>
              <label htmlFor='audience-reply-to-email'>Reply-to email</label>
              <input
                id='audience-reply-to-email'
                type='email'
                value={audienceForm.replyToEmail ?? ''}
                onChange={(event) =>
                  setAudienceForm((previous) => ({
                    ...previous,
                    replyToEmail: event.target.value,
                  }))
                }
              />
            </div>
            {error && <p className='mc-form-error'>{error}</p>}
            <div className='mc-dialog-actions'>
              <button
                type='button'
                className='mc-button'
                onClick={() => setCreatingAudience(false)}
              >
                Cancel
              </button>
              <button
                type='submit'
                className='mc-button mc-button-primary'
                disabled={createAudienceMutation.isPending}
              >
                {createAudienceMutation.isPending
                  ? 'Creating…'
                  : 'Create audience'}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-2xl'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2'>
              <span className='grid size-9 place-items-center rounded-lg bg-primary/10 text-primary'>
                <UserPlus className='size-4' />
              </span>
              Add a contact
            </DialogTitle>
            <DialogDescription>
              Add a contact to your marketing audience and optionally assign
              tags.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={addContact} className='space-y-5'>
            <div className='grid gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='new-contact-first'>First name</Label>
                <Input
                  id='new-contact-first'
                  name='first'
                  autoComplete='given-name'
                  placeholder='First name'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='new-contact-last'>Last name</Label>
                <Input
                  id='new-contact-last'
                  name='last'
                  autoComplete='family-name'
                  placeholder='Last name'
                />
              </div>
            </div>

            <div className='space-y-2'>
              <Label htmlFor='new-contact-email'>Email address</Label>
              <Input
                id='new-contact-email'
                name='email'
                type='email'
                autoComplete='email'
                placeholder='contact@example.com'
                required
              />
            </div>

            <details className='group rounded-lg border bg-muted/15 p-4'>
              <summary className='flex cursor-pointer list-none items-center justify-between font-medium'>
                Additional contact details
                <ChevronDown className='size-4 transition-transform group-open:rotate-180' />
              </summary>
              <div className='mt-4 grid gap-4 border-t pt-4 sm:grid-cols-2'>
                <div className='space-y-2'>
                  <Label htmlFor='new-contact-address'>Address</Label>
                  <Input
                    id='new-contact-address'
                    name='address'
                    autoComplete='street-address'
                  />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='new-contact-phone'>Phone number</Label>
                  <Input
                    id='new-contact-phone'
                    name='phone'
                    type='tel'
                    autoComplete='tel'
                  />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='new-contact-birthday'>Birthday</Label>
                  <Input
                    id='new-contact-birthday'
                    name='birthday'
                    placeholder='MM/DD'
                    pattern='(0[1-9]|1[0-2])/(0[1-9]|[12][0-9]|3[01])'
                    title='Enter the birthday as MM/DD'
                  />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='new-contact-company'>Company</Label>
                  <Input
                    id='new-contact-company'
                    name='company'
                    autoComplete='organization'
                  />
                </div>
                <label className='flex items-start gap-3 text-sm sm:col-span-2'>
                  <input
                    name='consent'
                    type='checkbox'
                    className='mt-0.5 size-4 accent-primary'
                  />
                  This person gave permission to receive marketing emails.
                </label>
              </div>
            </details>

            <fieldset className='space-y-3' disabled={savingContact}>
              <legend className='text-sm font-medium'>Tags</legend>
              {tags.isFetching && (
                <p role='status' className='text-sm text-muted-foreground'>
                  Loading tags…
                </p>
              )}
              {tags.isError && (
                <div className='flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm'>
                  <p role='alert'>{contactReadError(tags.error)}</p>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    onClick={() => void tags.refetch()}
                  >
                    Retry
                  </Button>
                </div>
              )}
              <ContactFilter
                label='Type or select a tag name'
                options={(tags.data ?? []).map((tag) => ({
                  value: tag.id,
                  label: tag.name,
                }))}
                selected={newContactTags}
                onChange={(values) => {
                  if (values.length <= 100) setNewContactTags(values)
                }}
              />
              <div className='flex flex-wrap gap-2'>
                {newContactTags.map((id) => (
                  <Button
                    type='button'
                    key={id}
                    variant='secondary'
                    size='sm'
                    onClick={() =>
                      setNewContactTags((previous) =>
                        previous.filter((value) => value !== id)
                      )
                    }
                    aria-label={`Remove ${(tags.data ?? []).find((tag) => tag.id === id)?.name || 'tag'}`}
                  >
                    {(tags.data ?? []).find((tag) => tag.id === id)?.name ||
                      'Unavailable tag'}
                    <X className='size-3.5' />
                  </Button>
                ))}
              </div>
              {tags.isSuccess && !tags.data.length && (
                <p className='text-sm text-muted-foreground'>
                  No tags yet. Create tags on the Tags page to select them here.
                </p>
              )}
            </fieldset>

            {error && (
              <p
                role='alert'
                className='rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive'
              >
                {error}
              </p>
            )}

            <label className='flex items-start gap-3 text-sm text-muted-foreground'>
              <input
                name='updateExisting'
                type='checkbox'
                className='mt-0.5 size-4 accent-primary'
              />
              If this email already exists, update its non-empty fields.
            </label>

            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                disabled={savingContact}
                onClick={() => setAdding(false)}
              >
                Cancel
              </Button>
              <Button type='submit' disabled={savingContact}>
                {savingContact && <Loader2 className='animate-spin' />}
                {savingContact ? 'Saving…' : 'Add contact'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  )
}
