import { apiClient } from "./client";
import { ProfileDTO } from "./types/portfolio";
import { PaginatedResBodyDTO } from "./types/response";

export async function getPaginatedProfiles(page: number, limit: number, search?: string): Promise<PaginatedResBodyDTO<ProfileDTO>> {
    return apiClient.get('/v1/profiles/all', { params: { page, limit, search } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}
