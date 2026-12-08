import { getDatabasePool } from '@/lib/database/index';
import { buildSelectClause, resolveColumns } from '@/lib/database/utils';
import { GLOBAL_SOURCE, PERMISSION } from '@/lib/permission/constants';
import 'server-only';

const GLOBAL_READ_GROUP_UUID = '21420174-8290-4dd5-87e7-0a70003402ad';

// Whitelist of columns that are actually allowed to be selected.
// This must match the real `users` table columns exactly.
const ALLOWED_USER_COLUMNS = [
  'email',
  'uuid',
  'name',
  'organization',
  'created_at',
  'updated_at',
];

const DEFAULT_USER_COLUMNS = ALLOWED_USER_COLUMNS;

/**
 * Create a user and grant global read access atomically.
 *
 * @param {{ uuid: string, email: string, name: string, organization: string }} user
 */
export async function createUserWithGlobalRead(user) {
  const connection = await getDatabasePool().getConnection();
  try {
    await connection.beginTransaction();
    try {
      const [groups] = await connection.query(
        'SELECT uuid FROM `groups` WHERE uuid = ? AND source = ? FOR UPDATE',
        [GLOBAL_READ_GROUP_UUID, GLOBAL_SOURCE],
      );
      const [grants] = await connection.query(
        'SELECT permission_key FROM group_grants WHERE group_uuid = ? FOR UPDATE',
        [GLOBAL_READ_GROUP_UUID],
      );
      if (
        groups.length !== 1 ||
        grants.length !== 1 ||
        grants[0].permission_key !== PERMISSION.READ
      ) {
        throw new Error(
          'Global read group is missing or has unexpected grants',
        );
      }

      await connection.query(
        'INSERT INTO users (email, uuid, name, organization) VALUES (?, ?, ?, ?)',
        [user.email, user.uuid, user.name, user.organization || null],
      );
      await connection.query(
        'INSERT INTO group_memberships (group_uuid, user_email) VALUES (?, ?)',
        [GLOBAL_READ_GROUP_UUID, user.email],
      );
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  } finally {
    connection.release();
  }
}

/**
 * Get all users.
 *
 * @param {string[]} [columns] - subset of ALLOWED_USER_COLUMNS to return.
 *                                Defaults to all columns if omitted.
 *
 * @returns {Promise<Object[]>} - array of user objects with the requested columns.
 */
export async function getUsers(columns) {
  const pool = getDatabasePool();
  const selectedColumns = resolveColumns(
    columns,
    ALLOWED_USER_COLUMNS,
    DEFAULT_USER_COLUMNS,
  );
  const selectClause = buildSelectClause(pool, selectedColumns);

  const [rows] = await pool.query(
    `SELECT ${selectClause} FROM users ORDER BY name`,
  );
  return rows;
}

/**
 * Search users by name, email, or organization.
 *
 * @param {string} query - non-empty search text.
 * @returns {Promise<Object[]>}
 */
export async function searchUsers(query) {
  const pattern = `%${query.replace(/[=%_]/g, '=$&')}%`;
  const [rows] = await getDatabasePool().query(
    `SELECT name, email, organization FROM users
     WHERE name LIKE ? ESCAPE '='
        OR email LIKE ? ESCAPE '='
        OR organization LIKE ? ESCAPE '='
     ORDER BY name, email`,
    [pattern, pattern, pattern],
  );
  return rows;
}

/**
 * Get a single user by their email.
 *
 * @param {string} email - the email of the user.
 * @param {string[]} [columns] - subset of ALLOWED_USER_COLUMNS to return.
 *
 * @returns {Promise<Object|null>} - user object if found, otherwise null.
 */
export async function getUserByEmail(email, columns) {
  const pool = getDatabasePool();
  const selectedColumns = resolveColumns(
    columns,
    ALLOWED_USER_COLUMNS,
    DEFAULT_USER_COLUMNS,
  );
  const selectClause = buildSelectClause(pool, selectedColumns);

  const [rows] = await pool.query(
    `SELECT ${selectClause} FROM users WHERE email = ? LIMIT 1`,
    [email],
  );

  return rows[0] ?? null;
}
