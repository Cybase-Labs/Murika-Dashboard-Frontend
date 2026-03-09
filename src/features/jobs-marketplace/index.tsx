import { useMemo, useState } from 'react'
import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getPaginatedOpportunities, hardDeleteOpportunity } from '@/api/opportunities'
import { getPaginatedSkills } from '@/api/portfolio'
import {
  EOpportunityEmploymentType,
  EOpportunitySortBy,
  EOpportunityStatus,
  EOpportunityTargetAudience,
  EOpportunityType,
  EOpportunityWorkLocation,
  OpportunitiesFiltersDTO,
  OpportunityDTO,
} from '@/api/types/opportunities'
import { SkillDTO } from '@/api/types/portfolio'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ChevronDown, ChevronUp, PenBoxIcon, Trash2 } from 'lucide-react'

const formatEnumLabel = (value?: string) =>
  value ? value.split('_').join(' ').toLowerCase().replace(/\b\w/g, (char: string) => char.toUpperCase()) : 'N/A'

export function JobsMarketplacePage() {
  const queryClient = useQueryClient()
  const [filters, setFilters] = useState<OpportunitiesFiltersDTO>({
    page: 1,
    limit: 20,
    sort_by: EOpportunitySortBy.NEWEST,
  })
  const [selectedOpportunity, setSelectedOpportunity] = useState<OpportunityDTO | null>(null)
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const hardDeleteMutation = useMutation({
    mutationFn: hardDeleteOpportunity,
    onSuccess: () => {
      toast.success('Opportunity permanently deleted.')
      setOpenDeleteDialog(false)
      setSelectedOpportunity(null)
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
      // Mirror skills source data and aggregate across pages for filter options.
      const firstPage = await getPaginatedSkills(1, 50)
      const totalPages = Math.max(firstPage.totalPages ?? 1, 1)

      if (totalPages === 1) return firstPage.data ?? []

      const remainingPages = await Promise.all(
        Array.from({ length: totalPages - 1 }, (_, index) => getPaginatedSkills(index + 2, 50))
      )

      return [
        ...(firstPage.data ?? []),
        ...remainingPages.flatMap((page) => page.data ?? []),
      ]
    },
  })

  const opportunities = opportunitiesQuery.data?.data ?? []
  const availableSkills = useMemo(
    () => (skillsQuery.data ?? [])
      .map((skill: SkillDTO) => skill.skill_name)
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b)),
    [skillsQuery.data]
  )
  const selectedSkillNames = useMemo(
    () => (filters.skills ?? '').split(',').map((skill) => skill.trim()).filter(Boolean),
    [filters.skills]
  )
  const activeFilterCount = useMemo(
    () => Object.entries(filters).filter(([key, value]) => key !== 'page' && key !== 'limit' && value !== undefined && value !== '').length,
    [filters]
  )

  const updateFilter = <K extends keyof OpportunitiesFiltersDTO>(key: K, value: OpportunitiesFiltersDTO[K]) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: key === 'page' ? value as number : 1,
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

  const toggleSkillFilter = (skillName: string) => {
    const nextSkills = selectedSkillNames.includes(skillName)
      ? selectedSkillNames.filter((skill) => skill !== skillName)
      : [...selectedSkillNames, skillName]

    updateFilter('skills', nextSkills.length ? nextSkills.join(',') : undefined)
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
      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <div>
          <h1 className='text-lg font-semibold tracking-tight'>Marketplace</h1>
          <p className='text-foreground mt-1 text-sm'>
            Browse opportunities, apply filters, and manage row actions without manually entering IDs.
          </p>
        </div>

        <Card className='overflow-hidden border-border/60 bg-gradient-to-b from-background to-muted/20'>
          <CardHeader>
            <div className='flex items-center justify-between gap-2'>
              <CardTitle>Opportunity Filters</CardTitle>
              <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
                <CollapsibleTrigger asChild>
                  <Button variant='outline' size='sm'>
                    {filtersOpen ? 'Hide Filters' : 'Show Filters'}
                    {filtersOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </Button>
                </CollapsibleTrigger>
              </Collapsible>
            </div>
            <CardDescription>
              Enhanced search experience for <code>/api/v1/opportunities</code> with cleaner grouped controls.
            </CardDescription>
            <div className='mt-2 flex items-center gap-2 text-xs text-muted-foreground'>
              <span className='rounded-full border bg-background px-2 py-1'>Active filters: {activeFilterCount}</span>
              <span className='rounded-full border bg-background px-2 py-1'>Total opportunities: {opportunities.length}</span>
            </div>
          </CardHeader>
          <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
            <CollapsibleContent>
              <CardContent className='grid gap-3 md:grid-cols-2 xl:grid-cols-4'>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>Keyword</Label>
              <Input
                className='mt-2'
                placeholder='Search by title, description...'
                value={filters.keyword ?? ''}
                onChange={(e) => updateFilter('keyword', e.target.value || undefined)}
              />
            </div>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>Opportunity Type</Label>
              <Select value={filters.opportunity_type ?? 'all'} onValueChange={(value) => updateFilter('opportunity_type', value === 'all' ? undefined : value as `${EOpportunityType}`)}>
                <SelectTrigger className='mt-2'><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All</SelectItem>
                  {Object.values(EOpportunityType).map((value) => (
                    <SelectItem key={value} value={value}>{formatEnumLabel(value)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>Work Location</Label>
              <Select value={filters.work_location ?? 'all'} onValueChange={(value) => updateFilter('work_location', value === 'all' ? undefined : value as `${EOpportunityWorkLocation}`)}>
                <SelectTrigger className='mt-2'><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All</SelectItem>
                  {Object.values(EOpportunityWorkLocation).map((value) => (
                    <SelectItem key={value} value={value}>{formatEnumLabel(value)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>Status</Label>
              <Select value={filters.status ?? 'all'} onValueChange={(value) => updateFilter('status', value === 'all' ? undefined : value as `${EOpportunityStatus}`)}>
                <SelectTrigger className='mt-2'><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All</SelectItem>
                  {Object.values(EOpportunityStatus).map((value) => (
                    <SelectItem key={value} value={value}>{formatEnumLabel(value)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>Target Audience</Label>
              <Select value={filters.target_audience ?? 'all'} onValueChange={(value) => updateFilter('target_audience', value === 'all' ? undefined : value as `${EOpportunityTargetAudience}`)}>
                <SelectTrigger className='mt-2'><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All</SelectItem>
                  {Object.values(EOpportunityTargetAudience).map((value) => (
                    <SelectItem key={value} value={value}>{formatEnumLabel(value)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>Employment Type</Label>
              <Select value={filters.employment_type ?? 'all'} onValueChange={(value) => updateFilter('employment_type', value === 'all' ? undefined : value as `${EOpportunityEmploymentType}`)}>
                <SelectTrigger className='mt-2'><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All</SelectItem>
                  {Object.values(EOpportunityEmploymentType).map((value) => (
                    <SelectItem key={value} value={value}>{formatEnumLabel(value)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>Sort By</Label>
              <Select value={filters.sort_by ?? EOpportunitySortBy.NEWEST} onValueChange={(value) => updateFilter('sort_by', value as `${EOpportunitySortBy}`)}>
                <SelectTrigger className='mt-2'><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.values(EOpportunitySortBy).map((value) => (
                    <SelectItem key={value} value={value}>{formatEnumLabel(value)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>Has Budget</Label>
              <Select value={filters.has_budget === undefined ? 'all' : String(filters.has_budget)} onValueChange={(value) => updateFilter('has_budget', value === 'all' ? undefined : value === 'true')}>
                <SelectTrigger className='mt-2'><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All</SelectItem>
                  <SelectItem value='true'>Yes</SelectItem>
                  <SelectItem value='false'>No</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>Is Volunteer</Label>
              <Select value={filters.is_volunteer === undefined ? 'all' : String(filters.is_volunteer)} onValueChange={(value) => updateFilter('is_volunteer', value === 'all' ? undefined : value === 'true')}>
                <SelectTrigger className='mt-2'><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All</SelectItem>
                  <SelectItem value='true'>Yes</SelectItem>
                  <SelectItem value='false'>No</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>Min Budget</Label>
              <Input
                className='mt-2'
                type='number'
                placeholder='5000'
                value={filters.min_budget ?? ''}
                onChange={(e) => updateFilter('min_budget', e.target.value ? Number(e.target.value) : undefined)}
              />
            </div>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>Max Budget</Label>
              <Input
                className='mt-2'
                type='number'
                placeholder='10000'
                value={filters.max_budget ?? ''}
                onChange={(e) => updateFilter('max_budget', e.target.value ? Number(e.target.value) : undefined)}
              />
            </div>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>Category IDs</Label>
              <Input
                className='mt-2'
                placeholder='id1,id2'
                value={filters.category_ids ?? ''}
                onChange={(e) => updateFilter('category_ids', e.target.value || undefined)}
              />
            </div>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>Skills</Label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant='outline' className='mt-2 w-full justify-between font-normal'>
                    {selectedSkillNames.length > 0
                      ? `${selectedSkillNames.length} selected`
                      : 'Select skills'}
                    <ChevronDown size={16} className='text-muted-foreground' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='start' className='w-[280px]'>
                  {skillsQuery.isLoading ? (
                    <DropdownMenuItem disabled>Loading skills...</DropdownMenuItem>
                  ) : skillsQuery.isError ? (
                    <DropdownMenuItem disabled>Could not load skills</DropdownMenuItem>
                  ) : availableSkills.length === 0 ? (
                    <DropdownMenuItem disabled>No skills available</DropdownMenuItem>
                  ) : (
                    availableSkills.map((skillName) => (
                      <DropdownMenuCheckboxItem
                        key={skillName}
                        checked={selectedSkillNames.includes(skillName)}
                        onCheckedChange={() => toggleSkillFilter(skillName)}
                        onSelect={(event) => event.preventDefault()}
                      >
                        {skillName}
                      </DropdownMenuCheckboxItem>
                    ))
                  )}
                  {selectedSkillNames.length > 0 && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => updateFilter('skills', undefined)}>
                        Clear selected skills
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>Country</Label>
              <Input
                className='mt-2'
                placeholder='Country'
                value={filters.country ?? ''}
                onChange={(e) => updateFilter('country', e.target.value || undefined)}
              />
            </div>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>City</Label>
              <Input
                className='mt-2'
                placeholder='City'
                value={filters.city ?? ''}
                onChange={(e) => updateFilter('city', e.target.value || undefined)}
              />
            </div>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>Date From</Label>
              <Input
                className='mt-2'
                type='date'
                value={filters.date_from ?? ''}
                onChange={(e) => updateFilter('date_from', e.target.value || undefined)}
              />
            </div>
            <div className='rounded-lg border bg-muted/25 p-3'>
              <Label>Date To</Label>
              <Input
                className='mt-2'
                type='date'
                value={filters.date_to ?? ''}
                onChange={(e) => updateFilter('date_to', e.target.value || undefined)}
              />
            </div>
            <div className='flex items-end gap-2 rounded-lg border bg-muted/25 p-3'>
              <Button variant='outline' className='w-full' onClick={resetFilters}>Reset Filters</Button>
            </div>
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Opportunities</CardTitle>
            <CardDescription>Showing live data from marketplace opportunities API.</CardDescription>
          </CardHeader>
          <CardContent className='space-y-4'>
            <div className='rounded-md border'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Budget</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className='w-[60px]'>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {opportunitiesQuery.isLoading ? (
                    <TableRow>
                      <TableCell colSpan={7} className='text-center'>Loading opportunities...</TableCell>
                    </TableRow>
                  ) : opportunities.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className='text-center'>No opportunities found.</TableCell>
                    </TableRow>
                  ) : (
                    opportunities.map((opportunity) => (
                      <TableRow key={opportunity.id}>
                        <TableCell className='font-medium'>{String(opportunity.title ?? 'Untitled')}</TableCell>
                        <TableCell>{formatEnumLabel(String(opportunity.opportunity_type ?? 'N/A'))}</TableCell>
                        <TableCell>{formatEnumLabel(String(opportunity.status ?? 'N/A'))}</TableCell>
                        <TableCell>{`${String(opportunity.city ?? '')}${opportunity.city && opportunity.country ? ', ' : ''}${String(opportunity.country ?? 'N/A')}`}</TableCell>
                        <TableCell>
                          {opportunity.budget_min || opportunity.budget_max
                            ? `${opportunity.budget_min ?? 0} - ${opportunity.budget_max ?? 0}`
                            : 'N/A'}
                        </TableCell>
                        <TableCell>{formatDate(opportunity.created_at)}</TableCell>
                        <TableCell>
                          <DropdownMenu modal={false}>
                            <DropdownMenuTrigger asChild>
                              <Button variant='ghost' className='flex h-8 w-8 p-0 data-[state=open]:bg-muted'>
                                <DotsHorizontalIcon className='h-4 w-4' />
                                <span className='sr-only'>Open menu</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align='end' className='w-44'>
                              <DropdownMenuItem onClick={() => toast.info('Opportunity edit endpoint is not available in provided APIs yet.')}>
                                Edit
                                <DropdownMenuShortcut><PenBoxIcon size={16} /></DropdownMenuShortcut>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className='text-red-500!' onClick={() => openDelete(opportunity)}>
                                Hard Delete
                                <DropdownMenuShortcut><Trash2 size={16} /></DropdownMenuShortcut>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between'>
              <div className='flex flex-col gap-1 text-sm text-muted-foreground'>
                <p>
                  Page {opportunitiesQuery.data?.page ?? (filters.page ?? 1)} of {opportunitiesQuery.data?.totalPages ?? 1}
                </p>
                <p>
                  Showing {opportunities.length} of {opportunitiesQuery.data?.total ?? opportunities.length} items
                </p>
              </div>
              <div className='flex flex-wrap items-center gap-2'>
                <Label className='text-muted-foreground text-xs'>Items to show</Label>
                <Select value={String(filters.limit ?? 20)} onValueChange={(value) => updateFilter('limit', Number(value))}>
                  <SelectTrigger className='w-[96px]'><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[10, 20, 30, 50].map((size) => (
                      <SelectItem key={size} value={String(size)}>{size}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant='outline'
                  disabled={!opportunitiesQuery.data?.hasPrevPage || opportunitiesQuery.isFetching}
                  onClick={() => updateFilter('page', Math.max((filters.page ?? 1) - 1, 1))}
                >
                  Previous
                </Button>
                <Button
                  variant='outline'
                  disabled={!opportunitiesQuery.data?.hasNextPage || opportunitiesQuery.isFetching}
                  onClick={() => updateFilter('page', (filters.page ?? 1) + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <ConfirmDialog
          open={openDeleteDialog}
          onOpenChange={setOpenDeleteDialog}
          title='Hard delete opportunity'
          desc={
            <div>
              This action permanently deletes <span className='font-semibold'>{String(selectedOpportunity?.title ?? 'this opportunity')}</span>.
            </div>
          }
          confirmText='Delete'
          destructive
          isLoading={hardDeleteMutation.isPending}
          handleConfirm={() => {
            if (!selectedOpportunity?.id) return
            hardDeleteMutation.mutate(selectedOpportunity.id)
          }}
        />
      </Main>
    </>
  )
}
