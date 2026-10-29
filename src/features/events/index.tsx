// src/features/events/index.tsx

import { useMemo, useState } from 'react'
import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import { getRouteApi } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Ban,
  Check,
  Eye,
  EyeOff,
  Pencil,
  Sparkles,
  StarOff,
  Trash2,
  WalletCards,
  XCircle,
} from 'lucide-react'

import {
  cancelEvent,
  createEventType,
  deleteEvent,
  deleteEventFeedback,
  deleteEventRegistration,
  deleteEventType,
  featureEvent,
  getAllExternalRegistrations,
  getEventFeedback,
  getEventRegistrations,
  getEvents,
  getEventTypes,
  publishEvent,
  rejectEvent,
  toggleEventFeedbackVisibility,
  unfeatureEvent,
  updateEventType,
} from '@/api/events'
import { EventDTO, EventTypeDTO } from '@/api/types/events'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { DataPagination } from '@/components/pagination/pagination'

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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

const route = getRouteApi('/_authenticated/events/')

const fmt = (value?: string) => (value ? new Date(value).toLocaleString() : 'N/A')

const formatLabel = (value?: string) =>
  value
    ? value
      .split('_')
      .join(' ')
      .toLowerCase()
      .replace(/\b\w/g, (char: string) => char.toUpperCase())
    : 'N/A'

const eventHasStreamInfo = (event: EventDTO) => {
  const raw = event as unknown as Record<string, any>

  return Boolean(
    raw.stream?.id ||
    raw.livestream?.id ||
    raw.liveStream?.id ||
    raw.eventStream?.id ||
    raw.streamId ||
    raw.livestreamId ||
    raw.liveStreamId ||
    raw.hasLivestream ||
    raw.isLivestream ||
    raw.hasStream ||
    raw.streamInfo ||
    String(raw.format || '').toUpperCase().includes('ONLINE') ||
    String(raw.format || '').toUpperCase().includes('HYBRID')
  )
}

const buildEventPaymentsUrl = (eventId: string) => {
  const params = new URLSearchParams()

  params.set('referenceType', 'LIVESTREAM')
  params.set('referenceId', eventId)

  return `/payments?${params.toString()}`
}

