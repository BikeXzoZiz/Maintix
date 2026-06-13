export const ok = <T>(data: T) => ({ data });

export const page = <T>(data: T[], pageNumber: number, limit: number, total: number) => ({
  data,
  meta: {
    page: pageNumber,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 1
  }
});
