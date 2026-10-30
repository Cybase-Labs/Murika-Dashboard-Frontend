import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  MapPin,
  Search,
  Sparkles,
  UsersRound,
  X,
} from 'lucide-react'
import {
  contactListApi,
  contactReadError,
  contactWriteError,
  type ExistingUserImportPayload,
} from '@/api/contact-list'
import { previewStats } from './import-preview'
import {
  MARKETING_TAGS_QUERY_KEY,
  useAudienceSelection,
  useMarketingTags,
} from './use-contact-list'

const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
const label = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : ''
const MAX_IMPORT_SKILLS = 100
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
function formatImportDate(value: unknown) {
  if (typeof value !== 'string' || !value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date)
}
export function SkillsImportPreview({ onExit }: { onExit: () => void }) {
  const { audiences, audienceId } = useAudienceSelection()
  const client = useQueryClient()
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [availableSkillCount, setAvailableSkillCount] = useState<number | null>(
    null
  )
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
  const audit = useQuery({
    queryKey: ['skills-import', 'result', importId],
    queryFn: ({ signal }) => contactListApi.importResult(importId, signal),
    enabled: !!importId,
    retry: false,
  })
  useEffect(() => setSelectedTagIds([]), [audienceId])
  function reset() {
    setReview(null)
    setResult(null)
    setImportId('')
    setError('')
  }
  function toggle(skill: { id: string; name: string }) {
    setSelected((previous) => {
      if (previous.some((item) => item.id === skill.id))
        return previous.filter((item) => item.id !== skill.id)
      if (previous.length >= MAX_IMPORT_SKILLS) return previous
      return [...previous, skill]
    })
    reset()
  }
  async function selectAllSkills() {
    if (busy) return
    setError('')
    try {
      const allSkills =
        debounced === '' && skillsQuery.data
          ? skillsQuery.data
          : await client.fetchQuery({
              queryKey: ['skills-import', 'skills', ''],
              queryFn: ({ signal }) => contactListApi.importSkills('', signal),
            })
      if (!allSkills.length) {
        setError('No skills are available to select.')
        return
      }
      setAvailableSkillCount(allSkills.length)
      setSelected(allSkills.slice(0, MAX_IMPORT_SKILLS))
      reset()
    } catch (cause) {
      setError(contactReadError(cause))
    }
  }
  function toggleTag(id: string) {
    setSelectedTagIds((previous) =>
      previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id]
    )
    reset()
  }
  async function preview() {
    if (lock.current || !audienceId || !selected.length) return
    lock.current = true
    setBusy(true)
    setError('')
    const payload: ExistingUserImportPayload = {
      source: 'EXISTING_USERS',
      skillIds: selected.map((item) => item.id),
      matchMode: match,
      roleFilters: [],
      statusFilters: [],
      includeUserIds: [],
      excludeUserIds: [],
      tagIds: selectedTagIds,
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
      const id = label(response.importId ?? response.import_id ?? response.id)
      setImportId(id)
      if (!id)
        setError(
          'The request completed but no import reference was returned. Check Contacts before starting another import.'
        )
      void client.invalidateQueries({ queryKey: ['contact-list'] })
      void client.invalidateQueries({ queryKey: MARKETING_TAGS_QUERY_KEY })
    } catch (cause) {
      setError(contactWriteError(cause))
      setReview(null)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  const skills = skillsQuery.data ?? []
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
  const reportStatus = label(report?.status ?? report?.state).trim()
  const normalizedStatus = reportStatus.toLocaleLowerCase()
  const isComplete = ['complete', 'completed', 'success', 'succeeded'].includes(
    normalizedStatus
  )
  const importStats = previewStats(report ?? {}, 4)
  const createdAt = formatImportDate(
    report?.createdAt ?? report?.created_at ?? report?.completedAt
  )
  const source = label(report?.source).trim()
  return (
    <section className='mc-app mc-skills-import'>
      <header>
        <button className='mc-button' disabled={busy} onClick={onExit}>
          <ArrowLeft size={17} />
          Back
        </button>
        <div>
          <h1>Import Murika users by skills</h1>
          <p>Choose skills → Review contacts → Import</p>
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
          <section className='mc-skills-card mc-skills-completion'>
            <header className='mc-skills-completion-header'>
              <span className='mc-skills-completion-icon' aria-hidden='true'>
                {isComplete ? <CheckCircle2 /> : <Clock3 />}
              </span>
              <div>
                <span className='mc-skills-results-eyebrow'>
                  Contact import
                </span>
                <h2>
                  {isComplete ? 'Import complete' : 'Import request received'}
                </h2>
                <p>
                  {isComplete
                    ? 'Your matching contacts have been added to the audience.'
                    : 'The import service accepted your request. Check the status below for updates.'}
                </p>
              </div>
              <span
                className={`mc-skills-status-badge${isComplete ? 'is-complete' : ''}`}
              >
                {reportStatus || 'Received'}
              </span>
            </header>
            {audit.isFetching && (
              <p className='mc-skills-audit-loading' role='status'>
                Refreshing import details…
              </p>
            )}
            {audit.isError && (
              <p role='alert' className='mc-skills-audit-error'>
                {contactReadError(audit.error)}{' '}
                <button
                  className='mc-button mc-skills-audit-retry'
                  onClick={() => void audit.refetch()}
                >
                  Retry result
                </button>
              </p>
            )}
            {importStats.length > 0 && (
              <dl className='mc-skills-metrics mc-skills-completion-stats'>
                {importStats.map((stat) => (
                  <div key={stat.key}>
                    <dt>{stat.label}</dt>
                    <dd>{stat.value.toLocaleString()}</dd>
                  </div>
                ))}
              </dl>
            )}
            {(importId || source || createdAt) && (
              <dl className='mc-skills-import-details'>
                {importId && (
                  <div>
                    <dt>Import reference</dt>
                    <dd>
                      <code title={importId}>{importId}</code>
                    </dd>
                  </div>
                )}
                {source && (
                  <div>
                    <dt>Source</dt>
                    <dd>
                      {source === 'EXISTING_USERS' ? 'Murika users' : source}
                    </dd>
                  </div>
                )}
                {createdAt && (
                  <div>
                    <dt>Submitted</dt>
                    <dd>{createdAt}</dd>
                  </div>
                )}
              </dl>
            )}
            <div className='mc-skills-completion-actions'>
              <Link
                className='mc-button mc-button-primary'
                to='/mailchimp-dashboard/audience/contacts'
              >
                View contacts
              </Link>
              <button className='mc-button' onClick={onExit}>
                Done
              </button>
            </div>
          </section>
        ) : (
          <>
            <h2>
              {review ? 'Review matching contacts' : 'Find contacts by skill'}
            </h2>
            {!review ? (
              <div className='mc-skills-layout'>
                <section className='mc-skills-card'>
                  <div className='mc-skills-options-header'>
                    <h3>Skills</h3>
                    <button
                      className='mc-button'
                      disabled={busy}
                      onClick={() => void selectAllSkills()}
                    >
                      Select up to {MAX_IMPORT_SKILLS}
                    </button>
                  </div>
                  {availableSkillCount !== null &&
                    availableSkillCount > MAX_IMPORT_SKILLS && (
                      <p className='mc-skills-selection-limit' role='status'>
                        The import service accepts up to {MAX_IMPORT_SKILLS}{' '}
                        skills per request. The first {MAX_IMPORT_SKILLS} of{' '}
                        {availableSkillCount.toLocaleString()} are selected.
                        Search for specific skills or remove selections to
                        choose a different set.
                      </p>
                    )}
                  {selected.length >= MAX_IMPORT_SKILLS && (
                    <p className='mc-skills-selection-limit' role='status'>
                      You’ve reached the {MAX_IMPORT_SKILLS}-skill limit. Remove
                      a selected skill before choosing another.
                    </p>
                  )}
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
                    {skills.map((skill) => (
                      <label key={skill.id}>
                        <input
                          type='checkbox'
                          disabled={
                            busy ||
                            (selected.length >= MAX_IMPORT_SKILLS &&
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
                    ) : tagsQuery.data?.length ? (
                      <div className='mc-skills-options'>
                        {tagsQuery.data.map((tag) => (
                          <label key={tag.id}>
                            <input
                              type='checkbox'
                              checked={selectedTagIds.includes(tag.id)}
                              disabled={
                                busy ||
                                (selectedTagIds.length >= 100 &&
                                  !selectedTagIds.includes(tag.id))
                              }
                              onChange={() => toggleTag(tag.id)}
                            />
                            {tag.name}
                          </label>
                        ))}
                      </div>
                    ) : tagsQuery.isError ? (
                      <p>
                        Tags are unavailable. You can continue without them.
                      </p>
                    ) : (
                      <p>No tags are available for this audience.</p>
                    )}
                  </fieldset>
                </section>
              </div>
            ) : (
              <section className='mc-skills-card mc-skills-results'>
                <header className='mc-skills-results-header'>
                  <div>
                    <span className='mc-skills-results-eyebrow'>
                      <UsersRound size={15} aria-hidden='true' />
                      Contact import
                    </span>
                    <h3>
                      {count === null
                        ? 'Import preview'
                        : `${count.toLocaleString()} matching users`}
                    </h3>
                  </div>
                  <span className='mc-skills-preview-badge'>
                    <CheckCircle2 size={15} aria-hidden='true' />
                    Preview
                  </span>
                </header>
                <div
                  className='mc-skills-filter-summary'
                  aria-label='Selected import filters'
                >
                  <span className='mc-skills-filter-chip'>
                    <Sparkles size={15} aria-hidden='true' />
                    {selected.map((item) => item.name).join(', ')}
                  </span>
                  <span className='mc-skills-filter-chip'>
                    Match {match.toLowerCase()}
                  </span>
                  {location && (
                    <span className='mc-skills-filter-chip'>
                      <MapPin size={15} aria-hidden='true' />
                      {location}
                    </span>
                  )}
                  {selectedTagIds.length > 0 && (
                    <span className='mc-skills-filter-chip'>
                      {selectedTagIds.length} tag
                      {selectedTagIds.length === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
                <p className='mc-skills-preview-note'>
                  Import includes everyone matching these filters. The contacts
                  below are a preview and may not be the complete list.
                </p>
                <dl className='mc-skills-metrics'>
                  {Object.entries(review.data)
                    .filter(([, value]) => typeof value === 'number')
                    .map(([key, value]) => (
                      <div key={key}>
                        <dt>
                          {key
                            .replace(/([A-Z])/g, ' $1')
                            .replace(/[_-]+/g, ' ')
                            .replace(/^./, (character) =>
                              character.toUpperCase()
                            )}
                        </dt>
                        <dd>{Number(value).toLocaleString()}</dd>
                      </div>
                    ))}
                </dl>
                <div className='mc-skills-table-heading'>
                  <h4>Matching contacts</h4>
                  <span>
                    {rows.length.toLocaleString()} shown
                    {count !== null && count > rows.length
                      ? ` of ${count.toLocaleString()}`
                      : ''}
                  </span>
                </div>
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
                            {label(row.name) ||
                              [
                                label(row.firstName ?? row.first_name),
                                label(row.lastName ?? row.last_name),
                              ]
                                .filter(Boolean)
                                .join(' ') ||
                              '—'}
                          </td>
                          <td>{label(row.email) || '—'}</td>
                          <td>{label(row.location) || '—'}</td>
                        </tr>
                      ))}
                      {rows.length === 0 && (
                        <tr>
                          <td className='mc-skills-table-empty' colSpan={3}>
                            No contact rows were returned for this preview.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <div className='mc-skills-results-actions'>
                  <button
                    disabled={busy}
                    className='mc-button'
                    onClick={() => setReview(null)}
                  >
                    Edit filters
                  </button>
                </div>
              </section>
            )}
            <footer>
              <span>
                New contacts are not automatically subscribed to marketing
                emails.
              </span>
              <button
                className='mc-button mc-button-primary'
                disabled={
                  busy ||
                  !audienceId ||
                  !selected.length ||
                  (review !== null && count === 0)
                }
                onClick={() => void (review ? execute() : preview())}
              >
                {busy
                  ? 'Processing…'
                  : review
                    ? 'Import contacts'
                    : 'Review contacts'}
              </button>
            </footer>
          </>
        )}
      </main>
    </section>
  )
}
