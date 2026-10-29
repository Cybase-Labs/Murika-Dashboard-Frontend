import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  CloudUpload,
  UsersRound,
  CheckCircle2,
  Search,
} from 'lucide-react'
import {
  contactListApi,
  contactReadError,
  contactWriteError,
  type ExistingUserImportPayload,
  type ContactImportDelimiter,
  type ContactImportPayload,
} from '@/api/contact-list'
import { cn } from '@/lib/utils'
import './mailchimp.css'
import { SkillsImportPreview } from './skills-import-preview'
import {
  MARKETING_TAGS_QUERY_KEY,
  useAudienceSelection,
  useMarketingTags,
} from './use-contact-list'

const steps = [
  'Choose Method',
  'Upload',
  'Organize',
  'Tag',
  'Match',
  'Consent',
  'Review',
  'Complete',
]
const fieldLabels: Record<string, string> = {
  ignore: 'Ignore column',
  email: 'Email Address',
  firstName: 'First Name',
  lastName: 'Last Name',
  phone: 'Phone Number',
  location: 'Address',
}
const contactPath = '/mailchimp-dashboard/audience/contacts' as const
const maxImportBytes = 10 * 1024 * 1024
const maxImportRows = 50_000
const existingUserSteps = [
  'Choose Source',
  'Filter Users',
  'Review',
  'Complete',
]
const splitValues = (value: string) => [
  ...new Set(
    value
      .split(/[,\n]/)
      .map((part) => part.trim())
      .filter(Boolean)
  ),
]
const dateBoundary = (value: string, end = false) =>
  value ? `${value}T${end ? '23:59:59.999' : '00:00:00.000'}Z` : undefined
const countValue = (source: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    const value = source[key]
    if (typeof value === 'number' && Number.isFinite(value)) return value
  }
  return null
}
const listValue = (source: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    if (Array.isArray(source[key])) return source[key] as unknown[]
  }
  return []
}
const previewTotal = (source: Record<string, unknown>, keys: string[]) =>
  countValue(source, keys) ?? '—'
