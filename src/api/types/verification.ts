export type VerificationRequestStatus = string;

export interface ReviewVerificationRequestDTO {
  status: VerificationRequestStatus;
  admin_notes?: string;
}

export interface VerificationRequestDTO {
  id: string;
  profile_id?: string;
  file_id?: string;
  request_notes?: string;
  admin_notes?: string;
  status?: VerificationRequestStatus;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
}

export interface VerificationRequestsFiltersDTO {
  page?: number;
  limit?: number;
  status?: VerificationRequestStatus;
  profileId?: string;
  search?: string;
}
