import { apiClient } from './client'
import {
  CreateEventDTO,
  CreateEventFeedbackDTO,
  CreateEventTypeDTO,
  EventDTO,
  EventFeedbackDTO,
  EventFiltersDTO,
  EventRegistrationDTO,
  EventTypeDTO,
  RegisterEventDTO,
  UpdateEventDTO,
  UpdateEventFeedbackDTO,
  UpdateEventRegistrationDTO,
  UpdateEventTypeDTO,
} from './types/events'
import { PaginatedResBodyDTO, ResBodyDTO } from './types/response'

// Event types
export async function createEventType(dto: CreateEventTypeDTO): Promise<ResBodyDTO<EventTypeDTO>> {
  return apiClient.post('/v1/events/types', dto).then((response) => response.data)
}

export async function getEventTypes(filters: { page?: number; limit?: number; search?: string } = {}): Promise<PaginatedResBodyDTO<EventTypeDTO>> {
  return apiClient.get('/v1/events/types', { params: filters }).then((response) => response.data)
}

export async function getEventTypeById(id: string): Promise<ResBodyDTO<EventTypeDTO>> {
  return apiClient.get(`/v1/events/types/${id}`).then((response) => response.data)
}

export async function updateEventType(id: string, dto: UpdateEventTypeDTO): Promise<ResBodyDTO<EventTypeDTO>> {
  return apiClient.put(`/v1/events/types/${id}`, dto).then((response) => response.data)
}

export async function deleteEventType(id: string): Promise<ResBodyDTO<unknown>> {
  return apiClient.delete(`/v1/events/types/${id}`).then((response) => response.data)
}

// Events
export async function createEvent(dto: CreateEventDTO): Promise<ResBodyDTO<EventDTO>> {
  return apiClient.post('/v1/events', dto).then((response) => response.data)
}

export async function getEvents(filters: EventFiltersDTO = {}): Promise<PaginatedResBodyDTO<EventDTO>> {
  return apiClient.get('/v1/events', { params: filters }).then((response) => response.data)
}

export async function getFeaturedEvents(filters: EventFiltersDTO = {}): Promise<PaginatedResBodyDTO<EventDTO>> {
  return apiClient.get('/v1/events/featured', { params: filters }).then((response) => response.data)
}

export async function getAllFeaturedEvents(): Promise<ResBodyDTO<EventDTO[]>> {
  return apiClient.get('/v1/events/featured/all').then((response) => response.data)
}

export async function getPrivateLinkEvents(token: string): Promise<PaginatedResBodyDTO<EventDTO>> {
  return apiClient.get('/v1/events/private-link', { params: { token } }).then((response) => response.data)
}

export async function getMembersOnlyEvents(filters: EventFiltersDTO = {}): Promise<PaginatedResBodyDTO<EventDTO>> {
  return apiClient.get('/v1/events/members-only', { params: filters }).then((response) => response.data)
}

export async function getMyEvents(filters: EventFiltersDTO = {}): Promise<PaginatedResBodyDTO<EventDTO>> {
  return apiClient.get('/v1/events/my-events', { params: filters }).then((response) => response.data)
}

export async function getEventById(id: string, token?: string): Promise<ResBodyDTO<EventDTO>> {
  return apiClient.get(`/v1/events/${id}`, { params: { token } }).then((response) => response.data)
}

export async function updateEvent(id: string, dto: UpdateEventDTO): Promise<ResBodyDTO<EventDTO>> {
  return apiClient.put(`/v1/events/${id}`, dto).then((response) => response.data)
}

export async function deleteEvent(id: string): Promise<ResBodyDTO<unknown>> {
  return apiClient.delete(`/v1/events/${id}`).then((response) => response.data)
}

export async function submitEventForReview(id: string): Promise<ResBodyDTO<EventDTO>> {
  return apiClient.post(`/v1/events/${id}/submit`).then((response) => response.data)
}

export async function publishEvent(id: string): Promise<ResBodyDTO<EventDTO>> {
  return apiClient.post(`/v1/events/${id}/publish`).then((response) => response.data)
}

export async function cancelEvent(id: string): Promise<ResBodyDTO<EventDTO>> {
  return apiClient.post(`/v1/events/${id}/cancel`).then((response) => response.data)
}

