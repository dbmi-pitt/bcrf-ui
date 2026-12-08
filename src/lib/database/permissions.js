import { getDatabasePool } from '@/lib/database/index';
import {
  GLOBAL_SOURCE,
  GROUP_PERMISSION_OPTIONS,
  PERMISSION,
} from '@/lib/permission/constants';
import 'server-only';

/**
 * Get descriptions for permissions that can be assigned to source groups.
 *
 * @returns {Promise<Record<string, string>>}
 */
export async function getGroupPermissionDescriptions() {
  const keys = GROUP_PERMISSION_OPTIONS.map((option) => option.key);
  const [rows] = await getDatabasePool().query(
    'SELECT permission_key, description FROM permissions WHERE permission_key IN (?)',
    [keys],
  );
  const descriptions = Object.fromEntries(
    rows.map((row) => [row.permission_key, row.description]),
  );
  const missing = keys.filter((key) => !descriptions[key]);
  if (missing.length) {
    throw new Error(`Missing permission descriptions: ${missing.join(', ')}`);
  }
  return descriptions;
}

/**
 * Get the set of permission keys a user has for a given source.
 *
 * @param {string} userEmail - the email of the user.
 * @param {string} source - the source identifier.
 *
 * @returns {Promise<string[]>}
 */
export async function getPermissionsForUserAndSource(userEmail, source) {
  const pool = getDatabasePool();

  const [rows] = await pool.query(
    `SELECT DISTINCT gg.permission_key
     FROM \`groups\` g
     JOIN group_memberships gm ON gm.group_uuid = g.uuid
     JOIN group_grants gg ON gg.group_uuid = g.uuid
     WHERE gm.user_email = ?
       AND (g.source = ? OR g.source = ?)`,
    [userEmail, source, GLOBAL_SOURCE],
  );

  return rows.map((row) => row.permission_key);
}

/**
 * Check whether a user has READ permission to read all sources.
 *
 * @param {string} userEmail - the email of the user.
 *
 * @returns {Promise<boolean>}
 */
export async function hasGlobalReadPermission(userEmail) {
  const pool = getDatabasePool();

  const [rows] = await pool.query(
    `SELECT 1
     FROM group_memberships gm
     JOIN \`groups\` g ON g.uuid = gm.group_uuid
     JOIN group_grants gg ON gg.group_uuid = g.uuid
     WHERE gm.user_email = ?
       AND g.source = ?
       AND gg.permission_key = ?
     LIMIT 1`,
    [userEmail, GLOBAL_SOURCE, PERMISSION.READ],
  );

  return rows.length > 0;
}

/**
 * Check whether a user has SUPER_ADMIN permission, administrative access to the
 * entire system.
 *
 * @param {string} userEmail - the email of the user.
 *
 * @returns {Promise<boolean>}
 */
export async function hasSuperAdminPermission(userEmail) {
  const pool = getDatabasePool();

  const [rows] = await pool.query(
    `SELECT 1
     FROM group_memberships gm
     JOIN \`groups\` g ON g.uuid = gm.group_uuid
     JOIN group_grants gg ON gg.group_uuid = g.uuid
     WHERE gm.user_email = ?
       AND g.source = ?
       AND gg.permission_key = ?
     LIMIT 1`,
    [userEmail, GLOBAL_SOURCE, PERMISSION.SUPER_ADMIN],
  );

  return rows.length > 0;
}
