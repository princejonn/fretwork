import { z } from "zod";

/**
 * Page-based pagination envelope mirroring proteus's `FindPaginatedResult`
 * (`{ data, total, page, pageSize, totalPages, hasMore }`). A handler forwards a
 * proteus `findPaginated` result directly — only `data` is mapped to DTOs, the
 * pagination metadata passes through unchanged. We don't invent our own shape.
 */
export const paginatedSchema = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    data: z.array(item),
    total: z.number(),
    page: z.number(),
    pageSize: z.number(),
    totalPages: z.number(),
    hasMore: z.boolean(),
  });

export type Paginated<T> = {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
};
