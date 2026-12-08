'use client';

import { updateGroupDetails } from '@/lib/groups/actions';
import { message, Modal } from 'antd';
import { Pencil } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import GroupDetailsFields from './GroupDetailsFields';

export default function EditGroupButton({ group, dataSource }) {
  const router = useRouter();
  const [messageApi, messageContext] = message.useMessage();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(group.name);
  const [description, setDescription] = useState(group.description || '');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const saveInFlight = useRef(false);
  const idPrefix = `edit-group-${group.uuid}`;

  const openModal = () => {
    setName(group.name);
    setDescription(group.description || '');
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
      result = await updateGroupDetails({
        uuid: group.uuid,
        source: dataSource,
        name,
        description,
      });
    } catch {
      setSaveError('Unable to update the group. Please try again.');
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
    messageApi.success('Group updated.');
    router.refresh();
  };

  return (
    <>
      {messageContext}
      <button
        type="button"
        className="c-btn c-btn--text d-inline-flex align-items-center justify-content-end gap-2 flex-shrink-0"
        style={{ width: '7rem', cursor: 'pointer' }}
        aria-label={`Edit ${group.name} group`}
        onClick={openModal}
      >
        <Pencil aria-hidden="true" size={16} />
        Edit
      </button>
      <Modal
        title="Edit Group"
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
          <GroupDetailsFields
            idPrefix={idPrefix}
            name={name}
            description={description}
            disabled={saving}
            fieldErrors={fieldErrors}
            onNameChange={(value) => {
              setName(value);
              setFieldErrors((errors) => ({ ...errors, name: undefined }));
            }}
            onDescriptionChange={(value) => {
              setDescription(value);
              setFieldErrors((errors) => ({
                ...errors,
                description: undefined,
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
