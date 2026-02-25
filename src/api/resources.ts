import { apiClient } from "./client";
import { EStatus } from "./types/common";
import { ResourceCategoryDTO, ResourceDTO, ResourceTagDTO } from "./types/resources";
import { PaginatedResBodyDTO } from "./types/response";

export async function getPaginatedResourceCategories(page: number, limit: number, topLevel?: boolean, search?: string) {
    return apiClient.get<PaginatedResBodyDTO<ResourceCategoryDTO>>('/v1/resource-categories', { params: { page, limit, topLevel, search } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getPaginatedResources(page: number, limit: number, search?: string) {
    return apiClient.get<PaginatedResBodyDTO<ResourceDTO>>('/v1/resources', { params: { page, limit, search } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getPaginatedResourceTags(page: number, limit: number, status?: EStatus, search?: string) {
    return apiClient.get<PaginatedResBodyDTO<ResourceTagDTO>>('/v1/resource-tags', { params: { page, limit, status, search } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}