'use client';

import { Tag, Tooltip } from 'antd';

export default function GroupUserTag({ user }) {
  return (
    <Tooltip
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
        {user.name || user.email}{' '}
      </Tag>
    </Tooltip>
  );
}
