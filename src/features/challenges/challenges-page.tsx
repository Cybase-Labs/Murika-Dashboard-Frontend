import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  FolderCog,
  Lock,
  Pencil,
  Send,
  Star,
  StarOff,
} from 'lucide-react'
import { toast } from 'sonner'
import { uploadFile } from '@/api/files'
import { EFileType } from '@/api/types/files'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import {
  challengesApi,
  getApiErrorMessage,
  type Challenge,
  type ProfessionalCategory,
} from './api'
import {
  ChallengesErrorState,
  ChallengesPageShell,
} from './components/challenges-page-shell'
import { CHALLENGE_STATUS_OPTIONS } from './components/challenge-filter-options'
import { ChallengeFilters } from './components/challenge-filters'
import { RowActionsMenu, type RowAction } from './components/row-actions-menu'

export function ChallengesPage() {
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [featuredFilter, setFeaturedFilter] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(
    null
  )
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false)
  const [editingChallenge, setEditingChallenge] = useState<Challenge | null>(
    null
  )
  const [isEditOpen, setIsEditOpen] = useState(false)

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
  const hasActiveFilters = statusFilter !== 'all' || featuredFilter

  const { data: categories } = useQuery({
    queryKey: ['professional-categories'],
    queryFn: () => challengesApi.getCategories(),
  })

  const filteredChallenges = challenges?.filter((challenge) => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      challenge.title.toLowerCase().includes(query) ||
      challenge.slug.toLowerCase().includes(query) ||
      challenge.type.toLowerCase().includes(query)
    )
  })

  const createMutation = useMutation({
    mutationFn: async ({
      data,
      categoryIds,
    }: {
      data: Partial<Challenge>
      categoryIds: string[]
    }) => {
      const challenge = await challengesApi.create(data)
      for (const [index, categoryId] of categoryIds.entries()) {
        await challengesApi.addCategory(challenge.id, categoryId, index)
      }
      return challenge
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] })
      setIsCreateOpen(false)
      toast.success('Challenge created successfully')
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to create challenge'))
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({
      challenge,
      data,
      categoryIds,
    }: {
      challenge: Challenge
      data: Partial<Challenge>
      categoryIds: string[]
    }) => {
      const payload = { ...data }
      if (challenge.status === 'PUBLISHED') {
        delete payload.slug
        stripUnchangedRestrictedFields(payload, challenge)
      }
      const updated = await challengesApi.update(challenge.id, payload)
      const existing = challenge.categories || []
      const existingIds = new Set(
        existing.map((category) => category.professional_category_id)
      )
      const selectedIds = new Set(categoryIds)

      for (const [index, categoryId] of categoryIds.entries()) {
        if (!existingIds.has(categoryId)) {
          await challengesApi.addCategory(challenge.id, categoryId, index)
        }
      }
      for (const challengeCategory of existing) {
        if (!selectedIds.has(challengeCategory.professional_category_id)) {
          await challengesApi.removeCategory(
            challenge.id,
            challengeCategory.id
          )
        }
      }
      return updated
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] })
      setIsEditOpen(false)
      setEditingChallenge(null)
      toast.success('Challenge updated successfully')
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to update challenge'))
    },
  })

  const publishMutation = useMutation({
    mutationFn: challengesApi.publish,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] })
      toast.success('Challenge published successfully')
    },
    onError: (error: unknown) => {
      toast.error(
        getApiErrorMessage(error, 'Failed to publish challenge')
      )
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
      toast.error(
        getApiErrorMessage(error, 'Failed to archive challenge')
      )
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
      toast.error(
        getApiErrorMessage(error, 'Failed to update featured status')
      )
    },
  })

  const getStatusBadge = (status: string) => {
    const variants: Record<
      string,
      'default' | 'secondary' | 'destructive' | 'outline'
    > = {
      DRAFT: 'secondary',
      PUBLISHED: 'default',
      CLOSED: 'outline',
      ARCHIVED: 'destructive',
    }
    return <Badge variant={variants[status] || 'secondary'}>{status}</Badge>
  }

  const formatPrize = (amount: number | null, currency: string | null) => {
    if (!amount) return 'TBD'
    return `${Number(amount).toLocaleString()} ${currency || 'RWF'}`
  }

  const getChallengeCategoryName = (
    challengeCategory: Challenge['categories'][number]
  ) => {
    return (
      challengeCategory.professional_category?.category_name ||
      categories?.find(
        (category) =>
          category.id === challengeCategory.professional_category_id
      )?.category_name ||
      'Unknown category'
    )
  }

  const getRowActions = (challenge: Challenge): RowAction[] => {
    const actions: RowAction[] = []

    actions.push({
      label: 'Edit',
      icon: Pencil,
      onSelect: () => {
        setEditingChallenge(challenge)
        setIsEditOpen(true)
      },
    })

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
        setSelectedChallenge(challenge)
        setIsCategoriesOpen(true)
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
      title='Challenges Management'
      description='Create and manage creative challenges'
      action={
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className='h-11 w-full rounded-xl px-5 font-medium shadow-sm sm:w-auto'>
              Create Challenge
            </Button>
          </DialogTrigger>
          <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-3xl'>
            <DialogHeader>
              <DialogTitle>Create New Challenge</DialogTitle>
              <DialogDescription>
                Fill in the details to create a new challenge
              </DialogDescription>
            </DialogHeader>
            <ChallengeForm
              categories={categories || []}
              onSubmit={(data, categoryIds) =>
                createMutation.mutate({ data, categoryIds })
              }
              isLoading={createMutation.isPending}
              onCancel={() => setIsCreateOpen(false)}
            />
          </DialogContent>
        </Dialog>
      }
    >
      {challengesError ? (
        <ChallengesErrorState error={challengesError} />
      ) : (
        <Card className='overflow-visible rounded-2xl border border-border/70 bg-background shadow-sm'>
          <CardHeader className='border-b border-border/60 pb-4'>
            <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
              <div>
                <CardTitle className='text-base font-semibold'>
                  All Challenges
                </CardTitle>
                <CardDescription className='mt-1 text-xs'>
                  View and manage all challenges
                </CardDescription>
              </div>
              <div className='w-full lg:w-auto lg:max-w-2xl'>
                <ChallengeFilters
                  status={statusFilter}
                  onStatusChange={setStatusFilter}
                  statusOptions={CHALLENGE_STATUS_OPTIONS}
                  featured={featuredFilter}
                  onFeaturedChange={setFeaturedFilter}
                  search={
                    <Input
                      placeholder='Search challenges by title, slug, or type...'
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className='h-10 w-full rounded-xl'
                    />
                  }
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className='pt-4'>
            <div className='overflow-hidden rounded-md border'>
              <Table className='bg-card'>
                <TableHeader>
                  <TableRow className='group/row'>
                    <TableHead className='w-[280px] max-w-[280px] bg-background group-hover/row:bg-muted'>
                      Title
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Type
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Status
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Prize
                    </TableHead>
                    <TableHead className='w-56 bg-background group-hover/row:bg-muted'>
                      Categories
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Briefs
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Featured
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={8} className='h-24 text-center'>
                        Loading...
                      </TableCell>
                    </TableRow>
                  ) : !filteredChallenges?.length ? (
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className='h-24 text-center text-muted-foreground'
                      >
                        {hasActiveFilters
                          ? 'No challenges match the selected filters'
                          : 'No challenges found'}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredChallenges.map((challenge) => (
                      <TableRow key={challenge.id} className='group/row'>
                        <TableCell className='w-[280px] max-w-[280px] bg-background group-hover/row:bg-muted'>
                          <div className='flex min-w-0 items-center gap-3'>
                            {challenge.cover_image_url ? (
                              <img
                                src={challenge.cover_image_url}
                                alt={challenge.title}
                                className='h-10 w-10 shrink-0 rounded-lg object-cover'
                              />
                            ) : (
                              <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#F6144E] to-[#FF8628]'>
                                <span className='text-xs font-bold text-white'>
                                  ✦
                                </span>
                              </div>
                            )}
                            <span
                              className='min-w-0 truncate font-medium'
                              title={challenge.title}
                            >
                              {challenge.title}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {challenge.type}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {getStatusBadge(challenge.status)}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {formatPrize(
                            challenge.prize_amount,
                            challenge.prize_currency
                          )}
                        </TableCell>
                        <TableCell className='w-56 bg-background group-hover/row:bg-muted'>
                          <div className='flex flex-wrap gap-1'>
                            {(() => {
                              const sortedCategories = [
                                ...(challenge.categories || []),
                              ].sort(
                                (a, b) =>
                                  (a.display_order || 0) -
                                  (b.display_order || 0)
                              )
                              return (
                                <>
                                  {sortedCategories.slice(0, 3).map((cat) => (
                                    <Badge
                                      key={cat.id}
                                      variant='outline'
                                      className='max-w-32 truncate text-xs'
                                      title={getChallengeCategoryName(cat)}
                                    >
                                      {getChallengeCategoryName(cat)}
                                    </Badge>
                                  ))}
                                  {sortedCategories.length > 3 && (
                                    <Badge variant='secondary' className='text-xs'>
                                      +{sortedCategories.length - 3}
                                    </Badge>
                                  )}
                                </>
                              )
                            })()}
                            {!challenge.categories?.length && 'None'}
                          </div>
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {challenge.categories?.reduce(
                            (sum, cat) => sum + (cat.briefs?.length || 0),
                            0
                          ) || 0}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {challenge.is_featured ? (
                            <Badge variant='secondary'>Featured</Badge>
                          ) : (
                            'No'
                          )}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          <RowActionsMenu actions={getRowActions(challenge)} />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {selectedChallenge && (
        <ChallengeCategoriesDialog
          challenge={selectedChallenge}
          categories={categories || []}
          isOpen={isCategoriesOpen}
          onClose={() => {
            setIsCategoriesOpen(false)
            setSelectedChallenge(null)
          }}
          onUpdate={() => {
            queryClient.invalidateQueries({ queryKey: ['challenges'] })
          }}
        />
      )}

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-3xl'>
          <DialogHeader>
            <DialogTitle>Edit Challenge</DialogTitle>
            <DialogDescription>
              Update the details and categories for this challenge
            </DialogDescription>
          </DialogHeader>
          {editingChallenge && (
            <ChallengeForm
              key={editingChallenge.id}
              mode='edit'
              initialData={editingChallenge}
              categories={categories || []}
              onSubmit={(data, categoryIds) =>
                updateMutation.mutate({
                  challenge: editingChallenge,
                  data,
                  categoryIds,
                })
              }
              isLoading={updateMutation.isPending}
              onCancel={() => {
                setIsEditOpen(false)
                setEditingChallenge(null)
              }}
            />
          )}
        </DialogContent>
      </Dialog>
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
    return (
      (next as string) === toDateTimeLocalValue(current as string | null)
    )
  }
  if (field === 'prize_amount') {
    return (next ?? null) === (current ?? null)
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

function ChallengeForm({
  categories,
  mode = 'create',
  initialData,
  onSubmit,
  onCancel,
  isLoading,
}: {
  categories: ProfessionalCategory[]
  mode?: 'create' | 'edit'
  initialData?: Challenge
  onSubmit: (data: Partial<Challenge>, categoryIds: string[]) => void
  onCancel?: () => void
  isLoading: boolean
}) {
  const [formData, setFormData] = useState<Partial<Challenge>>(() =>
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
  const [uploadingImage, setUploadingImage] = useState(false)
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    () =>
      (initialData?.categories || []).map(
        (category) => category.professional_category_id
      )
  )
  const [categorySearch, setCategorySearch] = useState('')

  const activeCategories = categories.filter(
    (category) =>
      category.category_status === 'ACTIVE' && category.is_active !== false
  )
  const filteredCategories = activeCategories.filter((category) =>
    category.category_name
      .toLowerCase()
      .includes(categorySearch.trim().toLowerCase())
  )
  const isPublishedEdit =
    mode === 'edit' && initialData?.status === 'PUBLISHED'

  const toggleCategory = (categoryId: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    )
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      setUploadingImage(true)
      const uploaded = await uploadFile(
        file,
        EFileType.EMAIL_IMAGE,
        `Challenge cover image for ${formData.title}`
      )

      setFormData((prev) => ({ ...prev, cover_image_url: uploaded.url }))
      toast.success('Image uploaded successfully')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to upload image'))
    } finally {
      setUploadingImage(false)
    }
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Validate required fields
    if (!formData.cover_image_url) {
      toast.error('Cover image is required')
      return
    }

    onSubmit(
      {
        ...formData,
        objectives: cleanText(formData.objectives),
        why_participate: cleanSteps(formData.why_participate),
        how_it_works: cleanSteps(formData.how_it_works),
        eligibility_requirements: cleanText(formData.eligibility_requirements),
        application_instructions: cleanText(formData.application_instructions),
        submission_instructions: cleanText(
          formData.submission_instructions
        ),
      },
      selectedCategoryIds
    )
  }

  return (
    <form onSubmit={handleSubmit} className='space-y-4'>
      <div className='grid grid-cols-2 gap-4'>
        <div className='space-y-2'>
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
          <Label htmlFor='slug'>Slug *</Label>
          <Input
            id='slug'
            value={formData.slug}
            onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
            disabled={isPublishedEdit}
            required
          />
        </div>
      </div>

      <div className='grid grid-cols-3 gap-4'>
        <div className='space-y-2'>
          <Label htmlFor='type'>Challenge Type *</Label>
          <Select
            value={formData.type}
            onValueChange={(value) =>
              setFormData({ ...formData, type: value })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='CREATIVE_COMPETITION'>
                Creative Competition
              </SelectItem>
              <SelectItem value='STORYTELLING'>Storytelling</SelectItem>
              <SelectItem value='PHOTOGRAPHY'>Photography</SelectItem>
              <SelectItem value='DESIGN'>Design</SelectItem>
              <SelectItem value='VIDEO'>Video</SelectItem>
              <SelectItem value='MUSIC'>Music</SelectItem>
              <SelectItem value='OTHER'>Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className='space-y-2'>
          <Label htmlFor='prize_amount'>Prize Amount</Label>
          <Input
            id='prize_amount'
            type='number'
            value={formData.prize_amount || ''}
            onChange={(e) =>
              setFormData({
                ...formData,
                prize_amount: e.target.value ? Number(e.target.value) : null,
              })
            }
          />
        </div>
        <div className='space-y-2'>
          <Label htmlFor='prize_currency'>Prize Currency</Label>
          <Input
            id='prize_currency'
            value={formData.prize_currency || 'RWF'}
            onChange={(e) =>
              setFormData({ ...formData, prize_currency: e.target.value })
            }
            placeholder='RWF'
          />
        </div>
      </div>

      <div className='space-y-2'>
        <Label>Category</Label>
        <p className='text-xs text-muted-foreground'>
          Link this challenge to the professional categories creatives are
          grouped under. You can add briefs later from Manage Categories.
        </p>
        <Input
          type='text'
          value={categorySearch}
          onChange={(e) => setCategorySearch(e.target.value)}
          placeholder='Search categories...'
          className='mb-3 w-full rounded-lg border border-gray-300 bg-background px-4 pb-4 text-sm focus:ring-2 focus:ring-primary focus:outline-none'
        />
        <div className='grid max-h-52 grid-cols-1 gap-2 overflow-y-auto rounded-lg border border-border p-3 sm:grid-cols-2'>
          {filteredCategories.length === 0 && (
            <p className='text-sm text-muted-foreground'>
              {activeCategories.length === 0
                ? 'No active professional categories found.'
                : 'No categories match your search.'}
            </p>
          )}
          {filteredCategories.map((category) => {
            const checked = selectedCategoryIds.includes(category.id)
            return (
              <label
                key={category.id}
                className='flex cursor-pointer items-center gap-2 text-sm'
              >
                <input
                  type='checkbox'
                  checked={checked}
                  onChange={() => toggleCategory(category.id)}
                  className='h-4 w-4 accent-[#F6144E]'
                />
                {category.category_name}
              </label>
            )
          })}
        </div>
        {selectedCategoryIds.length > 0 && (
          <p className='text-xs text-muted-foreground'>
            {selectedCategoryIds.length} categor
            {selectedCategoryIds.length === 1 ? 'y' : 'ies'} selected
          </p>
        )}
      </div>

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

      <div className='space-y-2'>
        <Label htmlFor='cover_image'>Cover Image *</Label>
        <div className='flex flex-col gap-2'>
          <Input
            id='cover_image'
            type='file'
            accept='image/*'
            onChange={handleImageUpload}
            disabled={uploadingImage}
            required={!formData.cover_image_url}
          />
          {uploadingImage && (
            <div className='flex items-center gap-2 text-sm text-muted-foreground'>
              <div className='h-4 w-4 animate-spin rounded-full border-2 border-border border-t-[#F6144E]' />
              Uploading image...
            </div>
          )}
          {formData.cover_image_url && (
            <div className='relative h-64 w-full overflow-hidden rounded-lg border border-border'>
              <img
                src={formData.cover_image_url}
                alt='Cover preview'
                className='h-full w-full object-cover'
              />
              <Button
                type='button'
                variant='destructive'
                size='sm'
                className='absolute top-2 right-2'
                onClick={() =>
                  setFormData({ ...formData, cover_image_url: null })
                }
              >
                Remove
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className='space-y-2'>
        <Label htmlFor='short_description'>Short Description</Label>
        <Textarea
          id='short_description'
          value={formData.short_description || ''}
          onChange={(e) =>
            setFormData({ ...formData, short_description: e.target.value })
          }
          rows={2}
        />
      </div>

      <div className='space-y-2'>
        <Label htmlFor='description'>Full Description *</Label>
        <Textarea
          id='description'
          value={formData.description || ''}
          onChange={(e) =>
            setFormData({ ...formData, description: e.target.value })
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

      <StepsEditor
        label='Why Participate'
        hint='Reasons shown to creatives on the challenge page.'
        items={formData.why_participate || []}
        onChange={(items) =>
          setFormData({ ...formData, why_participate: items })
        }
      />

      <StepsEditor
        label='How It Works'
        hint='Steps shown to creatives on the challenge page.'
        items={formData.how_it_works || []}
        onChange={(items) =>
          setFormData({ ...formData, how_it_works: items })
        }
      />

      <div className='space-y-2'>
        <Label htmlFor='eligibility_requirements'>Eligibility Requirements</Label>
        <Textarea
          id='eligibility_requirements'
          value={formData.eligibility_requirements || ''}
          onChange={(e) =>
            setFormData({ ...formData, eligibility_requirements: e.target.value })
          }
          rows={3}
          placeholder='Who can take part in this challenge'
        />
      </div>

      <div className='space-y-2'>
        <Label htmlFor='application_instructions'>Application Instructions</Label>
        <Textarea
          id='application_instructions'
          value={formData.application_instructions || ''}
          onChange={(e) =>
            setFormData({ ...formData, application_instructions: e.target.value })
          }
          rows={3}
          placeholder='How creatives should register'
        />
      </div>

      <div className='space-y-2'>
        <Label htmlFor='submission_instructions'>Submission Instructions</Label>
        <Textarea
          id='submission_instructions'
          value={formData.submission_instructions || ''}
          onChange={(e) =>
            setFormData({ ...formData, submission_instructions: e.target.value })
          }
          rows={3}
          placeholder='What happens after selection and how to submit work'
        />
      </div>

      <div className='grid grid-cols-3 gap-4'>
        <div className='space-y-2'>
          <Label htmlFor='application_opening_date'>Application Opening</Label>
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
          <Label htmlFor='application_deadline'>Application Deadline</Label>
          <Input
            id='application_deadline'
            type='datetime-local'
            value={formData.application_deadline || ''}
            onChange={(e) =>
              setFormData({ ...formData, application_deadline: e.target.value })
            }
          />
        </div>
        <div className='space-y-2'>
          <Label htmlFor='submission_deadline'>Submission Deadline</Label>
          <Input
            id='submission_deadline'
            type='datetime-local'
            value={formData.submission_deadline || ''}
            onChange={(e) =>
              setFormData({ ...formData, submission_deadline: e.target.value })
            }
          />
        </div>
      </div>

      <div className='flex justify-end gap-2'>
        <Button type='button' variant='outline' onClick={onCancel}>
          Cancel
        </Button>
        <Button type='submit' disabled={isLoading}>
          {isLoading
            ? mode === 'edit'
              ? 'Saving...'
              : 'Creating...'
            : mode === 'edit'
              ? 'Save Changes'
              : 'Create Challenge'}
        </Button>
      </div>
    </form>
  )
}

function StepsEditor({
  label,
  hint,
  items,
  onChange,
}: {
  label: string
  hint?: string
  items: Array<{ title: string; description: string }>
  onChange: (items: Array<{ title: string; description: string }>) => void
}) {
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

  return (
    <div className='space-y-2'>
      <Label>{label}</Label>
      {hint && <p className='text-xs text-muted-foreground'>{hint}</p>}
      <div className='space-y-3'>
        {items.map((item, index) => (
          <div
            key={index}
            className='space-y-2 rounded-lg border border-border p-3'
          >
            <div className='flex items-center gap-2'>
              <Input
                value={item.title}
                onChange={(e) => updateItem(index, 'title', e.target.value)}
                placeholder='Title'
                className='flex-1'
              />
              <Button
                type='button'
                variant='ghost'
                size='sm'
                onClick={() =>
                  onChange(items.filter((_, itemIndex) => itemIndex !== index))
                }
              >
                Remove
              </Button>
            </div>
            <Textarea
              value={item.description}
              onChange={(e) =>
                updateItem(index, 'description', e.target.value)
              }
              placeholder='Description'
              rows={2}
            />
          </div>
        ))}
      </div>
      <Button
        type='button'
        variant='outline'
        size='sm'
        onClick={() =>
          onChange([...items, { title: '', description: '' }])
        }
      >
        Add {label}
      </Button>
    </div>
  )
}

function ChallengeCategoriesDialog({
  challenge,
  categories,
  isOpen,
  onClose,
  onUpdate,
}: {
  challenge: Challenge
  categories: ProfessionalCategory[]
  isOpen: boolean
  onClose: () => void
  onUpdate: () => void
}) {
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [newBriefTitle, setNewBriefTitle] = useState('')
  const [newBriefDescription, setNewBriefDescription] = useState('')

  const addCategoryMutation = useMutation({
    mutationFn: (professionalCategoryId: string) =>
      challengesApi.addCategory(challenge.id, professionalCategoryId),
    onSuccess: () => {
      toast.success('Category added')
      setSelectedCategoryId('')
      onUpdate()
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to add category'))
    },
  })

  const removeCategoryMutation = useMutation({
    mutationFn: (categoryId: string) =>
      challengesApi.removeCategory(challenge.id, categoryId),
    onSuccess: () => {
      toast.success('Category removed')
      onUpdate()
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to remove category'))
    },
  })

  const createBriefMutation = useMutation({
    mutationFn: ({
      categoryId,
      title,
      description,
    }: {
      categoryId: string
      title: string
      description: string
    }) => challengesApi.createBrief(categoryId, { title, description }),
    onSuccess: () => {
      toast.success('Brief added')
      setNewBriefTitle('')
      setNewBriefDescription('')
      onUpdate()
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to add brief'))
    },
  })

  const deleteBriefMutation = useMutation({
    mutationFn: challengesApi.deleteBrief,
    onSuccess: () => {
      toast.success('Brief deleted')
      onUpdate()
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to delete brief'))
    },
  })

  const selectedCategoryAlreadyAdded = categories.some(
    (category) =>
      category.id === selectedCategoryId &&
      challenge.categories?.some(
        (c) => c.professional_category_id === category.id
      )
  )

  const getCategoryName = (professionalCategoryId: string) => {
    const challengeCategory = challenge.categories?.find(
      (category) => category.professional_category_id === professionalCategoryId
    )
    return (
      challengeCategory?.professional_category?.category_name ||
      categories.find((c) => c.id === professionalCategoryId)?.category_name ||
      'Unknown'
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-4xl'>
        <DialogHeader>
          <DialogTitle>Manage Categories - {challenge.title}</DialogTitle>
          <DialogDescription>
            Add categories and briefs for this challenge
          </DialogDescription>
        </DialogHeader>

        <div className='space-y-6'>
          {/* Add Category */}
          <div className='space-y-2'>
            <Label>Add Category</Label>
            <p className='text-xs text-muted-foreground'>
              All active professional categories are listed — ones already added
              to this challenge are disabled.
            </p>
            <div className='flex gap-2'>
              <Select
                value={selectedCategoryId}
                onValueChange={setSelectedCategoryId}
              >
                <SelectTrigger className='flex-1'>
                  <SelectValue placeholder='Select a category' />
                </SelectTrigger>
                <SelectContent>
                  {categories
                    .filter(
                      (cat) =>
                        cat.category_status === 'ACTIVE' &&
                        cat.is_active !== false
                    )
                    .map((category) => {
                      const alreadyAdded = challenge.categories?.some(
                        (c) => c.professional_category_id === category.id
                      )
                      return (
                        <SelectItem
                          key={category.id}
                          value={category.id}
                          disabled={alreadyAdded}
                        >
                          {category.category_name}
                          {alreadyAdded ? ' (added)' : ''}
                        </SelectItem>
                      )
                    })}
                </SelectContent>
              </Select>
              <Button
                onClick={() =>
                  selectedCategoryId &&
                  addCategoryMutation.mutate(selectedCategoryId)
                }
                disabled={
                  !selectedCategoryId ||
                  selectedCategoryAlreadyAdded ||
                  addCategoryMutation.isPending
                }
              >
                {addCategoryMutation.isPending ? 'Adding...' : 'Add'}
              </Button>
            </div>
          </div>

          {/* Current Categories */}
          <div className='space-y-4'>
            <Label>
              Current Categories ({challenge.categories?.length || 0})
            </Label>
            {challenge.categories?.map((category) => (
              <div
                key={category.id}
                className='space-y-3 rounded-lg border p-4'
              >
                <div className='flex items-center justify-between'>
                  <div className='font-medium'>
                    {getCategoryName(category.professional_category_id)}
                  </div>
                  <Button
                    size='sm'
                    variant='destructive'
                    onClick={() => removeCategoryMutation.mutate(category.id)}
                    disabled={removeCategoryMutation.isPending}
                  >
                    Remove
                  </Button>
                </div>

                {/* Briefs */}
                <div className='space-y-2 pl-4'>
                  <div className='text-sm font-medium text-muted-foreground'>
                    Briefs ({category.briefs?.length || 0})
                  </div>
                  {category.briefs?.map((brief) => (
                    <div
                      key={brief.id}
                      className='flex items-center justify-between rounded bg-muted/50 p-2'
                    >
                      <div className='text-sm'>
                        <div className='font-medium'>{brief.title}</div>
                        <div className='text-xs text-muted-foreground'>
                          {brief.description}
                        </div>
                      </div>
                      <Button
                        size='sm'
                        variant='ghost'
                        onClick={() => deleteBriefMutation.mutate(brief.id)}
                        disabled={deleteBriefMutation.isPending}
                      >
                        Delete
                      </Button>
                    </div>
                  ))}

                  {/* Add Brief */}
                  <div className='space-y-2 pt-2'>
                    <Input
                      placeholder='Brief title'
                      value={newBriefTitle}
                      onChange={(e) => setNewBriefTitle(e.target.value)}
                    />
                    <Textarea
                      placeholder='Brief description'
                      value={newBriefDescription}
                      onChange={(e) => setNewBriefDescription(e.target.value)}
                      rows={2}
                    />
                    <Button
                      size='sm'
                      onClick={() =>
                        newBriefTitle &&
                        newBriefDescription &&
                        createBriefMutation.mutate({
                          categoryId: category.id,
                          title: newBriefTitle,
                          description: newBriefDescription,
                        })
                      }
                      disabled={
                        !newBriefTitle ||
                        !newBriefDescription ||
                        createBriefMutation.isPending
                      }
                    >
                      {createBriefMutation.isPending
                        ? 'Adding...'
                        : 'Add Brief'}
                    </Button>
                  </div>
                </div>
              </div>
            ))}

            {!challenge.categories?.length && (
              <div className='py-8 text-center text-muted-foreground'>
                No categories added yet. Add a category above to get started.
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
