import { apiClient } from "./client";
import { CreateLegalDocumentTypeDTO, LegalDocumentDTO, LegalDocumentTypeDTO, LegalDocumentTypesFiltersDTO, UpdateLegalDocumentTypeDTO } from "./types/legal-documents";
import { PaginatedResBodyDTO, ResBodyDTO } from "./types/response";

export async function createLegalDocumentType(dto: CreateLegalDocumentTypeDTO): Promise<ResBodyDTO<LegalDocumentTypeDTO>> {
    return apiClient.post('/v1/legal-documents/types', dto)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function updateLegalDocumentType(typeId: string, dto: UpdateLegalDocumentTypeDTO): Promise<ResBodyDTO<LegalDocumentTypeDTO>> {
    return apiClient.put(`/v1/legal-documents/types/${typeId}`, dto)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function deleteLegalDocumentType(typeId: string): Promise<ResBodyDTO<unknown>> {
    return apiClient.delete(`/v1/legal-documents/types/${typeId}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getPaginatedLegalDocumentTypes(filters: LegalDocumentTypesFiltersDTO = {}): Promise<PaginatedResBodyDTO<LegalDocumentTypeDTO>> {
    const { page, limit, search, categories, isActive } = filters;

    return apiClient.get('/v1/legal-documents/types/all', { params: { page, limit, search, categories, isActive } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getAllLegalDocumentTypes(includeInactive?: boolean, categories?: string[]): Promise<ResBodyDTO<LegalDocumentTypeDTO[]>> {
    return apiClient.get('/v1/legal-documents/types', { params: { includeInactive, categories } })
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getLegalDocumentTypeById(typeId: string): Promise<ResBodyDTO<LegalDocumentTypeDTO>> {
    return apiClient.get(`/v1/legal-documents/types/${typeId}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getUnverifiedLegalDocuments(): Promise<ResBodyDTO<LegalDocumentDTO[]>> {
    return apiClient.get('/v1/legal-documents/admin/unverified')
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function verifyLegalDocument(documentId: string): Promise<ResBodyDTO<LegalDocumentDTO>> {
    return apiClient.put(`/v1/legal-documents/admin/verify/${documentId}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function deleteLegalDocument(documentId: string): Promise<ResBodyDTO<unknown>> {
    return apiClient.delete(`/v1/legal-documents/${documentId}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}
