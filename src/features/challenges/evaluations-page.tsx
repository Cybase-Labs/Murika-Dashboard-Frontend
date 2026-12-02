import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/api/client'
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
import {
  CHALLENGE_STATUS_PILLS,
  StatusFilterPills,
} from './components/status-filter-pills'

interface Evaluation {
  id: string
  submission_id: string
  judge_id: string
  scores: Record<string, number> | null
  total_score: number | null
  comments: string | null
  internal_notes: string | null
  created_at: string
  submission: {
    id: string
    title: string
    challenge: {
      id: string
      title: string
    }
    application: {
      id: string
      applicant_full_name: string
    }
  }
}

export function EvaluationsPage() {
  const [challengeFilter, setChallengeFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedEvaluation, setSelectedEvaluation] =
    useState<Evaluation | null>(null)

  const {
    data: evaluations,
    isLoading,
    error: evaluationsError,
  } = useQuery({
    queryKey: ['evaluations', challengeFilter, statusFilter],
    queryFn: async () => {
      const params: any = {}
      if (challengeFilter !== 'all') params.challenge_id = challengeFilter
      if (statusFilter !== 'all') params.challenge_status = statusFilter
      const response = await apiClient.get(`/v1/challenges/evaluations`, {
        params,
      })
      return response.data
    },
  })

  const { data: challenges } = useQuery({
    queryKey: ['challenges'],
    queryFn: async () => {
      const response = await apiClient.get(`/v1/challenges`)
      return response.data
    },
  })

  const filteredEvaluations = evaluations?.filter((eval_: Evaluation) => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      eval_.submission?.title.toLowerCase().includes(query) ||
      eval_.submission?.application?.applicant_full_name
        .toLowerCase()
        .includes(query) ||
      eval_.submission?.challenge?.title.toLowerCase().includes(query)
    )
  })

  return (
    <ChallengesPageShell
      title='Evaluations & Judging'
      description='Review and manage submission evaluations'
    >
      {evaluationsError ? (
        <ChallengesErrorState error={evaluationsError} />
      ) : (
        <Card className='overflow-visible rounded-2xl border border-border/70 bg-background shadow-sm'>
          <CardHeader className='border-b border-border/60 pb-4'>
            <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
              <div>
                <CardTitle className='text-base font-semibold'>
                  All Evaluations
                </CardTitle>
                <CardDescription className='mt-1 text-xs'>
                  View and manage evaluations across all challenges
                </CardDescription>
              </div>
              <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
                <Input
                  placeholder='Search by submission, applicant, or challenge...'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className='h-10 w-full rounded-xl sm:w-[280px]'
                />
                <Select
                  value={challengeFilter}
                  onValueChange={setChallengeFilter}
                >
                  <SelectTrigger className='h-10 w-full rounded-xl sm:w-[200px]'>
                    <SelectValue placeholder='Filter by challenge' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>All Challenges</SelectItem>
                    {challenges?.map((challenge: any) => (
                      <SelectItem key={challenge.id} value={challenge.id}>
                        {challenge.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className='mt-3'>
              <StatusFilterPills
                options={CHALLENGE_STATUS_PILLS}
                value={statusFilter}
                onChange={setStatusFilter}
              />
            </div>
          </CardHeader>
          <CardContent className='pt-4'>
            <div className='overflow-hidden rounded-md border'>
              <Table className='bg-card'>
                <TableHeader>
                  <TableRow className='group/row'>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Submission
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Applicant
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Challenge
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Total Score
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Judge
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Date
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
                  ) : !filteredEvaluations?.length ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className='h-24 text-center text-muted-foreground'
                      >
                        No evaluations found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredEvaluations.map((evaluation: Evaluation) => (
                      <TableRow key={evaluation.id} className='group/row'>
                        <TableCell className='bg-background font-medium group-hover/row:bg-muted'>
                          {evaluation.submission?.title}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {
                            evaluation.submission?.application
                              ?.applicant_full_name
                          }
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {evaluation.submission?.challenge?.title}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {evaluation.total_score !== null
                            ? evaluation.total_score
                            : 'N/A'}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {evaluation.judge_id}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {new Date(evaluation.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          <Button
                            size='sm'
                            variant='outline'
                            className='h-8 rounded-lg'
                            onClick={() => setSelectedEvaluation(evaluation)}
                          >
                            View
                          </Button>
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

      {selectedEvaluation && (
        <EvaluationDetailDialog
          evaluation={selectedEvaluation}
          onClose={() => setSelectedEvaluation(null)}
        />
      )}
    </ChallengesPageShell>
  )
}

function EvaluationDetailDialog({
  evaluation,
  onClose,
}: {
  evaluation: Evaluation
  onClose: () => void
}) {
  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className='max-h-[90vh] max-w-4xl overflow-y-auto'>
        <DialogHeader>
          <DialogTitle>Evaluation Details</DialogTitle>
          <DialogDescription>{evaluation.submission?.title}</DialogDescription>
        </DialogHeader>

        <div className='space-y-6'>
          {/* Evaluation Information */}
          <div className='grid grid-cols-2 gap-4'>
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Submission
              </Label>
              <p className='font-medium'>{evaluation.submission?.title}</p>
            </div>
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Challenge
              </Label>
              <p className='font-medium'>
                {evaluation.submission?.challenge?.title}
              </p>
            </div>
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Applicant
              </Label>
              <p className='font-medium'>
                {evaluation.submission?.application?.applicant_full_name}
              </p>
            </div>
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Total Score
              </Label>
              <p className='text-2xl font-medium'>
                {evaluation.total_score !== null
                  ? evaluation.total_score
                  : 'N/A'}
              </p>
            </div>
          </div>

          {/* Scores */}
          {evaluation.scores && (
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Scores
              </Label>
              <div className='mt-2 space-y-2'>
                {Object.entries(evaluation.scores).map(([criterion, score]) => (
                  <div
                    key={criterion}
                    className='flex items-center justify-between rounded-lg bg-muted p-3'
                  >
                    <span className='font-medium capitalize'>
                      {criterion.replace(/_/g, ' ')}
                    </span>
                    <span className='text-2xl font-bold'>{score}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Comments */}
          {evaluation.comments && (
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Comments
              </Label>
              <p className='mt-2 text-sm whitespace-pre-wrap'>
                {evaluation.comments}
              </p>
            </div>
          )}

          {/* Internal Notes */}
          {evaluation.internal_notes && (
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Internal Notes
              </Label>
              <p className='mt-2 rounded-lg bg-amber-50/50 p-3 text-sm whitespace-pre-wrap dark:bg-amber-950/30'>
                {evaluation.internal_notes}
              </p>
            </div>
          )}

          {/* Metadata */}
          <div className='border-t border-border pt-4 text-sm text-muted-foreground'>
            <div>Judge ID: {evaluation.judge_id}</div>
            <div>
              Evaluated: {new Date(evaluation.created_at).toLocaleString()}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
