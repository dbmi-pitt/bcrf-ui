'use client';

import { createUser, lookupUser } from '@/lib/users/actions';
import { Input, message, Modal } from 'antd';
import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import UserCard from './UserCard';

export default function AddUserButton() {
  const router = useRouter();
  const [messageApi, messageContext] = message.useMessage();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [found, setFound] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);

  const closeModal = () => {
    setOpen(false);
    setEmail('');
    setFound(null);
    setFieldErrors({});
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    setError('');
    setFieldErrors({});
    try {
      if (!found) {
        const result = await lookupUser({ email });
        if (!result.success) {
          setError(result.error);
          setFieldErrors(result.fieldErrors || {});
          return;
        }
        setFound(result.user);
        return;
      }

      const result = await createUser({
        email: found.email,
        identityId: found.uuid,
      });
      if (!result.success) {
        setError(result.error);
        setFieldErrors(result.fieldErrors || {});
        return;
      }
      closeModal();
      messageApi.success('User added with global read access.');
      router.refresh();
    } catch {
      setError(
        found
          ? 'Unable to add the user. Please try again.'
          : 'Unable to look up the user. Please try again.',
      );
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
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
        Add User
      </button>
      <Modal
        title="Add User"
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
              form="add-user-form"
              className="c-btn c-btn--primary text-white"
              disabled={saving}
            >
              {found
                ? saving
                  ? 'Adding...'
                  : 'Add User'
                : saving
                  ? 'Searching...'
                  : 'Search'}
            </button>
          </>
        }
      >
        <p>
          New users will be granted global read access. Enter the email address
          used as their Globus username to look them up, then review the details
          before adding.
        </p>
        <form id="add-user-form" onSubmit={handleSubmit} noValidate>
          <div className="mb-3">
            <label htmlFor="new-user-email" className="d-block mb-1">
              Globus email
            </label>
            <Input
              id="new-user-email"
              type="email"
              value={email}
              maxLength={255}
              required
              disabled={saving || Boolean(found)}
              status={fieldErrors.email ? 'error' : undefined}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={
                fieldErrors.email ? 'new-user-email-error' : undefined
              }
              onChange={(event) => {
                setEmail(event.target.value);
                setFieldErrors({});
              }}
            />
            {fieldErrors.email && (
              <p
                id="new-user-email-error"
                className="text-danger mt-1 mb-0"
                role="alert"
              >
                {fieldErrors.email.join(' ')}
              </p>
            )}
          </div>
          {found && (
            <div className="mb-3">
              <div className="mb-2">
                <UserCard user={found} hoverable={false} />
              </div>
              <button
                type="button"
                className="c-btn c-btn--sm c-btn--secondary text-white"
                onClick={() => {
                  setFound(null);
                  setError('');
                }}
                disabled={saving}
              >
                Search again
              </button>
            </div>
          )}
          {error && (
            <p className="text-danger mb-0" role="alert">
              {error}
            </p>
          )}
        </form>
      </Modal>
    </>
  );
}
