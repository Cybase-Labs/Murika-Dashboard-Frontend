export type EventStatus = 'DRAFT' | 'SUBMITTED' | 'PUBLISHED' | 'CANCELLED' | 'REJECTED' | string
export type EventFormat = 'IN_PERSON' | 'ONLINE' | 'HYBRID' | string
export type EventTicketMode = 'FREE' | 'PAID' | string

export interface EventTypeDTO {
  id: string
  name: string
  slug: string
  isActive: boolean
  createdByUserId?: string
  createdAt?: string
  updatedAt?: string
}

export interface EventTicketOptionDTO {
  id?: string
  name: string
  price?: string
  currency?: string
  earlyBirdEndAt?: string
  seatsLimit?: number
  seatsSold?: number
}

export interface EventDTO {
  id: string
  title: string
  description?: string
  startAt?: string
  endAt?: string
  format?: EventFormat
  status?: EventStatus
  visibility?: string
  city?: string
  district?: string
  address?: string
  onlineLink?: string
  externalRegistrationLink?: string
  coverImageUrl?: string
  coverImageFileId?: string
  capacity?: number
  registrationsCount?: number
  ticketMode?: EventTicketMode
  isFeatured?: boolean
  viewsCount?: number
  organiserUserId?: string
  creative_profile_id?: string
  creative_names?: string
  types?: EventTypeDTO[]
  disciplines?: string[]
  ticketOptions?: EventTicketOptionDTO[]
  createdAt?: string
  updatedAt?: string
  publishedAt?: string
  [key: string]: unknown
}

export interface CreateEventTypeDTO {
  name: string
  slug: string
}

export interface UpdateEventTypeDTO {
  name?: string
  slug?: string
}

export interface EventFiltersDTO {
  page?: number
  limit?: number
  search?: string
  status?: EventStatus
  format?: EventFormat
  visibility?: string
  isFeatured?: boolean
}

export interface CreateEventDTO {
  title: string
  description?: string
  startAt: string
  endAt: string
  format: EventFormat
  typeIds?: string[]
  city?: string
  district?: string
  address?: string
  onlineLink?: string
  externalRegistrationLink?: string
  coverImageUrl?: string
  coverImageFileId?: string
  capacity?: number
  ticketMode?: EventTicketMode
  ticketOptions?: EventTicketOptionDTO[]
  visibility?: string
  disciplines?: string[]
  speakers?: Array<{ profileUserId: string; orderIndex?: number }>
  agenda?: Array<{
    title: string
    description?: string
    startTime?: string
    endTime?: string
    speakerName?: string
    speakerId?: string
    orderIndex?: number
  }>
}

export interface UpdateEventDTO extends Partial<CreateEventDTO> {}

export interface EventFeedbackDTO {
  id: string
  eventId: string
  userId?: string
  overallRating?: number
  contentQuality?: number
  organization?: number
  comment?: string
  isHidden?: boolean
  names?: string
  creative_profile_id?: string
  createdAt?: string
  updatedAt?: string
  [key: string]: unknown
}

export interface CreateEventFeedbackDTO {
  overallRating: number
  contentQuality?: number
  organization?: number
  comment?: string
}

export interface UpdateEventFeedbackDTO extends Partial<CreateEventFeedbackDTO> {}

export interface EventRegistrationDTO {
  id: string
  eventId: string
  userId?: string
  attendeeName?: string
  attendeeEmail?: string
  attendeePhone?: string
  paymentStatus?: string
  checkedInAt?: string | null
  inviteCodeUsed?: string
  creative_profile_id?: string
  createdAt?: string
  updatedAt?: string
  [key: string]: unknown
}

export interface RegisterEventDTO {
  userId?: string
  attendeeName: string
  attendeeEmail: string
  attendeePhone?: string
  ticketOptionId?: string
  inviteCode?: string
}

export interface UpdateEventRegistrationDTO extends Partial<RegisterEventDTO> {
  paymentStatus?: string
}
