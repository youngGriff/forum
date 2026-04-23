export type Pagination = {
  page: number;
  limit: number;
};

export type PaginatedResult<T> = {
  items: T[];
  pagination: {
    totalLength: number;
    currentLength: number;
    offset: number;
  };
};
