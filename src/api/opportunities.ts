import { apiClient } from "./client";
import { OpportunityDTO } from "./types/opportunities";
import { ResBodyDTO } from "./types/response";

export async function hardDeleteOpportunity(id: string): Promise<ResBodyDTO<OpportunityDTO>> {
    return apiClient.delete(`/v1/opportunities/${id}/hard`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}
