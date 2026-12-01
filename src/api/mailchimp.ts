import { apiClient } from './client'
import {
  ensureDefaultAudience,
  isDefaultAudience,
} from './default-audience'

export type MailchimpAudience = {
  id: string
  name: string
  memberCount?: number
}

export type CreateMailchimpContactInput = {
  email: string
  firstName?: string
  lastName?: string
  audienceId: string
  consentProof: { formVersion: string; acceptedAt: string }
}

export type CreateMailchimpTagInput = {
  name: string
  audienceId: string
}

const MARKETING_API_URL = '/v1/marketing'
type ApiEnvelope<T> = {
  data?: T
}

function unwrapData<T>(responseData: T | ApiEnvelope<T>): T {
  if (
    responseData &&
    typeof responseData === 'object' &&
    'data' in responseData &&
    responseData.data !== undefined
  ) {
    return responseData.data
  }

  return responseData as T
}

export async function getMailchimpAudiences() {
  const response = await apiClient.get<
    MailchimpAudience[] | ApiEnvelope<MailchimpAudience[]>
  >(`${MARKETING_API_URL}/audiences`, {
    params: { status: 'ACTIVE' },
  })

  return unwrapData(response.data)
}

export async function getOrCreateMailchimpAudienceId(
  _selectedAudienceId: string,
  audiences: MailchimpAudience[]
) {
  const defaultAudience = audiences.find(isDefaultAudience)
  if (defaultAudience?.id) return defaultAudience.id

  return (await ensureDefaultAudience()).id
}

export async function createMailchimpContact(
  input: CreateMailchimpContactInput
) {
  const payload = {
    email: input.email.trim(),
    ...(input.firstName?.trim() ? { firstName: input.firstName.trim() } : {}),
    ...(input.lastName?.trim() ? { lastName: input.lastName.trim() } : {}),
    subscriptionStatus: 'SUBSCRIBED',
    consentSource: 'ADMIN',
    consentProof: input.consentProof,
  }

  return apiClient.post(`${MARKETING_API_URL}/contacts`, payload, {
    params: { audienceId: input.audienceId },
  })
}

export async function createMailchimpTag(input: CreateMailchimpTagInput) {
  const payload = {
    name: input.name.trim(),
    audienceId: input.audienceId,
  }

  return apiClient.post(`${MARKETING_API_URL}/tags`, payload)
}
