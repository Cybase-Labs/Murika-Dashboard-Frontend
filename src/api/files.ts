import { fileClient } from "./client";
import type { EFileType, FileDTO } from "./types/files";

export async function getFileInfo(fileId: string) {
    return fileClient.get<FileDTO>(`/v1/files/info/${fileId}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function uploadFile(file: File, fileType: EFileType, description?: string) {
    const formData = new FormData();
    formData.append('fileType', fileType);
    formData.append('description', description ?? 'uploaded file');
    formData.append('file', file);

    return fileClient.post<FileDTO>('/v1/files/upload', formData, {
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
    return fileClient.delete<{message: string}>(`/v1/files/${id}`)
    .then(response => {
        return response.data;
    })
    .catch(error => {
        throw error;
    });
}

export async function getFileObject(fileId: string | null, filename: string | null): Promise<File | undefined> {
    if (!fileId) {
        return undefined;
    }
    const blobPart = await fileClient.get<Blob>(`/v1/files/stream/id/${fileId}`, { responseType: 'blob' })
        .then(response => response.data)
        .catch(() => {
            return null;
        });
    if (!blobPart) {
        return undefined;
    }
    return new File([blobPart], filename || fileId); // Create a File object with the URL as its content
}
