'use client';

import THEME from '@/lib/theme';
import { searchUsersForSource } from '@/lib/users/actions';
import { LoadingOutlined } from '@ant-design/icons';
import { ConfigProvider, Select, Spin } from 'antd';
import { useEffect, useRef, useState } from 'react';
import styles from './AddGroupButton.module.css';
import UserSummary from './UserSummary';

export default function UserSearchSelect({
  id,
  dataSource,
  excludedUsers = [],
  disabled,
  invalid,
  describedBy,
  onSelect,
}) {
  const [searchValue, setSearchValue] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchError, setSearchError] = useState('');
  const [searching, setSearching] = useState(false);
  const searchTimer = useRef(null);
  const searchVersion = useRef(0);
  const searchErrorId = `${id}-search-error`;

  useEffect(() => {
    return () => {
      clearTimeout(searchTimer.current);
      searchVersion.current += 1;
    };
  }, []);

  const handleSearch = (value) => {
    clearTimeout(searchTimer.current);
    const version = ++searchVersion.current;
    setSearchValue(value);
    setSearchResults([]);
    setSearchError('');
    setSearching(false);
    if (!value.trim()) return;

    setSearching(true);
    searchTimer.current = setTimeout(async () => {
      try {
        const result = await searchUsersForSource(dataSource, value);
        if (version !== searchVersion.current) return;
        if (result.success) {
          setSearchResults(result.users);
        } else {
          setSearchError(result.error);
        }
      } catch {
        if (version === searchVersion.current) {
          setSearchError('Unable to search users. Please try again.');
        }
      } finally {
        if (version === searchVersion.current) setSearching(false);
      }
    }, 300);
  };

  const userOptions = searchResults
    .filter((user) => !excludedUsers.some((item) => item.email === user.email))
    .map((user) => ({
      value: user.email,
      label: [user.name, user.email, user.organization]
        .filter(Boolean)
        .join(' - '),
      user,
    }));

  return (
    <>
      <ConfigProvider
        theme={{
          token: { colorPrimary: THEME.colors.navy },
          components: {
            Select: {
              hoverBorderColor: THEME.colors.navy,
              activeBorderColor: THEME.colors.navy,
            },
          },
        }}
      >
        <Select
          id={id}
          className={`w-100 ${styles.userSearch}`}
          style={{ '--user-search-border': THEME.colors.navy }}
          placeholder="Search by name, email, or organization"
          showSearch={{
            searchValue,
            onSearch: handleSearch,
            filterOption: false,
          }}
          value={null}
          disabled={disabled}
          status={invalid ? 'error' : undefined}
          aria-invalid={Boolean(invalid)}
          aria-describedby={
            [describedBy, searchError && searchErrorId]
              .filter(Boolean)
              .join(' ') || undefined
          }
          options={userOptions}
          virtual={false}
          optionRender={({ data }) => <UserSummary user={data.user} />}
          loading={searching}
          suffixIcon={
            searching ? (
              <LoadingOutlined spin style={{ color: THEME.colors.navy }} />
            ) : undefined
          }
          notFoundContent={
            searching ? (
              <Spin size="small" />
            ) : searchError ? (
              searchError
            ) : searchValue.trim() ? (
              'No users found.'
            ) : (
              'Type to search users.'
            )
          }
          onChange={(_, option) => {
            onSelect(option.user);
            handleSearch('');
          }}
        />
      </ConfigProvider>
      {searchError && (
        <p id={searchErrorId} className="text-danger mt-1 mb-0" role="alert">
          {searchError}
        </p>
      )}
    </>
  );
}
