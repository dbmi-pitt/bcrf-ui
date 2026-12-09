import { z } from 'zod';

export const sourceIdSchema = z.string().trim().min(1).max(64);

export const emailSchema = z
  .string()
  .trim()
  .pipe(z.email('Enter a valid email address.').max(255));

export const uuidSchema = z.uuid('Invalid identifier.');

export const trimmedTextSchema = z.string().trim().min(1).max(255);
