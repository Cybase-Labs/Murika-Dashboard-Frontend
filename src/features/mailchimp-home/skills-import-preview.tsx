import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowLeft, Check, ChevronDown, Plus, Search, X } from 'lucide-react'
import {
  contactListApi,
  contactImportIsPending,
  contactImportReference,
  contactReadError,
  contactWriteError,
  tagWriteError,
  type ExistingUserImportPayload,
} from '@/api/contact-list'
import { cn } from '@/lib/utils'
import { ContactAvatar, contactName, previewStats } from './import-preview'
import {
  MARKETING_TAGS_QUERY_KEY,
  useAudienceSelection,
  useMarketingTags,
} from './use-contact-list'

const skillSteps = ['Choose skills', 'Review contacts', 'Complete']

const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
const label = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : ''
function total(row: Record<string, unknown>) {
  for (const key of [
    'totalMatched',
    'matchedUsers',
    'totalUsers',
    'total',
    'matched',
    'eligibleUsers',
    'eligibleCount',
  ])
    if (typeof row[key] === 'number') return row[key] as number
  return null
}
export function SkillsImportPreview({ onExit }: { onExit: () => void }) {
  const { audiences, audienceId } = useAudienceSelection()
  const client = useQueryClient()
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search), 300)
    return () => clearTimeout(timer)
  }, [search])
  const skillsQuery = useQuery({
    queryKey: ['skills-import', 'skills', debounced],
    queryFn: ({ signal }) => contactListApi.importSkills(debounced, signal),
    retry: false,
  })
  const filters = useQuery({
    queryKey: ['skills-import', 'filters', audienceId],
    queryFn: ({ signal }) =>
      contactListApi.importFilterOptions(audienceId, signal),
    enabled: !!audienceId,
    retry: false,
  })
  const tagsQuery = useMarketingTags(audienceId, !!audienceId)
  const [selected, setSelected] = useState<{ id: string; name: string }[]>([])
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [tagSearch, setTagSearch] = useState('')
  const [tagMenuOpen, setTagMenuOpen] = useState(false)
  const [creatingTag, setCreatingTag] = useState(false)
  const [consentConfirmed, setConsentConfirmed] = useState(false)
  const [match, setMatch] = useState<'ANY' | 'ALL'>('ANY')
  const [location, setLocation] = useState('')
  const [review, setReview] = useState<{
    payload: ExistingUserImportPayload
    data: Record<string, unknown>
  } | null>(null)
  const [result, setResult] = useState<Record<string, unknown> | null>(null)
  const [importId, setImportId] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const tagSelectRef = useRef<HTMLDivElement>(null)
  const audit = useQuery({
    queryKey: ['skills-import', 'result', importId],
    queryFn: ({ signal }) => contactListApi.importResult(importId, signal),
    enabled: !!importId,
    retry: 2,
    refetchInterval: (query) => {
      if (query.state.status === 'error') return false
      return !query.state.data || contactImportIsPending(query.state.data)
        ? 1_500
        : false
    },
  })
  const importPending =
    !!importId && (!audit.data || contactImportIsPending(audit.data))
  const importSettled = !!importId && !!audit.data && !importPending
  useEffect(() => {
    if (!importSettled) return
    void Promise.all([
      client.invalidateQueries({ queryKey: ['contact-list', audienceId] }),
      client.invalidateQueries({ queryKey: MARKETING_TAGS_QUERY_KEY }),
      client.invalidateQueries({ queryKey: ['marketing', 'contacts'] }),
      client.invalidateQueries({ queryKey: ['marketing', 'audiences'] }),
    ])
  }, [audienceId, client, importSettled])
  useEffect(() => {
    if (!tagMenuOpen) return

    function closeTagMenu(event: MouseEvent) {
      if (!tagSelectRef.current?.contains(event.target as Node))
        setTagMenuOpen(false)
    }

    document.addEventListener('mousedown', closeTagMenu)
    return () => document.removeEventListener('mousedown', closeTagMenu)
  }, [tagMenuOpen])
  useEffect(() => {
    // Tag selections belong to one audience and must not leak into another.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedTagIds([])
  }, [audienceId])
  function reset() {
    setReview(null)
    setResult(null)
    setImportId('')
    setError('')
    setConsentConfirmed(false)
  }
  function toggle(skill: { id: string; name: string }) {
    setSelected((previous) =>
      previous.some((item) => item.id === skill.id)
        ? previous.filter((item) => item.id !== skill.id)
        : [...previous, skill]
    )
    reset()
  }
  function toggleAllSkills() {
    const visibleIds = new Set(skills.map((skill) => skill.id))
    const allVisibleSelected =
      skills.length > 0 &&
      skills.every((skill) => selected.some((item) => item.id === skill.id))

    setSelected((previous) => {
      if (allVisibleSelected) {
        return previous.filter((item) => !visibleIds.has(item.id))
      }

      const next = [...previous]
      for (const skill of skills) {
        if (next.length >= 100) break
        if (!next.some((item) => item.id === skill.id)) next.push(skill)
      }
      return next
    })
    reset()
  }
  function toggleTag(id: string) {
    setSelectedTagIds((previous) =>
      previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id]
    )
    reset()
  }
  async function createAndSelectTag() {
    const name = tagSearch.trim()
    if (!audienceId || !name || creatingTag || selectedTagIds.length >= 100)
      return

    const existing = (tagsQuery.data ?? []).find(
      (tag) => tag.name.trim().toLowerCase() === name.toLowerCase()
    )
    if (existing) {
      if (!selectedTagIds.includes(existing.id)) toggleTag(existing.id)
      setTagSearch('')
      setTagMenuOpen(false)
      return
    }

    setCreatingTag(true)
    setError('')
    try {
      await contactListApi.createTag({ audienceId, name })
      const refreshed = await tagsQuery.refetch()
      const created = refreshed.data?.find(
        (tag) => tag.name.trim().toLowerCase() === name.toLowerCase()
      )
      if (!created)
        throw new Error(
          'The tag was created, but it could not be loaded. Refresh and select it before continuing.'
        )

      setSelectedTagIds((previous) =>
        previous.includes(created.id) ? previous : [...previous, created.id]
      )
      reset()
      setTagSearch('')
      setTagMenuOpen(false)
    } catch (cause) {
      setError(tagWriteError(cause))
    } finally {
      setCreatingTag(false)
    }
  }
  async function preview() {
    if (lock.current || !audienceId || !selected.length || !consentConfirmed)
      return
    lock.current = true
    setBusy(true)
    setError('')
    const payload: ExistingUserImportPayload = {
      source: 'EXISTING_USERS',
      skillIds: selected.map((item) => item.id),
      matchMode: match,
      ...(selectedTagIds.length ? { tagIds: selectedTagIds } : {}),
      ...(location ? { location } : {}),
    }
    try {
      const data = await contactListApi.previewExistingUserImport(
        audienceId,
        payload
      )
      setReview({ payload, data })
    } catch (cause) {
      setError(contactWriteError(cause))
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  async function execute() {
    if (lock.current || !review || !audienceId) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      const response = await contactListApi.executeExistingUserImport(
        audienceId,
        review.payload
      )
      setResult(response)
      const id = contactImportReference(response)
      setImportId(id)
      if (!id)
        setError(
          'The request completed but no import reference was returned. Check Contacts before starting another import.'
        )
      void client.invalidateQueries({ queryKey: ['contact-list'] })
      void client.invalidateQueries({ queryKey: MARKETING_TAGS_QUERY_KEY })
      void client.invalidateQueries({ queryKey: ['marketing', 'contacts'] })
      void client.invalidateQueries({ queryKey: ['marketing', 'audiences'] })
    } catch (cause) {
      setError(contactWriteError(cause))
      setReview(null)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  const skills = skillsQuery.data ?? []
  const availableTags = tagsQuery.data ?? []
  const normalizedTagSearch = tagSearch.trim().toLowerCase()
  const filteredTags = availableTags.filter((tag) =>
    tag.name.toLowerCase().includes(normalizedTagSearch)
  )
  const exactTagExists = availableTags.some(
    (tag) => tag.name.trim().toLowerCase() === normalizedTagSearch
  )
  const selectedTags = availableTags.filter((tag) =>
    selectedTagIds.includes(tag.id)
  )
  const locations = Array.isArray(filters.data?.locations)
    ? filters.data.locations
        .map((value) =>
          typeof value === 'string'
            ? value
            : label(object(value).value ?? object(value).name)
        )
        .filter(Boolean)
    : []
  const rowsValue =
    review?.data.sample ??
    review?.data.users ??
    review?.data.contacts ??
    review?.data.preview
  const rows = Array.isArray(rowsValue) ? rowsValue.map(object) : []
  const count = review ? total(review.data) : null
  const report = audit.data ?? result
  const phase = result ? 2 : review ? 1 : 0
  return (
    <section className='mc-app mc-skills-import'>
      <header>
        <button className='mc-button' disabled={busy} onClick={onExit}>
          <ArrowLeft size={17} />
          Back
        </button>
        <div>
          <h1>Import Murika users by skills</h1>
          <ol className='mc-import-steps' aria-label='Import progress'>
            {skillSteps.map((stepLabel, index) => (
              <li
                key={stepLabel}
                aria-current={index === phase ? 'step' : undefined}
                className={cn(
                  index === phase && 'mc-import-step-active',
                  index < phase && 'mc-import-step-done'
                )}
              >
                <span className='mc-import-step-marker'>
                  {index < phase ? <Check size={12} /> : index + 1}
                </span>
                <span className='mc-import-step-label'>{stepLabel}</span>
              </li>
            ))}
          </ol>
        </div>
        <button className='mc-button' disabled={busy} onClick={onExit}>
          Exit
        </button>
      </header>
      <main>
        {audiences.isPending && <p role='status'>Loading audiences…</p>}
        {[audiences, skillsQuery, filters, tagsQuery]
          .filter((query) => query.isError)
          .map((query, index) => (
            <p role='alert' key={index}>
              {contactReadError(query.error)}{' '}
              <button
                className='mc-button'
                onClick={() => void query.refetch()}
              >
                Retry
              </button>
            </p>
          ))}
        {error && <p role='alert'>{error}</p>}
        {result ? (
          <section className='mc-skills-card mc-skills-done'>
            <span className='mc-skills-done-icon'>
              <Check size={26} />
            </span>
            <h2>{importPending ? 'Importing contacts…' : 'Import complete'}</h2>
            {importId && (
              <p className='mc-skills-ref'>Import reference {importId}</p>
            )}
            {importPending && (
              <p role='status'>
                The backend is adding contacts to the audience…
              </p>
            )}
            {audit.isError && (
              <p role='alert'>
                {contactReadError(audit.error)}{' '}
                <button
                  className='mc-button'
                  onClick={() => void audit.refetch()}
                >
                  Retry result
                </button>
              </p>
            )}
            <div className='mc-import-stats'>
              {previewStats(report ?? {}).map((stat) => (
                <div key={stat.key}>
                  <strong>{stat.value.toLocaleString()}</strong>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
            {importPending ? (
              <button className='mc-button mc-button-primary' disabled>
                Finishing import…
              </button>
            ) : (
              <Link
                className='mc-button mc-button-primary'
                to='/mailchimp-dashboard/audience/contacts'
              >
                View contacts
              </Link>
            )}
          </section>
        ) : (
          <>
            <h2>
              {review ? 'Review matching contacts' : 'Find contacts by skill'}
            </h2>
            <p className='mc-import-lede'>
              {review
                ? 'Check these numbers before the users are added to your audience.'
                : 'Select the skills that describe the people you want to reach, then preview the matches.'}
            </p>
            {!review ? (
              <div className='mc-skills-layout'>
                <section className='mc-skills-card'>
                  <h3>Skills</h3>
                  <label className='mc-skills-search'>
                    <Search size={18} />
                    <input
                      aria-label='Search skills'
                      disabled={busy}
                      placeholder='Search Murika skills'
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </label>
                  <div className='mc-skills-options'>
                    {skillsQuery.isFetching && (
                      <p role='status'>Loading skills…</p>
                    )}
                    {!skillsQuery.isFetching && skills.length > 0 && (
                      <label>
                        <input
                          type='checkbox'
                          disabled={busy}
                          checked={skills.every((skill) =>
                            selected.some((item) => item.id === skill.id)
                          )}
                          onChange={toggleAllSkills}
                        />
                        <strong>Select all skills</strong>
                      </label>
                    )}
                    {skills.map((skill) => (
                      <label key={skill.id}>
                        <input
                          type='checkbox'
                          disabled={
                            busy ||
                            (selected.length >= 100 &&
                              !selected.some((item) => item.id === skill.id))
                          }
                          checked={selected.some(
                            (item) => item.id === skill.id
                          )}
                          onChange={() => toggle(skill)}
                        />
                        {skill.name}
                      </label>
                    ))}
                    {!skillsQuery.isFetching && !skills.length && (
                      <p>No skills found.</p>
                    )}
                  </div>
                </section>
                <section className='mc-skills-card'>
                  <h3>Selected skills ({selected.length})</h3>
                  <div className='mc-skills-chips'>
                    {selected.map((skill) => (
                      <button
                        disabled={busy}
                        key={skill.id}
                        onClick={() => toggle(skill)}
                      >
                        {skill.name}
                        <X size={14} />
                      </button>
                    ))}
                  </div>
                  <fieldset disabled={busy}>
                    <legend>Match users with</legend>
                    {(['ANY', 'ALL'] as const).map((value) => (
                      <label key={value}>
                        <input
                          type='radio'
                          checked={match === value}
                          onChange={() => setMatch(value)}
                        />
                        {value === 'ANY'
                          ? 'Any selected skill'
                          : 'All selected skills'}
                      </label>
                    ))}
                  </fieldset>
                  <label className='mc-skills-location'>
                    Location
                    <input
                      disabled={busy}
                      list='murika-import-locations'
                      value={location}
                      placeholder='All locations'
                      onChange={(event) => setLocation(event.target.value)}
                    />
                    <datalist id='murika-import-locations'>
                      {locations.map((value) => (
                        <option key={value} value={value} />
                      ))}
                    </datalist>
                  </label>
                  <fieldset disabled={busy || tagsQuery.isPending}>
                    <legend>Assign tags (optional)</legend>
                    {tagsQuery.isPending ? (
                      <p role='status'>Loading tags…</p>
                    ) : tagsQuery.isError ? (
                      <p>
                        Tags are unavailable. You can continue without them.
                      </p>
                    ) : (
                      <div className='mc-tag-combobox' ref={tagSelectRef}>
                        <div
                          className='mc-tag-combobox-control'
                          onClick={() => setTagMenuOpen(true)}
                        >
                          {selectedTags.map((tag) => (
                            <span className='mc-tag-combobox-chip' key={tag.id}>
                              {tag.name}
                              <button
                                type='button'
                                aria-label={`Remove ${tag.name}`}
                                disabled={busy || creatingTag}
                                onClick={(event) => {
                                  event.stopPropagation()
                                  toggleTag(tag.id)
                                }}
                              >
                                <X size={13} />
                              </button>
                            </span>
                          ))}
                          <Search aria-hidden='true' size={17} />
                          <input
                            role='combobox'
                            aria-autocomplete='list'
                            aria-controls='skills-import-tag-options'
                            aria-expanded={tagMenuOpen}
                            aria-label='Search or add tags'
                            autoComplete='off'
                            disabled={busy || creatingTag}
                            placeholder={
                              selectedTags.length
                                ? 'Search or add another tag'
                                : 'Search or add a tag'
                            }
                            value={tagSearch}
                            onChange={(event) => {
                              setTagSearch(event.target.value)
                              setTagMenuOpen(true)
                            }}
                            onFocus={() => setTagMenuOpen(true)}
                            onKeyDown={(event) => {
                              if (
                                event.key === 'Enter' &&
                                normalizedTagSearch &&
                                !exactTagExists
                              ) {
                                event.preventDefault()
                                void createAndSelectTag()
                              }
                              if (event.key === 'Escape') setTagMenuOpen(false)
                            }}
                          />
                          <ChevronDown aria-hidden='true' size={17} />
                        </div>
                        {tagMenuOpen && (
                          <div
                            className='mc-tag-combobox-menu'
                            id='skills-import-tag-options'
                            role='listbox'
                            aria-label='Available tags'
                            aria-multiselectable='true'
                          >
                            {filteredTags.map((tag) => {
                              const isSelected = selectedTagIds.includes(tag.id)
                              return (
                                <button
                                  type='button'
                                  role='option'
                                  aria-selected={isSelected}
                                  className={cn(
                                    isSelected && 'mc-tag-combobox-selected'
                                  )}
                                  disabled={
                                    busy ||
                                    creatingTag ||
                                    (selectedTagIds.length >= 100 &&
                                      !isSelected)
                                  }
                                  key={tag.id}
                                  onMouseDown={(event) =>
                                    event.preventDefault()
                                  }
                                  onClick={() => toggleTag(tag.id)}
                                >
                                  <span className='mc-tag-combobox-check'>
                                    {isSelected && <Check size={14} />}
                                  </span>
                                  {tag.name}
                                </button>
                              )
                            })}
                            {normalizedTagSearch && !exactTagExists && (
                              <button
                                type='button'
                                className='mc-tag-combobox-create'
                                disabled={
                                  busy ||
                                  creatingTag ||
                                  selectedTagIds.length >= 100
                                }
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => void createAndSelectTag()}
                              >
                                <Plus size={16} />
                                {creatingTag
                                  ? 'Creating tag…'
                                  : `Add tag “${tagSearch.trim()}”`}
                              </button>
                            )}
                            {!filteredTags.length &&
                              (!normalizedTagSearch || exactTagExists) && (
                                <p>No tags found.</p>
                              )}
                          </div>
                        )}
                        <p className='mc-tag-combobox-help'>
                          Select existing tags or type a new name to create one.
                        </p>
                      </div>
                    )}
                  </fieldset>
                  <label className='mc-import-check'>
                    <input
                      type='checkbox'
                      checked={consentConfirmed}
                      disabled={busy}
                      onChange={(event) =>
                        setConsentConfirmed(event.target.checked)
                      }
                    />
                    I confirm that every selected user gave permission to
                    receive marketing emails.
                  </label>
                </section>
              </div>
            ) : (
              <section className='mc-skills-card mc-skills-results'>
                <h3>Import preview</h3>
                <div className='mc-skills-summary'>
                  <span className='mc-skills-summary-label'>Filters</span>
                  {selected.map((item) => (
                    <span className='mc-import-tag' key={item.id}>
                      {item.name}
                    </span>
                  ))}
                  <span className='mc-import-tag'>
                    Match {match.toLowerCase()}
                  </span>
                  {location && (
                    <span className='mc-import-tag'>{location}</span>
                  )}
                  {selectedTagIds.length > 0 && (
                    <span className='mc-import-tag'>
                      {selectedTagIds.length} tag
                      {selectedTagIds.length === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
                <div className='mc-import-stats'>
                  {previewStats(review.data).map((stat) => (
                    <div key={stat.key}>
                      <strong>{stat.value.toLocaleString()}</strong>
                      <span>{stat.label}</span>
                    </div>
                  ))}
                </div>
                {rows.length > 0 ? (
                  <>
                    <div className='mc-skills-table-scroll'>
                      <table>
                        <thead>
                          <tr>
                            <th>Name</th>
                            <th>Email address</th>
                            <th>Location</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((row, index) => (
                            <tr key={index}>
                              <td>
                                <span className='mc-skills-contact'>
                                  <ContactAvatar
                                    name={contactName(row)}
                                    email={label(row.email)}
                                  />
                                  {contactName(row) || 'Unnamed contact'}
                                </span>
                              </td>
                              <td>{label(row.email)}</td>
                              <td>{label(row.location) || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className='mc-skills-note'>
                      These rows are a sample. The import includes every user
                      matching your filters.
                    </p>
                  </>
                ) : (
                  <p className='mc-skills-empty'>
                    No sample rows were returned. The import still includes
                    every user matching your filters.
                  </p>
                )}
                <button
                  disabled={busy}
                  className='mc-button'
                  onClick={() => setReview(null)}
                >
                  Edit filters
                </button>
              </section>
            )}
            <footer>
              <span>Imported contacts will be saved as subscribed.</span>
              <button
                className='mc-button mc-button-primary'
                disabled={
                  busy ||
                  !audienceId ||
                  !selected.length ||
                  !consentConfirmed ||
                  (review !== null && count === 0)
                }
                onClick={() => void (review ? execute() : preview())}
              >
                {busy
                  ? 'Processing…'
                  : review
                    ? count && count > 0
                      ? `Import ${count.toLocaleString()} contact${count === 1 ? '' : 's'}`
                      : 'Import contacts'
                    : 'Review contacts'}
              </button>
            </footer>
          </>
        )}
      </main>
    </section>
  )
}
