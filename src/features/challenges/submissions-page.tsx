import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Copy, Eye } from 'lucide-react'
import { toast } from 'sonner'
import {
  challengesApi,
  getApiErrorMessage,
  submissionsApi,
  type SubmissionWithDetails,
} from './api'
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
import {
  ChallengesErrorState,
  ChallengesPageShell,
} from './components/challenges-page-shell'
import { SUBMISSION_STATUS_OPTIONS } from './components/challenge-filter-options'
import { ChallengeFilters } from './components/challenge-filters'
import { RowActionsMenu, type RowAction } from './components/row-actions-menu'

type Submission = SubmissionWithDetails

export function SubmissionsPage() {
  const queryClient = useQueryClient()
  const [challengeFilter, setChallengeFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSubmission, setSelectedSubmission] =
    useState<Submission | null>(null)

  const {
    data: submissions,
    isLoading,
    error: submissionsError,
  } = useQuery({
    queryKey: ['submissions', challengeFilter, statusFilter],
    queryFn: () =>
      submissionsApi.getAll({
        challenge_id: challengeFilter === 'all' ? undefined : challengeFilter,
        status: statusFilter === 'all' ? undefined : statusFilter,
      }),
  })

  const { data: challenges } = useQuery({
    queryKey: ['challenges'],
    queryFn: () => challengesApi.getAll(),
  })

  const getRowActions = (submission: Submission): RowAction[] => [
    {
      label: 'Review submission',
      icon: Eye,
      onSelect: () => setSelectedSubmission(submission),
    },
    {
      label: 'Copy submission ID',
      icon: Copy,
      onSelect: async () => {
        try {
          await navigator.clipboard.writeText(submission.id)
          toast.success('Submission ID copied')
        } catch {
          toast.error('Failed to copy submission ID')
        }
      },
    },
  ]

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      submissionsApi.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['submissions'] })
      toast.success('Submission status updated')
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to update status'))
    },
  })

  const filteredSubmissions = submissions?.filter((sub: Submission) => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      sub.title.toLowerCase().includes(query) ||
      sub.application?.applicant_full_name.toLowerCase().includes(query) ||
      sub.application?.applicant_email.toLowerCase().includes(query) ||
      sub.challenge?.title.toLowerCase().includes(query)
    )
  })

  const getStatusBadge = (status: string) => {
    const variants: Record<
      string,
      'default' | 'secondary' | 'destructive' | 'outline'
    > = {
      DRAFT: 'secondary',
      SUBMITTED: 'default',
      UNDER_REVIEW: 'outline',
      EVALUATED: 'default',
      AWARDED: 'default',
      NOT_AWARDED: 'destructive',
    }
    return <Badge variant={variants[status] || 'secondary'}>{status}</Badge>
  }

  return (
    <ChallengesPageShell
      title='Submissions Management'
      description='Review and manage all challenge submissions'
    >
      {submissionsError ? (
        <ChallengesErrorState error={submissionsError} />
      ) : (
        <Card className='overflow-visible rounded-2xl border border-border/70 bg-background shadow-sm'>
          <CardHeader className='border-b border-border/60 pb-4'>
            <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
              <div>
                <CardTitle className='text-base font-semibold'>
                  All Submissions
                </CardTitle>
                <CardDescription className='mt-1 text-xs'>
                  View and manage submissions across all challenges
                </CardDescription>
              </div>
              <div className='w-full lg:w-auto lg:max-w-3xl'>
                <ChallengeFilters
                  challenges={challenges}
                  challengeId={challengeFilter}
                  onChallengeIdChange={setChallengeFilter}
                  search={
                    <Input
                      placeholder='Search by title, applicant, or challenge...'
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className='h-10 w-full rounded-xl'
                    />
                  }
                  extraFilters={
                    <Select
                      value={statusFilter}
                      onValueChange={setStatusFilter}
                    >
                      <SelectTrigger
                        aria-label='Filter by submission status'
                        className='h-10 w-full rounded-xl sm:w-[190px]'
                      >
                        <SelectValue placeholder='Submission status' />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='all'>All submission statuses</SelectItem>
                        {SUBMISSION_STATUS_OPTIONS.map((option) => (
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
                      Applicant
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Challenge
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Status
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Submitted
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Attachments
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={7} className='h-24 text-center'>
                        Loading...
                      </TableCell>
                    </TableRow>
                  ) : !filteredSubmissions?.length ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className='h-24 text-center text-muted-foreground'
                      >
                        No submissions found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredSubmissions.map((submission: Submission) => (
                      <TableRow key={submission.id} className='group/row'>
                        <TableCell className='bg-background font-medium group-hover/row:bg-muted'>
                          {submission.title}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          <div>
                            <div>
                              {submission.application?.applicant_full_name}
                            </div>
                            <div className='text-sm text-muted-foreground'>
                              {submission.application?.applicant_email}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {submission.challenge?.title}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {getStatusBadge(submission.status)}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {submission.submitted_at
                            ? new Date(
                                submission.submitted_at
                              ).toLocaleDateString()
                            : 'Not submitted'}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {submission.attachments?.length || 0}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          <RowActionsMenu actions={getRowActions(submission)} />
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

      {selectedSubmission && (
        <SubmissionDetailDialog
          submission={selectedSubmission}
          onClose={() => setSelectedSubmission(null)}
          onUpdateStatus={(status) =>
            updateStatusMutation.mutate({ id: selectedSubmission.id, status })
          }
          isUpdating={updateStatusMutation.isPending}
        />
      )}
    </ChallengesPageShell>
  )
}

function SubmissionDetailDialog({
  submission,
  onClose,
  onUpdateStatus,
  isUpdating,
}: {
  submission: Submission
  onClose: () => void
  onUpdateStatus: (status: string) => void
  isUpdating: boolean
}) {
  const [newStatus, setNewStatus] = useState(submission.status)

  const handleStatusUpdate = () => {
    onUpdateStatus(newStatus)
    onClose()
  }

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className='max-h-[90vh] max-w-4xl overflow-y-auto'>
        <DialogHeader>
          <DialogTitle>Submission Details</DialogTitle>
          <DialogDescription>{submission.title}</DialogDescription>
        </DialogHeader>

        <div className='space-y-6'>
          {/* Submission Information */}
          <div className='grid grid-cols-2 gap-4'>
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Title
              </Label>
              <p className='font-medium'>{submission.title}</p>
            </div>
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Status
              </Label>
              <p className='font-medium'>{submission.status}</p>
            </div>
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Challenge
              </Label>
              <p className='font-medium'>{submission.challenge?.title}</p>
            </div>
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Applicant
              </Label>
              <p className='font-medium'>
                {submission.application?.applicant_full_name}
              </p>
            </div>
          </div>

          {submission.description && (
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Description
              </Label>
              <p className='mt-2 text-sm whitespace-pre-wrap'>
                {submission.description}
              </p>
            </div>
          )}

          {/* Attachments */}
          {submission.attachments && submission.attachments.length > 0 && (
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Attachments
              </Label>
              <div className='mt-2 space-y-2'>
                {submission.attachments.map((attachment) => (
                  <div
                    key={attachment.id}
                    className='flex items-center justify-between rounded-lg bg-muted p-3'
                  >
                    <div>
                      <div className='font-medium'>{attachment.file_name}</div>
                      <div className='text-sm text-muted-foreground'>
                        {attachment.file_type}{' '}
                        {attachment.file_size &&
                          `(${(attachment.file_size / 1024).toFixed(1)} KB)`}
                      </div>
                    </div>
                    {attachment.file_url && (
                      <a
                        href={attachment.file_url}
                        target='_blank'
                        rel='noopener noreferrer'
                        className='text-sm text-primary hover:underline'
                      >
                        View
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Status History */}
          {submission.status_history && submission.status_history.length > 0 && (
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Status History
              </Label>
              <div className='mt-2 space-y-2'>
                {submission.status_history.map((history) => (
                  <div
                    key={history.id}
                    className='border-l-2 border-border pl-3 text-sm'
                  >
                    <div className='font-medium'>
                      {history.previous_status} → {history.new_status}
                    </div>
                    <div className='text-muted-foreground'>
                      {new Date(history.created_at).toLocaleString()}
                      {history.reason && ` • ${history.reason}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Update Status */}
          <div className='border-t border-border pt-4'>
            <Label className='text-sm font-medium text-muted-foreground'>
              Update Status
            </Label>
            <div className='mt-2 flex gap-2'>
              <Select
                value={newStatus}
                onValueChange={(value) =>
                  setNewStatus(value as Submission['status'])
                }
              >
                <SelectTrigger className='h-10 w-[200px] rounded-xl'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='DRAFT'>Draft</SelectItem>
                  <SelectItem value='SUBMITTED'>Submitted</SelectItem>
                  <SelectItem value='UNDER_REVIEW'>Under Review</SelectItem>
                  <SelectItem value='EVALUATED'>Evaluated</SelectItem>
                  <SelectItem value='AWARDED'>Awarded</SelectItem>
                  <SelectItem value='NOT_AWARDED'>Not Awarded</SelectItem>
                </SelectContent>
              </Select>
              <Button
                onClick={handleStatusUpdate}
                disabled={isUpdating || newStatus === submission.status}
              >
                Update
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
