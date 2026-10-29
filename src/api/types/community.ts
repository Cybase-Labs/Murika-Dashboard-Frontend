export type CommunityReportStatus = 'PENDING' | 'REVIEWED' | 'RESOLVED'

export interface CommunityGroupDTO {
  id: string
  name: string
  description?: string | null
  category_ids?: string[] | null
  subcategory_ids?: string[] | null
  categories?: Array<{ id?: string; category_name?: string; name?: string }> | null
  subcategories?: Array<{ id?: string; skill_name?: string; name?: string }> | null
  profile_image_id?: string | null
  profile_url?: string | null
  is_active?: boolean
  member_count?: number
  members_count?: number
  created_at?: string
  updated_at?: string
}

export interface CreateCommunityGroupDTO {
  name: string
  description: string
  category_ids?: string[]
  subcategory_ids?: string[]
  profile_image_id?: string
  profile_url?: string
}

export interface UpdateCommunityGroupDTO {
  name?: string
  description?: string
  category_ids?: string[]
  subcategory_ids?: string[]
  profile_image_id?: string
  profile_url?: string
  is_active?: boolean
}

export interface CommunityReportDTO {
  id: string
  status: CommunityReportStatus
  reason?: string | null
  post_id?: string | null
  post_title?: string | null
  post_excerpt?: string | null
  reporter_id?: string | null
  reporter_name?: string | null
  reporter_email?: string | null
  created_at?: string
  updated_at?: string
}

export interface CommunityGroupCreationSettingsDTO {
  id?: string
  allow_all_users_to_create_groups: boolean
  created_at?: string
  updated_at?: string
}

export interface UpsertCommunityGroupCreationSettingsDTO {
  allow_all_users_to_create_groups: boolean
}
