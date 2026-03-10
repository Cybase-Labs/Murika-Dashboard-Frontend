export enum EOpportunityType {
  PROJECT = 'PROJECT',
  FULL_TIME_JOB = 'FULL_TIME_JOB',
  PART_TIME_JOB = 'PART_TIME_JOB',
  CONTRACT = 'CONTRACT',
  COLLABORATION = 'COLLABORATION',
  INTERNSHIP = 'INTERNSHIP',
}

export enum EOpportunityWorkLocation {
  REMOTE = 'REMOTE',
  ON_SITE = 'ON_SITE',
  HYBRID = 'HYBRID',
}

export enum EOpportunityTargetAudience {
  INDIVIDUALS = 'INDIVIDUALS',
  FIRMS = 'FIRMS',
  BOTH = 'BOTH',
}

export enum EOpportunityEmploymentType {
  FULL_TIME = 'FULL_TIME',
  PART_TIME = 'PART_TIME',
  CONTRACT = 'CONTRACT',
  FREELANCE = 'FREELANCE',
  TEMPORARY = 'TEMPORARY',
  VOLUNTEER_UNPAID = 'VOLUNTEER_UNPAID',
}

export enum EOpportunityStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  CLOSED = 'CLOSED',
  REMOVED = 'REMOVED',
}

export enum EOpportunitySortBy {
  NEWEST = 'newest',
  DEADLINE = 'deadline',
}

export interface OpportunityDTO {
  id: string;
  title?: string;
  description?: string;
  opportunity_type?: `${EOpportunityType}`;
  work_location?: `${EOpportunityWorkLocation}`;
  target_audience?: `${EOpportunityTargetAudience}`;
  employment_type?: `${EOpportunityEmploymentType}`;
  status?: `${EOpportunityStatus}`;
  budget_min?: number;
  budget_max?: number;
  budget_currency?: string;
  is_volunteer?: boolean;
  country?: string;
  city?: string;
  hiring_company_name?: string;
  hiring_company_website?: string;
  skill_ids?: string[];
  created_at?: string;
  deadline?: string;
  [key: string]: unknown;
}

export interface OpportunitiesFiltersDTO {
  page?: number;
  limit?: number;
  opportunity_type?: `${EOpportunityType}`;
  category_ids?: string;
  work_location?: `${EOpportunityWorkLocation}`;
  has_budget?: boolean;
  min_budget?: number;
  max_budget?: number;
  target_audience?: `${EOpportunityTargetAudience}`;
  employment_type?: `${EOpportunityEmploymentType}`;
  keyword?: string;
  skills?: string;
  sort_by?: `${EOpportunitySortBy}`;
  date_from?: string;
  date_to?: string;
  status?: `${EOpportunityStatus}`;
  is_volunteer?: boolean;
  country?: string;
  city?: string;
}

export interface CreateOpportunityDTO {
  title: string;
  jobSubtitle?: string;
  description?: string;
  job_description?: string;
  responsibilities?: string;
  qualifications?: string;
  opportunity_type?: `${EOpportunityType}`;
  target_audience?: `${EOpportunityTargetAudience}`;
  work_location?: `${EOpportunityWorkLocation}`;
  employment_type?: `${EOpportunityEmploymentType}`;
  category_ids?: string[];
  has_budget?: boolean;
  budget_min?: number;
  budget_max?: number;
  budget_currency?: string;
  is_budget_negotiable?: boolean;
  is_budget_tax_inclusive?: boolean;
  budget_frequency?: string;
  custom_budget_frequency?: string;
  application_external_link?: string;
  is_volunteer?: boolean;
  city?: string;
  country?: string;
  skill_ids?: string[];
  application_deadline?: string;
  years_of_experience?: number;
  minimum_education_level?: string;
  bonus_skills?: string;
  company_name?: string;
  hiring_company_name?: string;
  hiring_company_website?: string;
  [key: string]: unknown;
}

export interface UpdateOpportunityDTO {
  title?: string;
  jobSubtitle?: string;
  description?: string;
  job_description?: string;
  responsibilities?: string;
  qualifications?: string;
  opportunity_type?: `${EOpportunityType}`;
  target_audience?: `${EOpportunityTargetAudience}`;
  work_location?: `${EOpportunityWorkLocation}`;
  employment_type?: `${EOpportunityEmploymentType}`;
  status?: `${EOpportunityStatus}`;
  category_ids?: string[];
  has_budget?: boolean;
  budget_min?: number;
  budget_max?: number;
  budget_currency?: string;
  is_budget_negotiable?: boolean;
  is_budget_tax_inclusive?: boolean;
  budget_frequency?: string;
  custom_budget_frequency?: string;
  application_external_link?: string;
  is_volunteer?: boolean;
  city?: string;
  country?: string;
  duration_weeks?: number;
  start_date?: string;
  skill_ids?: string[];
  application_deadline?: string;
  visibility?: string;
  years_of_experience?: number;
  minimum_education_level?: string;
  bonus_skills?: string;
  average_salary?: number;
  company_name?: string;
  company_website?: string;
  hiring_company_name?: string;
  hiring_company_website?: string;
  profile_image_file_id?: string;
  banner_image_file_id?: string;
  [key: string]: unknown;
}
