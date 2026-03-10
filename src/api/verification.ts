import { apiClient } from "./client";
import { VerificationRequestDTO, VerificationRequestsFiltersDTO, ReviewVerificationRequestDTO } from "./types/verification";
import { PaginatedResBodyDTO, ResBodyDTO } from "./types/response";

export async function reviewVerificationRequest(requestId: string, dto: ReviewVerificationRequestDTO): Promise<ResBodyDTO<VerificationRequestDTO>> {
    return apiClient.put(`/v1/verification/admin/requests/${requestId}/review`, dto)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getPendingVerificationRequests(): Promise<ResBodyDTO<VerificationRequestDTO[]>> {
    return apiClient.get('/v1/verification/admin/requests/pending')
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getPaginatedVerificationRequests(filters: VerificationRequestsFiltersDTO = {}): Promise<PaginatedResBodyDTO<VerificationRequestDTO>> {
    const { page, limit, status, profileId, search } = filters;

    return apiClient.get('/v1/verification/admin/requests', { params: { page, limit, status, profileId, search } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getVerificationRequestById(requestId: string): Promise<ResBodyDTO<VerificationRequestDTO>> {
    return apiClient.get(`/v1/verification/requests/${requestId}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getVerificationRequestsByProfile(profileId: string): Promise<ResBodyDTO<VerificationRequestDTO[]>> {
    return apiClient.get(`/v1/verification/profile/${profileId}/requests`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function deleteVerificationRequest(requestId: string): Promise<ResBodyDTO<unknown>> {
    return apiClient.delete(`/v1/verification/admin/requests/${requestId}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function deleteVerificationRequestsByProfile(profileId: string): Promise<ResBodyDTO<unknown>> {
    return apiClient.delete(`/v1/verification/admin/requests/profile/${profileId}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}
