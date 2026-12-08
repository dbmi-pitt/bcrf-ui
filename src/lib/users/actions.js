'use server';

import { getGlobusIdentity } from '@/lib/auth/identities';
import { getCurrentUser } from '@/lib/auth/services';
import { getGroupsForUserInSource } from '@/lib/database/groups';
import { hasSuperAdminPermission } from '@/lib/database/permissions';
import { createUserWithGlobalRead, searchUsers } from '@/lib/database/users';
import { PERMISSION } from '@/lib/permission/constants';
import { hasCurrentUserPermission } from '@/lib/permission/services';
import { sourceIdSchema } from '@/lib/sources/schema';
import log from 'xac-loglevel';
import { z } from 'zod';

const emailSchema = z
  .string()
  .trim()
  .pipe(z.email('Enter a valid email address.').max(255));

const lookupUserSchema = z.object({ email: emailSchema }).strict();

const createUserSchema = z
  .object({ email: emailSchema, identityId: z.uuid() })
  .strict();

const trimmedText = z.string().trim().min(1).max(255);

// The user key is a Globus username, so only its length is constrained.
const userGroupsSchema = z
  .object({ sourceId: sourceIdSchema, email: trimmedText })
  .strict();

const searchUsersSchema = z
  .object({ sourceId: sourceIdSchema, query: trimmedText })
  .strict();

async function isCurrentUserSuperAdmin() {
  const currentUser = await getCurrentUser();
  return Boolean(
    currentUser && (await hasSuperAdminPermission(currentUser.username)),
  );
}

/**
 * Look up a Globus identity so a super admin can review it before adding.
 *
 * @param {unknown} input - `{ email }`: the Globus username, as an email.
 * @returns {Promise<
 *   | {
 *       success: true,
 *       user: {
 *         uuid: string,
 *         email: string,
 *         name: string,
 *         organization: string
 *       }
 *     }
 *   | {
 *       success: false,
 *       error: string,
 *       fieldErrors?: { email?: string[] }
 *     }
 * >}
 */
export async function lookupUser(input) {
  try {
    if (!(await isCurrentUserSuperAdmin())) {
      log.warn('Unauthorized attempt to look up a user');
      return { success: false, error: 'You are not authorized to add users.' };
    }

    const parsed = lookupUserSchema.safeParse(input);
    if (!parsed.success) {
      const { fieldErrors } = z.flattenError(parsed.error);
      return { success: false, error: 'Check the fields below.', fieldErrors };
    }

    const identity = await getGlobusIdentity(parsed.data.email);
    if (!identity.success) {
      return identity;
    }
    return { success: true, user: identity.user };
  } catch (error) {
    log.error('Failed to look up user:', error);
    return {
      success: false,
      error: 'Unable to look up the user. Please try again.',
    };
  }
}

/**
 * Create a user with global read access. The identity is looked up again and
 * must match the one the admin reviewed.
 *
 * @param {unknown} input - `{ email, identityId }`: the Globus username and
 *   the identity id returned by `lookupUser`.
 * @returns {Promise<
 *   | { success: true }
 *   | {
 *       success: false,
 *       error: string,
 *       fieldErrors?: { email?: string[], identityId?: string[] }
 *     }
 * >}
 */
export async function createUser(input) {
  try {
    if (!(await isCurrentUserSuperAdmin())) {
      log.warn('Unauthorized attempt to create a user');
      return { success: false, error: 'You are not authorized to add users.' };
    }

    const parsed = createUserSchema.safeParse(input);
    if (!parsed.success) {
      const { fieldErrors } = z.flattenError(parsed.error);
      return { success: false, error: 'Check the fields below.', fieldErrors };
    }

    const identity = await getGlobusIdentity(parsed.data.email);
    if (!identity.success) {
      return identity;
    }
    if (
      identity.user.uuid.toLowerCase() !== parsed.data.identityId.toLowerCase()
    ) {
      return {
        success: false,
        error: 'The Globus identity changed. Please search again.',
      };
    }

    await createUserWithGlobalRead(identity.user);
    return { success: true };
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return {
        success: false,
        error: 'A user with this Globus identity or username already exists.',
      };
    }
    log.error('Failed to create user:', error);
    return {
      success: false,
      error: 'Unable to add the user. Please try again.',
    };
  }
}

/**
 * Get a user's memberships for a source administrator.
 *
 * @param {string} sourceId
 * @param {string} email
 * @returns {Promise<
 *   | { success: true, groups: { uuid: string, name: string }[] }
 *   | { success: false, error: string }
 * >}
 */
export async function getUserGroupsForSource(sourceId, email) {
  const parsed = userGroupsSchema.safeParse({ sourceId, email });
  if (!parsed.success) {
    return { success: false, error: 'Invalid source or user.' };
  }
  const { sourceId: source, email: userEmail } = parsed.data;

  try {
    const authorized = await hasCurrentUserPermission(source, [
      PERMISSION.SUPER_ADMIN,
      PERMISSION.SOURCE_ADMIN,
    ]);
    if (!authorized) {
      log.warn(`Unauthorized group membership lookup for source ${source}`);
      return {
        success: false,
        error: 'You are not authorized to view group memberships.',
      };
    }

    const groups = await getGroupsForUserInSource(source, userEmail);
    return { success: true, groups };
  } catch (error) {
    log.error('Failed to retrieve user group memberships:', error);
    return {
      success: false,
      error: 'Unable to load group memberships. Please try again.',
    };
  }
}

/**
 * Search users by name, email, or organization for a source administrator.
 *
 * @param {string} sourceId - Source for the authorization check.
 * @param {string} query - Non-empty search text, up to 255 characters.
 * @returns {Promise<
 *   | { success: true, users: { name: string, email: string, organization: string | null }[] }
 *   | { success: false, error: string }
 * >}
 */
export async function searchUsersForSource(sourceId, query) {
  const parsed = searchUsersSchema.safeParse({ sourceId, query });
  if (!parsed.success) {
    return { success: false, error: 'Enter a search of up to 255 characters.' };
  }
  const { sourceId: source, query: searchQuery } = parsed.data;

  try {
    const authorized = await hasCurrentUserPermission(source, [
      PERMISSION.SUPER_ADMIN,
      PERMISSION.SOURCE_ADMIN,
    ]);
    if (!authorized) {
      log.warn(`Unauthorized user search for source ${source}`);
      return {
        success: false,
        error: 'You are not authorized to search users.',
      };
    }

    return { success: true, users: await searchUsers(searchQuery) };
  } catch (error) {
    log.error('Failed to search users:', error);
    return {
      success: false,
      error: 'Unable to search users. Please try again.',
    };
  }
}
