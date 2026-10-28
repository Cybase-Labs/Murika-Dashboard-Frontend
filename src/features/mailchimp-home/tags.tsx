import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  contactListApi,
  contactReadError,
  contactWriteError,
} from '@/api/contact-list'
import { cn } from '@/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAudienceSelection } from './use-contact-list'

type CachedTag = { id: string; name: string; date: string }
const initialTags: CachedTag[] = [
  { id: '1', name: 'testing tag', date: '2026-10-22' },
  { id: '2', name: 'Testing mail', date: '2026-10-22' },
  { id: '3', name: 'SIYB & DYB', date: '2026-05-21' },
  { id: '4', name: 'Q2 63 signal', date: '2026-07-20' },
]

export function readTags(): CachedTag[] {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem('murika-mailchimp-tags') || 'null'
    )
    if (
      Array.isArray(saved) &&
      saved.every(
        (tag) =>
          tag &&
          typeof tag.id === 'string' &&
          typeof tag.name === 'string' &&
          typeof tag.date === 'string'
      )
    )
      return saved
  } catch {
    /* Keep the legacy import flow's cached tags available. */
  }
  return initialTags
}

export function AudienceTags() {
  const { audiences, options, audienceId } = useAudienceSelection()
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  useEffect(() => { const timer = setTimeout(() => { setSearch(query); setSelected([]) }, 300); return () => clearTimeout(timer) }, [query])
  const tagsQuery = useQuery({
    queryKey: ['contact-list', audienceId, 'tags', search],
    queryFn: ({ signal }) => contactListApi.tags(audienceId, signal, search),
    enabled: !!audienceId,
    retry: false,
  })
  const tags = tagsQuery.data ?? []
  const [sort, setSort] = useState('desc')
  const [selected, setSelected] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [editor, setEditor] = useState<{ bulk?: boolean; id?: string } | null>(
    null
  )
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState<string[] | null>(null)
  const [viewing, setViewing] = useState<string | null>(null)
  const writeLock = useRef(false)
  const detail = useQuery({
    queryKey: ['contact-list', audienceId, 'tag', viewing],
    queryFn: ({ signal }) => contactListApi.tag(viewing!, signal),
    enabled: !!viewing,
    retry: false,
  })
  async function refreshTags() {
    await queryClient.invalidateQueries({
      queryKey: ['contact-list', audienceId],
    })
  }
  async function confirmDelete() {
    if (!deleting || writeLock.current) return
    writeLock.current = true
    setSaving(true)
    setError('')
    const failed: string[] = []
    let cause: unknown
    try {
      for (const id of deleting) {
        try {
          await contactListApi.deleteTag(id)
        } catch (error) {
          failed.push(id)
          cause = error
        }
      }
      await refreshTags()
      setSelected(failed)
      if (failed.length) {
        setDeleting(failed)
        setError(
          `${deleting.length - failed.length} deleted. ${contactWriteError(cause)}`
        )
      } else {
        setDeleting(null)
        toast.success('Tags deleted.')
      }
    } finally {
      writeLock.current = false
      setSaving(false)
    }
  }
  const creatingSingleTag = editor !== null && !editor.bulk
  const visible = tags
    .filter((tag) => tag.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) =>
      sort === 'newest'
        ? b.date.localeCompare(a.date)
        : a.name.localeCompare(b.name) * (sort === 'asc' ? 1 : -1)
    )
  const allSelected =
    visible.length > 0 && visible.every((tag) => selected.includes(tag.id))
  function open(bulk = false) {
    setEditor({ bulk })
    setName('')
    setError('')
  }
  async function save(event: FormEvent) {
    event.preventDefault()
    if (writeLock.current) return
    if (!audienceId) {
      setError('Select an audience before creating tags.')
      return
    }
    const names = (editor?.bulk ? name.split(/[\n,]/) : [name])
      .map((value) => value.trim())
      .filter(Boolean)
    if (!names.length) return setError('Enter a tag name.')
    if (names.some((value) => value.length > 120))
      return setError('Tag names must be 120 characters or fewer.')
    const normalized = names.map((value) => value.toLowerCase())
    if (
      new Set(normalized).size !== normalized.length ||
      names.some((value) =>
        tags.some(
          (tag) =>
            tag.id !== editor?.id &&
            tag.name.toLowerCase() === value.toLowerCase()
        )
      )
    )
      return setError('A tag with this name already exists.')
    writeLock.current = true
    setSaving(true)
    setError('')
    try {
      if (editor?.id) {
        await contactListApi.renameTag(editor.id, names[0])
        await refreshTags()
        setEditor(null)
        toast.success('Tag renamed.')
        return
      }
      const results = await Promise.allSettled(
        names.map((value) =>
          contactListApi.createTag({ audienceId, name: value })
        )
      )
      const created = results.filter(
        (result) => result.status === 'fulfilled'
      ).length
      if (created) {
        await queryClient.invalidateQueries({
          queryKey: ['contact-list', audienceId, 'tags'],
        })
        setQuery('')
      }
      const failed = results.length - created
      if (failed) {
        const firstFailure = results.find(
          (result): result is PromiseRejectedResult =>
            result.status === 'rejected'
        )
        setName(
          names
            .filter((_, index) => results[index].status === 'rejected')
            .join('\n')
        )
        setError(
          created
            ? `${created} tag${created === 1 ? '' : 's'} created; ${failed} failed. ${contactWriteError(firstFailure?.reason)}`
            : contactWriteError(firstFailure?.reason)
        )
        return
      }
      setSelected([])
      toast.success(`${created} tag${created === 1 ? '' : 's'} created.`)
      setEditor(null)
    } catch (cause) {
      setError(contactWriteError(cause))
    } finally {
      writeLock.current = false
      setSaving(false)
    }
  }
  return (
    <section className='mc-tags-page' aria-label='Audience tags'>
      <div className='mc-pagebar'>
        <h1>Tags</h1>
        <div className='mc-page-actions'>
          <button
            className='mc-button'
            disabled={!audienceId || saving}
            onClick={() => open(true)}
          >
            Bulk create
          </button>
          <button
            className='mc-button mc-button-primary'
            disabled={!audienceId || saving}
            onClick={() => open()}
          >
            Create new tag
          </button>
        </div>
      </div>
      <main id='mc-main' className='mc-tags-content'>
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
        <label className='mc-tags-search'>
          <Search size={19} />
          <input
            aria-label='Search tags'
            placeholder='Search tags'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div
          className={cn(
            'mc-tags-list',
            selected.length > 0 && 'mc-tags-has-selection'
          )}
        >
          <div className='mc-tags-list-header'>
            <div className='mc-tags-selection'>
              <input
                type='checkbox'
                aria-label='Select all visible tags'
                checked={allSelected}
                onChange={() =>
                  setSelected(
                    allSelected
                      ? selected.filter(
                          (id) => !visible.some((tag) => tag.id === id)
                        )
                      : [
                          ...new Set([
                            ...selected,
                            ...visible.map((tag) => tag.id),
                          ]),
                        ]
                  )
                }
              />
              {selected.length > 0 && (
                <>
                  <span className='mc-tags-selected-count' aria-live='polite'>
                    {selected.length} Selected
                  </span>
                  <button
                    className='mc-button mc-tags-delete-selected'
                    disabled={saving}
                    onClick={() => {
                      setError('')
                      setDeleting([...selected])
                    }}
                  >
                    <Trash2 size={25} strokeWidth={1.8} />
                    Delete tag
                  </button>
                </>
              )}
            </div>
            <label hidden={selected.length > 0}>
              <strong>Sort by:</strong>{' '}
              <select
                aria-label='Sort tags'
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value='desc'>Name (Z to A)</option>
                <option value='asc'>Name (A to Z)</option>
                <option value='newest'>Newest first</option>
              </select>
            </label>
          </div>
          {visible.map((tag) => (
            <div
              className={cn(
                'mc-tag-row',
                selected.includes(tag.id) && 'mc-tag-row-selected'
              )}
              key={tag.id}
            >
              <input
                type='checkbox'
                aria-label={`Select ${tag.name}`}
                checked={selected.includes(tag.id)}
                onChange={() =>
                  setSelected(
                    selected.includes(tag.id)
                      ? selected.filter((id) => id !== tag.id)
                      : [...selected, tag.id]
                  )
                }
              />
              <div>
                <span className='mc-tag-badge'>{tag.name}</span>
              </div>
              <div className='mc-tag-date'>
                <span>Created date</span>
                <p>
                  {tag.date
                    ? new Date(tag.date).toLocaleDateString('en-US', {
                        dateStyle: 'long',
                      })
                    : '—'}
                </p>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className='mc-button mc-tag-view'
                    aria-label={`View actions for ${tag.name}`}
                  >
                    <span>View</span>
                    <ChevronDown size={17} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align='end'
                  side='top'
                  sideOffset={8}
                  collisionPadding={12}
                  className='mc-menu mc-tag-menu'
                >
                  <DropdownMenuItem
                    disabled={saving}
                    onSelect={() => {
                      setEditor({ id: tag.id })
                      setName(tag.name)
                      setError('')
                    }}
                  >
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={saving}
                    onSelect={() => {
                      setError('')
                      setDeleting([tag.id])
                    }}
                  >
                    Delete tag
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setViewing(tag.id)}>
                    View tag details
                  </DropdownMenuItem>
                  {[
                    'Export as CSV',
                    'Send regular email',
                    'Send multivariate testing email',
                    'Send plain-text email',
                    'Send RSS email',
                  ].map((title) => (
                    <DropdownMenuItem key={title} disabled>
                      {title} (not connected)
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ))}
          {tagsQuery.isPending && (
            <p role='status' className='mc-tags-empty'>
              Loading audience tags…
            </p>
          )}
          {tagsQuery.isError && (
            <p role='alert' className='mc-tags-empty'>
              {contactReadError(tagsQuery.error)}{' '}
              <button
                className='mc-button'
                onClick={() => void tagsQuery.refetch()}
              >
                Try again
              </button>
            </p>
          )}
          {!visible.length && (
            <p className='mc-tags-empty'>
              {!audienceId || tagsQuery.isPending || tagsQuery.isError
                ? ''
                : query
                  ? 'No tags match your search.'
                  : 'No tags yet. Create a new tag to get started.'}
            </p>
          )}
        </div>
      </main>
      <Dialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open && !saving) setDeleting(null)
        }}
      >
        <DialogContent className='mc-dialog'>
          <DialogHeader>
            <DialogTitle>
              Delete {deleting?.length === 1 ? 'tag' : 'tags'}?
            </DialogTitle>
            <DialogDescription>
              Remove {deleting?.length} selected tags and their contact
              assignments. Contacts will remain in the audience.
            </DialogDescription>
          </DialogHeader>
          {error && <p role='alert'>{error}</p>}
          <button
            className='mc-button'
            disabled={saving}
            onClick={() => setDeleting(null)}
          >
            Cancel
          </button>
          <button
            className='mc-button mc-button-primary'
            disabled={saving}
            onClick={() => void confirmDelete()}
          >
            {saving ? 'Deleting…' : 'Delete'}
          </button>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!viewing}
        onOpenChange={(open) => {
          if (!open) setViewing(null)
        }}
      >
        <DialogContent className='mc-dialog'>
          <DialogHeader>
            <DialogTitle>Tag details</DialogTitle>
            <DialogDescription>Details of the selected tag.</DialogDescription>
          </DialogHeader>
          {detail.isPending ? (
            <p role='status'>Loading tag…</p>
          ) : detail.isError ? (
            <p role='alert'>
              {contactReadError(detail.error)}{' '}
              <button onClick={() => void detail.refetch()}>Retry</button>
            </p>
          ) : (
            <dl>
              {['name', 'description', 'color', 'created_at', 'createdAt']
                .filter((key) => typeof detail.data?.[key] === 'string')
                .map((key) => (
                  <div key={key}>
                    <dt>
                      {key === 'created_at' || key === 'createdAt'
                        ? 'Created date'
                        : key}
                    </dt>
                    <dd>{String(detail.data?.[key])}</dd>
                  </div>
                ))}
            </dl>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={editor !== null}
        onOpenChange={(value) => {
          if (!value && !saving) setEditor(null)
        }}
      >
        <DialogContent
          className={cn(
            'mc-dialog',
            creatingSingleTag && 'mc-create-tag-dialog'
          )}
        >
          <DialogHeader>
            <DialogTitle>
              {editor?.id
                ? 'Rename tag'
                : editor?.bulk
                  ? 'Bulk create tags'
                  : 'What should we name this tag?'}
            </DialogTitle>
            <DialogDescription
              className={creatingSingleTag ? 'sr-only' : undefined}
            >
              {editor?.bulk
                ? 'Create multiple tags by separating names with commas or new lines.'
                : 'Create a label to organize this audience.'}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={save}
            className={creatingSingleTag ? 'mc-create-tag-form' : 'mc-tag-form'}
          >
            <div
              className={
                creatingSingleTag
                  ? 'mc-create-tag-body'
                  : 'mc-tag-editor-fields'
              }
            >
              <label htmlFor='mc-tag-name'>Tag name</label>
              {editor?.bulk ? (
                <textarea
                  id='mc-tag-name'
                  autoFocus
                  rows={4}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  aria-invalid={!!error}
                />
              ) : (
                <input
                  id='mc-tag-name'
                  autoFocus
                  type='text'
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    if (error) setError('')
                  }}
                  aria-invalid={!!error}
                  aria-describedby={
                    creatingSingleTag ? 'mc-tag-name-examples' : undefined
                  }
                />
              )}
              {creatingSingleTag && (
                <p id='mc-tag-name-examples'>
                  Examples: Conference Lead, Influencer, or Donor
                </p>
              )}
              {error && <p role='alert'>{error}</p>}
            </div>
            <div
              className={creatingSingleTag ? 'mc-create-tag-footer' : undefined}
            >
              <button
                type='button'
                className='mc-button'
                disabled={saving}
                onClick={() => setEditor(null)}
              >
                Cancel
              </button>
              <button
                className='mc-button mc-button-primary'
                type='submit'
                disabled={saving || !audienceId}
              >
                {saving ? 'Saving…' : editor?.id ? 'Save' : 'Create'}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  )
}
