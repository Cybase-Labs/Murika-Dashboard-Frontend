import { apiClient } from '@/api/client'
import { getCreativeCategoriesList } from '@/api/portfolio'

export function getApiErrorMessage(error: unknown, fallback: string): string {
  const data = (
    error as { response?: { data?: { message?: string | string[] } } }
  )?.response?.data
  const message = data?.message
  if (Array.isArray(message)) return message.join(', ')
  return typeof message === 'string' && message.trim() ? message : fallback
}

export interface ProfessionalCategory {
  id: string
  category_name: string
  category_slug: string
  description: string | null
  category_color: string | null
  category_attachment_url?: string | null
  category_attachment_id?: string | null
  display_order: number
  category_status: string
  is_active: boolean
}

export interface ChallengeCategoryBase {
  id: string
  professional_category_id: string
  display_order: number
  professional_category?: ProfessionalCategory | null
}

export interface ChallengeCategory extends ChallengeCategoryBase {
  briefs: Array<{
    id: string
    title: string
    description: string
    display_order: number
    attachments: Array<{
      id: string
      file_name: string
      file_url: string | null
    }>
  }>
}

export interface Challenge {
  id: string
  slug: string
  title: string
  type: string
  tagline: string | null
  short_description: string | null
  description: string
  cover_image_url: string | null
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED'
  is_featured: boolean
  prize_amount: number | null
  prize_currency: string | null
  objectives: string | null
  why_participate: Array<{ title: string; description: string }> | null
  how_it_works: Array<{ title: string; description: string }> | null
  eligibility_requirements: string | null
  application_instructions: string | null
  submission_instructions: string | null
  application_opening_date: string | null
  application_deadline: string | null
  submission_deadline: string | null
  created_at: string
  updated_at: string
  published_at: string | null
  closed_at: string | null
  categories: ChallengeCategory[]
}

export interface ChallengeApplication {
  id: string
  challenge_id: string
  user_id: string
  challenge_category_id: string | null
  reference_number: string
  status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN'
  applicant_full_name: string
  applicant_email: string
  applicant_username: string | null
  applicant_phone: string | null
  applicant_about?: string | null
  portfolio_url?: string | null
  portfolio_links?: string[] | null
  social_links?: string[] | null
  eligibility_snapshot: {
    services_count: number
    social_links_count: number
    portfolio_items_count: number
    is_eligible: boolean
  }
  created_at: string
  updated_at: string
  challenge: Challenge
  challenge_category: ChallengeCategoryBase | null
  status_history: Array<{
    id: string
    previous_status: string
    new_status: string
    changed_by: string
    reason: string | null
    created_at: string
  }>
  review_notes: Array<{
    id: string
    author_id: string
    note: string
    is_internal: boolean
    created_at: string
  }>
}

export interface ChallengeSubmission {
  id: string
  challenge_id: string
  application_id: string
  user_id: string
  title: string
  description: string | null
  status:
    | 'DRAFT'
    | 'SUBMITTED'
    | 'UNDER_REVIEW'
    | 'EVALUATED'
    | 'AWARDED'
    | 'NOT_AWARDED'
  created_at: string
  updated_at: string
  submitted_at: string | null
  attachments: Array<{
    id: string
    file_name: string
    file_url: string | null
    file_type: string
    file_size: number | null
    display_order: number
  }>
  evaluations: Array<{
    id: string
    judge_id: string
    scores: Record<string, number> | null
    total_score: number | null
    comments: string | null
    internal_notes: string | null
    created_at: string
  }>
}

export interface ChallengeAward {
  id: string
  challenge_id: string
  recipient_user_id: string | null
  submission_id: string | null
  title: string
  description: string | null
  prize_amount: number | null
  prize_currency: string | null
  display_order: number
  is_published: boolean
  created_at: string
  updated_at: string
  published_at: string | null
}

export interface SubmissionStatusHistoryEntry {
  id: string
  previous_status: string
  new_status: string
  changed_by: string | null
  reason: string | null
  created_at: string
}

export interface ChallengeSubmissionDetails {
  challenge?: { id: string; title: string } | null
  application?: {
    id: string
    applicant_full_name: string
    applicant_email: string
    applicant_username?: string | null
  } | null
  attachments?: ChallengeSubmission['attachments']
  evaluations?: ChallengeSubmission['evaluations']
  status_history?: SubmissionStatusHistoryEntry[]
}

export type SubmissionWithDetails = ChallengeSubmission &
  ChallengeSubmissionDetails

