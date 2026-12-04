'use server';

import { searchUsers } from '@/lib/database/users';
import { PERMISSION } from '@/lib/permission/constants';
import { hasCurrentUserPermission } from '@/lib/permission/services';
import log from 'xac-loglevel';

/**
 * Search users by name, email, or organization for a source administrator.
 *
 * @param {string} sourceId - Source for the authorization check.
 * @param {string} query - Non-empty search text, up to 255 characters.
 * @returns {Promise<{success: true, users: {name: string, email: string, organization: string | null}[]} | {success: false, error: string}>}
 */
export async function searchUsersForSource(sourceId, query) {
  if (
    typeof sourceId !== 'string' ||
    !sourceId.trim() ||
    typeof query !== 'string' ||
    !query.trim() ||
    query.trim().length > 255
  ) {
    return { success: false, error: 'Enter a search of up to 255 characters.' };
  }

  try {
    const authorized = await hasCurrentUserPermission(sourceId, [
      PERMISSION.SUPER_ADMIN,
      PERMISSION.SOURCE_ADMIN,
    ]);
    if (!authorized) {
      log.warn(`Unauthorized user search for source ${sourceId}`);
      return {
        success: false,
        error: 'You are not authorized to search users.',
      };
    }

    return { success: true, users: await searchUsers(query.trim()) };
  } catch (error) {
    log.error('Failed to search users:', error);
    return {
      success: false,
      error: 'Unable to search users. Please try again.',
    };
  }
}
