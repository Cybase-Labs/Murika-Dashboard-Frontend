import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Copy, ExternalLink, Eye, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { filesBaseURL } from '@/api/client'
import { getPublicProfileByUsername } from '@/api/portfolio'
import type { ProfileDTO } from '@/api/types/portfolio'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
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
import { Textarea } from '@/components/ui/textarea'
import {
  applicationsApi,
  challengesApi,
  getApiErrorMessage,
  type ChallengeApplication,
} from './api'
import {
  ChallengesErrorState,
  ChallengesPageShell,
} from './components/challenges-page-shell'
import { APPLICATION_STATUS_OPTIONS } from './components/challenge-filter-options'
import { ChallengeFilters } from './components/challenge-filters'
import { RowActionsMenu, type RowAction } from './components/row-actions-menu'
import { formatEnumValue, getPublicProfileUrl } from '@/lib/utils'

export function ApplicationsPage() {
  const queryClient = useQueryClient()
  const [challengeFilter, setChallengeFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedApplication, setSelectedApplication] =
    useState<ChallengeApplication | null>(null)

  const {
    data: applications,
    isLoading,
    error: applicationsError,
  } = useQuery({
    queryKey: ['applications', challengeFilter, statusFilter],
    queryFn: () =>
      applicationsApi.getAll({
        challenge_id: challengeFilter === 'all' ? undefined : challengeFilter,
        status: statusFilter === 'all' ? undefined : statusFilter,
      }),
  })

  const { data: challenges } = useQuery({
    queryKey: ['challenges'],
    queryFn: () => challengesApi.getAll(),
  })

  const { data: categories } = useQuery({
    queryKey: ['professional-categories'],
    queryFn: () => challengesApi.getCategories(),
  })

  const getCategoryName = (application: ChallengeApplication) => {
    const challengeCategory = application.challenge_category
    if (!challengeCategory) return 'General'

    const professionalCategoryId = challengeCategory.professional_category_id
    return (
      challengeCategory.professional_category?.category_name ||
      categories?.find((c) => c.id === professionalCategoryId)?.category_name ||
      application.challenge?.categories?.find(
        (c) => c.professional_category_id === professionalCategoryId
      )?.professional_category?.category_name ||
      'Unknown category'
    )
  }

  const handleCopyReference = async (reference: string) => {
    try {
      await navigator.clipboard.writeText(reference)
      toast.success('Reference copied')
    } catch {
      toast.error('Failed to copy reference')
    }
  }

  const handleViewPublicProfile = async (
    application: ChallengeApplication
  ) => {
    const username = application.applicant_username
    if (!username) return

    let userType: string | undefined
    try {
      const response = await getPublicProfileByUsername(username)
      userType = response.data?.user_type
    } catch {
      // Fall back to the default profile path if the profile lookup fails
    }

    window.open(
      getPublicProfileUrl(username, userType),
      '_blank',
      'noopener,noreferrer'
    )
  }

  const getRowActions = (application: ChallengeApplication): RowAction[] => [
    {
      label: 'Review application',
      icon: Eye,
      onSelect: () => setSelectedApplication(application),
    },
    {
      label: 'View public profile',
      icon: ExternalLink,
      disabled: !application.applicant_username,
      onSelect: () => handleViewPublicProfile(application),
    },
    {
      label: 'Copy reference',
      icon: Copy,
      onSelect: () => handleCopyReference(application.reference_number),
    },
  ]

  const updateStatusMutation = useMutation({
    mutationFn: ({
      id,
      status,
      reason,
    }: {
      id: string
      status: string
      reason?: string
    }) => applicationsApi.updateStatus(id, status, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      toast.success('Application status updated')
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to update status'))
    },
  })

  const addNoteMutation = useMutation({
    mutationFn: ({
      id,
      note,
      isInternal,
    }: {
      id: string
      note: string
      isInternal: boolean
    }) => applicationsApi.addNote(id, note, isInternal),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      toast.success('Note added')
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to add note'))
    },
  })

  const filteredApplications = applications?.filter((app) => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      app.applicant_full_name.toLowerCase().includes(query) ||
      app.applicant_email.toLowerCase().includes(query) ||
      app.applicant_username?.toLowerCase().includes(query) ||
      app.reference_number.toLowerCase().includes(query)
    )
  })

  const getStatusBadge = (status: string) => {
    const variants: Record<
      string,
      'default' | 'secondary' | 'destructive' | 'outline'
    > = {
      PENDING: 'secondary',
      UNDER_REVIEW: 'outline',
      APPROVED: 'default',
      REJECTED: 'destructive',
      WITHDRAWN: 'outline',
    }
    return <Badge variant={variants[status] || 'secondary'}>{status}</Badge>
  }

  return (
    <ChallengesPageShell
      title='Challenge Applications'
      description='Review and manage all challenge applications'
    >
      {applicationsError ? (
        <ChallengesErrorState error={applicationsError} />
      ) : (
        <Card className='overflow-visible rounded-2xl border border-border/70 bg-background shadow-sm'>
          <CardHeader className='border-b border-border/60 pb-4'>
            <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
              <div>
                <CardTitle className='text-base font-semibold'>
                  All Applications
                </CardTitle>
                <CardDescription className='mt-1 text-xs'>
                  View and manage applications across all challenges
                </CardDescription>
              </div>
              <div className='w-full lg:w-auto lg:max-w-3xl'>
                <ChallengeFilters
                  challenges={challenges}
                  challengeId={challengeFilter}
                  onChallengeIdChange={setChallengeFilter}
                  search={
                    <Input
                      placeholder='Search by name, email, username, or reference...'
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
                        aria-label='Filter by application status'
                        className='h-10 w-full rounded-xl sm:w-[190px]'
                      >
                        <SelectValue placeholder='Application status' />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='all'>All application statuses</SelectItem>
                        {APPLICATION_STATUS_OPTIONS.map((option) => (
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
                      Applicant
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Reference
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Challenge
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Category
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Status
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Eligibility
                    </TableHead>
                    <TableHead className='bg-background group-hover/row:bg-muted'>
                      Applied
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
                  ) : !filteredApplications?.length ? (
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className='h-24 text-center text-muted-foreground'
                      >
                        No applications found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredApplications.map((application) => (
                      <TableRow key={application.id} className='group/row'>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          <div>
                            <div className='font-medium'>
                              {application.applicant_full_name}
                            </div>
                            <div className='text-sm text-muted-foreground'>
                              {application.applicant_email}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className='bg-background font-mono text-sm group-hover/row:bg-muted'>
                          {application.reference_number}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {application.challenge?.title}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {getCategoryName(application)}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {getStatusBadge(application.status)}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          <Badge
                            variant={
                              application.eligibility_snapshot.is_eligible
                                ? 'default'
                                : 'destructive'
                            }
                          >
                            {application.eligibility_snapshot.is_eligible
                              ? 'Eligible'
                              : 'Ineligible'}
                          </Badge>
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          {new Date(
                            application.created_at
                          ).toLocaleDateString()}
                        </TableCell>
                        <TableCell className='bg-background group-hover/row:bg-muted'>
                          <RowActionsMenu actions={getRowActions(application)} />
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

      {selectedApplication && (
        <ApplicationDetailDialog
          application={selectedApplication}
          onClose={() => setSelectedApplication(null)}
          onUpdateStatus={(status, reason) =>
            updateStatusMutation.mutate({
              id: selectedApplication.id,
              status,
              reason,
            })
          }
          onAddNote={(note, isInternal) =>
            addNoteMutation.mutate({
              id: selectedApplication.id,
              note,
              isInternal,
            })
          }
          isUpdating={
            updateStatusMutation.isPending || addNoteMutation.isPending
          }
        />
      )}
    </ChallengesPageShell>
  )
}

function ApplicationDetailDialog({
  application,
  onClose,
  onUpdateStatus,
  onAddNote,
  isUpdating,
}: {
  application: ChallengeApplication
  onClose: () => void
  onUpdateStatus: (status: string, reason?: string) => void
  onAddNote: (note: string, isInternal: boolean) => void
  isUpdating: boolean
}) {
  const [newStatus, setNewStatus] = useState(application.status)
  const [statusReason, setStatusReason] = useState('')
  const [note, setNote] = useState('')
  const [isInternal, setIsInternal] = useState(true)

  const handleStatusUpdate = () => {
    onUpdateStatus(newStatus, statusReason || undefined)
    onClose()
  }

  const handleAddNote = () => {
    if (!note.trim()) return
    onAddNote(note, isInternal)
    setNote('')
  }

  const workLinks = application.portfolio_links?.length
    ? application.portfolio_links
    : application.portfolio_url
      ? [application.portfolio_url]
      : []

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className='max-h-[90vh] max-w-4xl overflow-y-auto'>
        <DialogHeader>
          <DialogTitle>Application Details</DialogTitle>
          <DialogDescription>
            Reference: {application.reference_number}
          </DialogDescription>
        </DialogHeader>

        <div className='space-y-6'>
          {/* Applicant Information */}
          <div className='grid grid-cols-2 gap-4'>
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Full Name
              </Label>
              <p className='font-medium'>{application.applicant_full_name}</p>
            </div>
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Email
              </Label>
              <p className='font-medium'>{application.applicant_email}</p>
            </div>
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Username
              </Label>
              <p className='font-medium'>
                {application.applicant_username || 'N/A'}
              </p>
            </div>
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Phone
              </Label>
              <p className='font-medium'>
                {application.applicant_phone || 'N/A'}
              </p>
            </div>
          </div>

          {/* Public Profile */}
          <ApplicantProfileSection username={application.applicant_username} />

          {/* What the applicant does (application-specific, not the profile bio) */}
          {application.applicant_about ? (
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                What they do
              </Label>
              <p className='mt-1 whitespace-pre-wrap text-sm'>
                {application.applicant_about}
              </p>
            </div>
          ) : null}

          {/* Links shared by the applicant */}
          {(workLinks.length > 0 ||
            (application.social_links && application.social_links.length > 0)) && (
            <div>
              <Label className='text-sm font-medium text-muted-foreground'>
                Links shared on application
              </Label>
              <div className='mt-2 space-y-2'>
                {workLinks.map((link, index) => (
                  <a
                    key={`work-${index}`}
                    href={link}
                    target='_blank'
                    rel='noreferrer'
                    className='flex items-center gap-1.5 text-sm font-medium text-primary hover:underline'
                  >
                    {workLinks.length > 1 ? `Work link ${index + 1}` : 'Portfolio / work'}{' '}
                    <ExternalLink className='h-3.5 w-3.5' />
                  </a>
                ))}
                {application.social_links?.map((link) => (
                  <a
                    key={link}
                    href={link}
                    target='_blank'
                    rel='noreferrer'
                    className='flex items-center gap-1.5 text-sm font-medium text-primary hover:underline'
                  >
                    {link} <ExternalLink className='h-3.5 w-3.5' />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Challenge Information */}
          <div>
            <Label className='text-sm font-medium text-muted-foreground'>
              Challenge
            </Label>
            <p className='font-medium'>{application.challenge?.title}</p>
          </div>

          {/* Eligibility Snapshot */}
          <div>
            <Label className='text-sm font-medium text-muted-foreground'>
              Eligibility at Application Time
            </Label>
            <div className='mt-2 grid grid-cols-3 gap-4'>
              <div className='rounded-lg bg-muted p-3'>
                <div className='text-sm text-muted-foreground'>Services</div>
                <div className='text-2xl font-bold'>
                  {application.eligibility_snapshot.services_count}/2
                </div>
              </div>
              <div className='rounded-lg bg-muted p-3'>
                <div className='text-sm text-muted-foreground'>
                  Social Links
                </div>
                <div className='text-2xl font-bold'>
                  {application.eligibility_snapshot.social_links_count}/2
                </div>
              </div>
              <div className='rounded-lg bg-muted p-3'>
                <div className='text-sm text-muted-foreground'>
                  Portfolio Items
                </div>
                <div className='text-2xl font-bold'>
                  {application.eligibility_snapshot.portfolio_items_count}/4
                </div>
              </div>
            </div>
          </div>

          {/* Status History */}
          <div>
            <Label className='text-sm font-medium text-muted-foreground'>
              Status History
            </Label>
            <div className='mt-2 space-y-2'>
              {application.status_history?.map((history) => (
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

          {/* Review Notes */}
          <div>
            <Label className='text-sm font-medium text-muted-foreground'>
              Review Notes
            </Label>
            <div className='mt-2 space-y-2'>
              {application.review_notes?.map((note) => (
                <div key={note.id} className='rounded-lg bg-muted p-3 text-sm'>
                  <div className='font-medium'>
                    {note.is_internal ? 'Internal' : 'Public'}
                  </div>
                  <div>{note.note}</div>
                  <div className='mt-1 text-xs text-muted-foreground'>
                    {new Date(note.created_at).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Update Status */}
          <div className='border-t border-border pt-4'>
            <Label className='text-sm font-medium text-muted-foreground'>
              Update Status
            </Label>
            <div className='mt-2 flex gap-2'>
              <Select
                value={newStatus}
                onValueChange={(value) =>
                  setNewStatus(value as ChallengeApplication['status'])
                }
              >
                <SelectTrigger className='h-10 w-[200px] rounded-xl'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='PENDING'>Pending</SelectItem>
                  <SelectItem value='UNDER_REVIEW'>Under Review</SelectItem>
                  <SelectItem value='APPROVED'>Approved</SelectItem>
                  <SelectItem value='REJECTED'>Rejected</SelectItem>
                  <SelectItem value='WITHDRAWN'>Withdrawn</SelectItem>
                </SelectContent>
              </Select>
              <Input
                placeholder='Reason (optional)'
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                className='flex-1'
              />
              <Button
                onClick={handleStatusUpdate}
                disabled={isUpdating || newStatus === application.status}
              >
                Update
              </Button>
            </div>
          </div>

          {/* Add Note */}
          <div>
            <Label className='text-sm font-medium text-muted-foreground'>
              Add Note
            </Label>
            <Textarea
              placeholder='Enter your note...'
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className='mt-2'
              rows={3}
            />
            <div className='mt-2 flex items-center gap-2'>
              <input
                type='checkbox'
                id='isInternal'
                checked={isInternal}
                onChange={(e) => setIsInternal(e.target.checked)}
              />
              <Label htmlFor='isInternal' className='text-sm'>
                Internal note (not visible to applicant)
              </Label>
            </div>
            <Button
              onClick={handleAddNote}
              disabled={isUpdating || !note.trim()}
              className='mt-2'
            >
              Add Note
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function ApplicantProfileSection({
  username,
}: {
  username: string | null
}) {
  const profileQuery = useQuery({
    queryKey: ['public-profile', username],
    queryFn: () => getPublicProfileByUsername(username as string),
    enabled: Boolean(username),
  })

  if (!username) return null

  const profile = profileQuery.data?.data as ProfileDTO | undefined
  const profileUrl = getPublicProfileUrl(username, profile?.user_type)

  const titles = (profile?.professional_titles ?? [])
    .map((title) => title.title_name)
    .filter(Boolean)
  const skills = (
    (profile?.creative_skills as Array<{ skill_name?: string }> | undefined) ??
    []
  )
    .map((skill) => skill.skill_name)
    .filter(Boolean)
  const categories = (
    (profile?.professional_categories as
      | Array<{ category_name?: string }>
      | undefined) ?? []
  )
    .map((category) => category.category_name)
    .filter(Boolean)
  const highlights = [...titles, ...categories, ...skills]

  return (
    <div className='rounded-xl border border-border/70 bg-muted/30 p-4'>
      <div className='flex items-center justify-between gap-3'>
        <Label className='text-sm font-medium text-muted-foreground'>
          Public Profile
        </Label>
        {profileUrl ? (
          <a
            href={profileUrl}
            target='_blank'
            rel='noreferrer'
            className='inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline'
          >
            Open public profile <ExternalLink className='h-3 w-3' />
          </a>
        ) : null}
      </div>

      {profileQuery.isLoading ? (
        <p className='mt-3 text-sm text-muted-foreground'>
          Loading profile…
        </p>
      ) : profileQuery.isError || !profile ? (
        <p className='mt-3 text-sm text-muted-foreground'>
          Public profile details are unavailable.
        </p>
      ) : (
        <div className='mt-3 space-y-3'>
          <div className='flex items-center gap-3'>
            <Avatar className='h-12 w-12 rounded-lg'>
              {profile.profile_image_file_id ? (
                <AvatarImage
                  src={`${filesBaseURL}/v1/files/stream/id/${profile.profile_image_file_id}`}
                  alt={profile.official_name}
                  className='object-cover'
                />
              ) : null}
              <AvatarFallback className='rounded-lg'>
                <UserRound className='h-6 w-6 text-muted-foreground' />
              </AvatarFallback>
            </Avatar>
            <div className='min-w-0'>
              <p className='truncate font-medium'>
                {profile.official_name || profile.stage_name || username}
              </p>
              <p className='text-xs text-muted-foreground'>
                @{profile.username || username}
              </p>
            </div>
            <div className='ml-auto flex flex-wrap justify-end gap-1.5'>
              {profile.user_type ? (
                <Badge variant='outline'>
                  {formatEnumValue(profile.user_type)}
                </Badge>
              ) : null}
              {profile.is_verified ? <Badge>Verified</Badge> : null}
            </div>
          </div>

          {profile.short_bio ? (
            <p className='text-sm text-muted-foreground'>{profile.short_bio}</p>
          ) : null}

          {highlights.length ? (
            <div className='flex flex-wrap gap-1.5'>
              {highlights.map((label) => (
                <Badge
                  key={label}
                  variant='secondary'
                  className='font-normal'
                >
                  {label}
                </Badge>
              ))}
            </div>
          ) : null}

          <p className='text-xs text-muted-foreground'>
            Profile completeness: {profile.profile_completeness_score}%
            {profile.location ? ` • ${String(profile.location)}` : ''}
          </p>
        </div>
      )}
    </div>
  )
}
