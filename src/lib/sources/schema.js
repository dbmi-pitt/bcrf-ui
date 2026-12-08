import { z } from 'zod';

export const sourceIdSchema = z.string().trim().min(1).max(64);

const filterValueSchema = z.union([z.string().max(255), z.number()]);

// Chart id -> selected values. Unknown chart ids are ignored by the action.
export const chartFiltersSchema = z
  .record(z.string().min(1).max(255), z.array(filterValueSchema).max(500))
  .refine((filters) => Object.keys(filters).length <= 50, 'Too many filters.');
