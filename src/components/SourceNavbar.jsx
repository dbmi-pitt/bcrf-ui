'use server';

import { PERMISSION } from '@/lib/permission/constants';
import {
  checkAuthorizedToViewData,
  hasCurrentUserPermission,
} from '@/lib/permission/services';
import { getSummaryDataSource } from '@/lib/sources/services';
import Navbar from './Navbar';

export default async function SourceNavbar(param) {
  const dataSource = param.dataSource;
  const authorizedToEdit = await hasCurrentUserPermission(
    dataSource,
    PERMISSION.ABOUT_WRITE,
  );
  const authorizedToViewData = await checkAuthorizedToViewData(dataSource);

  const authorizedToAdmin = await hasCurrentUserPermission(dataSource, [
    PERMISSION.SUPER_ADMIN,
    PERMISSION.SOURCE_ADMIN,
  ]);
  const sds = await getSummaryDataSource(dataSource);

  const links = [
    { label: 'Overview', path: `/sources/${dataSource}` },
    { label: 'About', path: `/sources/${dataSource}/about` },
  ];

  if (authorizedToEdit) {
    links.push({ label: 'Edit', path: `/sources/${dataSource}/about/edit` });
  }
  if (authorizedToViewData) {
    links.push({ label: 'Data Sets', path: `/sources/${dataSource}/data` });
  }
  if (authorizedToAdmin) {
    links.push({
      label: 'Administration',
      path: `/sources/${dataSource}/admin`,
    });
  }
  return <Navbar links={links} dataSource={sds.name} />;
}
