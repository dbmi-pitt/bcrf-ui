import { getDatabasePool } from '@/lib/database/index';
import { PERMISSION } from '@/lib/permission/constants';
import 'server-only';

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
       u.name AS user_name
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
      });
    }
  }

  return [...groups.values()].map((group) => ({
    ...group,
    permissions: [...group.permissions.values()],
    users: [...group.users.values()],
  }));
}
