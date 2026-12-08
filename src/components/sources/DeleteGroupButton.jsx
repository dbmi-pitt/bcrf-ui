'use client';

import { deleteGroup } from '@/lib/groups/actions';
import { message, Modal } from 'antd';
import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

export default function DeleteGroupButton({ group, dataSource }) {
  const router = useRouter();
  const [messageApi, messageContext] = message.useMessage();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const deleteInFlight = useRef(false);

  const handleDelete = async () => {
    if (deleteInFlight.current) return;
    deleteInFlight.current = true;
    setSaving(true);
    setError('');
    let result;
    try {
      result = await deleteGroup({ uuid: group.uuid, source: dataSource });
    } catch {
      setError('Unable to delete the group. Please try again.');
      return;
    } finally {
      deleteInFlight.current = false;
      setSaving(false);
    }

    if (!result.success) {
      setError(result.error || 'Unable to delete the group. Please try again.');
      return;
    }
    setOpen(false);
    messageApi.success('Group deleted.');
    router.refresh();
  };

  return (
    <>
      {messageContext}
      <button
        type="button"
        className="c-btn c-btn--text d-inline-flex align-items-center justify-content-end gap-2 flex-shrink-0"
        style={{ width: '7rem', cursor: 'pointer' }}
        aria-label={`Delete ${group.name} group`}
        onClick={() => {
          setError('');
          setOpen(true);
        }}
      >
        <Trash2 aria-hidden="true" size={16} />
        Delete
      </button>
      <Modal
        title="Delete Group"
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
              type="button"
              className="c-btn c-btn--primary text-white"
              onClick={handleDelete}
              disabled={saving}
            >
              {saving ? 'Deleting...' : 'Delete'}
            </button>
          </>
        }
      >
        <p>
          Delete {group.name}? This removes the group and its permissions and
          memberships. Users will not be deleted.
        </p>
        {error && (
          <p className="text-danger mt-3 mb-0" role="alert">
            {error}
          </p>
        )}
      </Modal>
    </>
  );
}
