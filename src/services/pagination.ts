import type { PageResponse, PaginationParams } from "../types/api";

export function appendPaginationParams(params: URLSearchParams, pagination: PaginationParams = {}) {
  if (pagination.page !== undefined) params.set("page", String(pagination.page));
  if (pagination.size !== undefined) params.set("size", String(pagination.size));
  if (pagination.sort) params.set("sort", pagination.sort);
}

export function toPageResponse<T>(data: T[] | Partial<PageResponse<T>> | Record<string, unknown>, fallbackSize = 10): PageResponse<T> {
  if (Array.isArray(data)) {
    return {
      content: data,
      totalElements: data.length,
      totalPages: 1,
      size: fallbackSize,
      number: 0,
      first: true,
      last: true,
      numberOfElements: data.length,
      empty: data.length === 0,
    };
  }

  const record = data as Record<string, unknown>;
  const content = Array.isArray(record.content)
    ? (record.content as T[])
    : Array.isArray(record.data)
      ? (record.data as T[])
      : [];

  return {
    content,
    pageable: record.pageable,
    totalElements: typeof record.totalElements === "number" ? record.totalElements : content.length,
    totalPages: typeof record.totalPages === "number" ? record.totalPages : 1,
    size: typeof record.size === "number" ? record.size : fallbackSize,
    number: typeof record.number === "number" ? record.number : 0,
    first: typeof record.first === "boolean" ? record.first : true,
    last: typeof record.last === "boolean" ? record.last : true,
    numberOfElements: typeof record.numberOfElements === "number" ? record.numberOfElements : content.length,
    empty: typeof record.empty === "boolean" ? record.empty : content.length === 0,
  };
}
