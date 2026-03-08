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
  is_volunteer?: boolean;
  country?: string;
  city?: string;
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
