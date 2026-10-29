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
    // Allow only documented update fields, including when callers spread API responses.
    const allowedFields = {
        title: true,
        jobSubtitle: true,
        description: true,
        opportunity_type: true,
        target_audience: true,
        work_location: true,
        employment_type: true,
        category_ids: true,
        has_budget: true,
        budget_min: true,
        budget_max: true,
        budget_currency: true,
        is_budget_negotiable: true,
        is_budget_tax_inclusive: true,
        budget_frequency: true,
        custom_budget_frequency: true,
        application_external_link: true,
        is_volunteer: true,
        city: true,
        country: true,
        skill_ids: true,
        duration_weeks: true,
        start_date: true,
        application_deadline: true,
        years_of_experience: true,
        minimum_education_level: true,
        bonus_skills: true,
        job_description: true,
        responsibilities: true,
        qualifications: true,
        average_salary: true,
        visibility: true,
        hiring_company_name: true,
        hiring_company_website: true,
        opportunityImageId: true,
        opportunityImageUrl: true,
    } satisfies Record<keyof UpdateOpportunityDTO, true>;
    const payload = Object.fromEntries(
        Object.entries(dto).filter(([key]) => Object.prototype.hasOwnProperty.call(allowedFields, key))
    );
    return apiClient.put(`/v1/opportunities/${id}`, payload)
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
