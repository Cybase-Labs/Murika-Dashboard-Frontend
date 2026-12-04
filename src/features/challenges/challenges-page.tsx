import { useId, useRef, useState, type ReactNode } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  FileText,
  FolderCog,
  Layers,
  ListOrdered,
  Lock,
  Megaphone,
  Plus,
  Search,
  Send,
  Star,
  StarOff,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { uploadFile } from '@/api/files'
import { EFileType } from '@/api/types/files'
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
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  challengesApi,
  getApiErrorMessage,
  type Challenge,
  type ProfessionalCategory,
} from './api'
import { ChallengeCategoriesEditor } from './components/challenge-categories-editor'
import {
  createCategorySaveState,
  getCategoryDrafts,
  saveChallengeCategories,
} from './components/challenge-category-drafts'
import { ChallengeCoverField } from './components/challenge-cover-field'
import { CHALLENGE_STATUS_OPTIONS } from './components/challenge-filter-options'
import { ChallengeFilters } from './components/challenge-filters'
import { ChallengeListCard } from './components/challenge-list-card'
import {
  ChallengesErrorState,
  ChallengesPageShell,
} from './components/challenges-page-shell'
import type { RowAction } from './components/row-actions-menu'

export function ChallengesPage() {
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [featuredFilter, setFeaturedFilter] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editor, setEditor] = useState<{
    challenge: Challenge
    section: EditorSection
    trigger: HTMLElement | null
  } | null>(null)

  const {
    data: challenges,
    isLoading,
    error: challengesError,
  } = useQuery({
    queryKey: ['challenges', statusFilter, featuredFilter],
    queryFn: () =>
      challengesApi.getAll({
        status: statusFilter === 'all' ? undefined : statusFilter,
        is_featured: featuredFilter || undefined,
      }),
  })
  const query = searchQuery.trim().toLowerCase()
  const hasActiveFilters = statusFilter !== 'all' || featuredFilter || !!query

  const clearFilters = () => {
    setSearchQuery('')
    setStatusFilter('all')
    setFeaturedFilter(false)
  }

  const { data: categories } = useQuery({
    queryKey: ['professional-categories'],
    queryFn: () => challengesApi.getCategories(),
  })

  const filteredChallenges = (challenges ?? []).filter((challenge) => {
    if (!query) return true
    const type = challenge.type.toLowerCase()
    return (
      challenge.title.toLowerCase().includes(query) ||
      challenge.slug.toLowerCase().includes(query) ||
      type.includes(query) ||
      type.replace(/_/g, ' ').includes(query)
    )
  })

  const publishMutation = useMutation({
    mutationFn: challengesApi.publish,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] })
      toast.success('Challenge published successfully')
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to publish challenge'))
    },
  })

  const closeMutation = useMutation({
    mutationFn: challengesApi.close,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] })
      toast.success('Challenge closed successfully')
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to close challenge'))
    },
  })

  const archiveMutation = useMutation({
    mutationFn: challengesApi.archive,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] })
      toast.success('Challenge archived successfully')
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to archive challenge'))
    },
  })

  const featureMutation = useMutation({
    mutationFn: ({ id, isFeatured }: { id: string; isFeatured: boolean }) =>
      challengesApi.feature(id, isFeatured),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] })
      toast.success('Challenge featured status updated')
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to update featured status'))
    },
  })

  const getChallengeCategoryName = (
    challengeCategory: Challenge['categories'][number]
  ) => {
    return (
      challengeCategory.professional_category?.category_name ||
      categories?.find(
        (category) => category.id === challengeCategory.professional_category_id
      )?.category_name ||
      'Unknown category'
    )
  }

  const openEditor = (challenge: Challenge, section: EditorSection) => {
    const trigger = document.activeElement
    setEditor({
      challenge,
      section,
      trigger: trigger instanceof HTMLElement ? trigger : null,
    })
  }

  const getRowActions = (challenge: Challenge): RowAction[] => {
    const actions: RowAction[] = []

    if (challenge.status === 'DRAFT') {
      actions.push({
        label: 'Publish',
        icon: Send,
        onSelect: () => publishMutation.mutate(challenge.id),
      })
    }
    if (challenge.status === 'PUBLISHED') {
      actions.push({
        label: 'Close',
        icon: Lock,
        onSelect: () => closeMutation.mutate(challenge.id),
      })
    }
    if (challenge.status !== 'DRAFT') {
      actions.push({
        label: challenge.is_featured ? 'Unfeature' : 'Feature',
        icon: challenge.is_featured ? StarOff : Star,
        onSelect: () =>
          featureMutation.mutate({
            id: challenge.id,
            isFeatured: !challenge.is_featured,
          }),
      })
    }

    actions.push({
      label: 'Manage Categories',
      icon: FolderCog,
      onSelect: () => {
        openEditor(challenge, 'categories')
      },
    })

    if (challenge.status !== 'PUBLISHED') {
      actions.push({
        label: 'Archive',
        icon: Archive,
        variant: 'destructive',
        onSelect: () => archiveMutation.mutate(challenge.id),
      })
    }

    return actions
  }

  return (
    <ChallengesPageShell
      title='Challenges'
      action={
        <Sheet open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <SheetTrigger asChild>
            <Button className='h-11 w-full rounded-xl px-5 font-medium shadow-sm sm:w-auto'>
              <Plus aria-hidden='true' />
              Create Challenge
            </Button>
          </SheetTrigger>
          {isCreateOpen && (
            <ChallengeEditor
              onClose={() => setIsCreateOpen(false)}
              categories={categories ?? []}
            />
          )}
        </Sheet>
      }
    >
      {challengesError ? (
        <ChallengesErrorState error={challengesError} />
      ) : (
        <section aria-label='Challenge list' className='@container min-w-0'>
          <div className='rounded-xl border bg-card p-3 sm:p-4'>
            <ChallengeFilters
              status={statusFilter}
              onStatusChange={setStatusFilter}
              statusOptions={CHALLENGE_STATUS_OPTIONS}
              featured={featuredFilter}
              onFeaturedChange={setFeaturedFilter}
              search={
                <div className='relative'>
                  <Search
                    aria-hidden='true'
                    className='inset-s-3 pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground'
                  />
                  <Input
                    type='search'
                    aria-label='Search challenges by title, slug, or type'
                    placeholder='Search challenges…'
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    className='h-10 w-full rounded-xl ps-9'
                  />
                </div>
              }
              extraFilters={
                hasActiveFilters && (
                  <Button variant='ghost' onClick={clearFilters}>
                    Clear filters
                  </Button>
                )
              }
            />
          </div>

          <p
            role='status'
            className='mt-5 mb-3 text-sm font-medium text-muted-foreground'
          >
            {isLoading
              ? 'Loading challenges…'
              : `${filteredChallenges.length} ${filteredChallenges.length === 1 ? 'challenge' : 'challenges'}`}
          </p>

          {isLoading ? (
            <div
              aria-hidden='true'
              className='grid gap-4 @3xl:grid-cols-2 @5xl:grid-cols-3'
            >
              <Skeleton className='h-80 rounded-2xl motion-reduce:animate-none' />
              <Skeleton className='hidden h-80 rounded-2xl motion-reduce:animate-none @3xl:block' />
              <Skeleton className='hidden h-80 rounded-2xl motion-reduce:animate-none @5xl:block' />
            </div>
          ) : filteredChallenges.length ? (
            <ul className='grid gap-4 @3xl:grid-cols-2 @5xl:grid-cols-3'>
              {filteredChallenges.map((challenge) => (
                <li key={challenge.id} className='min-w-0'>
                  <ChallengeListCard
                    challenge={challenge}
                    getCategoryName={getChallengeCategoryName}
                    onEdit={() => openEditor(challenge, 'details')}
                    actions={getRowActions(challenge)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className='flex flex-col items-center rounded-2xl border border-dashed bg-card px-4 py-12 text-center'>
              <div className='mb-3 grid size-10 place-items-center rounded-full bg-muted'>
                {hasActiveFilters ? (
                  <Search
                    aria-hidden='true'
                    className='size-5 text-muted-foreground'
                  />
                ) : (
                  <Megaphone
                    aria-hidden='true'
                    className='size-5 text-muted-foreground'
                  />
                )}
              </div>
              <h2 className='font-semibold'>
                {hasActiveFilters
                  ? 'No matching challenges'
                  : 'No challenges yet'}
              </h2>
              <p className='mt-1 text-sm text-muted-foreground'>
                {hasActiveFilters
                  ? 'Try a different search or clear your filters.'
                  : 'Create a challenge to get started.'}
              </p>
              {!hasActiveFilters && (
                <Button className='mt-4' onClick={() => setIsCreateOpen(true)}>
                  <Plus aria-hidden='true' />
                  Create Challenge
                </Button>
              )}
            </div>
          )}
        </section>
      )}

      <Sheet open={!!editor} onOpenChange={(open) => !open && setEditor(null)}>
        {editor && (
          <ChallengeEditor
            key={editor.challenge.id}
            initialData={editor.challenge}
            initialSection={editor.section}
            categories={categories ?? []}
            onClose={() => setEditor(null)}
            returnFocus={() => {
              if (editor.trigger?.isConnected) {
                editor.trigger.focus()
              } else {
                document
                  .getElementById(`edit-challenge-${editor.challenge.id}`)
                  ?.focus()
              }
            }}
          />
        )}
      </Sheet>
    </ChallengesPageShell>
  )
}

const toDateTimeLocalValue = (value?: string | null) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

// Fields the backend treats as critical on published challenges. Sending them
// unchanged is fine, but the form normalizes values (e.g. dates to
// datetime-local format), so they can look modified when they are not.
const PUBLISHED_RESTRICTED_FIELDS = [
  'type',
  'prize_amount',
  'prize_currency',
  'application_deadline',
  'submission_deadline',
] as const

const isSameFieldValue = (
  field: (typeof PUBLISHED_RESTRICTED_FIELDS)[number],
  next: unknown,
  current: unknown
) => {
  if (field === 'application_deadline' || field === 'submission_deadline') {
    return (next as string) === toDateTimeLocalValue(current as string | null)
  }
  if (field === 'prize_amount') {
    return (
      (next == null ? null : Number(next)) ===
      (current == null ? null : Number(current))
    )
  }
  if (field === 'prize_currency') {
    return (next ?? 'RWF') === (current ?? 'RWF')
  }
  return next === current
}

const stripUnchangedRestrictedFields = (
  payload: Partial<Challenge>,
  challenge: Challenge
) => {
  for (const field of PUBLISHED_RESTRICTED_FIELDS) {
    if (
      payload[field] !== undefined &&
      isSameFieldValue(field, payload[field], challenge[field])
    ) {
      delete payload[field]
    }
  }
}

const EDITOR_SECTIONS = [
  { id: 'details', label: 'Overview', icon: FileText },
  { id: 'why-join', label: 'Why join', icon: Star },
  { id: 'categories', label: 'Categories', icon: Layers },
  { id: 'how-it-works', label: 'How it works', icon: ListOrdered },
  { id: 'participation', label: 'Dates & rules', icon: CalendarDays },
] as const

type EditorSection = (typeof EDITOR_SECTIONS)[number]['id']

function ChallengeEditor({
  categories,
  initialData,
  initialSection = 'details',
  onClose,
  returnFocus,
}: {
  categories: ProfessionalCategory[]
  initialData?: Challenge
  initialSection?: EditorSection
  onClose: () => void
  returnFocus?: () => void
}) {
  const queryClient = useQueryClient()
  const heading = useRef<HTMLHeadingElement>(null)
  const scrollArea = useRef<HTMLDivElement>(null)
  const [activeSection, setActiveSection] = useState(initialSection)
  const [showDiscard, setShowDiscard] = useState(false)
  const [initialCategoryDrafts] = useState(() => getCategoryDrafts(initialData))
  const [categoryDrafts, setCategoryDrafts] = useState(initialCategoryDrafts)
  const [categorySaveState] = useState(() =>
    createCategorySaveState(initialData)
  )
  const savedChallenge = useRef(initialData)
  const isEdit = !!initialData
  const [initialFormData] = useState<Partial<Challenge>>(() =>
    initialData
      ? {
          title: initialData.title ?? '',
          slug: initialData.slug ?? '',
          type: initialData.type ?? 'CREATIVE_COMPETITION',
          tagline: initialData.tagline ?? '',
          short_description: initialData.short_description ?? '',
          description: initialData.description ?? '',
          cover_image_url: initialData.cover_image_url ?? null,
          prize_amount: initialData.prize_amount ?? null,
          prize_currency: initialData.prize_currency ?? 'RWF',
          objectives: initialData.objectives ?? '',
          why_participate: initialData.why_participate ?? [],
          how_it_works: initialData.how_it_works ?? [],
          eligibility_requirements: initialData.eligibility_requirements ?? '',
          application_instructions: initialData.application_instructions ?? '',
          submission_instructions: initialData.submission_instructions ?? '',
          application_opening_date: toDateTimeLocalValue(
            initialData.application_opening_date
          ),
          application_deadline: toDateTimeLocalValue(
            initialData.application_deadline
          ),
          submission_deadline: toDateTimeLocalValue(
            initialData.submission_deadline
          ),
        }
      : {
          title: '',
          slug: '',
          type: 'CREATIVE_COMPETITION',
          tagline: '',
          short_description: '',
          description: '',
          cover_image_url: null,
          prize_amount: null,
          prize_currency: 'RWF',
          objectives: '',
          why_participate: [],
          how_it_works: [],
          eligibility_requirements: '',
          application_instructions: '',
          submission_instructions: '',
          application_opening_date: '',
          application_deadline: '',
          submission_deadline: '',
        }
  )
  const [formData, setFormData] = useState(initialFormData)
  const [coverFile, setCoverFile] = useState<File>()
  const uploadedCover = useRef<{ file: File; url: string } | null>(null)
  const hasChanges =
    !!coverFile ||
    JSON.stringify(initialFormData) !== JSON.stringify(formData) ||
    JSON.stringify(initialCategoryDrafts) !== JSON.stringify(categoryDrafts)
  const isPublishedEdit = initialData?.status === 'PUBLISHED'
  const saveMutation = useMutation({
    mutationFn: async (payload: Partial<Challenge>) => {
      const previous = savedChallenge.current
      if (coverFile) {
        if (uploadedCover.current?.file !== coverFile) {
          const image = await uploadFile(
            coverFile,
            EFileType.EMAIL_IMAGE,
            `Challenge cover image for ${payload.title}`
          )
          uploadedCover.current = { file: coverFile, url: image.url }
        }
        payload.cover_image_url = uploadedCover.current.url
      }
      if (previous?.status === 'PUBLISHED') {
        delete payload.slug
        stripUnchangedRestrictedFields(payload, previous)
      }
      for (const field of [
        'application_opening_date',
        'application_deadline',
        'submission_deadline',
      ] as const) {
        const value = payload[field]
        if (value === undefined) continue
        if (previous && value === toDateTimeLocalValue(previous[field])) {
          delete payload[field]
        } else {
          payload[field] = value ? new Date(value).toISOString() : null
        }
      }
      if (previous) {
        for (const field of Object.keys(payload) as Array<keyof Challenge>) {
          if (
            JSON.stringify(payload[field]) === JSON.stringify(previous[field])
          ) {
            delete payload[field]
          }
        }
      }
      let challenge = previous
      if (!challenge) {
        challenge = await challengesApi.create(payload)
      } else if (Object.keys(payload).length) {
        challenge = await challengesApi.update(challenge.id, payload)
      }
      savedChallenge.current = challenge

      await saveChallengeCategories(
        challenge.id,
        categoryDrafts,
        categorySaveState
      )
    },
    onSuccess: () => {
      toast.success(
        isEdit
          ? 'Challenge updated successfully'
          : 'Challenge created successfully'
      )
      onClose()
    },
    onError: (error: unknown) => {
      const fallback =
        error instanceof Error
          ? error.message
          : 'Some changes could not be saved'
      toast.error(getApiErrorMessage(error, fallback))
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['challenges'] })
      void queryClient.invalidateQueries({
        queryKey: ['professional-categories'],
      })
      void queryClient.invalidateQueries({
        queryKey: ['data', 'creative-categories'],
      })
    },
  })

  const sectionIndex = EDITOR_SECTIONS.findIndex(
    ({ id }) => id === activeSection
  )
  const previousSection = EDITOR_SECTIONS[sectionIndex - 1]
  const nextSection = EDITOR_SECTIONS[sectionIndex + 1]
  const goToSection = (section: EditorSection, focusHeading = false) => {
    setActiveSection(section)
    if (scrollArea.current) scrollArea.current.scrollTop = 0
    if (focusHeading) {
      requestAnimationFrame(() => {
        scrollArea.current
          ?.querySelector<HTMLElement>(`[data-editor-section="${section}"] h2`)
          ?.focus({ preventScroll: true })
      })
    }
  }
  const closeEditor = () => {
    if (saveMutation.isPending) return
    if (hasChanges) setShowDiscard(true)
    else onClose()
  }

  const cleanSteps = (
    items: Array<{ title: string; description: string }> | null | undefined
  ) =>
    (items || [])
      .map((item) => ({
        title: item.title.trim(),
        description: item.description.trim(),
      }))
      .filter((item) => item.title || item.description)

  const cleanText = (value?: string | null) => {
    const trimmed = (value || '').trim()
    return trimmed || null
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (saveMutation.isPending) return

    const invalidField = e.currentTarget.querySelector<
      HTMLInputElement | HTMLTextAreaElement
    >('input:invalid, textarea:invalid')
    if (invalidField) {
      const panel = invalidField.closest<HTMLElement>('[data-editor-section]')
      if (panel) goToSection(panel.dataset.editorSection as EditorSection)
      let details = invalidField.closest('details')
      while (details) {
        details.open = true
        details = details.parentElement?.closest('details') ?? null
      }
      requestAnimationFrame(() => invalidField.reportValidity())
      return
    }

    // Validate required fields
    if (
      !coverFile &&
      !formData.cover_image_url &&
      (!initialData || initialData.cover_image_url)
    ) {
      goToSection('details', true)
      toast.error('Cover image is required')
      return
    }

    if (
      categoryDrafts.some(
        (category) =>
          (!category.professionalCategoryId && !category.name.trim()) ||
          category.briefs.some(
            (brief) => !brief.title.trim() || !brief.description.trim()
          )
      )
    ) {
      goToSection('categories', true)
      toast.error(
        'Enter a category name and complete each brief before saving.'
      )
      return
    }

    saveMutation.mutate({
      ...formData,
      objectives: cleanText(formData.objectives),
      why_participate: cleanSteps(formData.why_participate),
      how_it_works: cleanSteps(formData.how_it_works),
      eligibility_requirements: cleanText(formData.eligibility_requirements),
      application_instructions: cleanText(formData.application_instructions),
      submission_instructions: cleanText(formData.submission_instructions),
    })
  }

  return (
    <SheetContent
      data-challenge-editor=''
      showCloseButton={false}
      className='h-dvh w-full gap-0 overflow-clip motion-reduce:animate-none sm:max-w-none md:w-[60vw]'
      onOpenAutoFocus={(event) => {
        event.preventDefault()
        heading.current?.focus()
      }}
      onCloseAutoFocus={
        returnFocus &&
        ((event) => {
          event.preventDefault()
          returnFocus()
        })
      }
      onInteractOutside={(event) => event.preventDefault()}
      onEscapeKeyDown={(event) => {
        event.preventDefault()
        closeEditor()
      }}
    >
      <SheetHeader className='gap-3 border-b px-4 sm:px-6'>
        <div className='flex items-start justify-between gap-3'>
          <div className='min-w-0 space-y-1'>
            <SheetTitle
              ref={heading}
              tabIndex={-1}
              className='text-xl outline-none'
            >
              {isEdit ? 'Edit challenge' : 'Create challenge'}
            </SheetTitle>
            <SheetDescription className='wrap-anywhere'>
              {initialData?.title ||
                'Set up what creatives will see and how they can enter.'}
            </SheetDescription>
          </div>
          <Button
            type='button'
            size='icon'
            variant='ghost'
            aria-label='Close editor'
            onClick={closeEditor}
            disabled={saveMutation.isPending}
          >
            <X aria-hidden='true' />
          </Button>
        </div>
      </SheetHeader>

      <form
        noValidate
        onSubmit={handleSubmit}
        className='flex min-h-0 flex-1 flex-col'
      >
        <Tabs
          value={activeSection}
          onValueChange={(value) => goToSection(value as EditorSection)}
          className='min-h-0 flex-1 gap-0'
        >
          <TabsList
            aria-label='Challenge editor steps'
            className='h-auto min-h-13 w-full shrink-0 justify-start gap-1 overflow-x-auto rounded-none border-b bg-background px-3 py-2 sm:px-6'
          >
            {EDITOR_SECTIONS.map(({ id, label, icon: Icon }) => (
              <TabsTrigger
                key={id}
                value={id}
                className='h-9 flex-none rounded-lg px-3 text-muted-foreground hover:text-foreground data-[state=active]:border-rose-200 data-[state=active]:bg-rose-50 data-[state=active]:text-rose-900 data-[state=active]:shadow-none dark:data-[state=active]:border-rose-900 dark:data-[state=active]:bg-rose-950 dark:data-[state=active]:text-rose-100'
              >
                <Icon aria-hidden='true' />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>

          <div
            ref={scrollArea}
            className='@container min-h-0 flex-1 overflow-y-auto overscroll-contain bg-muted/35 px-4 py-5 sm:px-6'
          >
            <fieldset
              disabled={saveMutation.isPending}
              className='min-w-0 space-y-5'
            >
              <EditorSectionCard
                step='details'
                title='Challenge overview'
                description='Set the title, cover and introduction for the public challenge page.'
              >
                <EditorFieldGroup title='Challenge basics'>
                  <div className='grid gap-4 @xl:grid-cols-2'>
                    <div className='space-y-2 @xl:col-span-2'>
                      <Label htmlFor='title'>Title *</Label>
                      <Input
                        id='title'
                        value={formData.title}
                        onChange={(e) =>
                          setFormData({ ...formData, title: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label htmlFor='slug'>URL slug *</Label>
                      <Input
                        id='slug'
                        value={formData.slug}
                        onChange={(e) =>
                          setFormData({ ...formData, slug: e.target.value })
                        }
                        disabled={isPublishedEdit}
                        required
                      />
                      {isPublishedEdit && (
                        <p className='text-xs text-muted-foreground'>
                          The URL is locked after publishing.
                        </p>
                      )}
                    </div>
                    <div className='space-y-2'>
                      <Label htmlFor='type'>Challenge Type *</Label>
                      <Select
                        value={formData.type}
                        onValueChange={(value) =>
                          setFormData({ ...formData, type: value })
                        }
                      >
                        <SelectTrigger id='type' className='w-full'>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value='CREATIVE_COMPETITION'>
                            Creative Competition
                          </SelectItem>
                          <SelectItem value='STORYTELLING'>
                            Storytelling
                          </SelectItem>
                          <SelectItem value='PHOTOGRAPHY'>
                            Photography
                          </SelectItem>
                          <SelectItem value='DESIGN'>Design</SelectItem>
                          <SelectItem value='VIDEO'>Video</SelectItem>
                          <SelectItem value='MUSIC'>Music</SelectItem>
                          <SelectItem value='OTHER'>Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </EditorFieldGroup>
                <EditorFieldGroup title='Public page'>
                  <div className='space-y-2'>
                    <Label htmlFor='tagline'>Tagline</Label>
                    <Input
                      id='tagline'
                      value={formData.tagline || ''}
                      onChange={(e) =>
                        setFormData({ ...formData, tagline: e.target.value })
                      }
                    />
                  </div>

                  <ChallengeCoverField
                    label='Challenge cover'
                    image={formData.cover_image_url}
                    file={coverFile}
                    hint='Shown on the public challenge page.'
                    accept='image/*'
                    onSelect={setCoverFile}
                    onClear={
                      coverFile ? () => setCoverFile(undefined) : undefined
                    }
                  />

                  <div className='space-y-2'>
                    <Label htmlFor='short_description'>Short Description</Label>
                    <Textarea
                      id='short_description'
                      value={formData.short_description || ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          short_description: e.target.value,
                        })
                      }
                      rows={2}
                    />
                  </div>

                  <div className='space-y-2'>
                    <Label htmlFor='description'>About this challenge *</Label>
                    <Textarea
                      id='description'
                      value={formData.description || ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          description: e.target.value,
                        })
                      }
                      rows={4}
                      required
                    />
                  </div>

                  <div className='space-y-2'>
                    <Label htmlFor='objectives'>Objectives</Label>
                    <Textarea
                      id='objectives'
                      value={formData.objectives || ''}
                      onChange={(e) =>
                        setFormData({ ...formData, objectives: e.target.value })
                      }
                      rows={3}
                      placeholder='What this challenge aims to achieve'
                    />
                  </div>
                </EditorFieldGroup>
                <EditorFieldGroup title='Prize'>
                  <div className='grid gap-4 @md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]'>
                    <div className='space-y-2'>
                      <Label htmlFor='prize_amount'>Prize Amount</Label>
                      <Input
                        id='prize_amount'
                        type='number'
                        step='any'
                        value={formData.prize_amount ?? ''}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            prize_amount: e.target.value
                              ? Number(e.target.value)
                              : null,
                          })
                        }
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label htmlFor='prize_currency'>Prize Currency</Label>
                      <Input
                        id='prize_currency'
                        value={formData.prize_currency ?? 'RWF'}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            prize_currency: e.target.value,
                          })
                        }
                        placeholder='RWF'
                      />
                    </div>
                  </div>
                </EditorFieldGroup>
              </EditorSectionCard>

              <EditorSectionCard
                step='why-join'
                title='Why join'
                description='Give creatives a reason to enter. Each reason appears as its own card.'
              >
                <StepsEditor
                  itemName='reason'
                  items={formData.why_participate ?? []}
                  onChange={(why_participate) =>
                    setFormData((previous) => ({
                      ...previous,
                      why_participate,
                    }))
                  }
                />
              </EditorSectionCard>

              <EditorSectionCard
                step='categories'
                title='Pick your category'
                description='Choose the categories and creative briefs that appear on the challenge page. Removing a linked category also removes its briefs when saved.'
              >
                <ChallengeCategoriesEditor
                  categories={categories}
                  drafts={categoryDrafts}
                  onChange={setCategoryDrafts}
                />
              </EditorSectionCard>

              <EditorSectionCard
                step='how-it-works'
                title='How it works'
                description='Put the steps in the order creatives should follow them.'
              >
                <StepsEditor
                  itemName='step'
                  items={formData.how_it_works ?? []}
                  onChange={(how_it_works) =>
                    setFormData((previous) => ({ ...previous, how_it_works }))
                  }
                />
              </EditorSectionCard>

              <EditorSectionCard
                step='participation'
                title='Dates & rules'
                description='Set the application window, submission deadline and entry instructions.'
              >
                <EditorFieldGroup title='Schedule'>
                  <div className='grid gap-4 @2xl:grid-cols-3'>
                    <div className='space-y-2'>
                      <Label htmlFor='application_opening_date'>
                        Application Opening
                      </Label>
                      <Input
                        id='application_opening_date'
                        type='datetime-local'
                        value={formData.application_opening_date || ''}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            application_opening_date: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label htmlFor='application_deadline'>
                        Application Deadline
                      </Label>
                      <Input
                        id='application_deadline'
                        type='datetime-local'
                        value={formData.application_deadline || ''}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            application_deadline: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label htmlFor='submission_deadline'>
                        Submission Deadline
                      </Label>
                      <Input
                        id='submission_deadline'
                        type='datetime-local'
                        value={formData.submission_deadline || ''}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            submission_deadline: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                </EditorFieldGroup>
                <EditorFieldGroup title='Entry rules'>
                  <div className='space-y-2'>
                    <Label htmlFor='eligibility_requirements'>
                      Eligibility Requirements
                    </Label>
                    <Textarea
                      id='eligibility_requirements'
                      value={formData.eligibility_requirements || ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          eligibility_requirements: e.target.value,
                        })
                      }
                      rows={3}
                      placeholder='Who can take part in this challenge'
                    />
                  </div>

                  <div className='space-y-2'>
                    <Label htmlFor='application_instructions'>
                      Application Instructions
                    </Label>
                    <Textarea
                      id='application_instructions'
                      value={formData.application_instructions || ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          application_instructions: e.target.value,
                        })
                      }
                      rows={3}
                      placeholder='How creatives should register'
                    />
                  </div>

                  <div className='space-y-2'>
                    <Label htmlFor='submission_instructions'>
                      Submission Instructions
                    </Label>
                    <Textarea
                      id='submission_instructions'
                      value={formData.submission_instructions || ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          submission_instructions: e.target.value,
                        })
                      }
                      rows={3}
                      placeholder='What happens after selection and how to submit work'
                    />
                  </div>
                </EditorFieldGroup>
              </EditorSectionCard>
            </fieldset>
          </div>
        </Tabs>

        <SheetFooter className='gap-3 border-t bg-background px-4 py-3 sm:px-6'>
          <div className='flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground'>
            <p className='font-medium tabular-nums'>
              Step {sectionIndex + 1} of {EDITOR_SECTIONS.length}
            </p>
            <p
              role='status'
              className={saveMutation.isError ? 'text-destructive' : undefined}
            >
              {saveMutation.isError
                ? 'Saving stopped. Retry to finish the remaining changes.'
                : hasChanges
                  ? 'Unsaved changes'
                  : ''}
            </p>
          </div>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div className='flex items-center gap-2'>
              <Button
                type='button'
                variant='ghost'
                disabled={!previousSection || saveMutation.isPending}
                onClick={() =>
                  previousSection && goToSection(previousSection.id, true)
                }
              >
                <ArrowLeft aria-hidden='true' />
                Back
              </Button>
              {nextSection && (
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => goToSection(nextSection.id, true)}
                  disabled={saveMutation.isPending}
                >
                  Next
                  <ArrowRight aria-hidden='true' />
                </Button>
              )}
            </div>
            <Button
              type='submit'
              disabled={
                saveMutation.isPending ||
                (isEdit && !hasChanges && !saveMutation.isError)
              }
            >
              {saveMutation.isPending
                ? 'Saving…'
                : isEdit
                  ? 'Save changes'
                  : 'Create challenge'}
            </Button>
          </div>
        </SheetFooter>
      </form>
      <AlertDialog open={showDiscard} onOpenChange={setShowDiscard}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
            <AlertDialogDescription>
              Any changes that haven’t been saved will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction onClick={onClose}>
              Discard changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SheetContent>
  )
}