export function ContactImportPage() {
  const { audiences, options, audienceId } = useAudienceSelection()
  const queryClient = useQueryClient()
  const [skillsInterface, setSkillsInterface] = useState(false)
  const [step, setStep] = useState(0)
  const [importMode, setImportMode] = useState<'csv' | 'murika' | null>(null)
  const tagsQuery = useMarketingTags(audienceId, !!audienceId)
  const skillsQuery = useQuery({
    queryKey: ['contact-import', 'predefined-skills'],
    queryFn: ({ signal }) => contactListApi.predefinedSkills(signal),
    enabled: !!audienceId && importMode === 'murika',
    retry: false,
  })
  const [method, setMethod] = useState<'paste' | 'file'>('paste')
  const [text, setText] = useState('')
  const [rawText, setRawText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [hasHeader, setHasHeader] = useState(true)
  const [delimiter, setDelimiter] = useState<ContactImportDelimiter>('AUTO')
  const [mapping, setMapping] = useState<Record<string, string>>({})
  const [updateExisting, setUpdateExisting] = useState(false)
  const [chosenTags, setChosenTags] = useState<string[]>([])
  const [newTagNames, setNewTagNames] = useState('')
  const [parsed, setParsed] = useState<Awaited<
    ReturnType<typeof contactListApi.parseContactImport>
  > | null>(null)
  const [reviewedPayload, setReviewedPayload] = useState<
    ContactImportPayload | ExistingUserImportPayload | null
  >(null)
  const [preview, setPreview] = useState<Record<string, unknown> | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Record<string, unknown> | null>(null)
  const [auditResult, setAuditResult] = useState<Record<
    string,
    unknown
  > | null>(null)
  const [auditError, setAuditError] = useState('')
  const [skillSearch, setSkillSearch] = useState('')
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([])
  const [matchMode, setMatchMode] = useState<'ANY' | 'ALL'>('ANY')
  const [roleFilters, setRoleFilters] = useState('')
  const [statusFilters, setStatusFilters] = useState('')
  const [locationFilter, setLocationFilter] = useState('')
  const [includeUserIds, setIncludeUserIds] = useState('')
  const [excludeUserIds, setExcludeUserIds] = useState('')
  const [registeredFrom, setRegisteredFrom] = useState('')
  const [registeredTo, setRegisteredTo] = useState('')
  function resetImport() {
    setError('')
    setPreview(null)
    setReviewedPayload(null)
    setResult(null)
    setAuditResult(null)
    setAuditError('')
    setChosenTags([])
    setNewTagNames('')
  }
  function choose(value: 'paste' | 'file') {
    setImportMode('csv')
    setMethod(value)
    resetImport()
    setText('')
    setRawText('')
    setFile(null)
    setParsed(null)
    setUpdateExisting(false)
    setStep(1)
  }
  function chooseMurikaUsers() {
    setSkillsInterface(true)
    setImportMode(null)
    resetImport()
    setSelectedSkillIds([])
    setSkillSearch('')
    setMatchMode('ANY')
    setRoleFilters('')
    setStatusFilters('')
    setLocationFilter('')
    setIncludeUserIds('')
    setExcludeUserIds('')
    setRegisteredFrom('')
    setRegisteredTo('')
    setStep(1)
  }
  async function getRawText() {
    let value = text
    if (method === 'file') {
      if (!file) throw new Error('Choose a contact file.')
      if (!/\.(csv|txt|xlsx)$/i.test(file.name))
        throw new Error('Choose a CSV, TXT, or XLSX file.')
      if (file.name.toLowerCase().endsWith('.xlsx')) {
        const { read, utils } = await import('xlsx')
        const workbook = read(await file.arrayBuffer(), { type: 'array' })
        const sheet = workbook.Sheets[workbook.SheetNames[0]]
        if (!sheet)
          throw new Error('The spreadsheet does not contain a worksheet.')
        value = utils.sheet_to_csv(sheet)
      } else {
        value = await file.text()
      }
    }
    if (!value.trim()) throw new Error('Provide contact data to continue.')
    if (new TextEncoder().encode(value).length > maxImportBytes)
      throw new Error('Contact data must be 10 MB or smaller.')
    return value
  }
  function makePayload(): ContactImportPayload {
    if (!parsed) throw new Error('Parse the contact data before continuing.')
    const assigned = Object.values(mapping).filter(
      (value) => value !== 'ignore'
    )
    if (
      assigned.filter((value) => value === 'email').length !== 1 ||
      new Set(assigned).size !== assigned.length
    )
      throw new Error(
        'Match exactly one email column and use each contact field once.'
      )
    return {
      rawText,
      delimiter,
      hasHeader,
      mapping,
      updateExisting,
      tagIds: chosenTags,
      tagNames: [
        ...new Set(
          newTagNames
            .split(/\r?\n/)
            .map((name) => name.trim())
            .filter(Boolean)
        ),
      ],
    }
  }
  function makeExistingUserPayload(): ExistingUserImportPayload {
    if (!selectedSkillIds.length)
      throw new Error('Select at least one Murika skill to find contacts.')
    if (selectedSkillIds.length > 100)
      throw new Error('Choose no more than 100 skills for one import.')
    if (registeredFrom && registeredTo && registeredFrom > registeredTo)
      throw new Error(
        'The registration start date must be before the end date.'
      )
    return {
      source: 'EXISTING_USERS',
      skillIds: selectedSkillIds,
      matchMode,
      roleFilters: splitValues(roleFilters),
      statusFilters: splitValues(statusFilters),
      ...(locationFilter.trim() ? { location: locationFilter.trim() } : {}),
      includeUserIds: splitValues(includeUserIds),
      excludeUserIds: splitValues(excludeUserIds),
      tagIds: chosenTags,
      ...(registeredFrom
        ? { registeredFrom: dateBoundary(registeredFrom) }
        : {}),
      ...(registeredTo
        ? { registeredTo: dateBoundary(registeredTo, true) }
        : {}),
    }
  }
  async function next() {
    setError('')
    setBusy(true)
    try {
      if (!audienceId)
        throw new Error('Select an audience before importing contacts.')
      if (importMode === 'murika' && step === 1) {
        const payload = makeExistingUserPayload()
        const previewResult = await contactListApi.previewExistingUserImport(
          audienceId,
          payload
        )
        setReviewedPayload(payload)
        setPreview(previewResult)
        setStep(2)
        return
      }
      if (importMode === 'murika' && step === 2) {
        if (!reviewedPayload || !('source' in reviewedPayload))
          throw new Error('Review the Murika user import before continuing.')
        const importResult = await contactListApi.executeExistingUserImport(
          audienceId,
          reviewedPayload
        )
        setResult(importResult)
        setStep(3)
        void queryClient.invalidateQueries({
          queryKey: ['contact-list', audienceId],
        })
        void queryClient.invalidateQueries({
          queryKey: MARKETING_TAGS_QUERY_KEY,
        })
        const importId =
          typeof importResult.importId === 'string' ? importResult.importId : ''
        if (importId) {
          try {
            setAuditResult(await contactListApi.importResult(importId))
          } catch (cause) {
            setAuditError(contactReadError(cause))
          }
        }
        return
      }
      if (step === 1) {
        const input = await getRawText()
        const parsedResult = await contactListApi.parseContactImport(
          audienceId,
          {
            rawText: input,
            delimiter: 'AUTO',
            hasHeader,
          }
        )
        if (parsedResult.rowCount > maxImportRows)
          throw new Error('Contact imports are limited to 50,000 data rows.')
        if (!parsedResult.rowCount || !parsedResult.columns.length)
          throw new Error('No contact rows were found in this data.')
        setRawText(input)
        setDelimiter(parsedResult.delimiter)
        setParsed(parsedResult)
        setMapping(
          Object.fromEntries(
            parsedResult.columns.map((column) => [
              column.index,
              parsedResult.supportedFields.includes(column.suggestedField)
                ? column.suggestedField
                : 'ignore',
            ])
          )
        )
        setStep(2)
        return
      }
      if (step === 5) {
        const payload = makePayload()
        const result = await contactListApi.previewContactImport(
          audienceId,
          payload
        )
        setReviewedPayload(payload)
        setPreview(result)
        setStep(6)
        return
      }
      if (step === 6) {
        if (!reviewedPayload || 'source' in reviewedPayload)
          throw new Error('Review the import before executing it.')
        const result = await contactListApi.executeContactImport(
          audienceId,
          reviewedPayload
        )
        setResult(result)
        setStep(7)
        void queryClient.invalidateQueries({
          queryKey: ['contact-list', audienceId],
        })
        void queryClient.invalidateQueries({
          queryKey: MARKETING_TAGS_QUERY_KEY,
        })
        return
      }
      setStep(step + 1)
    } catch (cause) {
      setError(contactWriteError(cause))
    } finally {
      setBusy(false)
    }
  }
  const previewErrors = preview
    ? listValue(preview, ['errors', 'rowErrors'])
    : []
  const previewSample = preview
    ? listValue(preview, ['sample', 'normalizedSample'])
    : []
  const resultCreated = result
    ? countValue(result, ['created', 'createdContacts'])
    : null
  const resultUpdated = result
    ? countValue(result, ['updated', 'updatedContacts'])
    : null
  const resultImported = result
    ? countValue(result, ['imported', 'totalImported'])
    : null
  const resultSkipped = result
    ? countValue(result, ['skipped', 'invalid', 'invalidRows'])
    : null
  const resultErrors = result ? listValue(result, ['errors']) : []
  const murikaPreviewCounts: { keys: string[]; label: string }[] = [
    { keys: ['matchedUsers', 'totalUsers', 'total'], label: 'matching users' },
    { keys: ['eligibleUsers', 'eligibleCount'], label: 'eligible users' },
    {
      keys: ['alreadyInAudience', 'alreadyInAudienceCount'],
      label: 'already in audience',
    },
    {
      keys: ['willImport', 'importableCount', 'importCount'],
      label: 'will be imported',
    },
  ]
  const activeSteps = importMode === 'murika' ? existingUserSteps : steps
  if (skillsInterface)
    return (
      <SkillsImportPreview
        onExit={() => {
          setSkillsInterface(false)
          setStep(0)
        }}
      />
    )
  return (
    <div className='mc-app mc-import-page'>
      <header className='mc-import-header'>
        <Link
          to={contactPath}
          className='mc-import-back'
          aria-label='Back to contacts'
        >
          <ChevronLeft size={18} />
        </Link>
        <Link
          to={contactPath}
          className='mc-import-logo'
          aria-label='Murika contacts'
        >
          <UsersRound size={32} />
        </Link>
        <div className='mc-import-heading'>
          <h1>Import Contacts</h1>
          <ol className='mc-import-steps' aria-label='Import progress'>
            {activeSteps.map((label, index) => (
              <li
                key={label}
                aria-current={index === step ? 'step' : undefined}
                className={cn(
                  index === step && 'mc-import-step-active',
                  index < step && 'mc-import-step-done'
                )}
              >
                <span>{label}</span>
                {index < activeSteps.length - 1 && <ChevronRight size={13} />}
              </li>
            ))}
          </ol>
        </div>
        <Link to={contactPath} className='mc-button mc-import-exit'>
          Exit
        </Link>
      </header>
      <main className='mc-import-main'>
        <div className='mc-import-audience'>
          {audiences.isPending && <p role='status'>Loading audiences…</p>}
          {audiences.isError && (
            <p role='alert'>
              {contactReadError(audiences.error)}{' '}
              <button
                className='mc-button'
                onClick={() => void audiences.refetch()}
              >
                Try again
              </button>
            </p>
          )}
          {audiences.isSuccess && !options.length && (
            <p>No audiences are available for this account.</p>
          )}
        </div>
        {step === 0 ? (
          <>
            <h2>Add your contacts</h2>
            <div className='mc-import-methods'>
              <button
                className='mc-import-method'
                disabled={!audienceId || audiences.isPending}
                onClick={() => choose('paste')}
              >
                <ClipboardCopy size={25} />
                <strong>Paste your contacts</strong>
                <span>Separating by commas, one per line</span>
              </button>
              <button
                className='mc-import-method'
                disabled={!audienceId || audiences.isPending}
                onClick={() => choose('file')}
              >
                <CloudUpload size={27} />
                <strong>Upload a file</strong>
                <span>CSV, TXT, or XLSX. Maximum converted size: 10 MB.</span>
              </button>
              <button className='mc-import-method' onClick={chooseMurikaUsers}>
                <UsersRound size={27} />
                <strong>Import Murika users by skills</strong>
                <span>
                  Select predefined skills and filters, then preview the users
                  before importing.
                </span>
              </button>
            </div>
          </>
        ) : ((importMode === 'murika' && step === 3) ||
            (importMode === 'csv' && step === 7)) &&
          result ? (
          <section className='mc-import-confirmation'>
            <CheckCircle2 size={42} />
            <h2>Import complete</h2>
            {importMode === 'murika' ? (
              <>
                <p>
                  Import request completed.
                  {typeof result.importId === 'string'
                    ? ` Import ID: ${result.importId}`
                    : ''}
                </p>
                {auditError && <p role='alert'>{auditError}</p>}
                <details open={!!auditResult}>
                  <summary>Import result</summary>
                  <pre>{JSON.stringify(auditResult ?? result, null, 2)}</pre>
                </details>
              </>
            ) : (
              <p>
                {resultImported ?? resultCreated ?? '—'} contacts imported.{' '}
                {resultCreated ?? '—'} created. {resultUpdated ?? '—'} updated.{' '}
                {resultSkipped ?? '—'} skipped.
              </p>
            )}
            {importMode === 'csv' && resultErrors.length > 0 && (
              <details>
                <summary>Import errors ({resultErrors.length})</summary>
                <pre>{JSON.stringify(resultErrors, null, 2)}</pre>
              </details>
            )}
            <Link to={contactPath} className='mc-button mc-button-primary'>
              View contacts
            </Link>
          </section>
        ) : (
          <>
            <h2>
              {importMode === 'murika'
                ? step === 1
                  ? 'Filter Murika users by skills'
                  : 'Review Murika user import'
                : step === 1
                  ? method === 'paste'
                    ? 'Paste your contacts'
                    : 'Upload your contacts'
                  : step === 2
                    ? 'Organize your contacts'
                    : step === 3
                      ? 'Tag your contacts'
                      : step === 4
                        ? 'Match your columns'
                        : step === 5
                          ? 'Review consent settings'
                          : 'Review your import'}
            </h2>
            <div className='mc-import-step-panel'>
              {step === 1 &&
                importMode === 'csv' &&
                (method === 'paste' ? (
                  <>
                    <label>
                      Contact data
                      <textarea
                        rows={10}
                        placeholder={
                          'Email Address,First Name,Last Name\naline@example.com,Aline,Uwase'
                        }
                        value={text}
                        onChange={(event) => setText(event.target.value)}
                      />
                    </label>
                    <label className='mc-import-check'>
                      <input
                        type='checkbox'
                        checked={hasHeader}
                        onChange={(event) => setHasHeader(event.target.checked)}
                      />
                      The first row contains column headings
                    </label>
                  </>
                ) : (
                  <>
                    <label>
                      Contact file
                      <input
                        type='file'
                        accept='.csv,.txt,.xlsx'
                        onChange={(event) => {
                          const chosen = event.target.files?.[0]
                          setError('')
                          if (!chosen) {
                            setFile(null)
                            return
                          }
                          if (chosen.size > maxImportBytes) {
                            setFile(null)
                            setError('Choose a file 10 MB or smaller.')
                            return
                          }
                          setFile(chosen)
                        }}
                      />
                      <small>
                        CSV, TXT, or XLSX. Converted contact data must be 10 MB
                        or smaller.
                      </small>
                    </label>
                    <label className='mc-import-check'>
                      <input
                        type='checkbox'
                        checked={hasHeader}
                        onChange={(event) => setHasHeader(event.target.checked)}
                      />
                      The first row contains column headings
                    </label>
                  </>
                ))}
              {step === 1 && importMode === 'murika' && (
                <div className='mc-existing-user-import'>
                  <p>
                    Choose active predefined Murika skills to find eligible
                    users. The selected skill IDs will be sent to the
                    audience-import preview endpoint.
                  </p>
                  <label>
                    Search skills
                    <span className='mc-existing-skill-search'>
                      <Search size={17} />
                      <input
                        value={skillSearch}
                        onChange={(event) => setSkillSearch(event.target.value)}
                        placeholder='Search predefined skills'
                      />
                    </span>
                  </label>
                  <div
                    className='mc-existing-skill-list'
                    aria-label='Predefined skills'
                  >
                    {skillsQuery.isPending ? (
                      <p role='status'>Loading active predefined skills…</p>
                    ) : skillsQuery.isError ? (
                      <p role='alert'>
                        {contactReadError(skillsQuery.error)}{' '}
                        <button
                          className='mc-button'
                          onClick={() => void skillsQuery.refetch()}
                        >
                          Retry
                        </button>
                      </p>
                    ) : (
                      (skillsQuery.data ?? [])
                        .filter((skill) =>
                          skill.name
                            .toLowerCase()
                            .includes(skillSearch.toLowerCase())
                        )
                        .map((skill) => (
                          <label
                            className='mc-import-check'
                            key={skill.id}
                            title={`Skill ID: ${skill.id}`}
                          >
                            <input
                              type='checkbox'
                              checked={selectedSkillIds.includes(skill.id)}
                              onChange={() =>
                                setSelectedSkillIds((previous) =>
                                  previous.includes(skill.id)
                                    ? previous.filter((id) => id !== skill.id)
                                    : previous.length < 100
                                      ? [...previous, skill.id]
                                      : previous
                                )
                              }
                            />
                            <span>
                              {skill.name}
                              <small>{skill.id}</small>
                            </span>
                          </label>
                        ))
                    )}
                    {skillsQuery.isSuccess &&
                      !skillsQuery.data?.some((skill) =>
                        skill.name
                          .toLowerCase()
                          .includes(skillSearch.toLowerCase())
                      ) && <p>No skills match your search.</p>}
                  </div>
                  <p>{selectedSkillIds.length} of 100 skills selected.</p>
                  <label>
                    Skill match rule
                    <select
                      value={matchMode}
                      onChange={(event) =>
                        setMatchMode(event.target.value as 'ANY' | 'ALL')
                      }
                    >
                      <option value='ANY'>Match any selected skill</option>
                      <option value='ALL'>Require all selected skills</option>
                    </select>
                  </label>
                  <label>
                    Roles (optional; comma or newline separated)
                    <input
                      value={roleFilters}
                      onChange={(event) => setRoleFilters(event.target.value)}
                      placeholder='CREATIVE'
                    />
                  </label>
                  <label>
                    Account statuses (optional)
                    <input
                      value={statusFilters}
                      onChange={(event) => setStatusFilters(event.target.value)}
                      placeholder='ACTIVE'
                    />
                  </label>
                  <label>
                    Location (optional)
                    <input
                      value={locationFilter}
                      onChange={(event) =>
                        setLocationFilter(event.target.value)
                      }
                      placeholder='Kigali'
                    />
                  </label>
                  <div className='mc-existing-user-date-range'>
                    <label>
                      Registered from
                      <input
                        type='date'
                        value={registeredFrom}
                        onChange={(event) =>
                          setRegisteredFrom(event.target.value)
                        }
                      />
                    </label>
                    <label>
                      Registered to
                      <input
                        type='date'
                        value={registeredTo}
                        onChange={(event) =>
                          setRegisteredTo(event.target.value)
                        }
                      />
                    </label>
                  </div>
                  <label>
                    Include only user IDs (optional; comma/newline separated)
                    <textarea
                      rows={2}
                      value={includeUserIds}
                      onChange={(event) =>
                        setIncludeUserIds(event.target.value)
                      }
                    />
                  </label>
                  <label>
                    Exclude user IDs (optional; comma/newline separated)
                    <textarea
                      rows={2}
                      value={excludeUserIds}
                      onChange={(event) =>
                        setExcludeUserIds(event.target.value)
                      }
                    />
                  </label>
                  <fieldset>
                    <legend>Assign audience tags (optional)</legend>
                    {tagsQuery.isPending ? (
                      <p role='status'>Loading audience tags…</p>
                    ) : tagsQuery.isError ? (
                      <p role='alert'>
                        {contactReadError(tagsQuery.error)}{' '}
                        <button
                          className='mc-button'
                          onClick={() => void tagsQuery.refetch()}
                        >
                          Retry
                        </button>
                      </p>
                    ) : tagsQuery.data?.length ? (
                      tagsQuery.data.map((tag) => (
                        <label className='mc-import-check' key={tag.id}>
                          <input
                            type='checkbox'
                            checked={chosenTags.includes(tag.id)}
                            onChange={() =>
                              setChosenTags((previous) =>
                                previous.includes(tag.id)
                                  ? previous.filter((id) => id !== tag.id)
                                  : [...previous, tag.id]
                              )
                            }
                          />
                          {tag.name}
                        </label>
                      ))
                    ) : (
                      <p>No saved tags are available for this audience.</p>
                    )}
                  </fieldset>
                  <p>
                    Imported Murika users start as non-subscribed. This import
                    does not record marketing consent.
                  </p>
                </div>
              )}
              {step === 2 && importMode === 'csv' && (
                <>
                  <p>{parsed?.rowCount ?? 0} rows parsed by the service.</p>
                  <label className='mc-import-check'>
                    <input
                      type='checkbox'
                      checked={updateExisting}
                      onChange={(event) =>
                        setUpdateExisting(event.target.checked)
                      }
                    />
                    Update existing contacts with the imported values
                  </label>
                  <p>
                    Mapped blank values will replace existing values when
                    updates are enabled.
                  </p>
                </>
              )}
              {step === 3 && importMode === 'csv' && (
                <>
                  {tagsQuery.isPending ? (
                    <p role='status'>Loading audience tags…</p>
                  ) : tagsQuery.isError ? (
                    <p role='alert'>
                      {contactReadError(tagsQuery.error)}{' '}
                      <button
                        className='mc-button'
                        onClick={() => void tagsQuery.refetch()}
                      >
                        Try again
                      </button>
                    </p>
                  ) : tagsQuery.data?.length ? (
                    tagsQuery.data.map((tag) => (
                      <label className='mc-import-check' key={tag.id}>
                        <input
                          type='checkbox'
                          checked={chosenTags.includes(tag.id)}
                          onChange={() =>
                            setChosenTags((previous) =>
                              previous.includes(tag.id)
                                ? previous.filter((value) => value !== tag.id)
                                : [...previous, tag.id]
                            )
                          }
                        />
                        {tag.name}
                      </label>
                    ))
                  ) : (
                    <p>
                      No saved tags available. You can continue without adding
                      tags.
                    </p>
                  )}
                  <label>
                    Create and assign new tags
                    <textarea
                      rows={3}
                      placeholder={'Customers\n2026'}
                      value={newTagNames}
                      onChange={(event) => setNewTagNames(event.target.value)}
                    />
                    <small>Enter one tag name per line.</small>
                  </label>
                </>
              )}
              {step === 4 && importMode === 'csv' && (
                <div className='mc-import-mapping'>
                  {parsed?.columns.map((column) => (
                    <label key={column.index}>
                      <span>
                        {column.name || `Column ${column.index + 1}`}
                        <small>
                          {column.sample.slice(0, 2).join(', ')}
                          {column.suggestedField
                            ? ` · Suggested: ${fieldLabels[column.suggestedField] || column.suggestedField}`
                            : ''}
                        </small>
                      </span>
                      <select
                        value={mapping[column.index] || 'ignore'}
                        onChange={(event) =>
                          setMapping((previous) => ({
                            ...previous,
                            [column.index]: event.target.value,
                          }))
                        }
                      >
                        {(parsed?.supportedFields ?? []).map((key) => (
                          <option key={key} value={key}>
                            {fieldLabels[key] || key}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              )}
              {step === 5 && importMode === 'csv' && (
                <>
                  <p>
                    This import does not record marketing consent or subscribe
                    contacts. New contacts remain non-subscribed unless you
                    separately record valid consent.
                  </p>
                  <p>
                    Existing contacts are only updated when the update option is
                    selected. Mapped blank values replace existing values.
                  </p>
                </>
              )}
              {step === 2 && importMode === 'murika' && preview && (
                <>
                  <p>
                    Review the matching Murika users before they are added to
                    the selected audience. Use the same filters to execute.
                  </p>
                  {murikaPreviewCounts.map(({ keys, label }) => {
                    const value = countValue(preview, keys)
                    return value === null ? null : (
                      <p key={label}>
                        {value.toLocaleString()} {label}
                      </p>
                    )
                  })}
                  <details>
                    <summary>View preview details</summary>
                    <pre>{JSON.stringify(preview, null, 2)}</pre>
                  </details>
                  <p>
                    Imported users are added as non-subscribed. This action does
                    not record marketing consent.
                  </p>
                </>
              )}
              {step === 6 && importMode === 'csv' && preview && (
                <>
                  <p>
                    {previewTotal(preview, ['totalRows', 'total', 'rowCount'])}{' '}
                    total rows · {previewTotal(preview, ['validRows', 'valid'])}{' '}
                    valid · {previewTotal(preview, ['invalidRows', 'invalid'])}{' '}
                    invalid
                  </p>
                  <p>
                    {previewTotal(preview, ['newContacts', 'created'])} new ·{' '}
                    {previewTotal(preview, ['existingContacts'])} existing ·{' '}
                    {previewTotal(preview, [
                      'alreadyInAudience',
                      'alreadyInAudienceCount',
                    ])}{' '}
                    already in audience ·{' '}
                    {previewTotal(preview, [
                      'updatedContacts',
                      'willUpdate',
                      'updated',
                    ])}{' '}
                    to update
                  </p>
                  {listValue(preview, ['tagNamesToCreate', 'tagsToCreate'])
                    .length > 0 && (
                    <p>
                      Tags to create:{' '}
                      {listValue(preview, [
                        'tagNamesToCreate',
                        'tagsToCreate',
                      ]).join(', ')}
                    </p>
                  )}
                  {previewSample.length > 0 && (
                    <details>
                      <summary>View normalized sample</summary>
                      <pre>{JSON.stringify(previewSample, null, 2)}</pre>
                    </details>
                  )}
                  {previewErrors.length > 0 && (
                    <details>
                      <summary>Row errors ({previewErrors.length})</summary>
                      <pre>{JSON.stringify(previewErrors, null, 2)}</pre>
                    </details>
                  )}
                </>
              )}
              {step === 2 && importMode === 'murika' && !preview && (
                <p role='alert'>
                  Import preview is missing. Go back and preview the users again
                  before importing.
                </p>
              )}
              {step === 6 && importMode === 'csv' && !preview && (
                <p role='alert'>
                  Import preview is missing. Go back and run the preview again
                  before importing.
                </p>
              )}
            </div>
            {error && (
              <p role='alert' className='mc-import-error'>
                {error}
              </p>
            )}
            <div className='mc-import-actions'>
              <button
                className='mc-button'
                disabled={busy}
                onClick={() => {
                  setError('')

                  setStep(step - 1)
                }}
              >
                Back
              </button>
              <button
                className='mc-button mc-button-primary'
                disabled={
                  busy ||
                  (importMode === 'csv' && step === 3 && tagsQuery.isPending) ||
                  (importMode === 'murika' &&
                    step === 1 &&
                    (skillsQuery.isPending || tagsQuery.isPending)) ||
                  (step === 6 &&
                    importMode === 'csv' &&
                    (!preview ||
                      !reviewedPayload ||
                      countValue(preview, ['validRows', 'valid']) === 0)) ||
                  (step === 2 &&
                    importMode === 'murika' &&
                    (!preview ||
                      !reviewedPayload ||
                      !('source' in reviewedPayload)))
                }
                onClick={next}
              >
                {busy
                  ? importMode === 'murika'
                    ? step === 1
                      ? 'Previewing users…'
                      : 'Importing users…'
                    : step === 1
                      ? 'Parsing contacts…'
                      : step === 5
                        ? 'Previewing import…'
                        : step === 6
                          ? 'Importing contacts…'
                          : 'Continuing…'
                  : (importMode === 'murika' && step === 2) ||
                      (importMode === 'csv' && step === 6)
                    ? importMode === 'murika'
                      ? 'Import users'
                      : 'Import contacts'
                    : 'Continue'}
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
