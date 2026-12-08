import BasicLayout from '@/components/layout/BasicLayout';
import AddUserButton from '@/components/users/AddUserButton';
import UsersGrid from '@/components/users/UsersGrid';
import { getCurrentUser } from '@/lib/auth/services';
import { hasSuperAdminPermission } from '@/lib/database/permissions';
import { getUsers } from '@/lib/users/services';

export const metadata = { title: 'Users' };

export default async function UsersPage() {
  const users = await getUsers();
  const currentUser = await getCurrentUser();
  const isSuperAdmin =
    currentUser && (await hasSuperAdminPermission(currentUser.username));

  return (
    <BasicLayout fluid={undefined}>
      <div aria-label="Users" style={{ padding: '24px 0' }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <h3 className="mb-0" style={{ fontWeight: 600 }}>
            Users
          </h3>
          {isSuperAdmin && <AddUserButton />}
        </div>

        <UsersGrid users={users} />
      </div>
    </BasicLayout>
  );
}
