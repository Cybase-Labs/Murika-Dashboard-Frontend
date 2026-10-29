export type EApplicationStatus =
  | 'SUBMITTED'
  | 'SHORTLISTED'
  | 'HIRED'
  | 'REJECTED'
  | 'WITHDRAWN'

export interface ApplicationWorkExperienceDTO {
  job_title?: string
  company?: string
  start_date?: string
  end_date?: string
  is_present?: boolean
  description?: string
}

export interface ApplicationEducationDTO {
  school?: string
  degree?: string
  graduation_year?: string
}

export interface OpportunityApplicationDTO {
  id: string
  opportunity_id?: string
  creative_profile_id?: string
  status?: EApplicationStatus
  status_changed_at?: string | null
  status_changed_by?: string | null
  client_notes?: string | null
  cover_note?: string
  resume_file_id?: string
  resume_url?: string
  profile_url?: string
  linkedin_url?: string
  work_experience?: ApplicationWorkExperienceDTO[]
  education?: ApplicationEducationDTO[]
  expected_budget?: number | string
  availability_start_date?: string
  created_at?: string
  updated_at?: string
  applicant_name?: string
  applicant_email?: string
  applicant_phone?: string
  applicant_details?: {
    id?: string
    application_id?: string
    creative_profile_id?: string
    email?: string
    official_name?: string
    stage_name?: string | null
    phone?: string
    resume_url?: string
    resume_file_id?: string
    linkedin_url?: string
    profile_image?: string | null
    profile_image_file_id?: string | null
    work_experience?: ApplicationWorkExperienceDTO[] | unknown[]
    education?: ApplicationEducationDTO[] | unknown[]
    created_at?: string
    updated_at?: string
  }
  creative_profile?: {
    id?: string
    username?: string
    email?: string
    official_name?: string
    stage_name?: string
  }
}
