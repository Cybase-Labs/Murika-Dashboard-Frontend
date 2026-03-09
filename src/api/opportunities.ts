import { apiClient } from "./client";
import { OpportunitiesFiltersDTO, OpportunityDTO } from "./types/opportunities";
import { PaginatedResBodyDTO, ResBodyDTO } from "./types/response";

export async function getPaginatedOpportunities(filters: OpportunitiesFiltersDTO = {}): Promise<PaginatedResBodyDTO<OpportunityDTO>> {
    return apiClient.get('/v1/opportunities', { params: filters })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function hardDeleteOpportunity(id: string): Promise<ResBodyDTO<OpportunityDTO>> {
    return apiClient.delete(`/v1/opportunities/${id}/hard`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}
