import { apiClient } from "./client";
import { CreateOpportunityDTO, OpportunitiesFiltersDTO, OpportunityDTO, UpdateOpportunityDTO } from "./types/opportunities";
import { PaginatedResBodyDTO, ResBodyDTO } from "./types/response";

export async function getOpportunityById(id: string): Promise<ResBodyDTO<OpportunityDTO>> {
    return apiClient.get(`/v1/opportunities/${id}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function createOpportunity(dto: CreateOpportunityDTO): Promise<import('./types/response').ResBodyDTO<OpportunityDTO>> {
    return apiClient.post('/v1/opportunities', dto)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getPaginatedOpportunities(filters: OpportunitiesFiltersDTO = {}): Promise<PaginatedResBodyDTO<OpportunityDTO>> {
    return apiClient.get('/v1/opportunities', { params: filters })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function updateOpportunity(id: string, dto: UpdateOpportunityDTO): Promise<ResBodyDTO<OpportunityDTO>> {
    return apiClient.put(`/v1/opportunities/${id}`, dto)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function softDeleteOpportunity(id: string, reason?: string): Promise<ResBodyDTO<OpportunityDTO>> {
    return apiClient.delete(`/v1/opportunities/${id}`, { data: { reason: reason || 'Removed by admin dashboard' } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function publishOpportunity(id: string): Promise<ResBodyDTO<OpportunityDTO>> {
    return apiClient.post(`/v1/opportunities/${id}/publish`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function closeOpportunity(id: string): Promise<ResBodyDTO<OpportunityDTO>> {
    return apiClient.post(`/v1/opportunities/${id}/close`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function removeOpportunitySkill(id: string, skillId: string): Promise<ResBodyDTO<OpportunityDTO>> {
    return apiClient.delete(`/v1/opportunities/${id}/skills/${skillId}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}
