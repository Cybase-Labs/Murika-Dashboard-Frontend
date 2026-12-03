import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Globe, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { apiClient } from '@/api/client'
import { challengesApi, getApiErrorMessage } from './api'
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
  ChallengesErrorState,
  ChallengesPageShell,
} from './components/challenges-page-shell'
import { AWARD_PUBLICATION_OPTIONS } from './components/challenge-filter-options'
import { ChallengeFilters } from './components/challenge-filters'
import { RowActionsMenu, type RowAction } from './components/row-actions-menu'

interface Award {
  id: string
  challenge_id: string
  recipient_user_id: string | null
  submission_id: string | null
  title: string
  description: string | null
  prize_amount: number | null
  prize_currency: string | null
  display_order: number
  is_published: boolean
  created_at: string
  updated_at: string
  published_at: string | null
  challenge: {
    id: string
    title: string
  }
}

export function AwardsPage() {
  const queryClient = useQueryClient()
  const [challengeFilter, setChallengeFilter] = useState<string>('all')
  const [publicationFilter, setPublicationFilter] = useState<string>('all')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const {
    data: awards,
    isLoading,
    error: awardsError,
  } = useQuery({
    queryKey: ['awards', challengeFilter],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (challengeFilter !== 'all') params.challenge_id = challengeFilter
      const response = await apiClient.get(`/v1/challenges/awards`, {
        params,
      })
      return response.data
    },
  })

  const { data: challenges } = useQuery({
    queryKey: ['challenges'],
    queryFn: () => challengesApi.getAll(),
  })

  const createMutation = useMutation({
    mutationFn: (data: Partial<Award>) =>
      apiClient.post(`/v1/challenges/awards`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['awards'] })
      setIsCreateOpen(false)
      toast.success('Award created successfully')
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to create award'))
    },
  })

  const publishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
      apiClient.put(`/v1/challenges/awards/${id}/publish`, {
        is_published: isPublished,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['awards'] })
      toast.success('Award publication status updated')
    },
    onError: (error: unknown) => {
      toast.error(
        getApiErrorMessage(error, 'Failed to update publication status')
      )
    },
  })

  const filteredAwards = awards?.filter((award: Award) => {
    if (publicationFilter !== 'all') {
      const isPublished = publicationFilter === 'PUBLISHED'
      if (award.is_published !== isPublished) return false
    }
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      award.title.toLowerCase().includes(query) ||
      award.description?.toLowerCase().includes(query) ||
      award.challenge?.title.toLowerCase().includes(query)
    )
  })

  const formatPrize = (amount: number | null, currency: string | null) => {
    if (!amount) return 'TBD'
    return `${Number(amount).toLocaleString()} ${currency || 'RWF'}`
  }

  const getRowActions = (award: Award): RowAction[] => [
    {
      label: award.is_published ? 'Unpublish award' : 'Publish award',
      icon: award.is_published ? Lock : Globe,
      onSelect: () =>
        publishMutation.mutate({
          id: award.id,
          isPublished: !award.is_published,
        }),
    },
  ]

  return (
    <ChallengesPageShell
      title='Awards Management'
      description='Create and manage challenge awards'
      action={
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className='h-11 w-full rounded-xl px-5 font-medium shadow-sm sm:w-auto'>
              Create Award
            </Button>
          </DialogTrigger>
          <DialogContent className='sm:max-w-4xl'>
            <DialogHeader>
              <DialogTitle>Create New Award</DialogTitle>
              <DialogDescription>
                Fill in the details to create a new award
              </DialogDescription>
            </DialogHeader>
            <AwardForm
              challenges={challenges || []}
              onSubmit={(data) => createMutation.mutate(data)}
              onCancel={() => setIsCreateOpen(false)}
              isLoading={createMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      }
    >
      {awardsError ? (
        <ChallengesErrorState error={awardsError} />
      ) : (
        <Card className='overflow-visible rounded-2xl border border-border/70 bg-background shadow-sm'>
          <CardHeader className='border-b border-border/60 pb-4'>
            <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
              <div>
                <CardTitle className='text-base font-semibold'>
                  All Awards
                </CardTitle>
                <CardDescription className='mt-1 text-xs'>
                  View and manage awards across all challenges
                </CardDescription>
              </div>
              <div className='w-full lg:w-auto lg:max-w-3xl'>
                <ChallengeFilters
                  challenges={challenges}
                  challengeId={challengeFilter}
                  onChallengeIdChange={setChallengeFilter}
                  search={
                    <Input
                      placeholder='Search by title, description, or challenge...'
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className='h-10 w-full rounded-xl'
                    />
                  }
                  extraFilters={
                    <Select
                      value={publicationFilter}
                      onValueChange={setPublicationFilter}
                    >
                      <SelectTrigger
                        aria-label='Filter by publication status'
                        className='h-10 w-full rounded-xl sm:w-[190px]'
                      >
                        <SelectValue placeholder='Publication status' />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='all'>All publication states</SelectItem>
                        {AWARD_PUBLICATION_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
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
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Title
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Challenge
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Prize
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Status
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Created
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={6} className='h-24 text-center'>
                        Loading...
                      </TableCell>
                    </TableRow>
                  ) : !filteredAwards?.length ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className='h-24 text-center text-muted-foreground'
                      >
                        No awards found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredAwards.map((award: Award) => (
                      <TableRow key={award.id} className='group/row'>
                        <TableCell className='bg-background font-medium group-hover/row:bg-muted'>
                          {award.title}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {award.challenge?.title}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {formatPrize(
                            award.prize_amount,
                            award.prize_currency
                          )}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          <Badge
                            variant={
                              award.is_published ? 'default' : 'secondary'
                            }
                          >
                            {award.is_published ? 'Published' : 'Draft'}
                          </Badge>
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {new Date(award.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          <RowActionsMenu actions={getRowActions(award)} />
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
    </ChallengesPageShell>
  )
}

function AwardForm({
  challenges,
  onSubmit,
  onCancel,
  isLoading,
}: {
  challenges: Array<{ id: string; title: string }>
  onSubmit: (data: Partial<Award>) => void
  onCancel?: () => void
  isLoading: boolean
}) {
  const [formData, setFormData] = useState<Partial<Award>>({
    challenge_id: '',
    title: '',
    description: '',
    prize_amount: null,
    prize_currency: 'RWF',
    display_order: 0,
    is_published: false,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  return (
    <form onSubmit={handleSubmit} className='space-y-4'>
      <div className='space-y-2'>
        <Label htmlFor='challenge_id'>Challenge *</Label>
        <Select
          value={formData.challenge_id}
          onValueChange={(value) =>
            setFormData({ ...formData, challenge_id: value })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder='Select a challenge' />
          </SelectTrigger>
          <SelectContent>
            {challenges.map((challenge) => (
              <SelectItem key={challenge.id} value={challenge.id}>
                {challenge.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className='space-y-2'>
        <Label htmlFor='title'>Title *</Label>
        <Input
          id='title'
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          required
        />
      </div>

      <div className='space-y-2'>
        <Label htmlFor='description'>Description</Label>
        <Textarea
          id='description'
          value={formData.description || ''}
          onChange={(e) =>
            setFormData({ ...formData, description: e.target.value })
          }
          rows={3}
        />
      </div>

      <div className='grid grid-cols-2 gap-4'>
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
          />
        </div>
      </div>

      <div className='space-y-2'>
        <Label htmlFor='display_order'>Display Order</Label>
        <Input
          id='display_order'
          type='number'
          value={formData.display_order || 0}
          onChange={(e) =>
            setFormData({ ...formData, display_order: Number(e.target.value) })
          }
        />
      </div>

      <div className='flex items-center space-x-2'>
        <input
          type='checkbox'
          id='is_published'
          checked={formData.is_published}
          onChange={(e) =>
            setFormData({ ...formData, is_published: e.target.checked })
          }
        />
        <Label htmlFor='is_published'>Publish immediately</Label>
      </div>

      <div className='flex justify-end gap-2'>
        <Button type='button' variant='outline' onClick={onCancel}>
          Cancel
        </Button>
        <Button type='submit' disabled={isLoading}>
          {isLoading ? 'Creating...' : 'Create Award'}
        </Button>
      </div>
    </form>
  )
}