export async function rejectEvent(id: string): Promise<ResBodyDTO<EventDTO>> {
  return apiClient.post(`/v1/events/${id}/reject`).then((response) => response.data)
}

export async function featureEvent(id: string): Promise<ResBodyDTO<EventDTO>> {
  return apiClient.post(`/v1/events/${id}/feature`).then((response) => response.data)
}

export async function unfeatureEvent(id: string): Promise<ResBodyDTO<EventDTO>> {
  return apiClient.post(`/v1/events/${id}/unfeature`).then((response) => response.data)
}

// Feedback
export async function createEventFeedback(eventId: string, dto: CreateEventFeedbackDTO): Promise<ResBodyDTO<EventFeedbackDTO>> {
  return apiClient.post(`/v1/events/${eventId}/feedback`, dto).then((response) => response.data)
}

export async function getEventFeedback(eventId: string): Promise<ResBodyDTO<EventFeedbackDTO[]>> {
  return apiClient.get(`/v1/events/${eventId}/feedback`).then((response) => response.data)
}

export async function getEventFeedbackById(eventId: string, feedbackId: string): Promise<ResBodyDTO<EventFeedbackDTO>> {
  return apiClient.get(`/v1/events/${eventId}/feedback/${feedbackId}`).then((response) => response.data)
}

export async function updateEventFeedback(eventId: string, feedbackId: string, dto: UpdateEventFeedbackDTO): Promise<ResBodyDTO<EventFeedbackDTO>> {
  return apiClient.put(`/v1/events/${eventId}/feedback/${feedbackId}`, dto).then((response) => response.data)
}

export async function deleteEventFeedback(eventId: string, feedbackId: string): Promise<ResBodyDTO<unknown>> {
  return apiClient.delete(`/v1/events/${eventId}/feedback/${feedbackId}`).then((response) => response.data)
}

export async function toggleEventFeedbackVisibility(eventId: string, feedbackId: string): Promise<ResBodyDTO<EventFeedbackDTO>> {
  return apiClient.post(`/v1/events/${eventId}/feedback/${feedbackId}/toggle-visibility`).then((response) => response.data)
}

// Registrations
export async function getAllExternalRegistrations(): Promise<ResBodyDTO<EventRegistrationDTO[]>> {
  return apiClient.get('/v1/events/external-registrations/all').then((response) => response.data)
}

export async function registerForEvent(eventId: string, dto: RegisterEventDTO): Promise<ResBodyDTO<EventRegistrationDTO>> {
  return apiClient.post(`/v1/events/${eventId}/register`, dto).then((response) => response.data)
}

export async function getEventRegistrations(eventId: string): Promise<ResBodyDTO<EventRegistrationDTO[]>> {
  return apiClient.get(`/v1/events/${eventId}/registrations`).then((response) => response.data)
}

export async function getEventRegistrationById(eventId: string, registrationId: string): Promise<ResBodyDTO<EventRegistrationDTO>> {
  return apiClient.get(`/v1/events/${eventId}/registrations/${registrationId}`).then((response) => response.data)
}

export async function updateEventRegistration(eventId: string, registrationId: string, dto: UpdateEventRegistrationDTO): Promise<ResBodyDTO<EventRegistrationDTO>> {
  return apiClient.put(`/v1/events/${eventId}/registrations/${registrationId}`, dto).then((response) => response.data)
}

export async function deleteEventRegistration(eventId: string, registrationId: string): Promise<ResBodyDTO<unknown>> {
  return apiClient.delete(`/v1/events/${eventId}/registrations/${registrationId}`).then((response) => response.data)
}

export async function checkInEventRegistration(eventId: string, registrationId: string): Promise<ResBodyDTO<EventRegistrationDTO>> {
  return apiClient.post(`/v1/events/${eventId}/registrations/${registrationId}/check-in`).then((response) => response.data)
}

export async function trackExternalRegistration(eventId: string): Promise<ResBodyDTO<unknown>> {
  return apiClient.post(`/v1/events/${eventId}/external-register`).then((response) => response.data)
}

export async function getEventExternalRegistrations(eventId: string): Promise<ResBodyDTO<EventRegistrationDTO[]>> {
  return apiClient.get(`/v1/events/${eventId}/external-registrations`).then((response) => response.data)
}
