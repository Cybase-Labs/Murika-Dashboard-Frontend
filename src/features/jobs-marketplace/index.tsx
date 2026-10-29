import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  closeOpportunity,
  getOpportunityById,
  getPaginatedOpportunities,
  publishOpportunity,
  softDeleteOpportunity,
} from '@/api/opportunities'
import {
  getCreativeCategoriesList,
  getPaginatedSkills,
  getProfileById,
} from '@/api/portfolio'
import {
  EOpportunityEmploymentType,
  EOpportunitySortBy,
  EOpportunityStatus,
  EOpportunityTargetAudience,
} from '@/api/types/opportunities'
import type {
  OpportunitiesFiltersDTO,
  OpportunityDTO,
} from '@/api/types/opportunities'
import type { CreativeCategoryDTO, SkillDTO } from '@/api/types/portfolio'
import { OpportunityWizard } from '@/features/jobs-marketplace/components/opportunity-wizard'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { DataPagination } from '@/components/pagination/pagination'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Calendar } from '@/components/ui/calendar'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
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
import { OpportunityStatusBadge } from '@/features/jobs-marketplace/components/opportunity-status-badge'
import { sanitizeHtml } from '@/lib/sanitize-html'
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  List,
  PenBoxIcon,
  Plus,
  Trash2,
  UsersRound,
  XCircle,
} from 'lucide-react'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'

const formatEnumLabel = (value?: string) =>
  value
    ? value
        .split('_')
        .join(' ')
        .toLowerCase()
        .replace(/\b\w/g, (char: string) => char.toUpperCase())
    : 'N/A'

const asString = (value: unknown, fallback = '') =>
  typeof value === 'string' ? value : fallback

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const asNumber = (value: unknown) => {
  if (typeof value === 'number' && Number.isFinite(value)) return value

  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }

  return undefined
}

const getPostedByAccountName = (
  opportunity: OpportunityDTO,
  profileNamesById: Record<string, string>
) => {
  const data = opportunity as Record<string, unknown>
  const profileId = asString(data.client_profile_id)

  if (profileId && profileNamesById[profileId]) return profileNamesById[profileId]

  const directName =
    asString(data.posted_by_name) ||
    asString(data.created_by_name) ||
    asString(data.creator_name) ||
    asString(data.account_name) ||
    asString(data.posted_by) ||
    asString(data.created_by)

  if (directName) return directName

  const companyName =
    asString(data.company_name) || asString(data.hiring_company_name)

  if (companyName) return companyName

  const candidateObjects = [
    data.created_by,
    data.posted_by,
    data.account,
    data.profile,
  ]

  for (const candidate of candidateObjects) {
    if (!isRecord(candidate)) continue

    const nestedName =
      asString(candidate.full_name) ||
      asString(candidate.display_name) ||
      asString(candidate.name)

    if (nestedName) return nestedName
  }

  return 'Unknown account'
}

const SafeHtmlPreview = ({
  html,
  fallback = 'N/A',
}: {
  html?: string
  fallback?: string
}) => {
  const safeHtml = sanitizeHtml(asString(html))

  if (!safeHtml.trim()) {
    return <p className='text-sm'>{fallback}</p>
  }

  return (
    <div
      className='text-sm [&_a]:text-primary [&_a]:underline [&_li]:ms-5 [&_li]:list-disc [&_p]:mb-2'
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  )
}

