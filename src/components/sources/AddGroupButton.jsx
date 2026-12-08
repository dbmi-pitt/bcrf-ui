'use client';

import { createGroup } from '@/lib/groups/actions';
import { message, Modal } from 'antd';
import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import GroupDetailsFields from './GroupDetailsFields';
import GroupPermissionsFields from './GroupPermissionsFields';
import GroupUsersFields from './GroupUsersFields';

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
  const saveInFlight = useRef(false);

  const closeModal = () => {
    setOpen(false);
    setName('');
    setDescription('');
    setPermissions([]);
    setSaveError('');
    setFieldErrors({});
    setSelectedUsers([]);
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
            descriptionClassName="mb-3 pb-3 border-bottom"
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
          {open && (
            <GroupUsersFields
              className="mt-3"
              idPrefix="new-group"
              dataSource={dataSource}
              selectedUsers={selectedUsers}
              errors={fieldErrors.users}
              disabled={saving}
              onUsersChange={(update) => {
                setSelectedUsers(update);
                clearFieldError('users');
              }}
            />
          )}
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
