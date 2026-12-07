'use client';

import THEME from '@/lib/theme';
import { searchUsersForSource } from '@/lib/users/actions';
import { LoadingOutlined } from '@ant-design/icons';
import { ConfigProvider, Select, Spin } from 'antd';
import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import styles from './AddGroupButton.module.css';
import { FieldError } from './GroupDetailsFields';

export default function GroupUsersFields({
  idPrefix,
  dataSource,
  selectedUsers,
  onUsersChange,
  errors,
  disabled,
  className,
}) {
  const [searchValue, setSearchValue] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchError, setSearchError] = useState('');
  const [searching, setSearching] = useState(false);
  const searchTimer = useRef(null);
  const searchVersion = useRef(0);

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
    .filter((user) => !selectedUsers.some((item) => item.email === user.email))
    .map((user) => ({
      value: user.email,
      label: [user.name, user.email, user.organization]
        .filter(Boolean)
        .join(' - '),
      user,
    }));
  const inputId = `${idPrefix}-users`;
  const errorId = `${inputId}-error`;
  const searchErrorId = `${inputId}-search-error`;

  return (
    <div className={className}>
      <label htmlFor={inputId} className="d-block mb-1">
        Users
      </label>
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
          id={inputId}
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
          status={errors ? 'error' : undefined}
          aria-invalid={Boolean(errors)}
          aria-describedby={
            [errors && errorId, searchError && searchErrorId]
              .filter(Boolean)
              .join(' ') || undefined
          }
          options={userOptions}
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
            onUsersChange((selected) =>
              selected.some((user) => user.email === option.user.email)
                ? selected
                : [...selected, option.user],
            );
            handleSearch('');
          }}
        />
      </ConfigProvider>
      {searchError && (
        <p id={searchErrorId} className="text-danger mt-1 mb-0" role="alert">
          {searchError}
        </p>
      )}
      <FieldError id={errorId} messages={errors} />
      {selectedUsers.length > 0 ? (
        <ul className="list-unstyled mt-2 mb-0">
          {selectedUsers.map((user) => (
            <li
              key={user.email}
              className="d-flex align-items-center justify-content-between gap-2 py-2"
            >
              <span>
                {[user.name, user.email, user.organization]
                  .filter(Boolean)
                  .join(' - ')}
              </span>
              <button
                type="button"
                className="c-btn c-btn--text d-inline-flex align-items-center flex-shrink-0"
                aria-label={`Remove ${user.name}, ${user.email}`}
                disabled={disabled}
                onClick={() =>
                  onUsersChange((selected) =>
                    selected.filter((item) => item.email !== user.email),
                  )
                }
              >
                <X aria-hidden="true" size={16} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="list-unstyled mt-2 mb-0">
          <p className="text-muted py-2 mb-0">No users added yet.</p>
        </div>
      )}
    </div>
  );
}
