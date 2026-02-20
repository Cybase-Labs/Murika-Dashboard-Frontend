import { apiClient } from "./client";
import { ResourceCategoryDTO, ResourceDTO } from "./types/resources";
import { PaginatedResBodyDTO } from "./types/response";

export async function getPaginatedResourceCategories(page: number, limit: number, topLevel?: boolean, search?: string): Promise<PaginatedResBodyDTO<ResourceCategoryDTO>> {
    return apiClient.get('/v1/resource-categories', { params: { page, limit, topLevel, search } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getPaginatedResources(page: number, limit: number, search?: string): Promise<PaginatedResBodyDTO<ResourceDTO>> {
    return apiClient.get('/v1/resources', { params: { page, limit, search } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}
