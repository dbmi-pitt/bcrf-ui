'use client';

import { updateGroupPermissions } from '@/lib/groups/actions';
import { GROUP_PERMISSION_OPTIONS } from '@/lib/permission/constants';
import { message, Modal } from 'antd';
import { Pencil } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import GroupPermissionsFields from './GroupPermissionsFields';

export default function EditGroupPermissionsButton({
  group,
  dataSource,
  permissionDescriptions,
}) {
  const router = useRouter();
  const [messageApi, messageContext] = message.useMessage();
  const [open, setOpen] = useState(false);
  const [permissions, setPermissions] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const saveInFlight = useRef(false);
  const idPrefix = `edit-group-permissions-${group.uuid}`;

  const openModal = () => {
    const editableKeys = GROUP_PERMISSION_OPTIONS.map((option) => option.key);
    setPermissions(
      group.permissions.filter((key) => editableKeys.includes(key)),
    );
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
      result = await updateGroupPermissions({
        uuid: group.uuid,
        source: dataSource,
        permissions,
      });
    } catch {
      setSaveError('Unable to update permissions. Please try again.');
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
    messageApi.success('Group permissions updated.');
    router.refresh();
  };

  return (
    <>
      {messageContext}
      <button
        type="button"
        className="c-btn c-btn--text d-inline-flex align-items-center justify-content-end gap-2 flex-shrink-0"
        style={{ width: '7rem', cursor: 'pointer' }}
        aria-label={`Edit ${group.name} group permissions`}
        onClick={openModal}
      >
        <Pencil aria-hidden="true" size={16} />
        Edit
      </button>
      <Modal
        title="Edit Permissions"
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
          <GroupPermissionsFields
            idPrefix={idPrefix}
            permissions={permissions}
            permissionDescriptions={permissionDescriptions}
            errors={fieldErrors.permissions}
            disabled={saving}
            onChange={(values) => {
              setPermissions(values);
              setFieldErrors((errors) => ({
                ...errors,
                permissions: undefined,
              }));
            }}
          />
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
