import { getDatabasePool } from '@/lib/database/index';
import {
  GROUP_PERMISSION_OPTIONS,
  PERMISSION,
} from '@/lib/permission/constants';
import { randomUUID } from 'crypto';
import 'server-only';

/**
 * Get a user's group memberships within a single source.
 *
 * @param {string} source
 * @param {string} email
 * @returns {Promise<{uuid: string, name: string}[]>}
 */
export async function getGroupsForUserInSource(source, email) {
  const [groups] = await getDatabasePool().query(
    `SELECT g.uuid, g.name
     FROM \`groups\` g
     INNER JOIN group_memberships gm ON gm.group_uuid = g.uuid
     WHERE g.source = ? AND gm.user_email = ?
     ORDER BY g.name, g.uuid`,
    [source, email],
  );
  return groups;
}

/**
 * Delete an unprotected group belonging to a source.
 *
 * @param {{uuid: string, source: string}} group
 * @returns {Promise<boolean>} Whether an editable group was deleted.
 */
export async function deleteGroup(group) {
  const connection = await getDatabasePool().getConnection();
  try {
    await connection.beginTransaction();
    try {
      const [groups] = await connection.query(
        'SELECT uuid FROM `groups` WHERE uuid = ? AND source = ? FOR UPDATE',
        [group.uuid, group.source],
      );
      if (!groups.length) {
        await connection.rollback();
        return false;
      }

      const [grants] = await connection.query(
        'SELECT permission_key FROM group_grants WHERE group_uuid = ? FOR UPDATE',
        [group.uuid],
      );
      const protectedPermissions = [
        PERMISSION.SOURCE_ADMIN,
        PERMISSION.SUPER_ADMIN,
        PERMISSION.READ,
      ];
      if (
        grants.some((grant) =>
          protectedPermissions.includes(grant.permission_key),
        )
      ) {
        await connection.rollback();
        return false;
      }

      await connection.query(
        'DELETE FROM `groups` WHERE uuid = ? AND source = ?',
        [group.uuid, group.source],
      );
      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  } finally {
    connection.release();
  }
}

/**
 * Create a group and its grants and memberships atomically.
 *
 * @param {{source: string, name: string, description: string, permissions: string[], users: string[]}} group
 * @returns {Promise<void>}
 */
export async function createGroup(group) {
  const connection = await getDatabasePool().getConnection();
  try {
    await connection.beginTransaction();
    try {
      const uuid = randomUUID();
      await connection.query(
        'INSERT INTO `groups` (uuid, source, name, description) VALUES (?, ?, ?, ?)',
        [uuid, group.source, group.name, group.description || null],
      );
      if (group.permissions.length) {
        await connection.query(
          'INSERT INTO group_grants (group_uuid, permission_key) VALUES ?',
          [group.permissions.map((permission) => [uuid, permission])],
        );
      }
      if (group.users.length) {
        await connection.query(
          'INSERT INTO group_memberships (group_uuid, user_email) VALUES ?',
          [group.users.map((user) => [uuid, user])],
        );
      }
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
 * Update the details of an editable group belonging to a source.
 *
 * @param {{uuid: string, source: string, name: string, description: string}} group
 * @returns {Promise<boolean>} Whether an editable group was found.
 */
export async function updateGroupDetails(group) {
  const [result] = await getDatabasePool().query(
    `UPDATE \`groups\` g
     SET g.name = ?, g.description = ?
     WHERE g.uuid = ? AND g.source = ?
       AND NOT EXISTS (
         SELECT 1 FROM group_grants gg
         WHERE gg.group_uuid = g.uuid AND gg.permission_key IN (?, ?, ?)
       )`,
    [
      group.name,
      group.description || null,
      group.uuid,
      group.source,
      PERMISSION.SOURCE_ADMIN,
      PERMISSION.SUPER_ADMIN,
      PERMISSION.READ,
    ],
  );
  return result.affectedRows > 0;
}

/**
 * Replace editable grants for an unprotected group in a single transaction.
 *
 * @param {{uuid: string, source: string, permissions: string[]}} group
 * @returns {Promise<boolean>} Whether an editable group was found.
 */
export async function updateGroupPermissions(group) {
  const connection = await getDatabasePool().getConnection();
  try {
    await connection.beginTransaction();
    try {
      const [groups] = await connection.query(
        'SELECT uuid FROM `groups` WHERE uuid = ? AND source = ? FOR UPDATE',
        [group.uuid, group.source],
      );
      if (!groups.length) {
        await connection.rollback();
        return false;
      }

      const [grants] = await connection.query(
        'SELECT permission_key FROM group_grants WHERE group_uuid = ? FOR UPDATE',
        [group.uuid],
      );
      const protectedPermissions = [
        PERMISSION.SOURCE_ADMIN,
        PERMISSION.SUPER_ADMIN,
        PERMISSION.READ,
      ];
      if (
        grants.some((grant) =>
          protectedPermissions.includes(grant.permission_key),
        )
      ) {
        await connection.rollback();
        return false;
      }

      await connection.query(
        'DELETE FROM group_grants WHERE group_uuid = ? AND permission_key IN (?)',
        [group.uuid, GROUP_PERMISSION_OPTIONS.map((option) => option.key)],
      );
      if (group.permissions.length) {
        await connection.query(
          'INSERT INTO group_grants (group_uuid, permission_key) VALUES ?',
          [group.permissions.map((permission) => [group.uuid, permission])],
        );
      }
      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  } finally {
    connection.release();
  }
}

/**
 * Replace a source group's memberships atomically, including for source admins.
 *
 * @param {{uuid: string, source: string, users: string[]}} group
 * @returns {Promise<boolean>} Whether an editable group was found.
 */
export async function updateGroupUsers(group) {
  const connection = await getDatabasePool().getConnection();
  try {
    await connection.beginTransaction();
    try {
      const [groups] = await connection.query(
        'SELECT uuid FROM `groups` WHERE uuid = ? AND source = ? FOR UPDATE',
        [group.uuid, group.source],
      );
      if (!groups.length) {
        await connection.rollback();
        return false;
      }

      const [grants] = await connection.query(
        'SELECT permission_key FROM group_grants WHERE group_uuid = ? FOR UPDATE',
        [group.uuid],
      );
      if (
        grants.some((grant) =>
          [PERMISSION.SUPER_ADMIN, PERMISSION.READ].includes(
            grant.permission_key,
          ),
        )
      ) {
        await connection.rollback();
        return false;
      }

      await connection.query(
        'DELETE FROM group_memberships WHERE group_uuid = ?',
        [group.uuid],
      );
      if (group.users.length) {
        await connection.query(
          'INSERT INTO group_memberships (group_uuid, user_email) VALUES ?',
          [group.users.map((user) => [group.uuid, user])],
        );
      }
      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  } finally {
    connection.release();
  }
}

/**
 * Get groups and their permissions and members for a source, excluding global
 * read and super-admin groups.
 *
 * @param {string} source
 * @returns {Promise<Object[]>}
 */
export async function getGroupsForSource(source) {
  const pool = getDatabasePool();
  const [rows] = await pool.query(
    `SELECT
       g.uuid,
       g.name,
       g.description,
       gg.permission_key,
       p.description AS permission_description,
       u.email AS user_email,
       u.name AS user_name,
       u.organization AS user_organization
     FROM \`groups\` g
     LEFT JOIN group_grants gg ON gg.group_uuid = g.uuid
     LEFT JOIN permissions p ON p.permission_key = gg.permission_key
     LEFT JOIN group_memberships gm ON gm.group_uuid = g.uuid
     LEFT JOIN users u ON u.email = gm.user_email
     WHERE g.source = ?
       AND NOT EXISTS (
         SELECT 1
         FROM group_grants excluded_grant
         WHERE excluded_grant.group_uuid = g.uuid
           AND excluded_grant.permission_key IN (?, ?)
       )
     ORDER BY g.name, gg.permission_key, u.name`,
    [source, PERMISSION.READ, PERMISSION.SUPER_ADMIN],
  );

  const groups = new Map();
  for (const row of rows) {
    let group = groups.get(row.uuid);
    if (!group) {
      group = {
        uuid: row.uuid,
        name: row.name,
        description: row.description,
        permissions: new Map(),
        users: new Map(),
      };
      groups.set(row.uuid, group);
    }

    if (row.permission_key) {
      group.permissions.set(row.permission_key, {
        key: row.permission_key,
        description: row.permission_description,
      });
    }
    if (row.user_email) {
      group.users.set(row.user_email, {
        email: row.user_email,
        name: row.user_name,
        organization: row.user_organization,
      });
    }
  }

  return [...groups.values()].map((group) => ({
    ...group,
    permissions: [...group.permissions.values()],
    users: [...group.users.values()],
  }));
}
