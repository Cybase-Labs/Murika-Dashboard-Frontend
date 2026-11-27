import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowDownAZ,
  ArrowUpAZ,
  ChevronDown,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  UsersRound,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  contactListApi,
  contactReadError,
  contactWriteError,
  type AudienceTag,
} from '@/api/contact-list'
import { getOrCreateMailchimpAudienceId } from '@/api/mailchimp'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  MARKETING_TAGS_QUERY_KEY,
  useAudienceSelection,
  useMarketingTags,
} from './use-contact-list'

type TagEditor = { bulk: boolean; tag?: AudienceTag }

function formatDate(value: string) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

export function AudienceTags() {
  const {
    audiences,
    options,
    audienceId: selectedAudienceId,
    selectAudience,
  } = useAudienceSelection()
  const audienceId = selectedAudienceId || options[0]?.id || ''
  const queryClient = useQueryClient()
  const writeLock = useRef(false)
  const [query, setQuery] = useState('')
  const [sortAscending, setSortAscending] = useState(true)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [editor, setEditor] = useState<TagEditor | null>(null)
  const [name, setName] = useState('')
  const [editorError, setEditorError] = useState('')
  const [deleting, setDeleting] = useState<string[] | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [viewing, setViewing] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    // Selection and search belong to the active audience.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelected(new Set())
    setQuery('')
  }, [audienceId])

  const tagsQuery = useMarketingTags()
  const tags = useMemo(() => tagsQuery.data ?? [], [tagsQuery.data])
  const detail = useQuery({
    queryKey: ['contact-list', audienceId, 'tag', viewing],
    queryFn: ({ signal }) => contactListApi.tag(viewing!, signal),
    enabled: !!viewing,
    retry: false,
  })
  const tagContacts = useQuery({
    queryKey: ['contact-list', 'tag', viewing, 'contacts'],
    queryFn: ({ signal }) => contactListApi.tagContacts(viewing!, signal),
    enabled: !!viewing,
    retry: false,
  })
  const viewingTag = tags.find((tag) => tag.id === viewing)

  const visibleTags = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return tags
      .filter((tag) => tag.name.toLowerCase().includes(normalizedQuery))
      .sort((left, right) => {
        const result = left.name.localeCompare(right.name)
        return sortAscending ? result : -result
      })
  }, [query, sortAscending, tags])
  const allVisibleSelected =
    visibleTags.length > 0 && visibleTags.every((tag) => selected.has(tag.id))
  const someVisibleSelected = visibleTags.some((tag) => selected.has(tag.id))

  async function refreshTags() {
    await queryClient.invalidateQueries({
      queryKey: MARKETING_TAGS_QUERY_KEY,
    })
  }

  function openEditor(tag?: AudienceTag, bulk = false) {
    setEditor({ bulk, tag })
    setName(tag?.name ?? '')
    setEditorError('')
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (writeLock.current) return

    const names = (editor?.bulk ? name.split(/[\n,]/) : [name])
      .map((value) => value.trim())
      .filter(Boolean)
    if (!names.length) {
      setEditorError(
        editor?.bulk ? 'Enter at least one tag.' : 'Enter a tag name.'
      )
      return
    }
    if (names.some((value) => value.length > 120)) {
      setEditorError('Tag names must be 120 characters or fewer.')
      return
    }
    const normalized = names.map((value) => value.toLowerCase())
    const duplicate =
      new Set(normalized).size !== normalized.length ||
      names.some((value) =>
        tags.some(
          (tag) =>
            tag.id !== editor?.tag?.id &&
            tag.name.toLowerCase() === value.toLowerCase()
        )
      )
    if (duplicate) {
      setEditorError('A tag with this name already exists.')
      return
    }

    writeLock.current = true
    setSaving(true)
    setEditorError('')
    try {
      if (editor?.tag) {
        await contactListApi.renameTag(editor.tag.id, names[0])
        await refreshTags()
        setEditor(null)
        toast.success('Tag renamed.')
        return
      }

      const targetAudienceId = await getOrCreateMailchimpAudienceId(
        audienceId,
        options
      )
      if (!audienceId) {
        selectAudience(targetAudienceId)
        await queryClient.invalidateQueries({
          queryKey: ['contact-list', 'audiences'],
        })
      }
      const results = await Promise.allSettled(
        names.map((tagName) =>
          contactListApi.createTag({
            audienceId: targetAudienceId,
            name: tagName,
          })
        )
      )
      const created = results.filter(
        (result) => result.status === 'fulfilled'
      ).length
      const failed = results.length - created
      if (created) await refreshTags()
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
        setEditorError(
          created
            ? `${created} created; ${failed} failed. ${contactWriteError(firstFailure?.reason)}`
            : contactWriteError(firstFailure?.reason)
        )
        return
      }

      setSelected(new Set())
      setQuery('')
      setEditor(null)
      toast.success(`${created} tag${created === 1 ? '' : 's'} created.`)
    } catch (cause) {
      setEditorError(contactWriteError(cause))
    } finally {
      writeLock.current = false
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleting || writeLock.current) return
    writeLock.current = true
    setSaving(true)
    setDeleteError('')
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
      setSelected(new Set(failed))
      if (failed.length) {
        setDeleting(failed)
        setDeleteError(
          `${deleting.length - failed.length} deleted; ${failed.length} failed. ${contactWriteError(cause)}`
        )
      } else {
        setDeleting(null)
        toast.success(
          deleting.length === 1 ? 'Tag deleted.' : 'Selected tags deleted.'
        )
      }
    } finally {
      writeLock.current = false
      setSaving(false)
    }
  }

  return (
    <section className='space-y-4' aria-label='Audience tags'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div className='flex items-start gap-3'>
          <div className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary'>
            <Tag className='size-4' />
          </div>
          <div>
            <h2 className='text-xl font-semibold tracking-tight'>
              Audience tags
            </h2>
            <p className='mt-1 text-sm text-muted-foreground'>
              Organize contacts and reuse those groups when targeting a
              campaign.
            </p>
          </div>
        </div>
        <div className='flex flex-wrap gap-2'>
          <Button
            variant='outline'
            size='sm'
            disabled={saving}
            onClick={() => openEditor(undefined, true)}
          >
            Bulk create
          </Button>
          <Button size='sm' disabled={saving} onClick={() => openEditor()}>
            <Plus />
            Create tag
          </Button>
        </div>
      </div>

      {audiences.isError && (
        <div
          role='alert'
          className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm'
        >
          <span>{contactReadError(audiences.error)}</span>
          <Button
            variant='outline'
            size='sm'
            onClick={() => void audiences.refetch()}
          >
            Try again
          </Button>
        </div>
      )}

      <Card className='overflow-hidden py-0'>
        <CardHeader className='gap-3 border-b px-4 py-3 sm:flex sm:flex-row sm:items-center sm:justify-between'>
          <InputGroup className='w-full sm:max-w-sm'>
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder='Search tags'
              aria-label='Search audience tags'
            />
          </InputGroup>
          <div className='flex flex-wrap items-center gap-2'>
            {selected.size > 0 && (
              <Button
                variant='outline'
                size='sm'
                disabled={saving}
                onClick={() => {
                  setDeleteError('')
                  setDeleting([...selected])
                }}
              >
                <Trash2 />
                Delete {selected.size}
              </Button>
            )}
            <Button
              variant='ghost'
              size='sm'
              onClick={() => setSortAscending((current) => !current)}
            >
              {sortAscending ? <ArrowDownAZ /> : <ArrowUpAZ />}
              {sortAscending ? 'A to Z' : 'Z to A'}
            </Button>
          </div>
        </CardHeader>

        <CardContent className='px-0'>
          {tagsQuery.isSuccess && visibleTags.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow className='bg-muted/40 hover:bg-muted/40'>
                  <TableHead className='w-12 ps-4'>
                    <Checkbox
                      aria-label='Select all visible tags'
                      checked={
                        allVisibleSelected
                          ? true
                          : someVisibleSelected
                            ? 'indeterminate'
                            : false
                      }
                      onCheckedChange={(checked) => {
                        setSelected((current) => {
                          const next = new Set(current)
                          visibleTags.forEach((tag) => {
                            if (checked) next.add(tag.id)
                            else next.delete(tag.id)
                          })
                          return next
                        })
                      }}
                    />
                  </TableHead>
                  <TableHead>Tag</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className='w-28 text-end'>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleTags.map((tag) => (
                  <TableRow
                    key={tag.id}
                    data-state={selected.has(tag.id) ? 'selected' : undefined}
                  >
                    <TableCell className='ps-4'>
                      <Checkbox
                        aria-label={`Select ${tag.name}`}
                        checked={selected.has(tag.id)}
                        onCheckedChange={(checked) => {
                          setSelected((current) => {
                            const next = new Set(current)
                            if (checked) next.add(tag.id)
                            else next.delete(tag.id)
                            return next
                          })
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Badge variant='secondary' className='font-normal'>
                        {tag.name}
                      </Badge>
                    </TableCell>
                    <TableCell className='text-muted-foreground'>
                      {formatDate(tag.date)}
                    </TableCell>
                    <TableCell className='text-end'>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant='outline' size='sm'>
                            Manage
                            <ChevronDown />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end'>
                          <DropdownMenuItem onSelect={() => openEditor(tag)}>
                            <Pencil />
                            Rename
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => setViewing(tag.id)}>
                            <Tag />
                            View details
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className='text-destructive focus:text-destructive'
                            onSelect={() => {
                              setDeleteError('')
                              setDeleting([tag.id])
                            }}
                          >
                            <Trash2 />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {tagsQuery.isPending && (
            <div className='flex items-center justify-center gap-2 px-6 py-16 text-sm text-muted-foreground'>
              <Loader2 className='size-4 animate-spin' />
              Loading tags…
            </div>
          )}
          {tagsQuery.isError && (
            <EmptyTagsState
              icon={<Tag className='size-5' />}
              title='Tags could not be loaded'
              description={contactReadError(tagsQuery.error)}
              action={
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => void tagsQuery.refetch()}
                >
                  Try again
                </Button>
              }
            />
          )}
          {tagsQuery.isSuccess && !visibleTags.length && (
            <EmptyTagsState
              icon={<Tag className='size-5' />}
              title={query ? 'No matching tags' : 'No tags yet'}
              description={
                query
                  ? 'Try a different search term.'
                  : 'Create a tag to start organizing your contacts. An audience will be selected or created automatically.'
              }
              action={
                !query ? (
                  <Button size='sm' onClick={() => openEditor()}>
                    <Plus />
                    Create tag
                  </Button>
                ) : undefined
              }
            />
          )}
        </CardContent>
      </Card>

      <Dialog
        open={editor !== null}
        onOpenChange={(open) => {
          if (!open && !saving) setEditor(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editor?.tag
                ? 'Rename audience tag'
                : editor?.bulk
                  ? 'Bulk create tags'
                  : 'Create audience tag'}
            </DialogTitle>
            <DialogDescription>
              {editor?.bulk
                ? 'Enter one tag per line, or separate names with commas.'
                : 'Tags help you target the right contacts when building a campaign.'}
            </DialogDescription>
          </DialogHeader>
          <form className='space-y-4' onSubmit={save}>
            <div className='space-y-2'>
              <label
                htmlFor='audience-tag-name'
                className='text-sm font-medium'
              >
                {editor?.bulk ? 'Tag names' : 'Tag name'}
              </label>
              {editor?.bulk ? (
                <textarea
                  id='audience-tag-name'
                  className='min-h-32 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50'
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    if (editorError) setEditorError('')
                  }}
                  placeholder={'Event attendees\nNewsletter readers\nDonors'}
                  autoFocus
                  aria-invalid={!!editorError}
                />
              ) : (
                <Input
                  id='audience-tag-name'
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    if (editorError) setEditorError('')
                  }}
                  placeholder='e.g. Event subscribers'
                  autoFocus
                  maxLength={120}
                  aria-invalid={!!editorError}
                />
              )}
              {editorError && (
                <p role='alert' className='text-sm text-destructive'>
                  {editorError}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                disabled={saving}
                onClick={() => setEditor(null)}
              >
                Cancel
              </Button>
              <Button type='submit' disabled={saving || !name.trim()}>
                {saving && <Loader2 className='animate-spin' />}
                {editor?.tag ? 'Save changes' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open && !saving) setDeleting(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Delete {deleting?.length === 1 ? 'this tag' : 'selected tags'}?
            </DialogTitle>
            <DialogDescription>
              Contacts will remain in the audience, but these labels will be
              removed from them.
            </DialogDescription>
          </DialogHeader>
          {deleteError && (
            <p role='alert' className='text-sm text-destructive'>
              {deleteError}
            </p>
          )}
          <DialogFooter>
            <Button
              variant='outline'
              disabled={saving}
              onClick={() => setDeleting(null)}
            >
              Cancel
            </Button>
            <Button
              variant='destructive'
              disabled={saving}
              onClick={() => void confirmDelete()}
            >
              {saving && <Loader2 className='animate-spin' />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={viewing !== null}
        onOpenChange={(open) => {
          if (!open) setViewing(null)
        }}
      >
        <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-4xl'>
          <DialogHeader>
            <DialogTitle>{viewingTag?.name || 'Tag details'}</DialogTitle>
            <DialogDescription>
              Contact details and every contact currently assigned to this tag.
            </DialogDescription>
          </DialogHeader>
          {detail.isPending ? (
            <div className='flex items-center gap-2 py-6 text-sm text-muted-foreground'>
              <Loader2 className='size-4 animate-spin' />
              Loading tag…
            </div>
          ) : detail.isError ? (
            <div className='space-y-3 py-4'>
              <p role='alert' className='text-sm text-destructive'>
                {contactReadError(detail.error)}
              </p>
              <Button
                variant='outline'
                size='sm'
                onClick={() => void detail.refetch()}
              >
                Try again
              </Button>
            </div>
          ) : (
            <dl className='grid gap-4 rounded-lg border bg-muted/20 p-4 text-sm sm:grid-cols-2'>
              {[
                ['Name', detail.data?.name],
                ['Description', detail.data?.description],
                ['Color', detail.data?.color],
                ['Created', detail.data?.created_at ?? detail.data?.createdAt],
              ]
                .filter(([, value]) => typeof value === 'string' && value)
                .map(([label, value]) => (
                  <div
                    key={String(label)}
                    className='grid gap-1 sm:grid-cols-[120px_1fr]'
                  >
                    <dt className='font-medium'>{String(label)}</dt>
                    <dd className='text-muted-foreground'>{String(value)}</dd>
                  </div>
                ))}
            </dl>
          )}

          <div className='mt-2 overflow-hidden rounded-lg border'>
            <div className='flex items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3'>
              <div className='flex items-center gap-2'>
                <UsersRound className='size-4' />
                <h3 className='font-medium'>Contacts in this tag</h3>
              </div>
              {!tagContacts.isPending && !tagContacts.isError && (
                <Badge variant='secondary'>
                  {(tagContacts.data ?? []).length.toLocaleString()}
                </Badge>
              )}
            </div>

            {tagContacts.isPending ? (
              <div className='flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground'>
                <Loader2 className='size-4 animate-spin' />
                Loading contacts…
              </div>
            ) : tagContacts.isError ? (
              <div className='space-y-3 px-4 py-8 text-center'>
                <p role='alert' className='text-sm text-destructive'>
                  {contactReadError(tagContacts.error)}
                </p>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => void tagContacts.refetch()}
                >
                  Try again
                </Button>
              </div>
            ) : tagContacts.data?.length ? (
              <div className='max-h-96 overflow-auto'>
                <Table>
                  <TableHeader>
                    <TableRow className='bg-muted/20 hover:bg-muted/20'>
                      <TableHead>Contact</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Added</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tagContacts.data.map((contact) => (
                      <TableRow key={contact.id || contact.email}>
                        <TableCell className='font-medium'>
                          {[contact.first, contact.last]
                            .filter(Boolean)
                            .join(' ') || 'Unnamed contact'}
                        </TableCell>
                        <TableCell>
                          <span className='inline-flex items-center gap-2'>
                            <Mail className='size-3.5 text-muted-foreground' />
                            {contact.email}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant='outline'>
                            {contact.status || 'Unknown'}
                          </Badge>
                        </TableCell>
                        <TableCell className='text-muted-foreground'>
                          {formatDate(contact.added)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className='px-4 py-10 text-center text-sm text-muted-foreground'>
                No contacts are assigned to this tag yet.
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  )
}

function EmptyTagsState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className='flex flex-col items-center px-6 py-12 text-center'>
      <div className='mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground'>
        {icon}
      </div>
      <h3 className='font-medium'>{title}</h3>
      <p className='mt-1 max-w-sm text-sm text-muted-foreground'>
        {description}
      </p>
      {action && <div className='mt-4'>{action}</div>}
    </div>
  )
}
