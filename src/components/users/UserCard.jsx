'use client';

import {
  BankOutlined,
  IdcardOutlined,
  MailOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Avatar, Card, Typography } from 'antd';

const AVATAR_COLORS = [
  { bg: '#00364b', text: '#fff' },
  { bg: '#d0006f', text: '#fff' },
  { bg: '#a92778', text: '#fff' },
  { bg: '#002432', text: '#fff' },
  { bg: '#e4e7eb', text: '#00364b' },
  { bg: '#004d6b', text: '#fff' },
  { bg: '#e6297a', text: '#fff' },
  { bg: '#6b1f4a', text: '#fff' },
  { bg: '#005f7f', text: '#fff' },
  { bg: '#f9f8f4', text: '#00364b' },
];

function getInitials(name) {
  if (!name) return '?';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function getAvatarColor(name) {
  const key = name || '';
  const hash = key.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function DetailLine({ icon, value }) {
  return (
    <Typography.Text
      type="secondary"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        fontSize: 13,
      }}
      ellipsis={{ tooltip: value }}
    >
      {icon}
      {value}
    </Typography.Text>
  );
}

export default function UserCard({ user, hoverable = true }) {
  const color = getAvatarColor(user.name);

  return (
    <Card
      className="c-userCard"
      hoverable={hoverable}
      styles={{
        body: {
          display: 'flex',
          alignItems: 'flex-start',
          gap: 14,
          padding: 20,
        },
      }}
      style={{
        borderRadius: 12,
        boxShadow: '0 1px 4px rgba(0, 0, 0, 0.06)',
      }}
    >
      <Avatar
        size={48}
        style={{
          backgroundColor: color.bg,
          color: color.text,
          flexShrink: 0,
          fontWeight: 600,
        }}
        icon={!user.name ? <UserOutlined /> : undefined}
      >
        {user.name ? getInitials(user.name) : undefined}
      </Avatar>

      <div style={{ overflow: 'hidden', minWidth: 0 }}>
        <Typography.Text
          strong
          style={{ display: 'block', fontSize: 15 }}
          ellipsis={{ tooltip: user.name }}
        >
          {user.name || 'Unnamed user'}
        </Typography.Text>
        <DetailLine
          icon={<MailOutlined style={{ fontSize: 12 }} />}
          value={user.email}
        />
        {user.organization && (
          <DetailLine
            icon={<BankOutlined style={{ fontSize: 12 }} />}
            value={user.organization}
          />
        )}
        {user.uuid && (
          <DetailLine
            icon={<IdcardOutlined style={{ fontSize: 12 }} />}
            value={user.uuid}
          />
        )}
      </div>
    </Card>
  );
}
