import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { createEvent, getEventById, getEventTypes, updateEvent } from '@/api/events'
import { filesBaseURL } from '@/api/client'
import { uploadFile } from '@/api/files'
import { CreateEventDTO, EventDTO, EventTicketOptionDTO } from '@/api/types/events'
import { EFileType } from '@/api/types/files'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { handleServerError } from '@/lib/handle-server-error'
import { Calendar, ImageIcon, Loader2, MapPin, Plus, Video, X } from 'lucide-react'

type EventEditorFormProps = {
  mode: 'create' | 'edit'
  eventId?: string
  onCancel: () => void
  onSuccess: () => void
}

type EventFormState = CreateEventDTO

const createDefaultTicketOption = (): EventTicketOptionDTO => ({
  name: '',
  price: '',
  currency: 'RWF',
  seatsLimit: 0,
  earlyBirdEndAt: '',
})

const DEFAULT_FORM: EventFormState = {
  title: '',
  description: '',
  startAt: '',
  endAt: '',
  format: 'IN_PERSON',
  typeIds: [],
  city: '',
  district: '',
  address: '',
  onlineLink: '',
  externalRegistrationLink: '',
  coverImageFileId: '',
  capacity: 50,
  ticketMode: 'FREE',
  ticketOptions: [],
  visibility: 'PUBLIC',
  disciplines: [],
}

function toInputDateTime(value?: string) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const offset = date.getTimezoneOffset() * 60 * 1000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

