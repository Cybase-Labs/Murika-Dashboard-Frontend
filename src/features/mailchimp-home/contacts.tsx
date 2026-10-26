import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react'
import {
  Download,
  Search,
  Settings,
  SlidersHorizontal,
  ChevronDown,
  Star,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Tag,
  Mail,
  Archive,
  MoreVertical,
  Trash2,
  RotateCcw,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import { ContactFilter } from './contact-filter'

type Contact = {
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
const columnWidths: Record<keyof Contact, number> = {
  email: 360,
  first: 256,
  last: 256,
  address: 122,
  phone: 137,
  birthday: 112,
  company: 114,
  tag: 600,
  status: 200,
  source: 260,
  rating: 180,
  added: 200,
  changed: 200,
}
function readContacts(): Contact[] {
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
const referenceTags = [
  'testing tag',
  'Testing mail',
  'SIYB & DYB',
  'Q2 63 signal',
  'Photography',
  'Murika',
  'Member',
  'End year email',
  'Contact Import December 24 2025 12:05 pm',
  'Contact Import December 24 2025 12:01 pm',
  'Contact Import December 24 2025 11:50 am',
  'Ayute sourcing',
  '63 Signal',
]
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
}: {
  onAnalytics: () => void
  onManageTags: () => void
}) {
  const [contacts, setContacts] = useState(readContacts)
  const scrollRef = useRef<HTMLDivElement>(null)
  const tableRef = useRef<HTMLTableElement>(null)
  const [tableWidth, setTableWidth] = useState(0)
  const [viewportWidth, setViewportWidth] = useState(0)
  const [scrollPosition, setScrollPosition] = useState(0)
  const [scrollbarTop, setScrollbarTop] = useState(120)
  const [addressDirection, setAddressDirection] = useState<'asc' | 'desc'>(
    'asc'
  )
  useEffect(() => {
    const table = tableRef.current
    if (!table) return
    const observer = new ResizeObserver(() => {
      setTableWidth(table.scrollWidth)
      setViewportWidth(scrollRef.current?.clientWidth ?? 0)
      const panel = table.closest('.mc-contact-table-panel')
      if (panel && table.tHead)
        setScrollbarTop(
          table.tHead.getBoundingClientRect().bottom -
            panel.getBoundingClientRect().top -
            1
        )
    })
    observer.observe(table)
    if (table.parentElement) observer.observe(table.parentElement)
    const actions = table
      .closest('.mc-contact-table-panel')
      ?.querySelector('.mc-contact-table-actions')
    if (actions) observer.observe(actions)
    return () => observer.disconnect()
  }, [])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<string[]>([])
  const [tag, setTag] = useState<string[]>([])
  const [source, setSource] = useState<string[]>([])
  const [segment, setSegment] = useState<string[]>([])
  const [advanced, setAdvanced] = useState(false)
  const [name, setName] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [bulkAction, setBulkAction] = useState<
    'tag' | 'subscribe' | 'unsubscribe' | 'archive' | 'delete' | null
  >(null)
  const [bulkTags, setBulkTags] = useState<string[]>([])
  const [bulkTagSearch, setBulkTagSearch] = useState('')
  const [tagMode, setTagMode] = useState('add')
  const [showArchived, setShowArchived] = useState(false)
  const [archivedEmails, setArchivedEmails] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(
        localStorage.getItem('murika-mailchimp-archived') || '[]'
      )
      if (
        Array.isArray(saved) &&
        saved.every((email) => typeof email === 'string')
      )
        return saved
    } catch {
      /* Start with an empty archive if storage is unavailable. */
    }
    return []
  })
  const [bulkNotice, setBulkNotice] = useState('')
  function updateArchive(next: string[]) {
    setArchivedEmails(next)
    try {
      localStorage.setItem('murika-mailchimp-archived', JSON.stringify(next))
    } catch {
      /* Retain session changes. */
    }
  }
  function applyBulkAction() {
    const count = selected.length
    const now = new Date().toLocaleString('en-US')
    if (bulkAction === 'archive') {
      updateArchive([...new Set([...archivedEmails, ...selected])])
      setBulkNotice(`${count} contacts archived.`)
    } else if (bulkAction === 'delete') {
      updateContacts(
        contacts.filter((contact) => !selected.includes(contact.email))
      )
      updateArchive(archivedEmails.filter((email) => !selected.includes(email)))
      setBulkNotice(`${count} contacts deleted.`)
    } else {
      updateContacts(
        contacts.map((contact) => {
          if (!selected.includes(contact.email)) return contact
          if (bulkAction === 'tag') {
            const tags = contact.tag.split('|').filter(Boolean)
            return {
              ...contact,
              tag: (tagMode === 'add'
                ? [...new Set([...tags, ...bulkTags])]
                : tags.filter((tag) => !bulkTags.includes(tag))
              ).join('|'),
              changed: now,
            }
          }
          return {
            ...contact,
            status: bulkAction === 'subscribe' ? 'Subscribed' : 'Unsubscribed',
            changed: now,
          }
        })
      )
      setBulkNotice(
        bulkAction === 'tag'
          ? `Tags updated for ${count} contacts.`
          : `Email subscription updated for ${count} contacts.`
      )
    }
    setBulkAction(null)
    setSelected([])
  }
  const activeContacts = contacts.filter(
    (contact) => !archivedEmails.includes(contact.email)
  )
  const [visibleColumns, setVisibleColumns] = useState<string[]>(
    Object.keys(columns)
  )
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const [manage, setManage] = useState<
    'import' | 'segments' | 'integrations' | null
  >(null)
  const [segments, setSegments] = useState(readSegments)
  const [importRows, setImportRows] = useState<Contact[]>([])
  const [importNotice, setImportNotice] = useState('')
  const [reading, setReading] = useState(false)
  const [importConsent, setImportConsent] = useState(false)
  let storedTags = referenceTags
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem('murika-mailchimp-tags') || 'null'
    )
    if (
      Array.isArray(saved) &&
      saved.every((item) => item && typeof item.name === 'string')
    )
      storedTags = saved.map((item) => item.name)
  } catch {
    /* Use the reference tag list. */
  }
  const availableTags = [
    ...new Set([
      ...storedTags,
      ...contacts.flatMap((c) => c.tag.split('|').filter(Boolean)),
    ]),
  ]
  function updateContacts(next: Contact[]) {
    setContacts(next)
    try {
      localStorage.setItem('murika-mailchimp-contacts', JSON.stringify(next))
    } catch {
      /* Retain session changes. */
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
      archivedEmails.includes(c.email) === showArchived &&
      `${c.email} ${c.first} ${c.last}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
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
  visible.sort(
    (a, b) =>
      a.address.localeCompare(b.address) * (addressDirection === 'asc' ? 1 : -1)
  )
  const allSelected =
    visible.length > 0 && visible.every((c) => selected.includes(c.email))
  function scrollContacts(value: number) {
    const next = Math.max(0, Math.min(value, tableWidth - viewportWidth))
    if (scrollRef.current) scrollRef.current.scrollLeft = next
    setScrollPosition(next)
  }
  function exportContacts() {
    const rows = contacts.filter(
      (contact) => archivedEmails.includes(contact.email) === showArchived
    )
    const keys = Object.keys(columns) as (keyof Contact)[]
    const quote = (value: string) =>
      `"${(/^[=+@\-\t\r]/.test(value) ? "'" + value : value).replace(/"/g, '""')}"`
    const csv = [
      keys.map((k) => columns[k]),
      ...rows.map((c) => keys.map((k) => c[k])),
    ]
      .map((row) => row.map(quote).join(','))
      .join('\r\n')
    const url = URL.createObjectURL(
      new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    )
    const link = document.createElement('a')
    link.href = url
    link.download = 'audience-contacts.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  function addContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email')).trim()
    if (contacts.some((c) => c.email.toLowerCase() === email.toLowerCase())) {
      setError('This email address is already in your audience.')
      return
    }
    const next = [
      ...contacts,
      {
        email,
        first: String(data.get('first')).trim(),
        last: String(data.get('last')).trim(),
        address: '',
        phone: '',
        birthday: '',
        company: '',
        status: data.get('consent') ? 'Subscribed' : 'Non-subscribed',
        tag: '',
        source: 'Admin Add',
        rating: '0',
        added: new Date().toLocaleString('en-US'),
        changed: new Date().toLocaleString('en-US'),
      },
    ]
    updateContacts(next)
    setAdding(false)
  }
  return (
    <section className='mc-contacts-page'>
      <div className='mc-pagebar'>
        <h1>Contacts</h1>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className='mc-button mc-button-primary'>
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
                setManage('import')
              }}
            >
              Import contacts
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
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
      <main id='mc-contacts-main' className='mc-contacts-content'>
        <div className='mc-contact-filters'>
          <label className='mc-contact-search'>
            <Search size={19} />
            <input
              aria-label='Search contacts'
              placeholder='Search contacts'
              value={query}
              onChange={(e) => setQuery(e.target.value)}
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
            options={availableTags.map((value) => ({ value, label: value }))}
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
            <SlidersHorizontal size={18} />
            Advanced filters
          </button>
        </div>
        {advanced && (
          <div className='mc-contact-advanced'>
            <label>
              Name contains{' '}
              <input value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <button
              className='mc-button'
              onClick={() => {
                setName('')
                setAdvanced(false)
              }}
            >
              Clear advanced filters
            </button>
          </div>
        )}
        <div className='mc-contact-summary'>
          <p>
            <strong>{activeContacts.length}</strong> total contacts.{' '}
            <strong>
              {activeContacts.filter((c) => c.status === 'Subscribed').length}
            </strong>{' '}
            email subscribers.
          </p>
          <button
            className='mc-button mc-contact-text-button'
            onClick={onAnalytics}
          >
            See audience analytics
          </button>
        </div>
        <div className='mc-contact-table-panel'>
          <div className='mc-contact-table-actions'>
            <div className='mc-contact-bulk-actions'>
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
                      onClick={() => {
                        updateArchive(
                          archivedEmails.filter(
                            (email) => !selected.includes(email)
                          )
                        )
                        setBulkNotice(`${selected.length} contacts restored.`)
                        setSelected([])
                      }}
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
                        onSelect={() => setBulkAction('delete')}
                      >
                        <Trash2 size={17} />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              )}
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className='mc-button mc-contact-text-button'>
                  <Settings size={18} />
                  Columns
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end'>
                {Object.entries(columns).map(([key, label]) => (
                  <DropdownMenuCheckboxItem
                    key={key}
                    checked={visibleColumns.includes(key)}
                    disabled={key === 'email'}
                    onSelect={(e) => e.preventDefault()}
                    onCheckedChange={(checked) =>
                      setVisibleColumns((previous) =>
                        checked
                          ? [...previous, key]
                          : previous.filter((k) => k !== key)
                      )
                    }
                  >
                    {label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <button
              className='mc-button mc-contact-text-button'
              onClick={exportContacts}
            >
              <Download size={18} />
              Export all contacts
            </button>
          </div>
          <div className='mc-contact-top-scroll' style={{ top: scrollbarTop }}>
            <button
              aria-label='Scroll contacts left'
              onClick={() => scrollContacts(scrollPosition - 120)}
            >
              <ChevronLeft size={13} fill='currentColor' />
            </button>
            <input
              type='range'
              aria-label='Scroll contact columns'
              min={0}
              max={Math.max(0, tableWidth - viewportWidth)}
              step={1}
              value={Math.min(
                scrollPosition,
                Math.max(0, tableWidth - viewportWidth)
              )}
              onChange={(event) => scrollContacts(Number(event.target.value))}
              style={
                {
                  '--mc-scroll-thumb-width': `${Math.max(24, ((viewportWidth - 52) * viewportWidth) / Math.max(1, tableWidth))}px`,
                } as CSSProperties
              }
            />
            <button
              aria-label='Scroll contacts right'
              onClick={() => scrollContacts(scrollPosition + 120)}
            >
              <ChevronRight size={13} fill='currentColor' />
            </button>
          </div>
          <div
            className='mc-contact-table-scroll'
            ref={scrollRef}
            tabIndex={0}
            role='region'
            aria-label='Contacts table'
            onScroll={(event) =>
              setScrollPosition(event.currentTarget.scrollLeft)
            }
          >
            <table
              className='mc-contact-table'
              ref={tableRef}
              style={{
                width:
                  110 +
                  (Object.keys(columns) as (keyof Contact)[])
                    .filter((key) => visibleColumns.includes(key))
                    .reduce((total, key) => total + columnWidths[key], 0),
              }}
            >
              <colgroup>
                <col style={{ width: 110 }} />
                {(Object.keys(columns) as (keyof Contact)[])
                  .filter((key) => visibleColumns.includes(key))
                  .map((key) => (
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
                  {Object.entries(columns)
                    .filter(([key]) => visibleColumns.includes(key))
                    .map(([key, label]) => (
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
                        {key === 'address' ? (
                          <button
                            className='mc-contact-sort'
                            onClick={() =>
                              setAddressDirection((previous) =>
                                previous === 'asc' ? 'desc' : 'asc'
                              )
                            }
                          >
                            {label}
                            {addressDirection === 'asc' ? (
                              <ArrowUp size={17} />
                            ) : (
                              <ArrowDown size={17} />
                            )}
                          </button>
                        ) : (
                          label
                        )}
                      </th>
                    ))}
                </tr>
              </thead>
              <tbody aria-hidden='true' className='mc-contact-scrollbar-spacer'>
                <tr>
                  <td colSpan={visibleColumns.length + 1} />
                </tr>
              </tbody>
              <tbody>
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
                    {(Object.keys(columns) as (keyof Contact)[])
                      .filter((key) => visibleColumns.includes(key))
                      .map((key) => (
                        <td key={key} data-column={key}>
                          {key === 'email' ? (
                            <a href={`mailto:${c.email}`}>{c.email}</a>
                          ) : key === 'status' ? (
                            <span
                              className={`mc-contact-status ${c.status === 'Subscribed' ? 'is-subscribed' : ''}`}
                            >
                              {c.status}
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
              </tbody>
            </table>
          </div>
          {!visible.length && (
            <p className='mc-contact-empty'>No contacts match your filters.</p>
          )}
        </div>
        {bulkNotice && (
          <p role='status' className='mc-contact-bulk-notice'>
            {bulkNotice}
          </p>
        )}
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
              : `View archived contacts (${contacts.filter((contact) => archivedEmails.includes(contact.email)).length})`}
          </button>
          {showArchived && <span>Showing archived contacts</span>}
        </div>
        <p className='mc-contact-footnote'>
          {visible.length} contacts shown. Reference contacts are stored locally
          in this browser.
        </p>
      </main>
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
                  : bulkAction === 'delete'
                    ? 'Delete contacts'
                    : bulkAction === 'subscribe'
                      ? 'Subscribe contacts'
                      : 'Unsubscribe contacts'}
            </DialogTitle>
            <DialogDescription>
              {bulkAction === 'tag'
                ? `Update tags for ${selected.length} selected contacts.`
                : bulkAction === 'archive'
                  ? `Archive ${selected.length} contacts? You can restore them from archived contacts.`
                  : bulkAction === 'delete'
                    ? `Permanently delete ${selected.length} selected contacts from this audience? This cannot be undone.`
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
                {availableTags
                  .filter((tag) =>
                    tag.toLowerCase().includes(bulkTagSearch.toLowerCase())
                  )
                  .map((tag) => (
                    <label key={tag}>
                      <input
                        type='checkbox'
                        checked={bulkTags.includes(tag)}
                        onChange={() =>
                          setBulkTags((previous) =>
                            previous.includes(tag)
                              ? previous.filter((value) => value !== tag)
                              : [...previous, tag]
                          )
                        }
                      />
                      {tag}
                    </label>
                  ))}
              </div>
            </div>
          )}
          <div className='mc-bulk-dialog-actions'>
            <button className='mc-button' onClick={() => setBulkAction(null)}>
              Cancel
            </button>
            <button
              className={`mc-button ${bulkAction === 'delete' ? 'mc-button-danger' : 'mc-button-primary'}`}
              disabled={
                !selected.length || (bulkAction === 'tag' && !bulkTags.length)
              }
              onClick={applyBulkAction}
            >
              {bulkAction === 'tag'
                ? 'Apply tags'
                : bulkAction === 'archive'
                  ? 'Archive contacts'
                  : bulkAction === 'delete'
                    ? 'Delete contacts'
                    : bulkAction === 'subscribe'
                      ? 'Confirm subscription'
                      : 'Unsubscribe contacts'}
            </button>
          </div>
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
              Contact syncing will be available once an integration is
              connected. You can add contacts manually or import a contact file
              from the Add contacts menu.
            </p>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className='mc-dialog'>
          <DialogHeader>
            <DialogTitle>Add a contact</DialogTitle>
            <DialogDescription>
              Add a contact to this browser’s audience.
            </DialogDescription>
          </DialogHeader>
          <form className='mc-contact-form' onSubmit={addContact}>
            <label>
              Email address
              <input name='email' type='email' required />
            </label>
            <label>
              First name
              <input name='first' />
            </label>
            <label>
              Last name
              <input name='last' />
            </label>
            <label className='mc-contact-consent'>
              <input name='consent' type='checkbox' />
              This person gave permission to receive marketing emails.
            </label>
            {error && <p role='alert'>{error}</p>}
            <button className='mc-button mc-button-primary' type='submit'>
              Add contact
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  )
}