export function EventsManagementPage() {
  const navigate = route.useNavigate()
  const queryClient = useQueryClient()

  const [eventPage, setEventPage] = useState(1)
  const [eventLimit] = useState(10)
  const [eventSearch, setEventSearch] = useState('')
  const [eventStatus, setEventStatus] = useState('')

  const [typesPage, setTypesPage] = useState(1)
  const [typesLimit] = useState(20)
  const [typesSearch, setTypesSearch] = useState('')
  const [typeDialogOpen, setTypeDialogOpen] = useState(false)
  const [typeDialogMode, setTypeDialogMode] = useState<'create' | 'edit'>('create')
  const [typeForm, setTypeForm] = useState({ id: '', name: '', slug: '' })
  const [typeDeleteId, setTypeDeleteId] = useState('')
  const [typeDeleteOpen, setTypeDeleteOpen] = useState(false)

  const [selectedEventId, setSelectedEventId] = useState('')
  const [deleteEventOpen, setDeleteEventOpen] = useState(false)
  const [deleteEventId, setDeleteEventId] = useState('')

  const eventsQuery = useQuery({
    queryKey: ['events', 'admin', eventPage, eventLimit, eventSearch, eventStatus],
    queryFn: () =>
      getEvents({
        page: eventPage,
        limit: eventLimit,
        search: eventSearch || undefined,
        status: eventStatus || undefined,
      }),
  })

  const typesQuery = useQuery({
    queryKey: ['events', 'types', typesPage, typesLimit, typesSearch],
    queryFn: () =>
      getEventTypes({
        page: typesPage,
        limit: typesLimit,
        search: typesSearch || undefined,
      }),
  })

  const feedbackQuery = useQuery({
    queryKey: ['events', 'feedback', selectedEventId],
    queryFn: () => getEventFeedback(selectedEventId),
    enabled: Boolean(selectedEventId),
  })

  const registrationsQuery = useQuery({
    queryKey: ['events', 'registrations', selectedEventId],
    queryFn: () => getEventRegistrations(selectedEventId),
    enabled: Boolean(selectedEventId),
  })

  const externalRegistrationsQuery = useQuery({
    queryKey: ['events', 'external-registrations', 'all'],
    queryFn: getAllExternalRegistrations,
  })

  const eventsCurrentPage = eventsQuery.data?.page ?? eventPage
  const eventsTotalPages = Math.max(eventsQuery.data?.totalPages ?? 1, 1)
  const typesCurrentPage = typesQuery.data?.page ?? typesPage
  const typesTotalPages = Math.max(typesQuery.data?.totalPages ?? 1, 1)

  const createTypeMutation = useMutation({
    mutationFn: createEventType,
    onSuccess: () => {
      toast.success('Event type created')
      setTypeDialogOpen(false)
      setTypeForm({ id: '', name: '', slug: '' })
      queryClient.invalidateQueries({ queryKey: ['events', 'types'] })
    },
  })

  const updateTypeMutation = useMutation({
    mutationFn: ({ id, name, slug }: { id: string; name: string; slug: string }) =>
      updateEventType(id, { name, slug }),
    onSuccess: () => {
      toast.success('Event type updated')
      setTypeDialogOpen(false)
      setTypeForm({ id: '', name: '', slug: '' })
      queryClient.invalidateQueries({ queryKey: ['events', 'types'] })
    },
  })

  const deleteTypeMutation = useMutation({
    mutationFn: deleteEventType,
    onSuccess: () => {
      toast.success('Event type deleted')
      setTypeDeleteOpen(false)
      setTypeDeleteId('')
      queryClient.invalidateQueries({ queryKey: ['events', 'types'] })
    },
  })

  const eventActionMutation = useMutation({
    mutationFn: async ({ action, id }: { action: string; id: string }) => {
      if (action === 'publish') return publishEvent(id)
      if (action === 'cancel') return cancelEvent(id)
      if (action === 'reject') return rejectEvent(id)
      if (action === 'feature') return featureEvent(id)
      if (action === 'unfeature') return unfeatureEvent(id)
      throw new Error('Unsupported event action')
    },
    onSuccess: (_, variables) => {
      toast.success(`Event ${variables.action} action completed`)
      queryClient.invalidateQueries({ queryKey: ['events'] })
    },
  })

  const deleteEventMutation = useMutation({
    mutationFn: deleteEvent,
    onSuccess: () => {
      toast.success('Event deleted')
      setDeleteEventOpen(false)
      setDeleteEventId('')
      queryClient.invalidateQueries({ queryKey: ['events'] })
    },
  })

  const feedbackActionMutation = useMutation({
    mutationFn: async ({
      eventId,
      feedbackId,
      action,
    }: {
      eventId: string
      feedbackId: string
      action: 'toggle' | 'delete'
    }) => {
      if (action === 'toggle') return toggleEventFeedbackVisibility(eventId, feedbackId)
      return deleteEventFeedback(eventId, feedbackId)
    },
    onSuccess: () => {
      toast.success('Feedback action completed')
      queryClient.invalidateQueries({ queryKey: ['events', 'feedback'] })
    },
  })

  const registrationActionMutation = useMutation({
    mutationFn: async ({
      eventId,
      registrationId,
      action,
    }: {
      eventId: string
      registrationId: string
      action: 'check-in' | 'delete'
    }) => {
      if (action === 'check-in') {
        const { checkInEventRegistration } = await import('@/api/events')
        return checkInEventRegistration(eventId, registrationId)
      }

      return deleteEventRegistration(eventId, registrationId)
    },
    onSuccess: () => {
      toast.success('Registration action completed')
      queryClient.invalidateQueries({ queryKey: ['events', 'registrations'] })
    },
  })

  const eventTypes = typesQuery.data?.data ?? []
  const events = eventsQuery.data?.data ?? []

  const eventOptions = useMemo(
    () => events.map((event: EventDTO) => ({ id: event.id, title: event.title })),
    [events]
  )

  const saveType = () => {
    if (!typeForm.name.trim() || !typeForm.slug.trim()) {
      return toast.error('Type name and slug are required')
    }

    if (typeDialogMode === 'create') {
      createTypeMutation.mutate({
        name: typeForm.name.trim(),
        slug: typeForm.slug.trim(),
      })
      return
    }

    updateTypeMutation.mutate({
      id: typeForm.id,
      name: typeForm.name.trim(),
      slug: typeForm.slug.trim(),
    })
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

      <Main fixed className='flex flex-col gap-4 sm:gap-6'>
        <div className='flex flex-col items-start justify-between gap-y-3 md:flex-row'>
          <div>
            <h1 className='text-lg font-semibold tracking-tight'>Events Management</h1>
            <p className='mt-1 text-sm text-muted-foreground'>
              Admin operations for events, event types, feedback, registrations, and event payments.
            </p>
          </div>

          <div className='flex gap-2'>
            <Button
              variant='outline'
              onClick={() => {
                setTypeDialogMode('create')
                setTypeForm({ id: '', name: '', slug: '' })
                setTypeDialogOpen(true)
              }}
            >
              Add Event Type
            </Button>

            <Button onClick={() => navigate({ href: '/events/new' })}>
              Create Event
            </Button>
          </div>
        </div>

        <Tabs defaultValue='events' className='space-y-4'>
          <TabsList className='bg-muted/60'>
            <TabsTrigger value='events'>Events</TabsTrigger>
            <TabsTrigger value='types'>Event Types</TabsTrigger>
            <TabsTrigger value='feedback'>Feedback</TabsTrigger>
            <TabsTrigger value='registrations'>Registrations</TabsTrigger>
          </TabsList>

          <TabsContent value='events' className='space-y-4'>
            <Card>
              <CardHeader>
                <CardTitle>All Events</CardTitle>
                <CardDescription>
                  Manage publish, reject, cancel, feature, delete, and payment actions.
                </CardDescription>
              </CardHeader>

              <CardContent className='space-y-4'>
                <div className='grid gap-3 md:grid-cols-2 lg:grid-cols-4'>
                  <Input
                    value={eventSearch}
                    onChange={(e) => {
                      setEventSearch(e.target.value)
                      setEventPage(1)
                    }}
                    placeholder='Search events...'
                  />

                  <Select
                    value={eventStatus || 'all'}
                    onValueChange={(value) => {
                      setEventStatus(value === 'all' ? '' : value)
                      setEventPage(1)
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>

                    <SelectContent>
                      <SelectItem value='all'>All statuses</SelectItem>
                      {['DRAFT', 'SUBMITTED', 'PUBLISHED', 'REJECTED', 'CANCELLED'].map(
                        (status) => (
                          <SelectItem key={status} value={status}>
                            {status}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>

                  <Button
                    variant='outline'
                    onClick={() => {
                      setEventSearch('')
                      setEventStatus('')
                      setEventPage(1)
                    }}
                  >
                    Reset
                  </Button>
                </div>

                <div className='rounded-md border'>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Format</TableHead>
                        <TableHead>Start</TableHead>
                        <TableHead>Featured</TableHead>
                        <TableHead className='w-[70px]'>Actions</TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {eventsQuery.isLoading ? (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            className='text-center text-muted-foreground'
                          >
                            Loading events...
                          </TableCell>
                        </TableRow>
                      ) : events.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            className='text-center text-muted-foreground'
                          >
                            No events found.
                          </TableCell>
                        </TableRow>
                      ) : (
                        events.map((event: EventDTO) => {
                          const hasStreamInfo = eventHasStreamInfo(event)

                          return (
                            <TableRow key={event.id}>
                              <TableCell>
                                <div className='font-medium'>{event.title}</div>
                                <p className='text-xs text-muted-foreground'>
                                  {event.city || 'N/A'}, {event.district || 'N/A'}
                                </p>
                              </TableCell>

                              <TableCell>
                                <Badge variant='outline'>{event.status || 'N/A'}</Badge>
                              </TableCell>

                              <TableCell>{formatLabel(event.format)}</TableCell>

                              <TableCell>{fmt(event.startAt)}</TableCell>

                              <TableCell>
                                {event.isFeatured ? (
                                  <Badge className='bg-violet-600 hover:bg-violet-600'>
                                    Featured
                                  </Badge>
                                ) : (
                                  <Badge variant='secondary'>No</Badge>
                                )}
                              </TableCell>

                              <TableCell>
                                <DropdownMenu modal={false}>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant='ghost' className='h-8 w-8 p-0'>
                                      <DotsHorizontalIcon className='h-4 w-4' />
                                    </Button>
                                  </DropdownMenuTrigger>

                                  <DropdownMenuContent align='end'>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        navigate({ href: `/events/${event.id}/edit` })
                                      }
                                    >
                                      <Pencil className='mr-2 h-4 w-4' />
                                      Edit
                                    </DropdownMenuItem>

                                    {hasStreamInfo ? (
                                      <DropdownMenuItem
                                        onClick={() =>
                                          navigate({
                                            href: buildEventPaymentsUrl(event.id),
                                          })
                                        }
                                      >
                                        <WalletCards className='mr-2 h-4 w-4' />
                                        View Payments
                                      </DropdownMenuItem>
                                    ) : null}

                                    <DropdownMenuSeparator />

                                    <DropdownMenuItem
                                      onClick={() =>
                                        eventActionMutation.mutate({
                                          action: 'publish',
                                          id: event.id,
                                        })
                                      }
                                    >
                                      <Check className='mr-2 h-4 w-4' />
                                      Publish
                                    </DropdownMenuItem>

                                    <DropdownMenuItem
                                      onClick={() =>
                                        eventActionMutation.mutate({
                                          action: 'reject',
                                          id: event.id,
                                        })
                                      }
                                    >
                                      <XCircle className='mr-2 h-4 w-4' />
                                      Reject
                                    </DropdownMenuItem>

                                    <DropdownMenuItem
                                      onClick={() =>
                                        eventActionMutation.mutate({
                                          action: 'cancel',
                                          id: event.id,
                                        })
                                      }
                                    >
                                      <Ban className='mr-2 h-4 w-4' />
                                      Cancel
                                    </DropdownMenuItem>

                                    <DropdownMenuSeparator />

                                    {event.isFeatured ? (
                                      <DropdownMenuItem
                                        onClick={() =>
                                          eventActionMutation.mutate({
                                            action: 'unfeature',
                                            id: event.id,
                                          })
                                        }
                                      >
                                        <StarOff className='mr-2 h-4 w-4' />
                                        Unfeature
                                      </DropdownMenuItem>
                                    ) : (
                                      <DropdownMenuItem
                                        onClick={() =>
                                          eventActionMutation.mutate({
                                            action: 'feature',
                                            id: event.id,
                                          })
                                        }
                                      >
                                        <Sparkles className='mr-2 h-4 w-4' />
                                        Feature
                                      </DropdownMenuItem>
                                    )}

                                    <DropdownMenuSeparator />

                                    <DropdownMenuItem
                                      className='text-red-500!'
                                      onClick={() => {
                                        setDeleteEventId(event.id)
                                        setDeleteEventOpen(true)
                                      }}
                                    >
                                      <Trash2 className='mr-2 h-4 w-4' />
                                      Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          )
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>

                <DataPagination
                  pagination={{
                    currentPage: eventsCurrentPage,
                    totalPages: eventsTotalPages,
                    hasPreviousPage: Boolean(eventsQuery.data?.hasPrevPage),
                    hasNextPage: Boolean(eventsQuery.data?.hasNextPage),
                    setPageIndex: (index) => setEventPage(index + 1),
                    previousPage: () => setEventPage((p) => Math.max(p - 1, 1)),
                    nextPage: () => setEventPage((p) => p + 1),
                    isLoading: eventsQuery.isFetching,
                  }}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value='types'>
            <Card>
              <CardHeader>
                <CardTitle>Event Types</CardTitle>
                <CardDescription>Create, edit, and delete event types.</CardDescription>
              </CardHeader>

              <CardContent className='space-y-4'>
                <div className='grid gap-3 md:grid-cols-3'>
                  <Input
                    value={typesSearch}
                    onChange={(e) => {
                      setTypesSearch(e.target.value)
                      setTypesPage(1)
                    }}
                    placeholder='Search types...'
                  />

                  <Button
                    variant='outline'
                    onClick={() => {
                      setTypesSearch('')
                      setTypesPage(1)
                    }}
                  >
                    Reset
                  </Button>
                </div>

                <div className='rounded-md border'>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Slug</TableHead>
                        <TableHead>Active</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead className='w-[70px]'>Actions</TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {(eventTypes as EventTypeDTO[]).map((type) => (
                        <TableRow key={type.id}>
                          <TableCell className='font-medium'>{type.name}</TableCell>
                          <TableCell>{type.slug}</TableCell>
                          <TableCell>
                            {type.isActive ? (
                              <Badge className='bg-emerald-600 hover:bg-emerald-600'>
                                Active
                              </Badge>
                            ) : (
                              <Badge variant='secondary'>Inactive</Badge>
                            )}
                          </TableCell>
                          <TableCell>{fmt(type.createdAt)}</TableCell>
                          <TableCell>
                            <DropdownMenu modal={false}>
                              <DropdownMenuTrigger asChild>
                                <Button variant='ghost' className='h-8 w-8 p-0'>
                                  <DotsHorizontalIcon className='h-4 w-4' />
                                </Button>
                              </DropdownMenuTrigger>

                              <DropdownMenuContent align='end'>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setTypeDialogMode('edit')
                                    setTypeForm({
                                      id: type.id,
                                      name: type.name,
                                      slug: type.slug,
                                    })
                                    setTypeDialogOpen(true)
                                  }}
                                >
                                  <Pencil className='mr-2 h-4 w-4' />
                                  Edit
                                </DropdownMenuItem>

                                <DropdownMenuSeparator />

                                <DropdownMenuItem
                                  className='text-red-500!'
                                  onClick={() => {
                                    setTypeDeleteId(type.id)
                                    setTypeDeleteOpen(true)
                                  }}
                                >
                                  <Trash2 className='mr-2 h-4 w-4' />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <DataPagination
                  pagination={{
                    currentPage: typesCurrentPage,
                    totalPages: typesTotalPages,
                    hasPreviousPage: Boolean(typesQuery.data?.hasPrevPage),
                    hasNextPage: Boolean(typesQuery.data?.hasNextPage),
                    setPageIndex: (index) => setTypesPage(index + 1),
                    previousPage: () => setTypesPage((p) => Math.max(p - 1, 1)),
                    nextPage: () => setTypesPage((p) => p + 1),
                    isLoading: typesQuery.isFetching,
                  }}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value='feedback' className='space-y-4'>
            <Card>
              <CardHeader>
                <CardTitle>Event Feedback</CardTitle>
                <CardDescription>Inspect feedback and perform visibility/delete actions.</CardDescription>
              </CardHeader>

              <CardContent className='space-y-4'>
                <Select
                  value={selectedEventId || 'none'}
                  onValueChange={(value) =>
                    setSelectedEventId(value === 'none' ? '' : value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder='Select event' />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value='none'>Select event</SelectItem>
                    {eventOptions.map((event) => (
                      <SelectItem key={event.id} value={event.id}>
                        {event.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className='rounded-md border'>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Reviewer</TableHead>
                        <TableHead>Rating</TableHead>
                        <TableHead>Comment</TableHead>
                        <TableHead>Visible</TableHead>
                        <TableHead className='w-[70px]'>Actions</TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {!selectedEventId ? (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className='text-center text-muted-foreground'
                          >
                            Select an event to load feedback.
                          </TableCell>
                        </TableRow>
                      ) : feedbackQuery.isLoading ? (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className='text-center text-muted-foreground'
                          >
                            Loading feedback...
                          </TableCell>
                        </TableRow>
                      ) : (feedbackQuery.data?.data ?? []).length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className='text-center text-muted-foreground'
                          >
                            No feedback found.
                          </TableCell>
                        </TableRow>
                      ) : (
                        (feedbackQuery.data?.data ?? []).map((feedback: any) => (
                          <TableRow key={feedback.id}>
                            <TableCell>{feedback.reviewerName || 'N/A'}</TableCell>
                            <TableCell>{feedback.rating || 'N/A'}</TableCell>
                            <TableCell className='max-w-[360px] truncate'>
                              {feedback.comment || 'N/A'}
                            </TableCell>
                            <TableCell>
                              {feedback.isVisible ? (
                                <Badge className='bg-emerald-600 hover:bg-emerald-600'>
                                  Visible
                                </Badge>
                              ) : (
                                <Badge variant='secondary'>Hidden</Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <DropdownMenu modal={false}>
                                <DropdownMenuTrigger asChild>
                                  <Button variant='ghost' className='h-8 w-8 p-0'>
                                    <DotsHorizontalIcon className='h-4 w-4' />
                                  </Button>
                                </DropdownMenuTrigger>

                                <DropdownMenuContent align='end'>
                                  <DropdownMenuItem
                                    onClick={() =>
                                      feedbackActionMutation.mutate({
                                        eventId: selectedEventId,
                                        feedbackId: feedback.id,
                                        action: 'toggle',
                                      })
                                    }
                                  >
                                    {feedback.isVisible ? (
                                      <EyeOff className='mr-2 h-4 w-4' />
                                    ) : (
                                      <Eye className='mr-2 h-4 w-4' />
                                    )}
                                    {feedback.isVisible ? 'Hide' : 'Show'}
                                  </DropdownMenuItem>

                                  <DropdownMenuSeparator />

                                  <DropdownMenuItem
                                    className='text-red-500!'
                                    onClick={() =>
                                      feedbackActionMutation.mutate({
                                        eventId: selectedEventId,
                                        feedbackId: feedback.id,
                                        action: 'delete',
                                      })
                                    }
                                  >
                                    <Trash2 className='mr-2 h-4 w-4' />
                                    Delete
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
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value='registrations' className='space-y-4'>
            <Card>
              <CardHeader>
                <CardTitle>Event Registrations</CardTitle>
                <CardDescription>Inspect registrations and perform check-in/delete actions.</CardDescription>
              </CardHeader>

              <CardContent className='space-y-4'>
                <Select
                  value={selectedEventId || 'none'}
                  onValueChange={(value) =>
                    setSelectedEventId(value === 'none' ? '' : value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder='Select event' />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value='none'>Select event</SelectItem>
                    {eventOptions.map((event) => (
                      <SelectItem key={event.id} value={event.id}>
                        {event.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className='rounded-md border'>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Attendee</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Payment</TableHead>
                        <TableHead>Checked In</TableHead>
                        <TableHead className='w-[70px]'>Actions</TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {!selectedEventId ? (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className='text-center text-muted-foreground'
                          >
                            Select an event to load registrations.
                          </TableCell>
                        </TableRow>
                      ) : registrationsQuery.isLoading ? (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className='text-center text-muted-foreground'
                          >
                            Loading registrations...
                          </TableCell>
                        </TableRow>
                      ) : (registrationsQuery.data?.data ?? []).length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className='text-center text-muted-foreground'
                          >
                            No registrations found.
                          </TableCell>
                        </TableRow>
                      ) : (
                        (registrationsQuery.data?.data ?? []).map((registration: any) => (
                          <TableRow key={registration.id}>
                            <TableCell>{registration.attendeeName || 'N/A'}</TableCell>
                            <TableCell>{registration.attendeeEmail || 'N/A'}</TableCell>
                            <TableCell>{registration.paymentStatus || 'N/A'}</TableCell>
                            <TableCell>
                              {registration.checkedInAt
                                ? fmt(String(registration.checkedInAt))
                                : 'No'}
                            </TableCell>
                            <TableCell>
                              <DropdownMenu modal={false}>
                                <DropdownMenuTrigger asChild>
                                  <Button variant='ghost' className='h-8 w-8 p-0'>
                                    <DotsHorizontalIcon className='h-4 w-4' />
                                  </Button>
                                </DropdownMenuTrigger>

                                <DropdownMenuContent align='end'>
                                  <DropdownMenuItem
                                    onClick={() =>
                                      registrationActionMutation.mutate({
                                        eventId: selectedEventId,
                                        registrationId: registration.id,
                                        action: 'check-in',
                                      })
                                    }
                                  >
                                    <Check className='mr-2 h-4 w-4' />
                                    Check In
                                  </DropdownMenuItem>

                                  <DropdownMenuSeparator />

                                  <DropdownMenuItem
                                    className='text-red-500!'
                                    onClick={() =>
                                      registrationActionMutation.mutate({
                                        eventId: selectedEventId,
                                        registrationId: registration.id,
                                        action: 'delete',
                                      })
                                    }
                                  >
                                    <Trash2 className='mr-2 h-4 w-4' />
                                    Delete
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
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>External Registrations (All Events)</CardTitle>
                <CardDescription>Cross-event external registration tracking.</CardDescription>
              </CardHeader>

              <CardContent>
                <div className='rounded-md border'>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Event ID</TableHead>
                        <TableHead>Created</TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {externalRegistrationsQuery.isLoading ? (
                        <TableRow>
                          <TableCell
                            colSpan={4}
                            className='text-center text-muted-foreground'
                          >
                            Loading external registrations...
                          </TableCell>
                        </TableRow>
                      ) : (externalRegistrationsQuery.data?.data ?? []).length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={4}
                            className='text-center text-muted-foreground'
                          >
                            No external registrations.
                          </TableCell>
                        </TableRow>
                      ) : (
                        (externalRegistrationsQuery.data?.data ?? []).map(
                          (registration: any) => (
                            <TableRow key={registration.id}>
                              <TableCell>{registration.attendeeName || 'N/A'}</TableCell>
                              <TableCell>{registration.attendeeEmail || 'N/A'}</TableCell>
                              <TableCell className='max-w-[240px] truncate'>
                                {registration.eventId}
                              </TableCell>
                              <TableCell>{fmt(registration.createdAt)}</TableCell>
                            </TableRow>
                          )
                        )
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </Main>

      <Dialog open={typeDialogOpen} onOpenChange={setTypeDialogOpen}>
        <DialogContent className='sm:max-w-[520px]'>
          <DialogHeader>
            <DialogTitle>
              {typeDialogMode === 'create' ? 'Create Event Type' : 'Edit Event Type'}
            </DialogTitle>
            <DialogDescription>Create event taxonomy used in forms and filters.</DialogDescription>
          </DialogHeader>

          <div className='space-y-3'>
            <div>
              <Label>Name</Label>
              <Input
                className='mt-2'
                value={typeForm.name}
                onChange={(e) =>
                  setTypeForm((p) => ({ ...p, name: e.target.value }))
                }
              />
            </div>

            <div>
              <Label>Slug</Label>
              <Input
                className='mt-2'
                value={typeForm.slug}
                onChange={(e) =>
                  setTypeForm((p) => ({ ...p, slug: e.target.value }))
                }
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant='outline' onClick={() => setTypeDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={saveType}>
              {typeDialogMode === 'create' ? 'Create' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={typeDeleteOpen}
        onOpenChange={setTypeDeleteOpen}
        title='Delete event type?'
        desc='This action cannot be undone.'
        destructive
        confirmText='Delete'
        handleConfirm={() => deleteTypeMutation.mutate(typeDeleteId)}
        isLoading={deleteTypeMutation.isPending}
      />

      <ConfirmDialog
        open={deleteEventOpen}
        onOpenChange={setDeleteEventOpen}
        title='Delete event?'
        desc='This action cannot be undone.'
        destructive
        confirmText='Delete'
        handleConfirm={() => deleteEventMutation.mutate(deleteEventId)}
        isLoading={deleteEventMutation.isPending}
      />
    </>
  )
}