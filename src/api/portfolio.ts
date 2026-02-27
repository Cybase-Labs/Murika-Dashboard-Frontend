import { apiClient } from "./client";
import { EAIStatus } from "./types/common";
import { AddSkillDTO, CreativeCategoryDTO, CreativeSupporterCategoryDTO, ProfileDTO, SkillDTO, UpdateSkillDTO } from "./types/portfolio";
import { PaginatedResBodyDTO, ResBodyDTO } from "./types/response";

export async function getPaginatedProfiles(page: number, limit: number, search?: string): Promise<PaginatedResBodyDTO<ProfileDTO>> {
    return apiClient.get('/v1/profiles/all', { params: { page, limit, search } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getPaginatedCreativeCategories(page: number, limit: number, search?: string, status?: EAIStatus): Promise<PaginatedResBodyDTO<CreativeCategoryDTO>> {
    return apiClient.get('/v1/categories/paginated', { params: { page, limit, search, status } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getCreativeCategoriesList(search?: string): Promise<ResBodyDTO<CreativeCategoryDTO[]>> {
    return apiClient.get('/v1/categories', { params: { search } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getAllCreativeSupporterCategories(search?: string): Promise<ResBodyDTO<CreativeSupporterCategoryDTO[]>> {
    return apiClient.get('/v1/creative-supporter-categories', { params: { search } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getPaginatedSkills(page: number, limit: number, search?: string, status?: EAIStatus): Promise<PaginatedResBodyDTO<SkillDTO>> {
    return apiClient.get('/v1/skills/predefined/paginated', { params: { page, limit, search, status } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function addSkill(dto: AddSkillDTO): Promise<ResBodyDTO<SkillDTO>> {
    return apiClient.post('/v1/skills/system', dto)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function updateSkill(skillId: string, dto: UpdateSkillDTO): Promise<ResBodyDTO<SkillDTO>> {
    return apiClient.put(`/v1/skills/system/${skillId}`, dto)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function deleteSkill(skillId: string): Promise<ResBodyDTO<SkillDTO>> {
    return apiClient.delete(`/v1/skills/system/${skillId}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}
