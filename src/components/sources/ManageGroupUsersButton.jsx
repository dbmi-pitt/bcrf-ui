'use client';

import { updateGroupUsers } from '@/lib/groups/actions';
import { message, Modal } from 'antd';
import { Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import GroupUsersFields from './GroupUsersFields';

export default function ManageGroupUsersButton({ group, dataSource }) {
  const router = useRouter();
  const [messageApi, messageContext] = message.useMessage();
  const [open, setOpen] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const saveInFlight = useRef(false);
  const idPrefix = `manage-group-users-${group.uuid}`;

  const openModal = () => {
    setSelectedUsers(group.users);
    setFieldErrors({});
    setSaveError('');
    setOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saveInFlight.current) return;
    saveInFlight.current = true;
    setSaving(true);
    setFieldErrors({});
    setSaveError('');
    let result;
    try {
      result = await updateGroupUsers({
        uuid: group.uuid,
        source: dataSource,
        users: selectedUsers.map((user) => user.email),
      });
    } catch {
      setSaveError('Unable to update users. Please try again.');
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
    setOpen(false);
    messageApi.success('Group users updated.');
    router.refresh();
  };

  return (
    <>
      {messageContext}
      <button
        type="button"
        className="c-btn c-btn--text d-inline-flex align-items-center justify-content-end gap-2 flex-shrink-0"
        style={{ width: '7rem', cursor: 'pointer' }}
        aria-label={`Manage ${group.name} group users`}
        onClick={openModal}
      >
        <Users aria-hidden="true" size={16} />
        Manage
      </button>
      <Modal
        title="Manage Users"
        open={open}
        onCancel={() => setOpen(false)}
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
              onClick={() => setOpen(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              form={`${idPrefix}-form`}
              className="c-btn c-btn--primary text-white"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </>
        }
      >
        <form id={`${idPrefix}-form`} onSubmit={handleSubmit} noValidate>
          {open && (
            <GroupUsersFields
              idPrefix={idPrefix}
              dataSource={dataSource}
              selectedUsers={selectedUsers}
              errors={fieldErrors.users}
              disabled={saving}
              onUsersChange={(update) => {
                setSelectedUsers(update);
                setFieldErrors((errors) => ({ ...errors, users: undefined }));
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
