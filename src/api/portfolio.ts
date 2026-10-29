import { apiClient } from "./client";
import { EAIStatus, EStatus } from "./types/common";
import { AddCreativeCategoryDTO, AddCreativeSupporterCategoryDTO, AddSkillDTO, CreativeCategoryDTO, CreativeCategoryWithSkillsDTO, CreativeSupporterCategoryDTO, ProfileDTO, SkillDTO, UpdateCreativeCategoryDTO, UpdateCreativeSupporterCategoryDTO, UpdateSkillDTO } from "./types/portfolio";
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

export async function getPublicProfileByUsername(username: string): Promise<ResBodyDTO<ProfileDTO>> {
    return apiClient.get(`/v1/profiles/public/${encodeURIComponent(username)}`)
        .then(response => {
            return response.data;
        })
        .catch(error => {
            throw error;
        });
}

export async function getProfileById(id: string): Promise<ResBodyDTO<ProfileDTO>> {
    return apiClient.get(`/v1/profiles/${encodeURIComponent(id)}`)
        .then(response => {
            return response.data;
        })
        .catch(error => {
            throw error;
        });
}

export async function activateProfile(profileId: string): Promise<ResBodyDTO<ProfileDTO>> {
    return apiClient.put(`/v1/profiles/${profileId}/activate`)
        .then(response => {
            return response.data;
        })
        .catch(error => {
            throw error;
        });
}

export async function deactivateProfile(profileId: string): Promise<ResBodyDTO<ProfileDTO>> {
    return apiClient.delete(`/v1/profiles/${profileId}/deactivate`)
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

export async function getActiveCategoriesWithSkills(search?: string): Promise<ResBodyDTO<CreativeCategoryWithSkillsDTO[]>> {
    return apiClient.get('/v1/categories/withSkills', { params: { search } })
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

export async function addCreativeCategory(dto: AddCreativeCategoryDTO) {
    return apiClient.post<ResBodyDTO<CreativeCategoryDTO>>('/v1/categories', dto)
        .then(response => {
            return response.data;
        })
        .catch(error => {
            throw error;
        });
}

export async function updateCreativeCategory(categoryId: string, dto: Partial<UpdateCreativeCategoryDTO>) {
    return apiClient.put<ResBodyDTO<CreativeCategoryDTO>>(`/v1/categories/${categoryId}`, dto)
        .then(response => {
            return response.data;
        })
        .catch(error => {
            throw error;
        });
}

export async function deleteCreativeCategory(categoryId: string) {
    return apiClient.put(`/v1/categories/${categoryId}`, { is_active: false, category_status: EStatus.DELETED })
        .then(response => {
            return response.data;
        })
        .catch(error => {
            throw error;
        });
}

export async function addCreativeSupporterCategory(dto: AddCreativeSupporterCategoryDTO) {
    return apiClient.post<ResBodyDTO<CreativeSupporterCategoryDTO>>('/v1/creative-supporter-categories', dto)
        .then(response => {
            return response.data;
        })
        .catch(error => {
            throw error;
        });
}

export async function updateCreativeSupporterCategory(categoryId: string, dto: UpdateCreativeSupporterCategoryDTO) {
    return apiClient.put<ResBodyDTO<CreativeSupporterCategoryDTO>>(`/v1/creative-supporter-categories/${categoryId}`, dto)
        .then(response => {
            return response.data;
        })
        .catch(error => {
            throw error;
        });
}

export async function deleteCreativeSupporterCategory(categoryId: string) {
    return apiClient.put(`/v1/creative-supporter-categories/${categoryId}`, { is_active: false })
        .then(response => {
            return response.data;
        })
        .catch(error => {
            throw error;
        });
}
