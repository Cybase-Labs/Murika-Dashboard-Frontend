import { apiClient } from './client'
import type {
  CommunityGroupDTO,
  CommunityGroupCreationSettingsDTO,
  CommunityReportDTO,
  CommunityReportStatus,
  CreateCommunityGroupDTO,
  UpsertCommunityGroupCreationSettingsDTO,
  UpdateCommunityGroupDTO,
} from './types/community'
import type { PaginatedResBodyDTO, ResBodyDTO } from './types/response'

export async function createCommunityGroup(dto: CreateCommunityGroupDTO): Promise<ResBodyDTO<CommunityGroupDTO>> {
  return apiClient
    .post('/v1/community/groups', dto)
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}

export async function getCommunityGroups(params: {
  page?: number
  limit?: number
  search?: string
  category_ids?: string[]
  is_active?: boolean
  sort_by?: string
} = {}): Promise<PaginatedResBodyDTO<CommunityGroupDTO>> {
  return apiClient
    .get('/v1/community/groups', { params })
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}

export async function getCommunityGroupById(id: string): Promise<ResBodyDTO<CommunityGroupDTO>> {
  return apiClient
    .get(`/v1/community/groups/${id}`)
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}

export async function updateCommunityGroup(id: string, dto: UpdateCommunityGroupDTO): Promise<ResBodyDTO<CommunityGroupDTO>> {
  return apiClient
    .put(`/v1/community/groups/${id}`, dto)
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}

export async function deleteCommunityGroup(id: string): Promise<ResBodyDTO<{ success?: boolean }>> {
  return apiClient
    .delete(`/v1/community/groups/${id}`)
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}

export async function getCommunityReports(params: {
  status?: CommunityReportStatus
  page?: number
  limit?: number
} = {}): Promise<PaginatedResBodyDTO<CommunityReportDTO>> {
  return apiClient
    .get('/v1/community/reports', { params })
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}

export async function updateCommunityReportStatus(
  reportId: string,
  status: CommunityReportStatus
): Promise<ResBodyDTO<CommunityReportDTO>> {
  return apiClient
    .put(`/v1/community/reports/${reportId}/status`, { status })
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}

export async function removeCommunityReportedPost(reportId: string): Promise<ResBodyDTO<{ success?: boolean }>> {
  return apiClient
    .delete(`/v1/community/reports/${reportId}/remove-post`)
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}

export async function getCommunityGroupCreationSettings(): Promise<ResBodyDTO<CommunityGroupCreationSettingsDTO | null>> {
  return apiClient
    .get('/v1/community/settings/group-creation')
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}

export async function createCommunityGroupCreationSettings(
  dto: UpsertCommunityGroupCreationSettingsDTO
): Promise<ResBodyDTO<CommunityGroupCreationSettingsDTO>> {
  return apiClient
    .post('/v1/community/settings/group-creation', dto)
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}

export async function updateCommunityGroupCreationSettings(
  dto: UpsertCommunityGroupCreationSettingsDTO
): Promise<ResBodyDTO<CommunityGroupCreationSettingsDTO>> {
  return apiClient
    .put('/v1/community/settings/group-creation', dto)
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}

export async function deleteCommunityGroupCreationSettings(): Promise<ResBodyDTO<{ success?: boolean }>> {
  return apiClient
    .delete('/v1/community/settings/group-creation')
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}
