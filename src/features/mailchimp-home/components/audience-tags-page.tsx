import { useMemo, useState } from 'react'
import {
  ArrowDownAZ,
  ArrowUpAZ,
  ChevronDown,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  UsersRound,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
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
import type { AudienceTag } from '../types'

type AudienceTagsPageProps = {
  tags: AudienceTag[]
  onChange: (tags: AudienceTag[]) => void
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value))
}

export function AudienceTagsPage({ tags, onChange }: AudienceTagsPageProps) {
  const [search, setSearch] = useState('')
  const [sortAscending, setSortAscending] = useState(true)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [editor, setEditor] = useState<AudienceTag | 'new' | null>(null)
  const [name, setName] = useState('')
  const [pendingDelete, setPendingDelete] = useState<AudienceTag[] | null>(null)

  const visibleTags = useMemo(() => {
    const query = search.trim().toLowerCase()
    return tags
      .filter((tag) => tag.name.toLowerCase().includes(query))
      .sort((left, right) => {
        const result = left.name.localeCompare(right.name)
        return sortAscending ? result : -result
      })
  }, [search, sortAscending, tags])

  const allVisibleSelected =
    visibleTags.length > 0 && visibleTags.every((tag) => selected.has(tag.id))
  const someVisibleSelected = visibleTags.some((tag) => selected.has(tag.id))

  function openEditor(tag?: AudienceTag) {
    setEditor(tag ?? 'new')
    setName(tag?.name ?? '')
  }

  function saveTag() {
    const nextName = name.trim()
    if (!nextName) return

    if (editor === 'new') {
      onChange([
        {
          id: crypto.randomUUID(),
          name: nextName,
          contacts: 0,
          createdAt: new Date().toISOString(),
        },
        ...tags,
      ])
      toast.success('Audience tag created')
    } else if (editor) {
      onChange(
        tags.map((tag) =>
          tag.id === editor.id ? { ...tag, name: nextName } : tag
        )
      )
      toast.success('Audience tag updated')
    }

    setEditor(null)
    setName('')
  }

  function confirmDelete() {
    if (!pendingDelete) return
    const ids = new Set(pendingDelete.map((tag) => tag.id))
    onChange(tags.filter((tag) => !ids.has(tag.id)))
    setSelected((current) => {
      const next = new Set(current)
      ids.forEach((id) => next.delete(id))
      return next
    })
    toast.success(
      pendingDelete.length === 1
        ? 'Audience tag deleted'
        : `${pendingDelete.length} audience tags deleted`
    )
    setPendingDelete(null)
  }

  return (
    <div className='space-y-6'>
      <div className='flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
        <div>
          <div className='flex items-center gap-2'>
            <div className='flex size-9 items-center justify-center rounded-lg bg-secondary'>
              <UsersRound className='size-4 text-secondary-foreground' />
            </div>
            <div>
              <h2 className='text-2xl font-semibold tracking-tight'>
                Audience tags
              </h2>
              <p className='text-sm text-muted-foreground'>
                Organize contacts into reusable campaign groups.
              </p>
            </div>
          </div>
        </div>
        <div className='flex flex-wrap gap-2'>
          {selected.size > 0 && (
            <Button
              variant='outline'
              onClick={() =>
                setPendingDelete(tags.filter((tag) => selected.has(tag.id)))
              }
            >
              <Trash2 />
              Delete {selected.size}
            </Button>
          )}
          <Button onClick={() => openEditor()}>
            <Plus />
            Create new tag
          </Button>
        </div>
      </div>

      <div className='grid gap-4 sm:grid-cols-3'>
        <Card className='py-4'>
          <CardContent className='flex items-center gap-3 px-4'>
            <Tag className='size-5 text-muted-foreground' />
            <div>
              <p className='text-2xl font-semibold'>{tags.length}</p>
              <p className='text-xs text-muted-foreground'>Active tags</p>
            </div>
          </CardContent>
        </Card>
        <Card className='py-4 sm:col-span-2'>
          <CardContent className='flex items-center gap-3 px-4'>
            <UsersRound className='size-5 text-muted-foreground' />
            <div>
              <p className='text-2xl font-semibold'>
                {Math.max(0, ...tags.map((tag) => tag.contacts))}
              </p>
              <p className='text-xs text-muted-foreground'>
                Contacts in the largest tag
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className='overflow-hidden py-0'>
        <CardHeader className='gap-4 border-b px-4 py-4 sm:flex sm:flex-row sm:items-center sm:justify-between'>
          <InputGroup className='max-w-xl'>
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder='Search tags'
              aria-label='Search audience tags'
            />
          </InputGroup>
          <Button
            variant='ghost'
            className='justify-start sm:justify-center'
            onClick={() => setSortAscending((current) => !current)}
          >
            {sortAscending ? <ArrowDownAZ /> : <ArrowUpAZ />}
            Name {sortAscending ? '(A to Z)' : '(Z to A)'}
          </Button>
        </CardHeader>

        <CardContent className='px-0'>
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
                <TableHead>Contacts</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className='w-24 text-end'>Actions</TableHead>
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
                  <TableCell>{tag.contacts.toLocaleString()}</TableCell>
                  <TableCell className='text-muted-foreground'>
                    {formatDate(tag.createdAt)}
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
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className='text-destructive focus:text-destructive'
                          onSelect={() => setPendingDelete([tag])}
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

          {visibleTags.length === 0 && (
            <div className='flex flex-col items-center px-6 py-14 text-center'>
              <div className='mb-3 flex size-11 items-center justify-center rounded-full bg-muted'>
                <Tag className='size-5 text-muted-foreground' />
              </div>
              <h3 className='font-medium'>No tags found</h3>
              <p className='mt-1 max-w-sm text-sm text-muted-foreground'>
                {search
                  ? 'Try a different search term.'
                  : 'Create a tag to start organizing your audience.'}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={editor !== null}
        onOpenChange={(open) => {
          if (!open) setEditor(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editor === 'new' ? 'Create audience tag' : 'Rename audience tag'}
            </DialogTitle>
            <DialogDescription>
              Tags help you target the right contacts when you build a campaign.
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-2'>
            <label htmlFor='audience-tag-name' className='text-sm font-medium'>
              Tag name
            </label>
            <Input
              id='audience-tag-name'
              value={name}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') saveTag()
              }}
              placeholder='e.g. Event subscribers'
              autoFocus
              maxLength={80}
            />
          </div>
          <DialogFooter>
            <Button variant='outline' onClick={() => setEditor(null)}>
              Cancel
            </Button>
            <Button disabled={!name.trim()} onClick={saveTag}>
              {editor === 'new' ? 'Create tag' : 'Save changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete{' '}
              {pendingDelete?.length === 1 ? 'this tag' : 'selected tags'}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Contacts will stay in your audience, but these labels will be
              removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className='bg-destructive text-white hover:bg-destructive/90'
              onClick={confirmDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