function toApiDateTime(value?: string) {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

function mapEventToForm(event: EventDTO): EventFormState {
  return {
    title: event.title || '',
    description: event.description || '',
    startAt: toInputDateTime(event.startAt),
    endAt: toInputDateTime(event.endAt),
    format: event.format || 'IN_PERSON',
    typeIds: (event.types ?? []).map((type) => type.id),
    city: event.city || '',
    district: event.district || '',
    address: event.address || '',
    onlineLink: event.onlineLink || '',
    externalRegistrationLink: event.externalRegistrationLink || '',
    coverImageFileId: event.coverImageFileId || '',
    capacity: event.capacity || 50,
    ticketMode: event.ticketMode || 'FREE',
    ticketOptions: (event.ticketOptions ?? []).map((option) => ({
      name: option.name,
      price: option.price ?? '',
      currency: option.currency || 'RWF',
      seatsLimit: option.seatsLimit ?? 0,
      earlyBirdEndAt: toInputDateTime(option.earlyBirdEndAt),
    })),
    visibility: event.visibility || 'PUBLIC',
    disciplines: event.disciplines || [],
  }
}

export function EventEditorForm({ mode, eventId, onCancel, onSuccess }: EventEditorFormProps) {
  const isEdit = mode === 'edit'
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [formData, setFormData] = useState<EventFormState>(DEFAULT_FORM)
  const [coverPreview, setCoverPreview] = useState('')
  const [isUploadingCover, setIsUploadingCover] = useState(false)
  const [typeSearch, setTypeSearch] = useState('')

  const eventTypesQuery = useQuery({
    queryKey: ['events', 'types', 'editor'],
    queryFn: () => getEventTypes({ page: 1, limit: 200 }),
  })

  const eventQuery = useQuery({
    queryKey: ['events', 'details', eventId],
    queryFn: () => getEventById(String(eventId)),
    enabled: isEdit && !!eventId,
  })

  useEffect(() => {
    if (!eventQuery.data?.data) return
    const event = eventQuery.data.data
    setFormData(mapEventToForm(event))

    if (event.coverImageFileId) {
      setCoverPreview(`${filesBaseURL}/v1/files/stream/id/${event.coverImageFileId}`)
    } else {
      setCoverPreview('')
    }
  }, [eventQuery.data?.data])

  useEffect(() => {
    if (formData.ticketMode === 'PAID' && (formData.ticketOptions?.length ?? 0) === 0) {
      setFormData((prev) => ({ ...prev, ticketOptions: [createDefaultTicketOption()] }))
    }
  }, [formData.ticketMode, formData.ticketOptions?.length])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload: CreateEventDTO = {
        ...formData,
        title: formData.title.trim(),
        description: formData.description?.trim() || undefined,
        startAt: toApiDateTime(formData.startAt) || '',
        endAt: toApiDateTime(formData.endAt) || '',
        onlineLink:
          formData.format === 'ONLINE' || formData.format === 'HYBRID'
            ? formData.onlineLink?.trim() || undefined
            : undefined,
        city:
          formData.format === 'IN_PERSON' || formData.format === 'HYBRID'
            ? formData.city?.trim() || undefined
            : undefined,
        district:
          formData.format === 'IN_PERSON' || formData.format === 'HYBRID'
            ? formData.district?.trim() || undefined
            : undefined,
        address:
          formData.format === 'IN_PERSON' || formData.format === 'HYBRID'
            ? formData.address?.trim() || undefined
            : undefined,
        externalRegistrationLink: formData.externalRegistrationLink?.trim() || undefined,
        ticketOptions:
          formData.ticketMode === 'PAID'
            ? (formData.ticketOptions ?? []).map((option) => ({
                ...option,
                price: option.price || '0',
                currency: option.currency || 'RWF',
                earlyBirdEndAt: toApiDateTime(option.earlyBirdEndAt) || undefined,
              }))
            : [],
      }

      if (isEdit) {
        return updateEvent(String(eventId), payload)
      }

      return createEvent(payload)
    },
    onSuccess: async () => {
      toast.success(isEdit ? 'Event updated successfully.' : 'Event created successfully.')
      await queryClient.invalidateQueries({ queryKey: ['events'] })
      onSuccess()
    },
    onError: (error) => {
      handleServerError(error)
    },
  })

  const filteredTypes = useMemo(() => {
    const allTypes = eventTypesQuery.data?.data ?? []

    if (!typeSearch.trim()) return allTypes

    return allTypes.filter((type) =>
      type.name.toLowerCase().includes(typeSearch.trim().toLowerCase())
    )
  }, [eventTypesQuery.data?.data, typeSearch])

  const toggleType = (typeId: string) => {
    setFormData((prev) => ({
      ...prev,
      typeIds: prev.typeIds?.includes(typeId)
        ? prev.typeIds.filter((id) => id !== typeId)
        : [...(prev.typeIds ?? []), typeId],
    }))
  }

  const updateTicketOption = (
    index: number,
    key: keyof EventTicketOptionDTO,
    value: string | number
  ) => {
    setFormData((prev) => ({
      ...prev,
      ticketOptions: (prev.ticketOptions ?? []).map((option, optionIndex) =>
        optionIndex === index ? { ...option, [key]: value } : option
      ),
    }))
  }

  const addTicketOption = () => {
    setFormData((prev) => ({
      ...prev,
      ticketOptions: [...(prev.ticketOptions ?? []), createDefaultTicketOption()],
    }))
  }

  const removeTicketOption = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      ticketOptions: (prev.ticketOptions ?? []).filter((_, optionIndex) => optionIndex !== index),
    }))
  }

  const uploadCoverImage = async (file: File) => {
    setIsUploadingCover(true)

    try {
      const uploaded = await uploadFile(file, EFileType.OTHER)
      setFormData((prev) => ({ ...prev, coverImageFileId: uploaded.id }))
      setCoverPreview(`${filesBaseURL}/v1/files/stream/id/${uploaded.id}`)
      toast.success('Cover image uploaded.')
    } catch (error) {
      handleServerError(error)
    } finally {
      setIsUploadingCover(false)
    }
  }

  const handleSubmit = () => {
    if (!formData.title.trim() || !formData.startAt || !formData.endAt) {
      toast.error('Title, start date, and end date are required.')
      return
    }

    if (!formData.typeIds?.length) {
      toast.error('Select at least one event type.')
      return
    }

    saveMutation.mutate()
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

      <Main className='flex flex-1 flex-col gap-4 bg-gradient-to-b from-muted/20 to-background sm:gap-6'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='text-2xl font-semibold tracking-tight'>
              {isEdit ? 'Edit Event' : 'Create Event'}
            </h1>
            <p className='text-muted-foreground mt-1 text-sm'>
              {isEdit
                ? 'Update event details using the same event management APIs.'
                : 'Create a new event with the event management APIs.'}
            </p>
          </div>
          <div className='flex gap-2'>
            <Button variant='outline' onClick={onCancel}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={saveMutation.isPending || eventQuery.isLoading}>
              {saveMutation.isPending ? 'Saving...' : isEdit ? 'Save changes' : 'Create event'}
            </Button>
          </div>
        </div>

        {isEdit && eventQuery.isLoading ? (
          <div className='flex min-h-60 items-center justify-center'>
            <Loader2 className='h-8 w-8 animate-spin text-muted-foreground' />
          </div>
        ) : (
          <Card className='border-border/70 shadow-sm'>
            <CardHeader>
              <CardTitle>Event Details</CardTitle>
              <CardDescription>Core details, ticketing, visibility, and cover image.</CardDescription>
            </CardHeader>
            <CardContent className='space-y-8'>
              <div>
                <Label className='text-sm font-medium'>Cover image</Label>
                {coverPreview ? (
                  <div className='relative mt-3 overflow-hidden rounded-xl border bg-card'>
                    <img src={coverPreview} alt='Event cover' className='h-64 w-full object-cover' />
                    <Button
                      type='button'
                      size='icon'
                      variant='secondary'
                      className='absolute right-3 top-3 h-8 w-8 rounded-full'
                      onClick={() => {
                        setCoverPreview('')
                        setFormData((prev) => ({ ...prev, coverImageFileId: '' }))
                      }}
                    >
                      <X className='h-4 w-4' />
                    </Button>
                  </div>
                ) : (
                  <button
                    type='button'
                    className='mt-3 flex h-64 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-muted-foreground/30 bg-muted/30 transition hover:border-primary/50 hover:bg-primary/5'
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingCover}
                  >
                    {isUploadingCover ? (
                      <Loader2 className='h-8 w-8 animate-spin text-muted-foreground' />
                    ) : (
                      <>
                        <ImageIcon className='h-10 w-10 text-muted-foreground' />
                        <span className='text-sm font-medium text-muted-foreground'>Upload cover image</span>
                      </>
                    )}
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type='file'
                  accept='image/*'
                  className='hidden'
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) {
                      uploadCoverImage(file)
                    }
                  }}
                />
              </div>

              <div className='grid gap-4 md:grid-cols-2'>
                <div className='md:col-span-2'>
                  <Label>Title</Label>
                  <Input
                    className='mt-2 h-11'
                    value={formData.title}
                    onChange={(event) => setFormData((prev) => ({ ...prev, title: event.target.value }))}
                  />
                </div>

                <div className='md:col-span-2'>
                  <Label>Description</Label>
                  <Textarea
                    className='mt-2 min-h-32'
                    value={formData.description}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, description: event.target.value }))
                    }
                  />
                </div>

                <div>
                  <Label>Start at</Label>
                  <Input
                    className='mt-2 h-11'
                    type='datetime-local'
                    value={formData.startAt}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, startAt: event.target.value }))
                    }
                  />
                </div>

                <div>
                  <Label>End at</Label>
                  <Input
                    className='mt-2 h-11'
                    type='datetime-local'
                    value={formData.endAt}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, endAt: event.target.value }))
                    }
                  />
                </div>

                <div className='md:col-span-2'>
                  <Label>Format</Label>
                  <div className='mt-2 grid gap-3 sm:grid-cols-3'>
                    {[
                      { value: 'IN_PERSON', label: 'In person', icon: MapPin },
                      { value: 'ONLINE', label: 'Online', icon: Video },
                      { value: 'HYBRID', label: 'Hybrid', icon: Calendar },
                    ].map((option) => {
                      const Icon = option.icon
                      const isSelected = formData.format === option.value
                      return (
                        <button
                          key={option.value}
                          type='button'
                          onClick={() => setFormData((prev) => ({ ...prev, format: option.value }))}
                          className={`rounded-xl border p-4 text-left transition ${
                            isSelected
                              ? 'border-primary bg-primary/10'
                              : 'border-border/70 bg-card hover:border-primary/40'
                          }`}
                        >
                          <Icon className='mb-2 h-5 w-5' />
                          <p className='text-sm font-medium'>{option.label}</p>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className='md:col-span-2'>
                  <Label>Visibility</Label>
                  <div className='mt-2 grid gap-3 sm:grid-cols-3'>
                    {[
                      { value: 'PUBLIC', label: 'Public' },
                      { value: 'MEMBERS_ONLY', label: 'Members only' },
                      { value: 'PRIVATE_LINK', label: 'Private link' },
                    ].map((option) => {
                      const isSelected = formData.visibility === option.value
                      return (
                        <button
                          key={option.value}
                          type='button'
                          onClick={() => setFormData((prev) => ({ ...prev, visibility: option.value }))}
                          className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
                            isSelected
                              ? 'border-primary bg-primary/10'
                              : 'border-border/70 bg-card hover:border-primary/40'
                          }`}
                        >
                          {option.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <Label>Capacity</Label>
                  <Input
                    className='mt-2 h-11'
                    type='number'
                    min='1'
                    value={String(formData.capacity ?? 0)}
                    onChange={(event) =>
                      setFormData((prev) => ({
                        ...prev,
                        capacity: Number(event.target.value || 0),
                      }))
                    }
                  />
                </div>

                <div>
                  <Label>Ticket mode</Label>
                  <div className='mt-2 grid grid-cols-2 gap-2'>
                    {['FREE', 'PAID'].map((mode) => {
                      const isSelected = formData.ticketMode === mode
                      return (
                        <button
                          key={mode}
                          type='button'
                          onClick={() => {
                            setFormData((prev) => ({
                              ...prev,
                              ticketMode: mode,
                              ticketOptions: mode === 'FREE' ? [] : prev.ticketOptions,
                            }))
                          }}
                          className={`rounded-lg border py-2 text-sm font-medium transition ${
                            isSelected
                              ? 'border-primary bg-primary/10'
                              : 'border-border/70 bg-card hover:border-primary/40'
                          }`}
                        >
                          {mode}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {(formData.format === 'IN_PERSON' || formData.format === 'HYBRID') && (
                  <>
                    <div>
                      <Label>City</Label>
                      <Input
                        className='mt-2 h-11'
                        value={formData.city}
                        onChange={(event) => setFormData((prev) => ({ ...prev, city: event.target.value }))}
                      />
                    </div>
                    <div>
                      <Label>District</Label>
                      <Input
                        className='mt-2 h-11'
                        value={formData.district}
                        onChange={(event) =>
                          setFormData((prev) => ({ ...prev, district: event.target.value }))
                        }
                      />
                    </div>
                    <div className='md:col-span-2'>
                      <Label>Address</Label>
                      <Input
                        className='mt-2 h-11'
                        value={formData.address}
                        onChange={(event) =>
                          setFormData((prev) => ({ ...prev, address: event.target.value }))
                        }
                      />
                    </div>
                  </>
                )}

                {(formData.format === 'ONLINE' || formData.format === 'HYBRID') && (
                  <div className='md:col-span-2'>
                    <Label>Online link</Label>
                    <Input
                      className='mt-2 h-11'
                      value={formData.onlineLink}
                      onChange={(event) =>
                        setFormData((prev) => ({ ...prev, onlineLink: event.target.value }))
                      }
                    />
                  </div>
                )}

                <div className='md:col-span-2'>
                  <Label>External registration link</Label>
                  <Input
                    className='mt-2 h-11'
                    value={formData.externalRegistrationLink}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, externalRegistrationLink: event.target.value }))
                    }
                  />
                </div>
              </div>

              <div>
                <Label>Event types</Label>
                <Input
                  className='mt-2'
                  placeholder='Search and select event types...'
                  value={typeSearch}
                  onChange={(event) => setTypeSearch(event.target.value)}
                />
                {!!formData.typeIds?.length && (
                  <div className='mt-2 flex flex-wrap gap-2'>
                    {formData.typeIds.map((id) => {
                      const type = (eventTypesQuery.data?.data ?? []).find((item) => item.id === id)
                      return (
                        <button
                          key={id}
                          type='button'
                          className='inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary'
                          onClick={() => toggleType(id)}
                        >
                          {type?.name || id}
                          <X className='h-3 w-3' />
                        </button>
                      )
                    })}
                  </div>
                )}
                <div className='mt-2 max-h-52 overflow-y-auto rounded-xl border p-2'>
                  {filteredTypes.length === 0 ? (
                    <p className='text-sm text-muted-foreground'>No event types found.</p>
                  ) : (
                    filteredTypes.map((type) => {
                      const checked = formData.typeIds?.includes(type.id)
                      return (
                        <label
                          key={type.id}
                          className='flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted'
                        >
                          <input
                            type='checkbox'
                            checked={checked}
                            onChange={() => toggleType(type.id)}
                          />
                          <span className='text-sm'>{type.name}</span>
                        </label>
                      )
                    })
                  )}
                </div>
              </div>

              {formData.ticketMode === 'PAID' && (
                <div>
                  <div className='mb-2 flex items-center justify-between'>
                    <Label>Ticket options</Label>
                    <Button type='button' variant='outline' size='sm' onClick={addTicketOption}>
                      <Plus className='mr-1 h-4 w-4' />
                      Add option
                    </Button>
                  </div>
                  <div className='space-y-3'>
                    {(formData.ticketOptions ?? []).map((option, index) => (
                      <div key={index} className='rounded-xl border p-4'>
                        <div className='mb-2 flex items-center justify-between'>
                          <p className='text-sm font-medium'>Option {index + 1}</p>
                          <Button
                            type='button'
                            variant='ghost'
                            size='icon'
                            className='h-7 w-7'
                            onClick={() => removeTicketOption(index)}
                          >
                            <X className='h-4 w-4' />
                          </Button>
                        </div>
                        <div className='grid gap-3 md:grid-cols-2'>
                          <div>
                            <Label>Name</Label>
                            <Input
                              className='mt-1 h-10'
                              value={option.name}
                              onChange={(event) =>
                                updateTicketOption(index, 'name', event.target.value)
                              }
                            />
                          </div>
                          <div>
                            <Label>Price</Label>
                            <Input
                              className='mt-1 h-10'
                              type='number'
                              value={String(option.price ?? '')}
                              onChange={(event) =>
                                updateTicketOption(index, 'price', event.target.value)
                              }
                            />
                          </div>
                          <div>
                            <Label>Currency</Label>
                            <Select
                              value={option.currency || 'RWF'}
                              onValueChange={(value) => updateTicketOption(index, 'currency', value)}
                            >
                              <SelectTrigger className='mt-1 h-10'>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value='RWF'>RWF</SelectItem>
                                <SelectItem value='USD'>USD</SelectItem>
                                <SelectItem value='EUR'>EUR</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label>Seats limit</Label>
                            <Input
                              className='mt-1 h-10'
                              type='number'
                              value={String(option.seatsLimit ?? 0)}
                              onChange={(event) =>
                                updateTicketOption(index, 'seatsLimit', Number(event.target.value || 0))
                              }
                            />
                          </div>
                          <div className='md:col-span-2'>
                            <Label>Early bird end</Label>
                            <Input
                              className='mt-1 h-10'
                              type='datetime-local'
                              value={toInputDateTime(option.earlyBirdEndAt)}
                              onChange={(event) =>
                                updateTicketOption(index, 'earlyBirdEndAt', event.target.value)
                              }
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className='flex items-center justify-end gap-2 border-t pt-5'>
                <Button variant='outline' onClick={onCancel}>Cancel</Button>
                <Button onClick={handleSubmit} disabled={saveMutation.isPending || eventQuery.isLoading}>
                  {saveMutation.isPending ? (
                    <span className='inline-flex items-center gap-2'>
                      <Loader2 className='h-4 w-4 animate-spin' />
                      Saving...
                    </span>
                  ) : isEdit ? 'Save changes' : 'Create event'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </Main>
    </>
  )
}
