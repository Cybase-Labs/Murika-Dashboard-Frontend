import { useRef, useState } from 'react'
import { ChevronRight, Image, Layers, Plus, Search, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Textarea } from '@/components/ui/textarea'
import { uploadFile } from '@/api/files'
import { EFileType } from '@/api/types/files'
import type { ProfessionalCategory } from '../api'
import {
  draftForProfessionalCategory,
  type CategoryDraft,
} from './challenge-category-drafts'
import { ChallengeCoverField } from './challenge-cover-field'

export function ChallengeCategoriesEditor({
  categories,
  drafts,
  onChange,
}: {
  categories: ProfessionalCategory[]
  drafts: CategoryDraft[]
  onChange: (
    drafts:
      | CategoryDraft[]
      | ((current: CategoryDraft[]) => CategoryDraft[])
  ) => void
}) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const nextCategory = useRef<string | null>(null)
  const removed = useRef(new Map<string, CategoryDraft>())
  const available = categories.filter(
    (category) =>
      category.category_status === 'ACTIVE' &&
      category.is_active !== false &&
      !drafts.some((draft) => draft.professionalCategoryId === category.id)
  )

  const revealCategory = (key: string) => {
    requestAnimationFrame(() => {
      const details = document.getElementById(`category-${key}`)
      if (!(details instanceof HTMLDetailsElement)) return
      details.open = true
      const field = details.querySelector<HTMLElement>('[data-category-start]')
      field?.focus()
    })
  }

  const addExisting = (category: ProfessionalCategory) => {
    const draft =
      removed.current.get(category.id) ?? draftForProfessionalCategory(category)
    nextCategory.current = draft.key
    onChange([...drafts, draft])
    setPickerOpen(false)
  }

  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <p className='text-sm font-medium text-muted-foreground'>
          {drafts.length} {drafts.length === 1 ? 'category' : 'categories'}
        </p>
        <div className='flex flex-wrap gap-2'>
          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverTrigger asChild>
              <Button type='button' variant='outline'>
                <Search aria-hidden='true' />
                Link existing
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align='end'
              className='w-72 max-w-[calc(100vw-2rem)] p-0'
              onCloseAutoFocus={(event) => {
                if (!nextCategory.current) return
                event.preventDefault()
                revealCategory(nextCategory.current)
                nextCategory.current = null
              }}
            >
              <Command>
                <CommandInput
                  aria-label='Search professional categories'
                  placeholder='Search categories…'
                />
                <CommandList>
                  <CommandEmpty>
                    {available.length
                      ? 'No matching categories.'
                      : 'No categories available to link.'}
                  </CommandEmpty>
                  {available.map((category) => (
                    <CommandItem
                      key={category.id}
                      value={category.id}
                      keywords={[category.category_name]}
                      onSelect={() => addExisting(category)}
                    >
                      {category.category_name}
                    </CommandItem>
                  ))}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          <Button
            type='button'
            variant='outline'
            onClick={() => {
              const key = crypto.randomUUID()
              onChange([...drafts, { key, name: '', briefs: [] }])
              revealCategory(key)
            }}
          >
            <Plus aria-hidden='true' />
            New category
          </Button>
        </div>
      </div>

      {!drafts.length && (
        <div className='rounded-xl border border-dashed bg-card px-4 py-8 text-center'>
          <Layers
            aria-hidden='true'
            className='mx-auto mb-3 size-6 text-muted-foreground'
          />
          <p className='text-sm font-medium'>No categories linked yet</p>
          <p className='mt-1 text-sm text-muted-foreground'>
            Link an existing category or create one to add its creative briefs.
          </p>
        </div>
      )}

      <ul className='space-y-2'>
        {drafts.map((draft) => (
          <li key={draft.key}>
            <CategoryEditor
              draft={draft}
              professionalCategory={categories.find(
                ({ id }) => id === draft.professionalCategoryId
              )}
              onUpdate={(updater) =>
                onChange((current) =>
                  current.map((item) =>
                    item.key === draft.key ? updater(item) : item
                  )
                )
              }
              onRemove={() => {
                if (draft.professionalCategoryId) {
                  removed.current.set(draft.professionalCategoryId, draft)
                }
                onChange(drafts.filter(({ key }) => key !== draft.key))
              }}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}

function CategoryEditor({
  draft,
  professionalCategory,
  onUpdate,
  onRemove,
}: {
  draft: CategoryDraft
  professionalCategory?: ProfessionalCategory
  onUpdate: (updater: (draft: CategoryDraft) => CategoryDraft) => void
  onRemove: () => void
}) {
  const id = `category-${draft.key}`
  const name =
    professionalCategory?.category_name ||
    draft.name ||
    (draft.professionalCategoryId ? 'Professional category' : 'New category')
  const image =
    professionalCategory?.category_attachment_url ||
    professionalCategory?.icon_file_url ||
    draft.coverUrl

  const updateDraft = (patch: Partial<CategoryDraft>) =>
    onUpdate((current) => ({ ...current, ...patch }))

  const selectImage = (file: File) => {
    updateDraft({
      image: file,
      imageFileId: null,
      imageUrl: null,
      imageState: 'uploading',
      imageError: null,
    })
    uploadFile(
      file,
      EFileType.EMAIL_IMAGE,
      `Challenge category cover for ${name || 'category'}`
    )
      .then((uploaded) => {
        onUpdate((current) =>
          current.image === file
            ? {
                ...current,
                imageFileId: uploaded.id,
                imageUrl: uploaded.url,
                imageState: 'idle',
              }
            : current
        )
      })
      .catch((error: unknown) => {
        onUpdate((current) =>
          current.image === file
            ? {
                ...current,
                imageState: 'error',
                imageError:
                  error instanceof Error ? error.message : 'Upload failed',
              }
            : current
        )
      })
  }

  const updateBrief = (
    key: string,
    field: 'title' | 'description',
    value: string
  ) => {
    onUpdate((current) => ({
      ...current,
      briefs: current.briefs.map((item) =>
        item.key === key ? { ...item, [field]: value } : item
      ),
    }))
  }

  return (
    <details
      id={id}
      className='group/category min-w-0 overflow-hidden rounded-xl border bg-card open:border-rose-200 dark:open:border-rose-900'
    >
      <summary className='flex cursor-pointer list-none items-center gap-3 p-3 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:p-4 [&::-webkit-details-marker]:hidden'>
        <div className='grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted'>
          {image ? (
            <img src={image} alt='' className='size-full object-cover' />
          ) : (
            <Image
              aria-hidden='true'
              className='size-4 text-muted-foreground'
            />
          )}
        </div>
        <div className='min-w-0 flex-1'>
          <p className='font-medium wrap-anywhere'>{name}</p>
          <p className='text-sm text-muted-foreground'>
            {draft.briefs.length}{' '}
            {draft.briefs.length === 1 ? 'brief' : 'briefs'}
          </p>
        </div>
        <ChevronRight
          aria-hidden='true'
          className='size-4 shrink-0 text-muted-foreground transition-transform group-open/category:rotate-90'
        />
      </summary>
      <div className='space-y-5 border-t p-4'>
        {!draft.professionalCategoryId && (
          <div className='space-y-2'>
            <Label htmlFor={`${id}-name`}>Category name</Label>
            <Input
              id={`${id}-name`}
              data-category-start=''
              value={draft.name}
              maxLength={100}
              required
              placeholder='e.g. Graphic Designers'
              onChange={(event) => updateDraft({ name: event.target.value })}
            />
            <p className='text-xs text-muted-foreground'>
              New categories are added to the shared Murika catalog when you
              save.
            </p>
          </div>
        )}

        <ChallengeCoverField
          label='Category cover'
          image={image}
          file={draft.image}
          hint={
            draft.professionalCategoryId
              ? 'Replacing this image updates the shared category wherever it appears.'
              : 'JPEG, PNG or WebP'
          }
          accept='image/jpeg,image/png,image/webp'
          status={draft.imageState}
          error={draft.imageError}
          onSelect={selectImage}
          onClear={() =>
            updateDraft({
              image: undefined,
              imageFileId: null,
              imageUrl: null,
              imageState: 'idle',
              imageError: null,
            })
          }
          onRetry={
            draft.image ? () => selectImage(draft.image as File) : undefined
          }
        />

        <div className='space-y-3'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <h3 className='text-sm font-semibold'>Creative briefs</h3>
            <Button
              data-category-start={
                draft.professionalCategoryId ? '' : undefined
              }
              type='button'
              size='sm'
              variant='outline'
              onClick={() => {
                const key = crypto.randomUUID()
                onUpdate((current) => ({
                  ...current,
                  briefs: [
                    ...current.briefs,
                    { key, title: '', description: '' },
                  ],
                }))
                requestAnimationFrame(() => {
                  const field = document.getElementById(`${key}-title`)
                  const details = field?.closest('details')
                  if (details) details.open = true
                  field?.focus()
                })
              }}
            >
              <Plus aria-hidden='true' />
              Add brief
            </Button>
          </div>
          {!draft.briefs.length && (
            <p className='rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground'>
              Add a prompt that tells creatives what to make.
            </p>
          )}
          {draft.briefs.map((brief, index) => (
            <details
              key={brief.key}
              className='group/brief overflow-hidden rounded-lg border bg-muted/30'
            >
              <summary className='flex cursor-pointer list-none items-center justify-between gap-2 p-3 text-sm font-medium outline-none hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-details-marker]:hidden'>
                <span className='wrap-anywhere'>
                  {brief.title || `Untitled brief ${index + 1}`}
                </span>
                <ChevronRight
                  aria-hidden='true'
                  className='size-4 shrink-0 text-muted-foreground transition-transform group-open/brief:rotate-90'
                />
              </summary>
              <div className='space-y-3 border-t bg-card p-3'>
                <div className='space-y-2'>
                  <Label htmlFor={`${brief.key}-title`}>Brief title</Label>
                  <Input
                    id={`${brief.key}-title`}
                    value={brief.title}
                    required
                    onChange={(event) =>
                      updateBrief(brief.key, 'title', event.target.value)
                    }
                  />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor={`${brief.key}-description`}>
                    Brief description
                  </Label>
                  <Textarea
                    id={`${brief.key}-description`}
                    value={brief.description}
                    required
                    rows={3}
                    onChange={(event) =>
                      updateBrief(brief.key, 'description', event.target.value)
                    }
                  />
                </div>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  className='text-destructive'
                  aria-label={`Remove brief ${index + 1}`}
                  onClick={() =>
                    onUpdate((current) => ({
                      ...current,
                      briefs: current.briefs.filter(
                        ({ key }) => key !== brief.key
                      ),
                    }))
                  }
                >
                  <Trash2 aria-hidden='true' />
                  Remove brief
                </Button>
              </div>
            </details>
          ))}
        </div>
        <div className='flex flex-wrap items-center justify-between gap-2 border-t pt-3'>
          {draft.professionalCategoryId && (
            <p className='text-xs text-muted-foreground'>
              Unlinking removes this challenge’s briefs when you save.
            </p>
          )}
          <Button
            type='button'
            variant='ghost'
            size='sm'
            className='ms-auto text-destructive'
            aria-label={`${draft.professionalCategoryId ? 'Unlink' : 'Remove'} category ${name}`}
            onClick={onRemove}
          >
            <Trash2 aria-hidden='true' />
            {draft.professionalCategoryId
              ? 'Unlink category'
              : 'Remove category'}
          </Button>
        </div>
      </div>
    </details>
  )
}
