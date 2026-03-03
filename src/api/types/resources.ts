import { EStatus } from "./common";

export interface ResourceCategoryDTO {
    id: string;
    name: string;
    description: string | null;
    iconFileId: string | null;
    iconFileUrl: string | null;
    iconFileType: string | null;
    iconFileName: string | null;
    parentId: string | null;
    status: EStatus;
    createdAt: string;
    updatedAt: string;
    children: ResourceCategoryDTO[];
}

export interface ResourceAttachmentDTO {
    id: string;
    fileId: string;
    fileName: string;
    fileUrl: string;
    fileMimeType: string;
    resourceId: string;
}


export interface ResourceTagDTO {
    id: string;
    name: string;
    description: string | null;
    status: EStatus;
    createdAt: string;
    updatedAt: string;
}

export interface ResourceDTO {
    id: string;
    title: string;
    subtitle: string | null;
    content: string | null;
    tags: ResourceTagDTO[];
    downloads: number;
    coverImageId: string | null;
    coverImageUrl: string | null;
    coverImageMimeType: string | null;
    isPublished: boolean;
    status: EStatus;
    publishedAt: string | null;
    createdAt: string;
    updatedAt: string;
    categories: ResourceCategoryDTO[];
    attachments: ResourceAttachmentDTO[];
}

export interface CreateResourceDTO {
    title: string;
    subtitle?: string;
    content: string;
    tags: string[];
    coverImageId?: string;
    categoryIds: string[];
    fileAttachmentIds: string[];
}

export type UpdateResourceDTO = Partial<CreateResourceDTO>;


export interface CreateResourcecategoryDTO {
    name: string;
    description?: string;
    iconFileId?: string;
    parentId?: string;
}

export interface UpdateResourcecategoryDTO {
    name?: string;
    description?: string;
    iconFileId?: string;
    parentId?: string;
}