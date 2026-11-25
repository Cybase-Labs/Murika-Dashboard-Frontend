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
  audienceId?: string
}

export type CreateMailchimpTagInput = {
  name: string
  audienceId?: string
}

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
  >('/v1/mailchimp/audiences')

  return unwrapData(response.data)
}

export async function createMailchimpContact(
  input: CreateMailchimpContactInput
) {
  const payload = {
    email: input.email.trim(),
    ...(input.firstName?.trim() ? { firstName: input.firstName.trim() } : {}),
    ...(input.lastName?.trim() ? { lastName: input.lastName.trim() } : {}),
    ...(input.audienceId ? { audienceId: input.audienceId } : {}),
  }

  return apiClient.post('/v1/mailchimp/contacts', payload)
}

export async function createMailchimpTag(input: CreateMailchimpTagInput) {
  const payload = {
    name: input.name.trim(),
    ...(input.audienceId ? { audienceId: input.audienceId } : {}),
  }

  return apiClient.post('/v1/mailchimp/tags', payload)
}
