import { useState, type FormEvent } from 'react'
import { ChevronDown, Search } from 'lucide-react'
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

type Tag = { id: string; name: string; date: string }
const initialTags: Tag[] = [
  { id: '1', name: 'testing tag', date: '2026-10-22' },
  { id: '2', name: 'Testing mail', date: '2026-10-22' },
  { id: '3', name: 'SIYB & DYB', date: '2026-05-21' },
  { id: '4', name: 'Q2 63 signal', date: '2026-07-20' },
]
function readTags(): Tag[] {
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
    /* Use sample tags when browser storage is unavailable. */
  }
  return initialTags
}

export function AudienceTags() {
  const [tags, setTags] = useState(readTags)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('desc')
  const [selected, setSelected] = useState<string[]>([])
  const [editor, setEditor] = useState<{ id?: string; bulk?: boolean } | null>(
    null
  )
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const visible = tags
    .filter((tag) => tag.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) =>
      sort === 'newest'
        ? b.date.localeCompare(a.date)
        : a.name.localeCompare(b.name) * (sort === 'asc' ? 1 : -1)
    )
  const allSelected =
    visible.length > 0 && visible.every((tag) => selected.includes(tag.id))
  function update(next: Tag[]) {
    setTags(next)
    try {
      localStorage.setItem('murika-mailchimp-tags', JSON.stringify(next))
    } catch {
      /* Keep session changes if storage is unavailable. */
    }
  }
  function open(tag?: Tag, bulk = false) {
    setEditor({ id: tag?.id, bulk })
    setName(tag?.name ?? '')
    setError('')
  }
  function save(event: FormEvent) {
    event.preventDefault()
    const names = (editor?.bulk ? name.split(/[\n,]/) : [name])
      .map((value) => value.trim())
      .filter(Boolean)
    if (!names.length) return setError('Enter a tag name.')
    const normalized = names.map((value) => value.toLowerCase())
    if (
      new Set(normalized).size !== normalized.length ||
      tags.some(
        (tag) =>
          tag.id !== editor?.id && normalized.includes(tag.name.toLowerCase())
      )
    )
      return setError('A tag with this name already exists.')
    const now = new Date()
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    update(
      editor?.id
        ? tags.map((tag) =>
            tag.id === editor.id ? { ...tag, name: names[0] } : tag
          )
        : [
            ...tags,
            ...names.map((value) => ({
              id: crypto.randomUUID(),
              name: value,
              date,
            })),
          ]
    )
    setQuery('')
    setEditor(null)
  }
  function remove(ids: string[]) {
    update(tags.filter((tag) => !ids.includes(tag.id)))
    setSelected(selected.filter((id) => !ids.includes(id)))
  }
  return (
    <section className='mc-tags-page' aria-label='Audience tags'>
      <div className='mc-pagebar'>
        <h1>Tags</h1>
        <div className='mc-page-actions'>
          <button className='mc-button' onClick={() => open(undefined, true)}>
            Bulk tag
          </button>
          <button
            className='mc-button mc-button-primary'
            onClick={() => open()}
          >
            Create new tag
          </button>
        </div>
      </div>
      <main id='mc-main' className='mc-tags-content'>
        <label className='mc-tags-search'>
          <Search size={19} />
          <input
            aria-label='Search tags'
            placeholder='Search tags'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div className='mc-tags-list'>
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
                  <span>{selected.length} selected</span>
                  <button
                    className='mc-button'
                    onClick={() => remove(selected)}
                  >
                    Delete selected
                  </button>
                </>
              )}
            </div>
            <label>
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
            <div className='mc-tag-row' key={tag.id}>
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
                  {new Date(`${tag.date}T12:00:00`).toLocaleDateString(
                    'en-US',
                    { dateStyle: 'long' }
                  )}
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
                  <DropdownMenuItem onSelect={() => open(tag)}>
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => remove([tag.id])}>
                    Delete
                  </DropdownMenuItem>
                  {[
                    'Export as CSV',
                    'Send regular email',
                    'Send multivariate testing email',
                    'Send plain-text email',
                    'Send RSS email',
                  ].map((title) => (
                    <DropdownMenuItem
                      key={title}
                      onSelect={() => setNotice(title)}
                    >
                      {title}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ))}
          {!visible.length && (
            <p className='mc-tags-empty'>
              {query
                ? 'No tags match your search.'
                : 'No tags yet. Create a new tag to get started.'}
            </p>
          )}
        </div>
      </main>
      <Dialog
        open={editor !== null}
        onOpenChange={(value) => {
          if (!value) setEditor(null)
        }}
      >
        <DialogContent className='mc-dialog'>
          <DialogHeader>
            <DialogTitle>
              {editor?.id
                ? 'Rename tag'
                : editor?.bulk
                  ? 'Bulk tag'
                  : 'Create new tag'}
            </DialogTitle>
            <DialogDescription>
              {editor?.bulk
                ? 'Enter tag names separated by commas or new lines.'
                : 'Create a label to organize your audience.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className='mc-tag-form'>
            <label htmlFor='mc-tag-name'>Tag name</label>
            <textarea
              id='mc-tag-name'
              autoFocus
              rows={editor?.bulk ? 4 : 1}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            {error && <p role='alert'>{error}</p>}
            <div>
              <button
                type='button'
                className='mc-button'
                onClick={() => setEditor(null)}
              >
                Cancel
              </button>
              <button className='mc-button mc-button-primary' type='submit'>
                {editor?.id ? 'Save' : 'Create'}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={notice !== null}
        onOpenChange={(value) => {
          if (!value) setNotice(null)
        }}
      >
        <DialogContent className='mc-dialog'>
          <DialogHeader>
            <DialogTitle>{notice}</DialogTitle>
            <DialogDescription>
              Connect Mailchimp contact data to use this action. Tags are
              currently saved in this browser.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </section>
  )
}
