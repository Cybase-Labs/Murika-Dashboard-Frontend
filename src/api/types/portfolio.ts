import { EStatus } from './common'

export enum EProfileUserType {
    CREATIVE_ARTIST = 'CREATIVE_ARTIST', 
    CLIENT = 'CLIENT', 
    CREATIVE_HUB = 'CREATIVE_HUB', 
    MODERATOR = 'MODERATOR', 
    CREATIVE_SUPPORTER = 'CREATIVE_SUPPORTER', 
    CREATIVE_SUPPORTER_COMPANY = 'CREATIVE_SUPPORTER_COMPANY'
}

export interface ProfessionalTitleDTO {
    id: string,
    title_name: string,
    description: string | null,
    category_id: string,
    is_active: boolean,
    created_at: string,
    updated_at: string
}

export interface ProfileDTO {
    id: string,
    user_id: string,
    username: string,
    email: string,
    official_name: string,
    stage_name: string,
    short_bio: string | null,
    phone: string,
    profile_image_file_id: null,
    profile_image_url: null,
    user_type: EProfileUserType,
    banner_image_file_id: null,
    banner_image_url: null,
    location: null,
    company_name: null,
    company_website: null,
    is_verified: boolean,
    isEmailPublic: boolean,
    isPhonePublic: boolean,
    is_deleted: boolean,
    profile_status: EStatus,
    verification_requested_at: string | null,
    verified_at: null,
    profile_completeness_score: string,
    resume_file_id: null,
    resume_url: null,
    work_experience: null,
    tin_number: null,
    representative_name: string | null,
    created_at: string,
    updated_at: string,
    professional_categories: [],
    professional_titles: ProfessionalTitleDTO[],
    creative_supporter_categories: [],
    creative_supporter_titles: [],
    creative_skills: []
}

export interface CreativeCategoryDTO {
    id: string;
    category_name: string;
    category_slug: string;
    description: string | null;
    category_attachment_url: string | null;
    category_attachment_id: string | null;
    category_color: string | null;
    display_order: number;
    category_status: EStatus;
    is_active: boolean;
    created_at: string;
}

export interface CreativeSupporterCategoryDTO {
    id: string;
    category_name: string;
    description: string | null;
    category_color: string | null;
    display_order: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface SkillDTO {
    id: string;
    skill_name: string;
    skill_slug: string;
    category_id: string;
    description: string | null;
    is_active: boolean;
    skill_status: EStatus;
    created_at: string;
    category: CreativeCategoryDTO;
}

export interface CategorySkillDTO {
    id: string;
    skill_name: string;
    skill_slug: string;
    category_id: string;
    description: string | null;
    is_active: boolean;
    skill_status: EStatus;
    created_at: string;
}

export interface CreativeCategoryWithSkillsDTO extends CreativeCategoryDTO {
    skills: CategorySkillDTO[];
}

export interface AddSkillDTO {
    skill_name: string;
    category_id: string;
    description?: string | null;
    skill_status: EStatus;
}

export interface UpdateSkillDTO extends Partial<AddSkillDTO> {
    is_active?: boolean;
}

export interface AddCreativeCategoryDTO {
    category_name: string;
    description?: string;
    category_color?: string;
    category_attachment_id?: string;
    category_status?: EStatus;
}

export interface UpdateCreativeCategoryDTO extends Partial<AddCreativeCategoryDTO> {
    category_name?: string;
    is_active?: boolean;
}

export interface AddCreativeSupporterCategoryDTO {
    category_name: string;
    description?: string;
    category_color?: string;
}

export interface UpdateCreativeSupporterCategoryDTO extends Partial<AddCreativeSupporterCategoryDTO> {
    category_name?: string;
    is_active?: boolean;
}