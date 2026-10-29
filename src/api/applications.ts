import { apiClient } from './client'
import type { OpportunityApplicationDTO, EApplicationStatus } from './types/applications'
import type { PaginatedResBodyDTO } from './types/response'

export async function getOpportunityApplications(
  opportunityId: string,
  params: { page?: number; limit?: number; status?: EApplicationStatus } = {}
): Promise<PaginatedResBodyDTO<OpportunityApplicationDTO>> {
  return apiClient
    .get(`/v1/applications/opportunities/${opportunityId}`, { params })
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}

export async function getExternalOpportunityApplications(
  opportunityId: string,
  params: { page?: number; limit?: number } = {}
): Promise<PaginatedResBodyDTO<OpportunityApplicationDTO>> {
  return apiClient
    .get(`/v1/applications/external/${opportunityId}`, { params })
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}
