import { apiClient } from './client'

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
const DEFAULT_AUDIENCE_NAME = 'Murika audience'
const DEFAULT_SENDER_NAME = 'Murika'
const DEFAULT_SENDER_EMAIL = 'contact@murika.rw'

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
  selectedAudienceId: string,
  audiences: MailchimpAudience[]
) {
  const existingAudienceId = selectedAudienceId || audiences[0]?.id
  if (existingAudienceId) return existingAudienceId

  const response = await apiClient.post<
    MailchimpAudience | ApiEnvelope<MailchimpAudience>
  >(`${MARKETING_API_URL}/audiences`, {
    name: DEFAULT_AUDIENCE_NAME,
    defaultSenderName: DEFAULT_SENDER_NAME,
    defaultSenderEmail: DEFAULT_SENDER_EMAIL,
    replyToEmail: DEFAULT_SENDER_EMAIL,
  })
  const audience = unwrapData(response.data)

  if (!audience?.id) {
    throw new Error('The audience was created without returning its ID.')
  }

  return audience.id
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
