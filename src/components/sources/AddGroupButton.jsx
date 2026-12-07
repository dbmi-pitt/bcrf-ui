'use client';

import { createGroup } from '@/lib/groups/actions';
import THEME from '@/lib/theme';
import { searchUsersForSource } from '@/lib/users/actions';
import { LoadingOutlined } from '@ant-design/icons';
import { ConfigProvider, message, Modal, Select, Spin } from 'antd';
import { Plus, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import styles from './AddGroupButton.module.css';
import GroupDetailsFields, { FieldError } from './GroupDetailsFields';
import GroupPermissionsFields from './GroupPermissionsFields';

export default function AddGroupButton({ permissionDescriptions, dataSource }) {
  const router = useRouter();
  const [messageApi, messageContext] = message.useMessage();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [permissions, setPermissions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [searchValue, setSearchValue] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchError, setSearchError] = useState('');
  const [searching, setSearching] = useState(false);
  const searchTimer = useRef(null);
  const searchVersion = useRef(0);
  const saveInFlight = useRef(false);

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

  const closeModal = () => {
    setOpen(false);
    setName('');
    setDescription('');
    setPermissions([]);
    setSaveError('');
    setFieldErrors({});
    setSelectedUsers([]);
    handleSearch('');
  };

  const clearFieldError = (field) => {
    setFieldErrors((errors) => ({ ...errors, [field]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saveInFlight.current) return;
    saveInFlight.current = true;
    setSaving(true);
    setSaveError('');
    setFieldErrors({});
    let result;
    try {
      result = await createGroup({
        source: dataSource,
        name,
        description,
        permissions,
        users: selectedUsers.map((user) => user.email),
      });
    } catch {
      setSaveError('Unable to create the group. Please try again.');
      return;
    } finally {
      saveInFlight.current = false;
      setSaving(false);
    }
    if (!result.success) {
      setSaveError(result.error || '');
      setFieldErrors(result.fieldErrors || {});
      return;
    }
    closeModal();
    messageApi.success('Group created.');
    router.refresh();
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

  return (
    <>
      {messageContext}
      <button
        type="button"
        className="c-btn c-btn--secondary text-white d-inline-flex align-items-center gap-1"
        onClick={() => setOpen(true)}
      >
        <Plus aria-hidden="true" size={16} />
        Add Group
      </button>
      <Modal
        title="Add Group"
        open={open}
        onCancel={closeModal}
        closable={false}
        mask={{ closable: !saving }}
        keyboard={!saving}
        zIndex={1055}
        destroyOnHidden
        footer={
          <>
            <button
              type="button"
              className="c-btn c-btn--secondary text-white me-2"
              onClick={closeModal}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-group-form"
              className="c-btn c-btn--primary text-white"
              disabled={saving}
            >
              {saving ? 'Creating...' : 'Create Group'}
            </button>
          </>
        }
      >
        <form id="create-group-form" onSubmit={handleSubmit} noValidate>
          <GroupDetailsFields
            idPrefix="new-group"
            name={name}
            description={description}
            disabled={saving}
            fieldErrors={fieldErrors}
            onNameChange={(value) => {
              setName(value);
              clearFieldError('name');
            }}
            onDescriptionChange={(value) => {
              setDescription(value);
              clearFieldError('description');
            }}
          />
          <GroupPermissionsFields
            className="pb-3 border-bottom"
            idPrefix="new-group"
            permissions={permissions}
            permissionDescriptions={permissionDescriptions}
            errors={fieldErrors.permissions}
            disabled={saving}
            onChange={(values) => {
              setPermissions(values);
              clearFieldError('permissions');
            }}
          />
          <div className="mt-3">
            <label htmlFor="new-group-users" className="d-block mb-1">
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
                id="new-group-users"
                className={`w-100 ${styles.userSearch}`}
                style={{ '--user-search-border': THEME.colors.navy }}
                placeholder="Search by name, email, or organization"
                showSearch={{
                  searchValue,
                  onSearch: handleSearch,
                  filterOption: false,
                }}
                value={null}
                disabled={saving}
                status={fieldErrors.users ? 'error' : undefined}
                aria-invalid={Boolean(fieldErrors.users)}
                aria-describedby={
                  [
                    fieldErrors.users && 'new-group-users-error',
                    searchError && 'new-group-users-search-error',
                  ]
                    .filter(Boolean)
                    .join(' ') || undefined
                }
                options={userOptions}
                loading={searching}
                suffixIcon={
                  searching ? (
                    <LoadingOutlined
                      spin
                      style={{ color: THEME.colors.navy }}
                    />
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
                  clearFieldError('users');
                  setSelectedUsers((selected) =>
                    selected.some((user) => user.email === option.user.email)
                      ? selected
                      : [...selected, option.user],
                  );
                  handleSearch('');
                }}
              />
            </ConfigProvider>
            {searchError && (
              <p
                id="new-group-users-search-error"
                className="text-danger mt-1 mb-0"
                role="alert"
              >
                {searchError}
              </p>
            )}
            <FieldError
              id="new-group-users-error"
              messages={fieldErrors.users}
            />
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
                      disabled={saving}
                      onClick={() => {
                        setSelectedUsers((selected) =>
                          selected.filter((item) => item.email !== user.email),
                        );
                        clearFieldError('users');
                      }}
                    >
                      <X aria-hidden="true" size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted mt-2 mb-0">No users added yet.</p>
            )}
          </div>
          {saveError && (
            <p className="text-danger mt-3 mb-0" role="alert">
              {saveError}
            </p>
          )}
        </form>
      </Modal>
    </>
  );
}
