import { GROUP_PERMISSION_OPTIONS } from '@/lib/permission/constants.js';
import { sourceIdSchema, trimmedTextSchema } from '@/lib/validation.js';
import { z } from 'zod';

const groupUuidSchema = z.uuid('Invalid group identifier.');

const uniqueValues = (values) =>
  new Set(values.map((value) => value.toLowerCase())).size === values.length;

export const createGroupSchema = z
  .object({
    source: sourceIdSchema,
    name: z
      .string()
      .trim()
      .min(1, 'Enter a group name.')
      .max(255, 'Group name must be at most 255 characters.'),
    description: z
      .string()
      .trim()
      .max(2048, 'Description must be at most 2048 characters.'),
    permissions: z
      .array(z.enum(GROUP_PERMISSION_OPTIONS.map((option) => option.key)))
      .refine(uniqueValues, 'Permissions must not contain duplicates.'),
    users: z
      .array(trimmedTextSchema)
      .refine(uniqueValues, 'Users must not contain duplicates.'),
  })
  .strict();

export const updateGroupDetailsSchema = createGroupSchema
  .pick({ source: true, name: true, description: true })
  .extend({ uuid: groupUuidSchema })
  .strict();

export const updateGroupPermissionsSchema = createGroupSchema
  .pick({ source: true, permissions: true })
  .extend({ uuid: groupUuidSchema })
  .strict();

export const updateGroupUsersSchema = createGroupSchema
  .pick({ source: true, users: true })
  .extend({ uuid: groupUuidSchema })
  .strict();

export const deleteGroupSchema = updateGroupDetailsSchema
  .pick({ source: true, uuid: true })
  .strict();

export function formatGroupValidationErrors(error) {
  const { fieldErrors, formErrors } = z.flattenError(error);
  const { source, uuid, ...formFieldErrors } = fieldErrors;
  return {
    fieldErrors: formFieldErrors,
    error: [...formErrors, ...(source || []), ...(uuid || [])].join(' '),
  };
}
