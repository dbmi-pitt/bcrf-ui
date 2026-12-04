'use client';

import { createGroup } from '@/lib/groups/actions';
import { GROUP_PERMISSION_OPTIONS } from '@/lib/permission/constants';
import THEME from '@/lib/theme';
import { searchUsersForSource } from '@/lib/users/actions';
import { LoadingOutlined } from '@ant-design/icons';
import {
  Checkbox,
  ConfigProvider,
  Input,
  message,
  Modal,
  Select,
  Spin,
  Tooltip,
} from 'antd';
import { CircleHelp, Plus, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import styles from './AddGroupButton.module.css';

function FieldError({ id, messages }) {
  if (!messages?.length) return null;
  return (
    <p id={id} className="text-danger mt-1 mb-0" role="alert">
      {messages.join(' ')}
    </p>
  );
}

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
          <ConfigProvider
            theme={{
              components: {
                Input: {
                  hoverBorderColor: THEME.colors.navy,
                  activeBorderColor: THEME.colors.navy,
                },
              },
            }}
          >
            <div className="mb-3 pb-3 border-bottom">
              <label htmlFor="new-group-name" className="d-block mb-1">
                Name
              </label>
              <Input
                id="new-group-name"
                maxLength={255}
                required
                disabled={saving}
                value={name}
                status={fieldErrors.name ? 'error' : undefined}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={
                  fieldErrors.name ? 'new-group-name-error' : undefined
                }
                onChange={(event) => {
                  setName(event.target.value);
                  clearFieldError('name');
                }}
              />
              <FieldError
                id="new-group-name-error"
                messages={fieldErrors.name}
              />
            </div>
            <div className="mb-3 pb-3 border-bottom">
              <label htmlFor="new-group-description" className="d-block mb-1">
                Description
              </label>
              <Input.TextArea
                id="new-group-description"
                maxLength={2048}
                rows={4}
                disabled={saving}
                value={description}
                status={fieldErrors.description ? 'error' : undefined}
                aria-invalid={Boolean(fieldErrors.description)}
                aria-describedby={
                  fieldErrors.description
                    ? 'new-group-description-error'
                    : undefined
                }
                onChange={(event) => {
                  setDescription(event.target.value);
                  clearFieldError('description');
                }}
              />
              <FieldError
                id="new-group-description-error"
                messages={fieldErrors.description}
              />
            </div>
          </ConfigProvider>
          <fieldset
            className="pb-3 border-bottom"
            aria-describedby={
              fieldErrors.permissions
                ? 'new-group-permissions-error'
                : undefined
            }
          >
            <legend className="fs-6 mb-1">Permissions</legend>
            <ConfigProvider
              theme={{ token: { colorPrimary: THEME.colors.pink } }}
            >
              <Checkbox.Group
                className="d-flex flex-column gap-2"
                value={permissions}
                onChange={(values) => {
                  setPermissions(values);
                  clearFieldError('permissions');
                }}
                disabled={saving}
              >
                {GROUP_PERMISSION_OPTIONS.map(({ key, label }) => (
                  <div key={key} className="d-flex align-items-center gap-2">
                    <Checkbox className="fs-6" value={key}>
                      {label}
                    </Checkbox>
                    <Tooltip
                      title={permissionDescriptions[key]}
                      trigger={['hover', 'focus', 'click']}
                    >
                      <button
                        type="button"
                        className="c-btn c-btn--text d-inline-flex align-items-center"
                        aria-label={`About ${label} permission`}
                      >
                        <CircleHelp aria-hidden="true" size={16} />
                      </button>
                    </Tooltip>
                  </div>
                ))}
              </Checkbox.Group>
            </ConfigProvider>
            <FieldError
              id="new-group-permissions-error"
              messages={fieldErrors.permissions}
            />
          </fieldset>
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