export interface SubmissionEvaluation {
  id: string
  submission_id: string
  judge_id: string
  scores: Record<string, number> | null
  total_score: number | null
  comments: string | null
  internal_notes: string | null
  created_at: string
  updated_at: string
  submission?: {
    id: string
    title: string
    challenge?: { id: string; title: string } | null
    application?: {
      id: string
      applicant_full_name: string
      applicant_email?: string
    } | null
  } | null
}

export interface ChallengeAwardDetails {
  challenge?: { id: string; title: string } | null
}

export type AwardWithDetails = ChallengeAward & ChallengeAwardDetails

export interface AboutHeroConfiguration {
  id: string
  hero_type: 'HOME' | 'CHALLENGE'
  selected_challenge_id: string | null
  updated_by: string | null
  created_at: string
  updated_at: string
}

export type HeroSection = 'HOME'

// Challenges API
export const challengesApi = {
  // Public endpoints
  getPublished: async (): Promise<Challenge[]> => {
    const response = await apiClient.get(`/v1/challenges/published`)
    return response.data
  },

  getFeatured: async (): Promise<Challenge | null> => {
    const response = await apiClient.get(`/v1/challenges/featured`)
    return response.data
  },

  getBySlug: async (slug: string): Promise<Challenge> => {
    const response = await apiClient.get(`/v1/challenges/slug/${slug}`)
    return response.data
  },

  getStatistics: async (id: string) => {
    const response = await apiClient.get(`/v1/challenges/statistics/${id}`)
    return response.data
  },

  // Creative categories from the shared content categories API
  getCategories: async (): Promise<ProfessionalCategory[]> => {
    const response = await getCreativeCategoriesList()
    return response.data || []
  },

  // Admin endpoints
  getAll: async (params?: {
    status?: string
    is_featured?: boolean
    type?: string
  }): Promise<Challenge[]> => {
    const response = await apiClient.get(`/v1/challenges`, { params })
    return response.data
  },

  create: async (data: Partial<Challenge>): Promise<Challenge> => {
    const response = await apiClient.post(`/v1/challenges`, data)
    return response.data
  },

  update: async (id: string, data: Partial<Challenge>): Promise<Challenge> => {
    const response = await apiClient.put(`/v1/challenges/${id}`, data)
    return response.data
  },

  publish: async (id: string): Promise<Challenge> => {
    const response = await apiClient.post(`/v1/challenges/${id}/publish`)
    return response.data
  },

  close: async (id: string): Promise<Challenge> => {
    const response = await apiClient.post(`/v1/challenges/${id}/close`)
    return response.data
  },

  feature: async (id: string, isFeatured: boolean): Promise<Challenge> => {
    const response = await apiClient.post(`/v1/challenges/${id}/feature`, {
      is_featured: isFeatured,
    })
    return response.data
  },

  archive: async (id: string): Promise<Challenge> => {
    const response = await apiClient.post(`/v1/challenges/${id}/archive`)
    return response.data
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/v1/challenges/${id}`)
  },

  // Category management
  addCategory: async (
    challengeId: string,
    professionalCategoryId: string,
    displayOrder?: number
  ): Promise<ChallengeCategory> => {
    const response = await apiClient.post<ChallengeCategory>(
      `/v1/challenges/${challengeId}/categories`,
      {
        professional_category_id: professionalCategoryId,
        display_order: displayOrder,
      }
    )
    return response.data
  },

  removeCategory: async (
    challengeId: string,
    categoryId: string
  ): Promise<void> => {
    await apiClient.delete(
      `/v1/challenges/${challengeId}/categories/${categoryId}`
    )
  },

  updateCategoryOrder: async (
    challengeId: string,
    categoryId: string,
    displayOrder: number
  ) => {
    const response = await apiClient.put(
      `/v1/challenges/${challengeId}/categories/${categoryId}/order`,
      { display_order: displayOrder }
    )
    return response.data
  },

  // Brief management
  createBrief: async (
    categoryId: string,
    data: { title: string; description: string; display_order?: number }
  ): Promise<ChallengeCategory['briefs'][number]> => {
    const response = await apiClient.post<ChallengeCategory['briefs'][number]>(
      `/v1/challenges/categories/${categoryId}/briefs`,
      data
    )
    return response.data
  },

  updateBrief: async (
    id: string,
    data: { title?: string; description?: string; display_order?: number }
  ) => {
    const response = await apiClient.put(`/v1/challenges/briefs/${id}`, data)
    return response.data
  },

  deleteBrief: async (id: string): Promise<void> => {
    await apiClient.delete(`/v1/challenges/briefs/${id}`)
  },

  // Brief attachments
  addBriefAttachment: async (
    briefId: string,
    data: {
      file_id?: string
      file_url?: string
      file_name: string
      file_type: string
      file_size?: number
    }
  ) => {
    const response = await apiClient.post(
      `/v1/challenges/briefs/${briefId}/attachments`,
      data
    )
    return response.data
  },

  deleteBriefAttachment: async (id: string): Promise<void> => {
    await apiClient.delete(`/v1/challenges/brief-attachments/${id}`)
  },
}

// Applications API
export const applicationsApi = {
  getAll: async (params?: {
    challenge_id?: string
    status?: string
    challenge_category_id?: string
  }): Promise<ChallengeApplication[]> => {
    const response = await apiClient.get(`/v1/challenges/applications/all`, {
      params,
    })
    return response.data
  },

  getById: async (id: string): Promise<ChallengeApplication> => {
    const response = await apiClient.get(`/v1/challenges/applications/${id}`)
    return response.data
  },

  updateStatus: async (
    id: string,
    status: string,
    reason?: string
  ): Promise<ChallengeApplication> => {
    const response = await apiClient.put(
      `/v1/challenges/applications/${id}/status`,
      {
        status,
        reason,
      }
    )
    return response.data
  },

  addNote: async (id: string, note: string, isInternal: boolean) => {
    const response = await apiClient.post(
      `/v1/challenges/applications/${id}/notes`,
      {
        note,
        is_internal: isInternal,
      }
    )
    return response.data
  },
}

// Submissions API
export const submissionsApi = {
  getAll: async (params?: {
    challenge_id?: string
    status?: string
    application_id?: string
    user_id?: string
  }): Promise<SubmissionWithDetails[]> => {
    const response = await apiClient.get(`/v1/challenges/submissions/all`, {
      params,
    })
    return response.data
  },

  getById: async (id: string): Promise<SubmissionWithDetails> => {
    const response = await apiClient.get(`/v1/challenges/submissions/${id}`)
    return response.data
  },

  updateStatus: async (
    id: string,
    status: string,
    reason?: string
  ): Promise<SubmissionWithDetails> => {
    const response = await apiClient.put(
      `/v1/challenges/submissions/${id}/status`,
      {
        status,
        reason,
      }
    )
    return response.data
  },
}

// Evaluations API
export const evaluationsApi = {
  getAll: async (params?: {
    challenge_id?: string
    submission_id?: string
    judge_id?: string
  }): Promise<SubmissionEvaluation[]> => {
    const response = await apiClient.get(`/v1/challenges/evaluations/all`, {
      params,
    })
    return response.data
  },

  getById: async (id: string): Promise<SubmissionEvaluation> => {
    const response = await apiClient.get(`/v1/challenges/evaluations/${id}`)
    return response.data
  },
}

// Awards API
export const awardsApi = {
  getAll: async (params?: {
    challenge_id?: string
    is_published?: boolean
  }): Promise<AwardWithDetails[]> => {
    const response = await apiClient.get(`/v1/challenges/awards/all`, {
      params,
    })
    return response.data
  },

  getById: async (id: string): Promise<AwardWithDetails> => {
    const response = await apiClient.get(`/v1/challenges/awards/${id}`)
    return response.data
  },

  create: async (data: Partial<ChallengeAward>): Promise<ChallengeAward> => {
    const response = await apiClient.post(`/v1/challenges/awards`, data)
    return response.data
  },

  update: async (
    id: string,
    data: Partial<ChallengeAward>
  ): Promise<ChallengeAward> => {
    const response = await apiClient.put(`/v1/challenges/awards/${id}`, data)
    return response.data
  },

  updatePublication: async (
    id: string,
    isPublished: boolean
  ): Promise<ChallengeAward> => {
    const response = await apiClient.put(
      `/v1/challenges/awards/${id}/publish`,
      {
        is_published: isPublished,
      }
    )
    return response.data
  },
}

// Hero Configuration API (Home / About pages)
export type HeroType = AboutHeroConfiguration['hero_type']

export interface HeroApi {
  getConfiguration: () => Promise<AboutHeroConfiguration>
  updateConfiguration: (
    heroType: HeroType,
    selectedChallengeId?: string
  ) => Promise<AboutHeroConfiguration>
}

export const createHeroApi = (section: HeroSection): HeroApi => ({
  getConfiguration: async () => {
    const response = await apiClient.get(
      `/v1/challenges/${section.toLowerCase()}-hero/configuration`
    )
    return response.data
  },

  updateConfiguration: async (heroType, selectedChallengeId) => {
    const response = await apiClient.put(
      `/v1/challenges/${section.toLowerCase()}-hero/configuration`,
      {
        hero_type: heroType,
        selected_challenge_id: selectedChallengeId,
      }
    )
    return response.data
  },
})

export const homeHeroApi = createHeroApi('HOME')
