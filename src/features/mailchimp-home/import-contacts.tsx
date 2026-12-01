import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ClipboardCopy,
  CloudUpload,
  UsersRound,
  CheckCircle2,
  Search,
} from 'lucide-react'
import {
  contactListApi,
  contactImportIsPending,
  contactImportReference,
  contactReadError,
  contactWriteError,
  type ExistingUserImportPayload,
  type ContactImportDelimiter,
  type ContactImportPayload,
} from '@/api/contact-list'
import { cn } from '@/lib/utils'
import { previewLabel, previewStats } from './import-preview'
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
const importFieldAliases: Record<string, string> = {
  email: 'email',
  emailaddress: 'email',
  firstname: 'firstName',
  first: 'firstName',
  fname: 'firstName',
  givenname: 'firstName',
  lastname: 'lastName',
  last: 'lastName',
  lname: 'lastName',
  surname: 'lastName',
  familyname: 'lastName',
  phone: 'phone',
  phonenumber: 'phone',
  telephone: 'phone',
  location: 'location',
  address: 'location',
}

function canonicalImportField(value: string) {
  return importFieldAliases[value.toLowerCase().replace(/[^a-z0-9]/g, '')]
}

function suggestedImportField(
  column: { name: string; suggestedField: string },
  supportedFields: string[]
) {
  const candidates = [
    column.suggestedField,
    canonicalImportField(column.suggestedField),
    canonicalImportField(column.name),
  ].filter((value): value is string => Boolean(value))

  return candidates.find((value) => supportedFields.includes(value)) ?? 'ignore'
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
const csvStepCopy: Record<number, { title: string; hint: string }> = {
  1: {
    title: 'Paste your contacts',
    hint: 'One contact per line. Keep the column headings row if your data has one.',
  },
  2: {
    title: 'Organize your contacts',
    hint: 'Decide whether imported values may overwrite contacts you already have.',
  },
  3: {
    title: 'Tag your contacts',
    hint: 'Tags make these contacts easy to find and target later.',
  },
  4: {
    title: 'Match your columns',
    hint: 'Tell us which column holds each field. Exactly one email column is required.',
  },
  5: {
    title: 'Review consent settings',
    hint: 'Confirm how these contacts are allowed to be emailed.',
  },
  6: {
    title: 'Review your import',
    hint: 'Nothing is added to the audience until you confirm on this screen.',
  },
}
const murikaStepCopy: Record<number, { title: string; hint: string }> = {
  1: {
    title: 'Filter Murika users by skills',
    hint: 'Pick the skills that describe the people you want to reach.',
  },
  2: {
    title: 'Review Murika user import',
    hint: 'Nothing is added to the audience until you confirm on this screen.',
  },
}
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
const rowRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
const cellText = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : ''
const sampleColumns = (rows: Record<string, unknown>[]) =>
  [...new Set(rows.flatMap((row) => Object.keys(row)))]
    .filter((key) => rows.some((row) => cellText(row[key])))
    .slice(0, 6)
export function ContactImportPage() {
  const { audiences, options, audienceId, selectAudience } =
    useAudienceSelection()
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
  const [consentConfirmed, setConsentConfirmed] = useState(false)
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
  const [importId, setImportId] = useState('')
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
  const importAudit = useQuery({
    queryKey: ['contact-import', 'result', importId],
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
    !!importId &&
    (!importAudit.data || contactImportIsPending(importAudit.data))
  const importSettled = !!importId && !!importAudit.data && !importPending
  useEffect(() => {
    if (!importSettled) return
    void Promise.all([
      queryClient.invalidateQueries({
        queryKey: ['contact-list', audienceId],
      }),
      queryClient.invalidateQueries({ queryKey: MARKETING_TAGS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['marketing', 'contacts'] }),
      queryClient.invalidateQueries({ queryKey: ['marketing', 'audiences'] }),
    ])
  }, [audienceId, importSettled, queryClient])
  function resetImport() {
    setError('')
    setPreview(null)
    setReviewedPayload(null)
    setResult(null)
    setImportId('')
    setConsentConfirmed(false)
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
      subscriptionStatus: 'SUBSCRIBED',
      consentSource: 'ADMIN',
      consentProof: {
        formVersion: 'admin-contact-import',
        acceptedAt: new Date().toISOString(),
      },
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
    const roles = splitValues(roleFilters)
    const statuses = splitValues(statusFilters)
    const includedUsers = splitValues(includeUserIds)
    const excludedUsers = splitValues(excludeUserIds)
    return {
      source: 'EXISTING_USERS',
      skillIds: selectedSkillIds,
      matchMode,
      ...(roles.length ? { roleFilters: roles } : {}),
      ...(statuses.length ? { statusFilters: statuses } : {}),
      ...(locationFilter.trim() ? { location: locationFilter.trim() } : {}),
      ...(includedUsers.length ? { includeUserIds: includedUsers } : {}),
      ...(excludedUsers.length ? { excludeUserIds: excludedUsers } : {}),
      ...(chosenTags.length ? { tagIds: chosenTags } : {}),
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
        if (!consentConfirmed)
          throw new Error(
            'Confirm that every imported user gave permission to receive marketing emails.'
          )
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
        setImportId(contactImportReference(importResult))
        setStep(3)
        void queryClient.invalidateQueries({
          queryKey: ['contact-list', audienceId],
        })
        void queryClient.invalidateQueries({
          queryKey: MARKETING_TAGS_QUERY_KEY,
        })
        void queryClient.invalidateQueries({
          queryKey: ['marketing', 'contacts'],
        })
        void queryClient.invalidateQueries({
          queryKey: ['marketing', 'audiences'],
        })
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
              suggestedImportField(column, parsedResult.supportedFields),
            ])
          )
        )
        setStep(2)
        return
      }
      if (step === 5) {
        if (!consentConfirmed)
          throw new Error(
            'Confirm that every imported contact gave permission to receive marketing emails.'
          )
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
        const result = await contactListApi.importContacts(
          audienceId,
          reviewedPayload
        )
        setResult(result)
        setImportId(contactImportReference(result))
        setStep(7)
        void queryClient.invalidateQueries({
          queryKey: ['contact-list', audienceId],
        })
        void queryClient.invalidateQueries({
          queryKey: MARKETING_TAGS_QUERY_KEY,
        })
        void queryClient.invalidateQueries({
          queryKey: ['marketing', 'contacts'],
        })
        void queryClient.invalidateQueries({
          queryKey: ['marketing', 'audiences'],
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
  const previewRows = preview
    ? listValue(preview, ['sample', 'normalizedSample']).map(rowRecord)
    : []
  const previewColumns = previewRows.length ? sampleColumns(previewRows) : []
  const previewTags = preview
    ? listValue(preview, ['tagNamesToCreate', 'tagsToCreate'])
        .map(cellText)
        .filter(Boolean)
    : []
  const reviewing =
    (importMode === 'murika' && step === 2) ||
    (importMode === 'csv' && step === 6)
  const finalResult = importAudit.data ?? result
  const resultErrors = finalResult ? listValue(finalResult, ['errors']) : []
  const activeSteps = importMode === 'murika' ? existingUserSteps : steps
  const stepCopy = (importMode === 'murika'
    ? murikaStepCopy[step]
    : csvStepCopy[step]) ?? {
    title: 'Import contacts',
    hint: '',
  }
  const stepTitle =
    importMode === 'csv' && step === 1 && method === 'file'
      ? 'Upload your contacts'
      : stepCopy.title
  const busyLabel =
    importMode === 'murika'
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
  const idleLabel = reviewing
    ? importMode === 'murika'
      ? 'Import users'
      : 'Import contacts'
    : importMode === 'murika' && step === 1
      ? 'Review contacts'
      : importMode === 'csv' && step === 5
        ? 'Review import'
        : 'Continue'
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
                <span className='mc-import-step-marker'>
                  {index < step ? <Check size={12} /> : index + 1}
                </span>
                <span className='mc-import-step-label'>{label}</span>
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
          {audiences.isSuccess && options.length > 1 && (
            <label className='mc-import-audience-pick'>
              <span>Importing into</span>
              <select
                value={audienceId}
                onChange={(event) => selectAudience(event.target.value)}
              >
                <option value=''>Select an audience…</option>
                {options.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {audiences.isSuccess && options.length === 1 && (
            <p className='mc-import-audience-note'>
              Importing into <strong>{options[0].name}</strong>
            </p>
          )}
        </div>
        {step === 0 ? (
          <>
            <h2>Add your contacts</h2>
            <p className='mc-import-lede'>
              Choose where your contacts come from. Nothing is added until you
              review it.
            </p>
            <div className='mc-import-methods'>
              <button
                className='mc-import-method'
                disabled={!audienceId || audiences.isPending}
                onClick={() => choose('paste')}
              >
                <span className='mc-import-method-icon'>
                  <ClipboardCopy size={19} />
                </span>
                <strong>Paste your contacts</strong>
                <span className='mc-import-method-desc'>
                  Comma-separated values, one contact per line.
                </span>
                <span className='mc-import-method-cta'>
                  Start <ArrowRight size={15} />
                </span>
              </button>
              <button
                className='mc-import-method'
                disabled={!audienceId || audiences.isPending}
                onClick={() => choose('file')}
              >
                <span className='mc-import-method-icon'>
                  <CloudUpload size={19} />
                </span>
                <strong>Upload a file</strong>
                <span className='mc-import-method-desc'>
                  CSV, TXT, or XLSX up to 10 MB after conversion.
                </span>
                <span className='mc-import-method-cta'>
                  Start <ArrowRight size={15} />
                </span>
              </button>
              <button className='mc-import-method' onClick={chooseMurikaUsers}>
                <span className='mc-import-method-icon'>
                  <UsersRound size={19} />
                </span>
                <strong>Import Murika users by skills</strong>
                <span className='mc-import-method-desc'>
                  Filter existing Murika users by skill and preview the matches.
                </span>
                <span className='mc-import-method-cta'>
                  Start <ArrowRight size={15} />
                </span>
              </button>
            </div>
            {!audienceId && audiences.isSuccess && options.length > 1 && (
              <p className='mc-import-hint'>
                Select an audience above to start a paste or file import.
              </p>
            )}
          </>
        ) : ((importMode === 'murika' && step === 3) ||
            (importMode === 'csv' && step === 7)) &&
          result ? (
          <section className='mc-import-confirmation'>
            <span className='mc-import-confirmation-icon'>
              <CheckCircle2 size={30} />
            </span>
            <h2>{importPending ? 'Importing contacts…' : 'Import complete'}</h2>
            <p className='mc-import-lede'>
              {importMode === 'murika'
                ? 'The Murika user import finished.'
                : 'Your contacts were added to the audience.'}
              {importId ? ` Import reference ${importId}.` : ''}
            </p>
            {importAudit.isError && (
              <p role='alert' className='mc-import-error'>
                {contactReadError(importAudit.error)}
              </p>
            )}
            {importPending && (
              <p role='status' className='mc-import-lede'>
                The backend is still adding these contacts to the audience.
              </p>
            )}
            <div className='mc-import-stats'>
              {previewStats(finalResult ?? {}).map((stat) => (
                <div key={stat.key}>
                  <strong>{stat.value.toLocaleString()}</strong>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
            {resultErrors.length > 0 && (
              <details className='mc-import-raw'>
                <summary>Import errors ({resultErrors.length})</summary>
                <pre>{JSON.stringify(resultErrors, null, 2)}</pre>
              </details>
            )}
            {importPending ? (
              <button className='mc-button mc-button-primary' disabled>
                Finishing import…
              </button>
            ) : (
              <Link to={contactPath} className='mc-button mc-button-primary'>
                View contacts
              </Link>
            )}
          </section>
        ) : (
          <>
            <h2>{stepTitle}</h2>
            {stepCopy.hint && <p className='mc-import-lede'>{stepCopy.hint}</p>}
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
                  <label className='mc-import-check'>
                    <input
                      type='checkbox'
                      checked={consentConfirmed}
                      onChange={(event) =>
                        setConsentConfirmed(event.target.checked)
                      }
                    />
                    I confirm that every selected Murika user gave permission to
                    receive marketing emails.
                  </label>
                  <p>Imported users will be saved as subscribed.</p>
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
                        {[
                          ...new Set([
                            'ignore',
                            ...(parsed?.supportedFields ?? []),
                          ]),
                        ].map((key) => (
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
                  <label className='mc-import-check'>
                    <input
                      type='checkbox'
                      checked={consentConfirmed}
                      onChange={(event) =>
                        setConsentConfirmed(event.target.checked)
                      }
                    />
                    I confirm that every contact in this import gave permission
                    to receive marketing emails.
                  </label>
                  <p>
                    Imported contacts will be saved as subscribed. They can
                    unsubscribe from a marketing email later.
                  </p>
                  <p>
                    Existing contacts are only updated when the update option is
                    selected. Mapped blank values replace existing values.
                  </p>
                </>
              )}
              {reviewing && preview && (
                <>
                  <p className='mc-import-lede'>
                    Nothing has been imported yet. Check these numbers before
                    you continue.
                  </p>
                  <div className='mc-import-stats'>
                    {previewStats(preview).map((stat) => (
                      <div key={stat.key}>
                        <strong>{stat.value.toLocaleString()}</strong>
                        <span>{stat.label}</span>
                      </div>
                    ))}
                  </div>
                  {previewTags.length > 0 && (
                    <div className='mc-import-tags'>
                      <span className='mc-import-tags-label'>New tags</span>
                      {previewTags.map((name) => (
                        <span className='mc-import-tag' key={name}>
                          {name}
                        </span>
                      ))}
                    </div>
                  )}
                  {previewColumns.length > 0 && (
                    <div className='mc-import-sample'>
                      <h3>Preview rows</h3>
                      <div className='mc-import-sample-scroll'>
                        <table>
                          <thead>
                            <tr>
                              {previewColumns.map((key) => (
                                <th key={key} scope='col'>
                                  {previewLabel(key)}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {previewRows.slice(0, 8).map((row, index) => (
                              <tr key={index}>
                                {previewColumns.map((key) => (
                                  <td key={key}>{cellText(row[key])}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {previewRows.length > 8 && (
                        <p className='mc-import-note'>
                          Showing 8 of {previewRows.length} preview rows. The
                          import includes every matching contact.
                        </p>
                      )}
                    </div>
                  )}
                  {previewErrors.length > 0 && (
                    <details className='mc-import-raw'>
                      <summary>Row errors ({previewErrors.length})</summary>
                      <pre>{JSON.stringify(previewErrors, null, 2)}</pre>
                    </details>
                  )}
                  <p className='mc-import-note'>
                    Imported contacts will be added as subscribed using the
                    consent confirmation recorded in this import.
                  </p>
                </>
              )}
              {reviewing && !preview && (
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
              <div className='mc-import-actions-start'>
                <button
                  className='mc-button'
                  disabled={busy}
                  onClick={() => {
                    setError('')
                    setStep(step - 1)
                  }}
                >
                  <ChevronLeft size={15} />
                  Back
                </button>
                <span className='mc-import-progress'>
                  Step {step + 1} of {activeSteps.length}
                </span>
              </div>
              <button
                className='mc-button mc-button-primary'
                disabled={
                  busy ||
                  (importMode === 'csv' && step === 5 && !consentConfirmed) ||
                  (importMode === 'csv' && step === 3 && tagsQuery.isPending) ||
                  (importMode === 'murika' &&
                    step === 1 &&
                    (skillsQuery.isPending ||
                      tagsQuery.isPending ||
                      !consentConfirmed)) ||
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
                {busy ? busyLabel : idleLabel}
                {!busy && !reviewing && <ArrowRight size={15} />}
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
