'use server';

import {
  createGroup as createGroupInDatabase,
  deleteGroup as deleteGroupInDatabase,
  updateGroupDetails as updateGroupDetailsInDatabase,
  updateGroupPermissions as updateGroupPermissionsInDatabase,
  updateGroupUsers as updateGroupUsersInDatabase,
} from '@/lib/database/groups';
import {
  createGroupSchema,
  deleteGroupSchema,
  formatGroupValidationErrors,
  updateGroupDetailsSchema,
  updateGroupPermissionsSchema,
  updateGroupUsersSchema,
} from '@/lib/groups/schema';
import { PERMISSION } from '@/lib/permission/constants';
import { hasCurrentUserPermission } from '@/lib/permission/services';
import log from 'xac-loglevel';

/**
 * Validate and delete an unprotected source group.
 *
 * @param {unknown} input - Group identifier and source.
 * @returns {Promise<{success: true} | {success: false, error?: string}>}
 */
export async function deleteGroup(input) {
  const parsed = deleteGroupSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, ...formatGroupValidationErrors(parsed.error) };
  }

  try {
    const authorized = await hasCurrentUserPermission(parsed.data.source, [
      PERMISSION.SUPER_ADMIN,
      PERMISSION.SOURCE_ADMIN,
    ]);
    if (!authorized) {
      log.warn('Unauthorized attempt to delete a source group');
      return {
        success: false,
        error: 'You are not authorized to delete groups.',
      };
    }

    const deleted = await deleteGroupInDatabase(parsed.data);
    if (!deleted) {
      return {
        success: false,
        error: 'The group was not found or cannot be deleted.',
      };
    }
    return { success: true };
  } catch (error) {
    log.error('Failed to delete group:', error);
    return {
      success: false,
      error: 'Unable to delete the group. Please try again.',
    };
  }
}

/**
 * Validate and create a source group, its grants, and its memberships.
 *
 * @param {unknown} input - Group details submitted by the administrator.
 * @returns {Promise<{success: true} | {success: false, error?: string, fieldErrors?: Record<string, string[]>}>}
 */
export async function createGroup(input) {
  const parsed = createGroupSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, ...formatGroupValidationErrors(parsed.error) };
  }

  try {
    const authorized = await hasCurrentUserPermission(parsed.data.source, [
      PERMISSION.SUPER_ADMIN,
      PERMISSION.SOURCE_ADMIN,
    ]);
    if (!authorized) {
      log.warn('Unauthorized attempt to create a source group');
      return {
        success: false,
        error: 'You are not authorized to create groups.',
      };
    }

    await createGroupInDatabase(parsed.data);
    return { success: true };
  } catch (error) {
    log.error('Failed to create group:', error);
    return {
      success: false,
      error: 'Unable to create the group. Please try again.',
    };
  }
}

/**
 * Validate and update the name and description of an editable source group.
 *
 * @param {unknown} input - Group details submitted by the administrator.
 * @returns {Promise<{success: true} | {success: false, error?: string, fieldErrors?: Record<string, string[]>}>}
 */
export async function updateGroupDetails(input) {
  const parsed = updateGroupDetailsSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, ...formatGroupValidationErrors(parsed.error) };
  }

  try {
    const authorized = await hasCurrentUserPermission(parsed.data.source, [
      PERMISSION.SUPER_ADMIN,
      PERMISSION.SOURCE_ADMIN,
    ]);
    if (!authorized) {
      log.warn('Unauthorized attempt to update a source group');
      return {
        success: false,
        error: 'You are not authorized to edit groups.',
      };
    }

    const updated = await updateGroupDetailsInDatabase(parsed.data);
    if (!updated) {
      return {
        success: false,
        error: 'The group was not found or cannot be edited.',
      };
    }
    return { success: true };
  } catch (error) {
    log.error('Failed to update group:', error);
    return {
      success: false,
      error: 'Unable to update the group. Please try again.',
    };
  }
}

/**
 * Validate and update the editable permissions of a source group.
 *
 * @param {unknown} input - Group permissions submitted by the administrator.
 * @returns {Promise<{success: true} | {success: false, error?: string, fieldErrors?: Record<string, string[]>}>}
 */
export async function updateGroupPermissions(input) {
  const parsed = updateGroupPermissionsSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, ...formatGroupValidationErrors(parsed.error) };
  }

  try {
    const authorized = await hasCurrentUserPermission(parsed.data.source, [
      PERMISSION.SUPER_ADMIN,
      PERMISSION.SOURCE_ADMIN,
    ]);
    if (!authorized) {
      log.warn('Unauthorized attempt to update group permissions');
      return {
        success: false,
        error: 'You are not authorized to edit group permissions.',
      };
    }

    const updated = await updateGroupPermissionsInDatabase(parsed.data);
    if (!updated) {
      return {
        success: false,
        error: 'The group was not found or its permissions cannot be edited.',
      };
    }
    return { success: true };
  } catch (error) {
    log.error('Failed to update group permissions:', error);
    return {
      success: false,
      error: 'Unable to update permissions. Please try again.',
    };
  }
}

/**
 * Validate and update the members of a source group.
 *
 * @param {unknown} input - Group members submitted by the administrator.
 * @returns {Promise<{success: true} | {success: false, error?: string, fieldErrors?: Record<string, string[]>}>}
 */
export async function updateGroupUsers(input) {
  const parsed = updateGroupUsersSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, ...formatGroupValidationErrors(parsed.error) };
  }

  try {
    const authorized = await hasCurrentUserPermission(parsed.data.source, [
      PERMISSION.SUPER_ADMIN,
      PERMISSION.SOURCE_ADMIN,
    ]);
    if (!authorized) {
      log.warn('Unauthorized attempt to update group members');
      return {
        success: false,
        error: 'You are not authorized to edit group members.',
      };
    }

    const updated = await updateGroupUsersInDatabase(parsed.data);
    if (!updated) {
      return {
        success: false,
        error: 'The group was not found or its users cannot be edited.',
      };
    }
    return { success: true };
  } catch (error) {
    log.error('Failed to update group members:', error);
    return {
      success: false,
      error: 'Unable to update users. Please try again.',
    };
  }
}
