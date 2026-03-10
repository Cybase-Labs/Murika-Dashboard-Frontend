export enum ELegalDocumentCategory {
  IDENTITY = 'IDENTITY',
  BUSINESS = 'BUSINESS',
  TAX = 'TAX',
  OTHER = 'OTHER',
}

export type LegalDocumentCategory = `${ELegalDocumentCategory}`;

export interface LegalDocumentTypeDTO {
  id: string;
  document_type_name: string;
  document_category: LegalDocumentCategory;
  description?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreateLegalDocumentTypeDTO {
  document_type_name: string;
  document_category: LegalDocumentCategory;
  description?: string;
  is_active: boolean;
}

export interface UpdateLegalDocumentTypeDTO {
  document_type_name?: string;
  document_category?: LegalDocumentCategory;
  description?: string;
  is_active?: boolean;
}

export interface LegalDocumentDTO {
  id: string;
  profile_id?: string;
  type_id?: string;
  file_id?: string;
  is_verified?: boolean;
  verification_notes?: string;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
}

export interface LegalDocumentTypesFiltersDTO {
  page?: number;
  limit?: number;
  search?: string;
  categories?: LegalDocumentCategory[];
  isActive?: boolean;
}
