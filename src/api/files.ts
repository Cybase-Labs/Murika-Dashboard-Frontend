import { apiClient } from "./client";
import { EFileType, FileDTO } from "./types/files";

export async function uploadFile(file: File, fileType: EFileType, description?: string) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('fileType', fileType);
    formData.append('description', description ?? 'uploaded file');

    return apiClient.post<FileDTO>('/v1/files/upload', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    }).then(response => {
        return response.data; // Return the file
    }).catch(error => {
        throw error;
    });
}

export async function deleteFile(id: string) {
    return apiClient.delete<{message: string}>(`/v1/files/${id}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}