import { apiClient } from "./client";
import { EStatus } from "./types/common";
import { CreateResourcecategoryDTO, CreateResourceDTO, ResourceCategoryDTO, ResourceDTO, ResourceTagDTO, UpdateResourcecategoryDTO, UpdateResourceDTO } from "./types/resources";
import { PaginatedResBodyDTO, ResBodyDTO } from "./types/response";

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

export async function getResourceById(id: string) {
    return apiClient.get<ResBodyDTO<ResourceDTO>>(`/v1/resources/${id}`)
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

export async function deleteResourceTag(id: string) {
    return apiClient.put<ResBodyDTO<ResourceTagDTO>>(`/v1/resource-tags/delete/${id}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function updateResourceTag(id: string, name?: string, description?: string) {
    return apiClient.put<ResBodyDTO<ResourceTagDTO>>(`/v1/resource-tags/${id}`, { name, description })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function restoreResourceTag(id: string) {
    return apiClient.put<ResBodyDTO<ResourceTagDTO>>(`/v1/resource-tags/restore/${id}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function createResourceTag(name: string, description?: string) {
    return apiClient.post<ResBodyDTO<ResourceTagDTO>>('/v1/resource-tags', { name, description })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getResourceTagsList(status?: EStatus, search?: string) {
    return apiClient.get<ResBodyDTO<ResourceTagDTO[]>>('/v1/resource-tags/all', { params: { status, search } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function createResourceCategory(dto: CreateResourcecategoryDTO) {
    return apiClient.post<ResBodyDTO<ResourceCategoryDTO>>('/v1/resource-categories', dto)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function updateResourceCategory(id: string, dto: UpdateResourcecategoryDTO) {
    return apiClient.put<ResBodyDTO<ResourceCategoryDTO>>(`/v1/resource-categories/${id}`, dto)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function deleteResourceCategory(id: string) {
    return apiClient.put<ResBodyDTO<ResourceCategoryDTO>>(`/v1/resource-categories/delete/${id}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function restoreResourceCategory(id: string) {
    return apiClient.put<ResBodyDTO<ResourceCategoryDTO>>(`/v1/resource-categories/restore/${id}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getResourceCategoriesList(parentId?: string, search?: string) {
    return apiClient.get<ResBodyDTO<ResourceCategoryDTO[]>>('/v1/resource-categories/all', { params: { parentId, search } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}


export async function createResource(dto: CreateResourceDTO) {
    return apiClient.post<ResBodyDTO<ResourceDTO>>('/v1/resources', dto)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}


export async function updateResource(id: string, dto: UpdateResourceDTO) {
    return apiClient.put<ResBodyDTO<ResourceDTO>>(`/v1/resources/${id}`, dto)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}