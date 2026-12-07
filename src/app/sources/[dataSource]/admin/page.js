import Unauthorized from '@/app/unauthorized';
import BasicLayout from '@/components/layout/BasicLayout';
import SourceNavbar from '@/components/SourceNavbar';
import AddGroupButton from '@/components/sources/AddGroupButton';
import DeleteGroupButton from '@/components/sources/DeleteGroupButton';
import EditGroupButton from '@/components/sources/EditGroupButton';
import EditGroupPermissionsButton from '@/components/sources/EditGroupPermissionsButton';
import ManageGroupUsersButton from '@/components/sources/ManageGroupUsersButton';
import UserGroupsButton from '@/components/sources/UserGroupsButton';
import { getGroupsForSource } from '@/lib/database/groups';
import { getGroupPermissionDescriptions } from '@/lib/database/permissions';
import { PERMISSION } from '@/lib/permission/constants';
import { hasCurrentUserPermission } from '@/lib/permission/services';
import { getSummaryDataSource } from '@/lib/sources/services';
import { Card, Tag, Tooltip } from 'antd';

function isSourceAdminGroup(group) {
  return group.permissions.some(
    (permission) => permission.key === PERMISSION.SOURCE_ADMIN,
  );
}

export async function generateMetadata({ params }) {
  const { dataSource } = await params;
  const config = await getSummaryDataSource(dataSource);
  return { title: config.name + ' - Administration' };
}

export default async function Page({ params }) {
  const { dataSource } = await params;
  const authorized = await hasCurrentUserPermission(dataSource, [
    PERMISSION.SUPER_ADMIN,
    PERMISSION.SOURCE_ADMIN,
  ]);
  if (!authorized) {
    return <Unauthorized />;
  }

  const [sourceGroups, permissionDescriptions] = await Promise.all([
    getGroupsForSource(dataSource),
    getGroupPermissionDescriptions(),
  ]);
  const groups = sourceGroups.sort(
    (a, b) => Number(isSourceAdminGroup(b)) - Number(isSourceAdminGroup(a)),
  );

  return (
    <BasicLayout>
      <SourceNavbar dataSource={dataSource} />

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 my-3">
        <h1 id="sourceAdminTitle" className="h3 mb-0">
          Groups and permissions
        </h1>
        <div className="d-flex flex-wrap gap-2">
          <UserGroupsButton key={dataSource} dataSource={dataSource} />
          <AddGroupButton
            permissionDescriptions={permissionDescriptions}
            dataSource={dataSource}
          />
        </div>
      </div>

      {groups.length > 0 ? (
        groups.map((group) => (
          <Card
            key={group.uuid}
            className="c-summaryCard mb-3"
            style={{ cursor: 'auto' }}
            title={<span className="h5 mb-0">{group.name}</span>}
            extra={
              isSourceAdminGroup(group) ? (
                <Tag className="me-0">Admin</Tag>
              ) : (
                <DeleteGroupButton
                  group={{ uuid: group.uuid, name: group.name }}
                  dataSource={dataSource}
                />
              )
            }
          >
            {(group.description || !isSourceAdminGroup(group)) && (
              <div className="d-flex align-items-center gap-3 pt-0 pb-3 border-bottom">
                <p className="mb-0 flex-grow-1">{group.description}</p>
                {!isSourceAdminGroup(group) && (
                  <EditGroupButton
                    group={{
                      uuid: group.uuid,
                      name: group.name,
                      description: group.description,
                    }}
                    dataSource={dataSource}
                  />
                )}
              </div>
            )}

            <div className="d-flex align-items-center gap-3 py-3 border-bottom">
              <strong className="flex-shrink-0" style={{ width: '7rem' }}>
                Permissions
              </strong>
              <div className="d-flex flex-wrap gap-2 flex-grow-1">
                {group.permissions.length > 0 ? (
                  group.permissions.map((permission) => (
                    <Tag className="mb-0" key={permission.key}>
                      {permission.description || permission.key}
                    </Tag>
                  ))
                ) : (
                  <span className="text-muted">No permissions assigned.</span>
                )}
              </div>
              {!isSourceAdminGroup(group) && (
                <EditGroupPermissionsButton
                  group={{
                    uuid: group.uuid,
                    name: group.name,
                    permissions: group.permissions.map(
                      (permission) => permission.key,
                    ),
                  }}
                  dataSource={dataSource}
                  permissionDescriptions={permissionDescriptions}
                />
              )}
            </div>

            <div className="d-flex align-items-center gap-3 py-3">
              <strong className="flex-shrink-0" style={{ width: '7rem' }}>
                Users
              </strong>
              <div className="d-flex flex-wrap gap-2 flex-grow-1">
                {group.users.length > 0 ? (
                  group.users.map((user) => (
                    <Tooltip
                      key={user.email}
                      trigger={['hover', 'focus', 'click']}
                      title={
                        <div className="text-break">
                          {user.name && <div>{user.name}</div>}
                          <div>{user.email}</div>
                          {user.organization && <div>{user.organization}</div>}
                        </div>
                      }
                    >
                      <Tag className="mb-0" tabIndex={0}>
                        {user.name || user.email}
                      </Tag>
                    </Tooltip>
                  ))
                ) : (
                  <span className="text-muted">No users added yet.</span>
                )}
              </div>
              <ManageGroupUsersButton
                group={{
                  uuid: group.uuid,
                  name: group.name,
                  users: group.users,
                }}
                dataSource={dataSource}
              />
            </div>
          </Card>
        ))
      ) : (
        <p>No groups have been added to this source.</p>
      )}
    </BasicLayout>
  );
}