export function JobsMarketplacePage() {
  const queryClient = useQueryClient()

  const [filters, setFilters] = useState<OpportunitiesFiltersDTO>({
    page: 1,
    limit: 20,
    sort_by: EOpportunitySortBy.NEWEST,
  })

  const [selectedOpportunity, setSelectedOpportunity] =
    useState<OpportunityDTO | null>(null)

  const [openDeleteDialog, setOpenDeleteDialog] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [advancedFiltersOpen, setAdvancedFiltersOpen] = useState(false)

  const [viewOpen, setViewOpen] = useState(false)
  const [viewOpportunityId, setViewOpportunityId] = useState('')
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list')
  const [calendarDate, setCalendarDate] = useState<Date | undefined>(new Date())

  const [editOpen, setEditOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)

  const softDeleteMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      softDeleteOpportunity(id, reason),
    onSuccess: () => {
      toast.success('Opportunity removed successfully.')
      setOpenDeleteDialog(false)
      setSelectedOpportunity(null)
      queryClient.invalidateQueries({ queryKey: ['opportunities'] })
    },
  })

  const publishMutation = useMutation({
    mutationFn: publishOpportunity,
    onSuccess: () => {
      toast.success('Opportunity published successfully.')
      queryClient.invalidateQueries({ queryKey: ['opportunities'] })
    },
  })

  const closeMutation = useMutation({
    mutationFn: closeOpportunity,
    onSuccess: () => {
      toast.success('Opportunity closed successfully.')
      queryClient.invalidateQueries({ queryKey: ['opportunities'] })
    },
  })

  const opportunitiesQuery = useQuery({
    queryKey: ['opportunities', filters],
    queryFn: () => getPaginatedOpportunities(filters),
  })

  const skillsQuery = useQuery({
    queryKey: ['skills', 'filter-options'],
    queryFn: async () => {
      const firstPage = await getPaginatedSkills(1, 50)
      const totalPages = Math.max(firstPage.totalPages ?? 1, 1)

      if (totalPages === 1) return firstPage.data ?? []

      const remainingPages = await Promise.all(
        Array.from({ length: totalPages - 1 }, (_, index) =>
          getPaginatedSkills(index + 2, 50)
        )
      )

      return [
        ...(firstPage.data ?? []),
        ...remainingPages.flatMap((page) => page.data ?? []),
      ]
    },
  })

  const categoriesQuery = useQuery({
    queryKey: ['opportunity-categories', 'filter-options'],
    queryFn: async () => {
      const response = await getCreativeCategoriesList()
      return response.data ?? []
    },
  })

  const viewOpportunityQuery = useQuery({
    queryKey: ['opportunity', 'view', viewOpportunityId],
    queryFn: () => getOpportunityById(viewOpportunityId),
    enabled: viewOpen && !!viewOpportunityId,
  })

  const editOpportunityQuery = useQuery({
    queryKey: ['opportunity', 'edit', selectedOpportunity?.id],
    queryFn: () => getOpportunityById(String(selectedOpportunity?.id)),
    enabled: editOpen && !!selectedOpportunity?.id,
  })

  const opportunities = opportunitiesQuery.data?.data ?? []

  const clientProfileIds = useMemo(
    () =>
      Array.from(
        new Set(
          opportunities
            .map((opportunity) =>
              asString((opportunity as Record<string, unknown>).client_profile_id)
            )
            .filter(Boolean)
        )
      ),
    [opportunities]
  )

  const clientProfileQueries = useQueries({
    queries: clientProfileIds.map((profileId) => ({
      queryKey: ['profile', profileId],
      queryFn: () => getProfileById(profileId),
      enabled: !!profileId,
      staleTime: 5 * 60 * 1000,
    })),
  })

  const profileNamesById = useMemo(() => {
    const map: Record<string, string> = {}

    clientProfileQueries.forEach((query, index) => {
      const profileId = clientProfileIds[index]
      const profile = query.data?.data

      if (!profileId || !profile) return

      const displayName =
        asString(profile.official_name) ||
        asString(profile.stage_name) ||
        asString(profile.username)

      if (displayName) {
        map[profileId] = displayName
      }
    })

    return map
  }, [clientProfileIds, clientProfileQueries])

  const availableSkills = useMemo(
    () =>
      (skillsQuery.data ?? [])
        .map((skill: SkillDTO) => skill.skill_name)
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b)),
    [skillsQuery.data]
  )

  const availableCategories = useMemo(
    () =>
      (categoriesQuery.data ?? [])
        .map((category: CreativeCategoryDTO) => ({
          id: category.id,
          name: category.category_name,
        }))
        .filter((category) => category.id && category.name)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [categoriesQuery.data]
  )

  const selectedSkillNames = useMemo(
    () =>
      (filters.skills ?? '')
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean),
    [filters.skills]
  )

  const selectedCategoryIds = useMemo(
    () =>
      (filters.category_ids ?? '')
        .split(',')
        .map((categoryId) => categoryId.trim())
        .filter(Boolean),
    [filters.category_ids]
  )

  const selectedCategories = useMemo(
    () =>
      selectedCategoryIds.map((id) => ({
        id,
        name: availableCategories.find((category) => category.id === id)?.name ?? id,
      })),
    [availableCategories, selectedCategoryIds]
  )

  const updateFilter = <K extends keyof OpportunitiesFiltersDTO>(
    key: K,
    value: OpportunitiesFiltersDTO[K]
  ) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: key === 'page' ? (value as number) : 1,
    }))
  }

  const resetFilters = () => {
    setFilters({
      page: 1,
      limit: 20,
      sort_by: EOpportunitySortBy.NEWEST,
    })
  }

  const openDelete = (opportunity: OpportunityDTO) => {
    setSelectedOpportunity(opportunity)
    setOpenDeleteDialog(true)
  }

  const openView = (opportunity: OpportunityDTO) => {
    setViewOpportunityId(opportunity.id)
    setViewOpen(true)
  }

  const openEdit = (opportunity: OpportunityDTO) => {
    setSelectedOpportunity(opportunity)
    setEditOpen(true)
  }

  const toggleSkillFilter = (skillName: string) => {
    const nextSkills = selectedSkillNames.includes(skillName)
      ? selectedSkillNames.filter((skill) => skill !== skillName)
      : [...selectedSkillNames, skillName]

    updateFilter('skills', nextSkills.length ? nextSkills.join(',') : undefined)
  }

  const toggleCategoryFilter = (categoryId: string) => {
    const nextCategoryIds = selectedCategoryIds.includes(categoryId)
      ? selectedCategoryIds.filter((id) => id !== categoryId)
      : [...selectedCategoryIds, categoryId]

    updateFilter(
      'category_ids',
      nextCategoryIds.length ? nextCategoryIds.join(',') : undefined
    )
  }

  const formatDate = (value: unknown) => {
    if (typeof value !== 'string' || value.length === 0) return 'N/A'

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return 'N/A'

    return Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date)
  }

  const formatBudgetRange = (min: unknown, max: unknown) => {
    const minValue = asNumber(min)
    const maxValue = asNumber(max)

    if (minValue === undefined && maxValue === undefined) return 'N/A'

    return `${minValue ?? 0} - ${maxValue ?? 0}`
  }

  const viewOpportunity = viewOpportunityQuery.data?.data

  const toDateKey = (value?: string) => {
    if (!value) return ''

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return ''

    const y = date.getFullYear()
    const m = `${date.getMonth() + 1}`.padStart(2, '0')
    const d = `${date.getDate()}`.padStart(2, '0')

    return `${y}-${m}-${d}`
  }

  const selectedCalendarKey = calendarDate
    ? toDateKey(calendarDate.toISOString())
    : ''

  const opportunitiesOnSelectedDate = opportunities.filter(
    (item) => toDateKey(asString(item.created_at)) === selectedCalendarKey
  )

  const opportunitiesCurrentPage = filters.page ?? 1
  const opportunitiesTotalPages = Math.max(opportunitiesQuery.data?.totalPages ?? 1, 1)

  return (
    <>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main fixed className='flex flex-1 flex-col gap-5 overflow-y-auto overflow-x-hidden sm:gap-6'>
        <div className='flex flex-col gap-4 rounded-2xl border border-border/70 bg-background px-5 py-5 shadow-sm sm:flex-row sm:items-start sm:justify-between'>
          <div>
            <h1 className='text-xl font-semibold tracking-tight text-foreground'>
              All opportunities
            </h1>
            <p className='mt-1 text-sm text-muted-foreground'>
              Browse opportunities, view full details, and manage updates from one
              table.
            </p>
          </div>

          <Button
            onClick={() => setCreateOpen(true)}
            className='h-11 w-full rounded-xl px-5 font-medium shadow-sm sm:w-auto'
          >
            <Plus className='me-2 h-4 w-4' />
            Post Opportunity
          </Button>
        </div>

        <Card className='relative z-20 overflow-visible rounded-2xl border border-border/70 bg-background shadow-sm'>
          <CardHeader className='border-b border-border/60 pb-4'>
            <div className='flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between'>
              <div>
                <CardTitle className='text-base font-semibold'>
                  Opportunity Filters
                </CardTitle>
                <p className='mt-1 text-xs text-muted-foreground'>
                  Use quick filters first, then open advanced filters when needed.
                </p>
              </div>

              <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
                <Input
                  placeholder='Search opportunities...'
                  value={filters.keyword ?? ''}
                  onChange={(e) =>
                    updateFilter('keyword', e.target.value || undefined)
                  }
                  className='h-10 w-full rounded-xl sm:w-[280px]'
                />

                <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
                  <CollapsibleTrigger asChild>
                    <Button variant='outline' size='sm' className='h-10 rounded-xl'>
                      {filtersOpen ? 'Hide Filters' : 'Show Filters'}
                      {filtersOpen ? (
                        <ChevronUp className='ms-2 h-4 w-4' />
                      ) : (
                        <ChevronDown className='ms-2 h-4 w-4' />
                      )}
                    </Button>
                  </CollapsibleTrigger>
                </Collapsible>

                <div className='flex items-center gap-1 rounded-xl border border-border/70 bg-muted/30 p-1'>
                  <Button
                    variant={viewMode === 'list' ? 'default' : 'ghost'}
                    size='sm'
                    className='h-8 rounded-lg gap-1.5'
                    onClick={() => setViewMode('list')}
                  >
                    <List size={14} />
                    List
                  </Button>

                  <Button
                    variant={viewMode === 'calendar' ? 'default' : 'ghost'}
                    size='sm'
                    className='h-8 rounded-lg gap-1.5'
                    onClick={() => setViewMode('calendar')}
                  >
                    <CalendarDays size={14} />
                    Calendar
                  </Button>
                </div>
              </div>
            </div>
          </CardHeader>

          <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
            <CollapsibleContent>
              <CardContent className='space-y-4 px-4 pb-4 pt-4'>
                <div className='grid gap-3 md:grid-cols-2 xl:grid-cols-4'>
                  <div className='rounded-xl border border-border/70 bg-muted/20 p-3'>
                    <Label>Status</Label>
                    <Select
                      value={filters.status ?? 'all'}
                      onValueChange={(value) =>
                        updateFilter(
                          'status',
                          value === 'all'
                            ? undefined
                            : (value as `${EOpportunityStatus}`)
                        )
                      }
                    >
                      <SelectTrigger className='mt-2 rounded-xl'>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='all'>All</SelectItem>
                        {Object.values(EOpportunityStatus).map((value) => (
                          <SelectItem key={value} value={value}>
                            {formatEnumLabel(value)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className='rounded-xl border border-border/70 bg-muted/20 p-3'>
                    <Label>Target Audience</Label>
                    <Select
                      value={filters.target_audience ?? 'all'}
                      onValueChange={(value) =>
                        updateFilter(
                          'target_audience',
                          value === 'all'
                            ? undefined
                            : (value as `${EOpportunityTargetAudience}`)
                        )
                      }
                    >
                      <SelectTrigger className='mt-2 rounded-xl'>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='all'>All</SelectItem>
                        {Object.values(EOpportunityTargetAudience).map((value) => (
                          <SelectItem key={value} value={value}>
                            {formatEnumLabel(value)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className='rounded-xl border border-border/70 bg-muted/20 p-3'>
                    <Label>Sort By</Label>
                    <Select
                      value={filters.sort_by ?? EOpportunitySortBy.NEWEST}
                      onValueChange={(value) =>
                        updateFilter('sort_by', value as `${EOpportunitySortBy}`)
                      }
                    >
                      <SelectTrigger className='mt-2 rounded-xl'>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(EOpportunitySortBy).map((value) => (
                          <SelectItem key={value} value={value}>
                            {formatEnumLabel(value)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className='flex items-end'>
                    <Button
                      variant='outline'
                      onClick={resetFilters}
                      className='h-10 w-full rounded-xl'
                    >
                      Reset Filters
                    </Button>
                  </div>
                </div>

                <Collapsible
                  open={advancedFiltersOpen}
                  onOpenChange={setAdvancedFiltersOpen}
                >
                  <div className='flex flex-col gap-2 rounded-xl border border-border/70 bg-muted/10 px-3 py-3 sm:flex-row sm:items-center sm:justify-between'>
                    <p className='text-xs text-muted-foreground'>
                      Advanced filters help with precise targeting.
                    </p>

                    <CollapsibleTrigger asChild>
                      <Button variant='ghost' size='sm' className='h-8 rounded-lg px-2'>
                        {advancedFiltersOpen ? 'Hide advanced' : 'Show advanced'}
                        {advancedFiltersOpen ? (
                          <ChevronUp className='ms-2 h-3.5 w-3.5' />
                        ) : (
                          <ChevronDown className='ms-2 h-3.5 w-3.5' />
                        )}
                      </Button>
                    </CollapsibleTrigger>
                  </div>

                  <CollapsibleContent className='mt-3'>
                    <div className='grid gap-3 md:grid-cols-2 xl:grid-cols-4'>
                      <div className='rounded-xl border border-border/70 bg-muted/20 p-3'>
                        <Label>Employment Type</Label>
                        <Select
                          value={filters.employment_type ?? 'all'}
                          onValueChange={(value) =>
                            updateFilter(
                              'employment_type',
                              value === 'all'
                                ? undefined
                                : (value as `${EOpportunityEmploymentType}`)
                            )
                          }
                        >
                          <SelectTrigger className='mt-2 rounded-xl'>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value='all'>All</SelectItem>
                            {Object.values(EOpportunityEmploymentType).map((value) => (
                              <SelectItem key={value} value={value}>
                                {formatEnumLabel(value)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className='rounded-xl border border-border/70 bg-muted/20 p-3'>
                        <Label>Has Budget</Label>
                        <Select
                          value={
                            filters.has_budget === undefined
                              ? 'all'
                              : String(filters.has_budget)
                          }
                          onValueChange={(value) =>
                            updateFilter(
                              'has_budget',
                              value === 'all' ? undefined : value === 'true'
                            )
                          }
                        >
                          <SelectTrigger className='mt-2 rounded-xl'>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value='all'>All</SelectItem>
                            <SelectItem value='true'>Yes</SelectItem>
                            <SelectItem value='false'>No</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className='rounded-xl border border-border/70 bg-muted/20 p-3'>
                        <Label>Is Volunteer</Label>
                        <Select
                          value={
                            filters.is_volunteer === undefined
                              ? 'all'
                              : String(filters.is_volunteer)
                          }
                          onValueChange={(value) =>
                            updateFilter(
                              'is_volunteer',
                              value === 'all' ? undefined : value === 'true'
                            )
                          }
                        >
                          <SelectTrigger className='mt-2 rounded-xl'>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value='all'>All</SelectItem>
                            <SelectItem value='true'>Yes</SelectItem>
                            <SelectItem value='false'>No</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className='rounded-xl border border-border/70 bg-muted/20 p-3'>
                        <Label>City</Label>
                        <Input
                          className='mt-2 rounded-xl'
                          placeholder='City'
                          value={filters.city ?? ''}
                          onChange={(e) =>
                            updateFilter('city', e.target.value || undefined)
                          }
                        />
                      </div>

                      <div className='rounded-xl border border-border/70 bg-muted/20 p-3'>
                        <Label>Min Budget</Label>
                        <Input
                          className='mt-2 rounded-xl'
                          type='number'
                          placeholder='5000'
                          value={filters.min_budget ?? ''}
                          onChange={(e) =>
                            updateFilter(
                              'min_budget',
                              e.target.value ? Number(e.target.value) : undefined
                            )
                          }
                        />
                      </div>

                      <div className='rounded-xl border border-border/70 bg-muted/20 p-3'>
                        <Label>Max Budget</Label>
                        <Input
                          className='mt-2 rounded-xl'
                          type='number'
                          placeholder='10000'
                          value={filters.max_budget ?? ''}
                          onChange={(e) =>
                            updateFilter(
                              'max_budget',
                              e.target.value ? Number(e.target.value) : undefined
                            )
                          }
                        />
                      </div>

                      <div className='rounded-xl border border-border/70 bg-muted/20 p-3'>
                        <Label>Date From</Label>
                        <Input
                          className='mt-2 rounded-xl'
                          type='date'
                          value={filters.date_from ?? ''}
                          onChange={(e) =>
                            updateFilter('date_from', e.target.value || undefined)
                          }
                        />
                      </div>

                      <div className='rounded-xl border border-border/70 bg-muted/20 p-3'>
                        <Label>Date To</Label>
                        <Input
                          className='mt-2 rounded-xl'
                          type='date'
                          value={filters.date_to ?? ''}
                          onChange={(e) =>
                            updateFilter('date_to', e.target.value || undefined)
                          }
                        />
                      </div>

                      <div className='rounded-xl border border-border/70 bg-muted/20 p-3'>
                        <Label>Categories</Label>
                        <DropdownMenu modal={false}>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant='outline'
                              className='mt-2 w-full justify-between rounded-xl font-normal'
                            >
                              {selectedCategoryIds.length > 0
                                ? `${selectedCategoryIds.length} selected`
                                : 'Select categories'}
                              <ChevronDown size={16} className='text-muted-foreground' />
                            </Button>
                          </DropdownMenuTrigger>

                          <DropdownMenuContent
                            align='start'
                            className='z-50 max-h-[320px] w-[280px] overflow-y-auto'
                          >
                            {categoriesQuery.isLoading ? (
                              <DropdownMenuItem disabled>
                                Loading categories...
                              </DropdownMenuItem>
                            ) : categoriesQuery.isError ? (
                              <DropdownMenuItem disabled>
                                Could not load categories
                              </DropdownMenuItem>
                            ) : availableCategories.length === 0 ? (
                              <DropdownMenuItem disabled>
                                No categories available
                              </DropdownMenuItem>
                            ) : (
                              availableCategories.map((category) => (
                                <DropdownMenuCheckboxItem
                                  key={category.id}
                                  checked={selectedCategoryIds.includes(category.id)}
                                  onCheckedChange={() =>
                                    toggleCategoryFilter(category.id)
                                  }
                                  onSelect={(event) => event.preventDefault()}
                                >
                                  {category.name}
                                </DropdownMenuCheckboxItem>
                              ))
                            )}

                            {selectedCategoryIds.length > 0 && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() =>
                                    updateFilter('category_ids', undefined)
                                  }
                                >
                                  Clear selected categories
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>

                        {selectedCategories.length > 0 && (
                          <div className='mt-2 flex flex-wrap gap-1.5'>
                            {selectedCategories.map((category) => (
                              <Badge
                                key={category.id}
                                variant='secondary'
                                className='flex items-center gap-1 rounded-lg pe-1'
                              >
                                <span className='max-w-[150px] truncate'>
                                  {category.name}
                                </span>
                                <button
                                  type='button'
                                  className='rounded-sm px-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground'
                                  onClick={() => toggleCategoryFilter(category.id)}
                                  aria-label={`Remove ${category.name}`}
                                >
                                  x
                                </button>
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className='rounded-xl border border-border/70 bg-muted/20 p-3'>
                        <Label>Skills</Label>
                        <DropdownMenu modal={false}>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant='outline'
                              className='mt-2 w-full justify-between rounded-xl font-normal'
                            >
                              {selectedSkillNames.length > 0
                                ? `${selectedSkillNames.length} selected`
                                : 'Select skills'}
                              <ChevronDown size={16} className='text-muted-foreground' />
                            </Button>
                          </DropdownMenuTrigger>

                          <DropdownMenuContent
                            align='start'
                            className='z-50 max-h-[320px] w-[280px] overflow-y-auto'
                          >
                            {skillsQuery.isLoading ? (
                              <DropdownMenuItem disabled>
                                Loading skills...
                              </DropdownMenuItem>
                            ) : skillsQuery.isError ? (
                              <DropdownMenuItem disabled>
                                Could not load skills
                              </DropdownMenuItem>
                            ) : availableSkills.length === 0 ? (
                              <DropdownMenuItem disabled>
                                No skills available
                              </DropdownMenuItem>
                            ) : (
                              availableSkills.map((skillName) => (
                                <DropdownMenuCheckboxItem
                                  key={skillName}
                                  checked={selectedSkillNames.includes(skillName)}
                                  onCheckedChange={() =>
                                    toggleSkillFilter(skillName)
                                  }
                                  onSelect={(event) => event.preventDefault()}
                                >
                                  {skillName}
                                </DropdownMenuCheckboxItem>
                              ))
                            )}

                            {selectedSkillNames.length > 0 && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => updateFilter('skills', undefined)}
                                >
                                  Clear selected skills
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>

        <div className='space-y-4'>
          {viewMode === 'list' ? (
            <>
              <div className='overflow-hidden rounded-2xl border border-border/70 bg-background shadow-sm'>
                <div className='w-full overflow-x-auto'>
                  <Table className='min-w-[1100px]'>
                    <TableHeader>
                      <TableRow className='bg-muted/30 hover:bg-muted/30'>
                        <TableHead className='w-[48px]'>
                          <Checkbox aria-label='Select all opportunities' />
                        </TableHead>
                        <TableHead className='min-w-[300px]'>Name</TableHead>
                        <TableHead className='min-w-[220px]'>Status</TableHead>
                        <TableHead className='min-w-[320px]'>Audience</TableHead>
                        <TableHead className='min-w-[220px]'>Analytics</TableHead>
                        <TableHead className='min-w-[180px] text-right'>
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {opportunitiesQuery.isLoading ? (
                        <TableRow>
                          <TableCell colSpan={6} className='h-32 text-center'>
                            Loading opportunities...
                          </TableCell>
                        </TableRow>
                      ) : opportunities.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} className='h-32 text-center'>
                            No opportunities found.
                          </TableCell>
                        </TableRow>
                      ) : (
                        opportunities.map((opportunity) => (
                          <TableRow
                            key={opportunity.id}
                            className='h-20 hover:bg-muted/20'
                          >
                            <TableCell>
                              <Checkbox
                                aria-label={`Select ${String(
                                  opportunity.title ?? 'opportunity'
                                )}`}
                              />
                            </TableCell>

                            <TableCell className='font-medium'>
                              <p className='text-[15px] font-semibold text-foreground'>
                                {String(opportunity.title ?? 'Untitled')}
                              </p>
                              <p className='text-xs text-muted-foreground'>
                                Regular opportunity
                              </p>
                              <p className='mt-1 text-xs text-muted-foreground'>
                                Last edited{' '}
                                {formatDate(
                                  opportunity.updated_at || opportunity.created_at
                                )}
                              </p>
                            </TableCell>

                            <TableCell>
                              <div className='space-y-1'>
                                <OpportunityStatusBadge
                                  status={asString(opportunity.status)}
                                />
                                {getPostedByAccountName(
                                  opportunity,
                                  profileNamesById
                                ) !== 'Unknown account' && (
                                  <p className='text-xs text-muted-foreground'>
                                    Posted by{' '}
                                    {getPostedByAccountName(
                                      opportunity,
                                      profileNamesById
                                    )}
                                  </p>
                                )}
                                <p className='text-xs text-muted-foreground'>
                                  {formatDate(opportunity.created_at)}
                                </p>
                              </div>
                            </TableCell>

                            <TableCell>
                              <p className='font-medium text-foreground'>
                                {String(
                                  opportunity.company_name ??
                                    opportunity.hiring_company_name ??
                                    '-'
                                )}
                              </p>
                              <p className='text-xs text-muted-foreground'>
                                {new Intl.NumberFormat().format(
                                  asNumber(
                                    (
                                      opportunity as Record<string, unknown>
                                    ).applications_count
                                  ) ?? 0
                                )}{' '}
                                recipients
                              </p>
                            </TableCell>

                            <TableCell>
                              <div className='space-y-1 text-sm'>
                                <p>
                                  {formatBudgetRange(
                                    opportunity.budget_min,
                                    opportunity.budget_max
                                  )}{' '}
                                  {String(opportunity.budget_currency ?? 'RWF')}
                                </p>
                                <p className='text-xs text-muted-foreground'>
                                  Deadline{' '}
                                  {formatDate(
                                    opportunity.application_deadline ||
                                      opportunity.deadline
                                  )}
                                </p>
                              </div>
                            </TableCell>

                            <TableCell className='text-right'>
                              <div className='flex justify-end gap-2'>
                                <Link
                                  to='/jobs-marketplace/$opportunityId/applications'
                                  params={{ opportunityId: opportunity.id }}
                                  className='inline-flex'
                                >
                                  <Button
                                    variant='outline'
                                    size='sm'
                                    className='rounded-xl gap-1.5'
                                  >
                                    <UsersRound size={14} />
                                    View report
                                  </Button>
                                </Link>

                                <DropdownMenu modal={false}>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant='ghost'
                                      className='flex h-8 w-8 rounded-xl p-0 data-[state=open]:bg-muted'
                                    >
                                      <DotsHorizontalIcon className='h-4 w-4' />
                                      <span className='sr-only'>Open menu</span>
                                    </Button>
                                  </DropdownMenuTrigger>

                                  <DropdownMenuContent align='end' className='z-50 w-52'>
                                    <DropdownMenuItem
                                      onClick={() => openView(opportunity)}
                                    >
                                      View
                                      <DropdownMenuShortcut>
                                        <Eye size={16} />
                                      </DropdownMenuShortcut>
                                    </DropdownMenuItem>

                                    <DropdownMenuItem
                                      onClick={() => openEdit(opportunity)}
                                    >
                                      Edit
                                      <DropdownMenuShortcut>
                                        <PenBoxIcon size={16} />
                                      </DropdownMenuShortcut>
                                    </DropdownMenuItem>

                                    <DropdownMenuSeparator />

                                    <DropdownMenuItem
                                      className='text-emerald-600 focus:text-emerald-700'
                                      disabled={publishMutation.isPending}
                                      onClick={() =>
                                        publishMutation.mutate(opportunity.id)
                                      }
                                    >
                                      Publish
                                      <DropdownMenuShortcut>
                                        <CheckCircle2 size={16} />
                                      </DropdownMenuShortcut>
                                    </DropdownMenuItem>

                                    <DropdownMenuItem
                                      className='text-amber-600 focus:text-amber-700'
                                      disabled={closeMutation.isPending}
                                      onClick={() =>
                                        closeMutation.mutate(opportunity.id)
                                      }
                                    >
                                      Close
                                      <DropdownMenuShortcut>
                                        <XCircle size={16} />
                                      </DropdownMenuShortcut>
                                    </DropdownMenuItem>

                                    <DropdownMenuSeparator />

                                    <DropdownMenuItem
                                      className='text-red-600 focus:text-red-700'
                                      onClick={() => openDelete(opportunity)}
                                    >
                                      Remove (Soft Delete)
                                      <DropdownMenuShortcut>
                                        <Trash2 size={16} />
                                      </DropdownMenuShortcut>
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <div className='space-y-2'>
                <p className='text-sm text-muted-foreground'>
                  Showing {opportunities.length} of{' '}
                  {opportunitiesQuery.data?.total ?? opportunities.length} items
                </p>
                <DataPagination
                  pagination={{
                    currentPage: opportunitiesCurrentPage,
                    totalPages: opportunitiesTotalPages,
                    hasPreviousPage: Boolean(opportunitiesQuery.data?.hasPrevPage),
                    hasNextPage: Boolean(opportunitiesQuery.data?.hasNextPage),
                    setPageIndex: (index) => updateFilter('page', index + 1),
                    previousPage: () =>
                      updateFilter(
                        'page',
                        Math.max(opportunitiesCurrentPage - 1, 1)
                      ),
                    nextPage: () =>
                      updateFilter('page', opportunitiesCurrentPage + 1),
                  }}
                />
              </div>
            </>
          ) : (
            <div className='grid gap-4 lg:grid-cols-[380px_minmax(0,1fr)]'>
              <div className='rounded-2xl border bg-muted/20 p-3'>
                <Calendar
                  mode='single'
                  selected={calendarDate}
                  onSelect={setCalendarDate}
                  className='w-full'
                />
              </div>

              <div className='space-y-3 rounded-2xl border bg-muted/20 p-4'>
                <div>
                  <p className='text-sm font-medium'>
                    Jobs on{' '}
                    {calendarDate
                      ? formatDate(calendarDate.toISOString())
                      : 'selected date'}
                  </p>
                  <p className='text-xs text-muted-foreground'>
                    Found {opportunitiesOnSelectedDate.length} opportunity(ies).
                  </p>
                </div>

                {opportunitiesOnSelectedDate.length === 0 ? (
                  <p className='text-sm text-muted-foreground'>
                    No opportunities were created on this date.
                  </p>
                ) : (
                  <div className='space-y-2'>
                    {opportunitiesOnSelectedDate.map((opportunity) => (
                      <div
                        key={opportunity.id}
                        className='flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-background/70 p-3'
                      >
                        <div className='min-w-0'>
                          <p className='truncate text-sm font-medium'>
                            {opportunity.title || 'Untitled'}
                          </p>
                          <p className='text-xs text-muted-foreground'>
                            {String(
                              opportunity.company_name ||
                                opportunity.hiring_company_name ||
                                'Unknown company'
                            )}
                            {' · '}
                            {formatDate(opportunity.created_at)}
                          </p>
                        </div>

                        <Link
                          to='/jobs-marketplace/$opportunityId/applications'
                          params={{ opportunityId: opportunity.id }}
                        >
                          <Button size='sm' variant='outline' className='rounded-xl'>
                            View applications
                          </Button>
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <ConfirmDialog
          open={openDeleteDialog}
          onOpenChange={setOpenDeleteDialog}
          title='Remove opportunity'
          desc={
            <div>
              This action removes{' '}
              <span className='font-semibold'>
                {String(selectedOpportunity?.title ?? 'this opportunity')}
              </span>{' '}
              using a soft delete.
            </div>
          }
          confirmText='Remove'
          destructive
          isLoading={softDeleteMutation.isPending}
          handleConfirm={() => {
            if (!selectedOpportunity?.id) return
            softDeleteMutation.mutate({ id: selectedOpportunity.id })
          }}
        />

        <Dialog open={viewOpen} onOpenChange={setViewOpen}>
          <DialogContent className='sm:max-w-[760px]'>
            <DialogHeader>
              <DialogTitle className='flex items-center gap-2'>
                <Eye className='h-5 w-5 text-primary' />
                Opportunity Details
              </DialogTitle>
              <DialogDescription>
                Full details for the selected opportunity.
              </DialogDescription>
            </DialogHeader>

            {viewOpportunityQuery.isLoading ? (
              <p className='text-sm text-muted-foreground'>
                Loading opportunity details...
              </p>
            ) : !viewOpportunity ? (
              <p className='text-sm text-muted-foreground'>
                Could not load opportunity details.
              </p>
            ) : (
              <ScrollArea className='max-h-[70vh] pr-3'>
                <div className='space-y-3'>
                  <div className='rounded-lg border bg-muted/20 p-3'>
                    <p className='text-xs text-muted-foreground'>Title</p>
                    <p className='font-semibold'>
                      {asString(viewOpportunity.title, 'N/A')}
                    </p>
                    <div className='mt-2 flex flex-wrap gap-2'>
                      <OpportunityStatusBadge
                        status={asString(viewOpportunity.status)}
                      />
                      <Badge variant='outline'>
                        {formatEnumLabel(
                          asString(viewOpportunity.opportunity_type, 'N/A')
                        )}
                      </Badge>
                      <Badge variant='outline'>
                        {formatEnumLabel(
                          asString(viewOpportunity.work_location, 'N/A')
                        )}
                      </Badge>
                    </div>
                  </div>

                  <div className='grid gap-3 md:grid-cols-2'>
                    <div className='rounded-lg border bg-muted/20 p-3'>
                      <p className='text-xs text-muted-foreground'>
                        Company Name
                      </p>
                      <p className='font-medium'>
                        {asString(
                          viewOpportunity.company_name ||
                            viewOpportunity.hiring_company_name,
                          'N/A'
                        )}
                      </p>
                    </div>

                    <div className='rounded-lg border bg-muted/20 p-3'>
                      <p className='text-xs text-muted-foreground'>Budget</p>
                      <p className='font-medium'>
                        {formatBudgetRange(
                          viewOpportunity.budget_min,
                          viewOpportunity.budget_max
                        )}{' '}
                        {asString(viewOpportunity.budget_currency, '')}
                      </p>
                    </div>

                    <div className='rounded-lg border bg-muted/20 p-3'>
                      <p className='text-xs text-muted-foreground'>Created</p>
                      <p className='font-medium'>
                        {formatDate(viewOpportunity.created_at)}
                      </p>
                    </div>

                    <div className='rounded-lg border bg-muted/20 p-3'>
                      <p className='text-xs text-muted-foreground'>Deadline</p>
                      <p className='font-medium'>
                        {formatDate(
                          viewOpportunity.application_deadline ||
                            viewOpportunity.deadline
                        )}
                      </p>
                    </div>
                  </div>

                  <div className='rounded-lg border bg-muted/20 p-3'>
                    <p className='text-xs text-muted-foreground'>Description</p>
                    <SafeHtmlPreview
                      html={asString(
                        viewOpportunity.job_description ||
                          viewOpportunity.description,
                        ''
                      )}
                    />
                  </div>

                  <div className='rounded-lg border bg-muted/20 p-3'>
                    <p className='text-xs text-muted-foreground'>
                      Responsibilities
                    </p>
                    <SafeHtmlPreview
                      html={asString(viewOpportunity.responsibilities, '')}
                    />
                  </div>

                  <div className='rounded-lg border bg-muted/20 p-3'>
                    <p className='text-xs text-muted-foreground'>
                      Qualifications
                    </p>
                    <SafeHtmlPreview
                      html={asString(viewOpportunity.qualifications, '')}
                    />
                  </div>
                </div>
              </ScrollArea>
            )}

            <DialogFooter>
              <Button variant='outline' onClick={() => setViewOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog
          open={editOpen}
          onOpenChange={(open) => {
            setEditOpen(open)
            if (!open) setSelectedOpportunity(null)
          }}
        >
          <DialogContent className='max-h-[90vh] overflow-y-auto p-0 sm:max-w-[860px]'>
            {editOpportunityQuery.isLoading ? (
              <div className='flex items-center justify-center p-12'>
                <p className='text-sm text-muted-foreground'>
                  Loading opportunity data...
                </p>
              </div>
            ) : (
              <OpportunityWizard
                mode='edit'
                initialData={
                  editOpportunityQuery.data?.data ??
                  selectedOpportunity ??
                  undefined
                }
                onSuccess={() => setEditOpen(false)}
                onCancel={() => setEditOpen(false)}
              />
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className='max-h-[90vh] overflow-y-auto p-0 sm:max-w-[860px]'>
            <OpportunityWizard
              mode='create'
              onSuccess={() => {
                setCreateOpen(false)
                queryClient.invalidateQueries({ queryKey: ['opportunities'] })
              }}
              onCancel={() => setCreateOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </Main>
    </>
  )
}