// Zod schema cho body / query / params, khớp ràng buộc trong openapi.yaml và bảng trường của FR.
import { z } from 'zod';
import { pageQuery } from '../../shared/http/pagination';

export const listExamplesQuery = z.object({ page: pageQuery });
export type ListExamplesQuery = z.infer<typeof listExamplesQuery>;
