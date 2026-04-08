import { z } from "zod";
export * from './openrouter';

export const getPaginationSchema = () => z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(10),
});
