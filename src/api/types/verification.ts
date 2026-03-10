export type VerificationRequestStatus = string;

export interface ReviewVerificationRequestDTO {
  status: VerificationRequestStatus;
  admin_notes?: string;
}

export interface VerificationRequestDTO {
  id: string;
  profile_id?: string;
  creative_profile_id?: string;
  file_id?: string;
  request_notes?: string;
  admin_notes?: string;
  rejection_reason?: string | null;
  reviewed_by?: string;
  status?: VerificationRequestStatus;
  created_at?: string;
  requested_at?: string;
  updated_at?: string;
  reviewed_at?: string;
  verification_document_url?: string | null;
  creative_profile?: {
    id: string;
    username?: string;
    email?: string;
    official_name?: string;
    stage_name?: string;
    profile_status?: string;
    user_type?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface VerificationRequestsFiltersDTO {
  page?: number;
  limit?: number;
  status?: VerificationRequestStatus;
  profileId?: string;
  search?: string;
}
