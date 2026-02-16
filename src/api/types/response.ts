export interface ResBodyDTO<T> {
  data: T;
  message: string;
  statusCode: number;
}

export interface PaginatedResBodyDTO<T> extends ResBodyDTO<T[]> {
  total: number;
  totalPages: number;
  page: number;
  limit: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}
