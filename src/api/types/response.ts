export class ResBodyDTO<T> {
  data: T
  message: string
  statusCode: number

  constructor(data: T, message: string, statusCode: number) {
    this.data = data
    this.message = message
    this.statusCode = statusCode
  }
}

export class PaginatedResBodyDTO<T> extends ResBodyDTO<T[]> {
  total: number;
  totalPages: number;
  page: number;
  limit: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;

  constructor(
    data: T[],
    total: number,
    totalPages: number,
    page: number,
    limit: number,
    hasNextPage: boolean,
    hasPrevPage: boolean,
    message: string,
    statusCode: number
  ) {
    super(data, message, statusCode);
    this.data = data;
    this.total = total;
    this.totalPages = totalPages;
    this.page = page;
    this.limit = limit;
    this.hasNextPage = hasNextPage;
    this.hasPrevPage = hasPrevPage;
  } 
}