function EditorSectionCard({
  step,
  title,
  description,
  children,
}: {
  step: EditorSection
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <TabsContent
      value={step}
      forceMount
      data-editor-section={step}
      className='mx-auto max-w-4xl min-w-0 space-y-5 data-[state=inactive]:hidden'
    >
      <div className='space-y-1'>
        <h2
          tabIndex={-1}
          className='text-2xl leading-snug font-semibold tracking-tight outline-none'
        >
          {title}
        </h2>
        {description && (
          <p className='max-w-xl text-sm text-muted-foreground'>
            {description}
          </p>
        )}
      </div>
      {children}
    </TabsContent>
  )
}

function EditorFieldGroup({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className='space-y-4 rounded-xl border bg-card p-4 sm:p-5'>
      <h3 className='text-sm font-semibold'>{title}</h3>
      {children}
    </div>
  )
}

function StepsEditor({
  itemName,
  items,
  onChange,
}: {
  itemName: 'reason' | 'step'
  items: Array<{ title: string; description: string }>
  onChange: (items: Array<{ title: string; description: string }>) => void
}) {
  const id = useId()
  const updateItem = (
    index: number,
    field: 'title' | 'description',
    value: string
  ) => {
    onChange(
      items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      )
    )
  }

  const moveItem = (index: number, direction: -1 | 1) => {
    const next = [...items]
    const target = index + direction
    next[index] = items[target]
    next[target] = items[index]
    onChange(next)
  }

  const addItem = () => {
    const nextTitle = `${id}-${items.length}-title`
    onChange([...items, { title: '', description: '' }])
    requestAnimationFrame(() => {
      const field = document.getElementById(nextTitle)
      const details = field?.closest('details')
      if (details) details.open = true
      field?.focus()
    })
  }

  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <p className='text-sm font-medium text-muted-foreground'>
          {items.length} {itemName}
          {items.length === 1 ? '' : 's'}
        </p>
        <Button type='button' variant='outline' onClick={addItem}>
          <Plus aria-hidden='true' />
          Add {itemName}
        </Button>
      </div>

      {!items.length && (
        <div className='rounded-xl border border-dashed bg-card px-4 py-8 text-center'>
          <p className='text-sm font-medium'>
            {itemName === 'reason'
              ? 'What makes this challenge worth joining?'
              : 'What should creatives do first?'}
          </p>
          <p className='mt-1 text-sm text-muted-foreground'>
            {itemName === 'reason'
              ? 'Add a short title and a description for each reason.'
              : 'Add a title and a short instruction for each step.'}
          </p>
        </div>
      )}
      <ol className='space-y-2'>
        {items.map((item, index) => (
          <li key={index}>
            <details className='group overflow-hidden rounded-xl border bg-card open:border-rose-200 dark:open:border-rose-900'>
              <summary className='flex cursor-pointer list-none items-center gap-3 p-4 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-details-marker]:hidden'>
                <span
                  aria-hidden='true'
                  className='grid size-8 shrink-0 place-items-center rounded-lg bg-rose-50 text-sm font-semibold text-rose-900 dark:bg-rose-950 dark:text-rose-100'
                >
                  {index + 1}
                </span>
                <div className='min-w-0 flex-1'>
                  <p className='font-medium wrap-anywhere'>
                    {item.title || `Untitled ${itemName}`}
                  </p>
                  {item.description && (
                    <p className='line-clamp-1 text-sm text-muted-foreground group-open:hidden'>
                      {item.description}
                    </p>
                  )}
                </div>
                <ChevronRight
                  aria-hidden='true'
                  className='size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90'
                />
              </summary>
              <div className='space-y-4 border-t p-4'>
                <div className='space-y-2'>
                  <Label htmlFor={`${id}-${index}-title`}>Title</Label>
                  <Input
                    id={`${id}-${index}-title`}
                    value={item.title}
                    onChange={(event) =>
                      updateItem(index, 'title', event.target.value)
                    }
                  />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor={`${id}-${index}-description`}>
                    Description
                  </Label>
                  <Textarea
                    id={`${id}-${index}-description`}
                    value={item.description}
                    rows={3}
                    onChange={(event) =>
                      updateItem(index, 'description', event.target.value)
                    }
                  />
                </div>
                <div className='flex flex-wrap items-center gap-1'>
                  <Button
                    type='button'
                    size='sm'
                    variant='ghost'
                    aria-label={`Move ${itemName} ${index + 1} up`}
                    disabled={index === 0}
                    onClick={() => moveItem(index, -1)}
                  >
                    <ChevronUp aria-hidden='true' />
                    Move up
                  </Button>
                  <Button
                    type='button'
                    size='sm'
                    variant='ghost'
                    aria-label={`Move ${itemName} ${index + 1} down`}
                    disabled={index === items.length - 1}
                    onClick={() => moveItem(index, 1)}
                  >
                    <ChevronDown aria-hidden='true' />
                    Move down
                  </Button>
                  <Button
                    type='button'
                    size='sm'
                    variant='ghost'
                    className='ms-auto text-destructive'
                    aria-label={`Remove ${itemName} ${index + 1}`}
                    onClick={() =>
                      onChange(
                        items.filter((_, itemIndex) => itemIndex !== index)
                      )
                    }
                  >
                    Remove
                  </Button>
                </div>
              </div>
            </details>
          </li>
        ))}
      </ol>
    </div>
  )
}
