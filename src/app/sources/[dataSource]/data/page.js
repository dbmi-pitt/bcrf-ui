import Unauthorized from '@/app/unauthorized';
import BasicLayout from '@/components/layout/BasicLayout';
import SourceNavbar from '@/components/SourceNavbar';
import { downloadLinksDemo } from '@/lib/data/demo-globus-links';
import { checkAuthorizedToViewData } from '@/lib/permission/services';
import { getSummaryDataSource } from '@/lib/sources/services';
import { DownloadIcon } from 'lucide-react';
import Link from 'next/link';
import { Badge } from 'react-bootstrap';
import log from 'xac-loglevel';

export async function generateMetadata({ params }) {
  const { dataSource } = await params;
  const config = await getSummaryDataSource(dataSource);
  return { title: config.name + ' - Data Sets' };
}

export default async function Page({ params }) {
  const { dataSource } = await params;
  const authorizedToViewData = await checkAuthorizedToViewData(dataSource);

  if (!authorizedToViewData) {
    // person is not authorized
    return <Unauthorized />;
  }

  const dlLinks = downloadLinksDemo[dataSource];

  return (
    <BasicLayout fluid={true} classNameMain="c-main--dataSets">
      <SourceNavbar dataSource={dataSource} />

      {dlLinks.map((link) => (
        <div className="my-2" key={link.name}>
          <Link
            size=""
            className="rounded-0 c-btn c-btn--sm c-btn--outline c-btn--primary--outline btn"
            href={link.url}
            target="_blank"
          >
            <DownloadIcon />
            <span>{link.name}</span>
          </Link>{' '}
          -{' '}
          <Badge className="bg--blue--primary">
            {link.count ?? link.fileCount}
          </Badge>{' '}
          {link.description}
        </div>
      ))}
    </BasicLayout>
  );
}
