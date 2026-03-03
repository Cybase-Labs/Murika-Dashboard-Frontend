export enum EFileType {
    PROFILE_IMAGE = 'profile_image',
    OTHER = 'other'
}

export interface FileDTO {
    id: string;
    originalName: string;
    filename: string;
    filePath: string;
    fileSize: number;
    mimeType: string;
    fileType: EFileType;
    url: string;
    thumbnailUrl: string;
    cdnUrl: string;
    uploadedAt: string; // ISO date string
}