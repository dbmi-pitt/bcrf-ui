import Unauthorized from '@/app/unauthorized';
import BasicLayout from '@/components/layout/BasicLayout';
import SourceNavbar from '@/components/SourceNavbar';
import { PERMISSION } from '@/lib/permission/constants';
import { hasCurrentUserPermission } from '@/lib/permission/services';
import { getSummaryDataSource } from '@/lib/sources/services';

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

  return (
    <BasicLayout fluid={true}>
      <SourceNavbar dataSource={dataSource} />
      <div className="card px-4 py-3 mt-2">
        <h1 className="fs-4">Administration</h1>
      </div>
    </BasicLayout>
  );
}
