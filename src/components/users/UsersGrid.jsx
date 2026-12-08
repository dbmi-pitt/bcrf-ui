'use client';

import { Input, Masonry } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import UserCard from './UserCard';

export default function UsersGrid({ users }) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  useEffect(() => {
    // Debounce the query input to avoid filtering on every keystroke
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const filteredUsers = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return users || [];
    return (users || []).filter((user) =>
      [user.uuid, user.name, user.email, user.organization]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(q)),
    );
  }, [users, debouncedQuery]);

  return (
    <div>
      <Input.Search
        allowClear
        placeholder="Search by name, email, organization, or UUID"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{ maxWidth: 420, marginBottom: 20 }}
      />

      {filteredUsers.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '64px 0',
            color: 'rgba(0, 0, 0, 0.45)',
          }}
        >
          No users found.
        </div>
      ) : (
        <Masonry
          columns={{ xs: 1, sm: 2, md: 3, lg: 4 }}
          gutter={16}
          items={filteredUsers.map((user, index) => ({
            key: user.email ?? `user-${index}`,
            data: user,
          }))}
          itemRender={({ data: user }) => <UserCard user={user} />}
        />
      )}
    </div>
  );
}
