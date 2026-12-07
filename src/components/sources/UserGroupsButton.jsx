'use client';

import { getUserGroupsForSource } from '@/lib/users/actions';
import { Modal, Spin } from 'antd';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import UserSearchSelect from './UserSearchSelect';

export default function UserGroupsButton({ dataSource }) {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const requestVersion = useRef(0);

  useEffect(() => {
    return () => {
      requestVersion.current += 1;
    };
  }, []);

  const closeModal = () => {
    requestVersion.current += 1;
    setOpen(false);
    setUser(null);
    setGroups([]);
    setLoading(false);
    setError('');
  };

  const selectUser = async (selectedUser) => {
    const version = ++requestVersion.current;
    setUser(selectedUser);
    setGroups([]);
    setLoading(true);
    setError('');
    try {
      const result = await getUserGroupsForSource(
        dataSource,
        selectedUser.email,
      );
      if (version !== requestVersion.current) return;
      if (result.success) {
        setGroups(result.groups);
      } else {
        setError(result.error);
      }
    } catch {
      if (version === requestVersion.current) {
        setError('Unable to load group memberships. Please try again.');
      }
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="c-btn c-btn--secondary text-white d-inline-flex align-items-center gap-1"
        onClick={() => setOpen(true)}
      >
        <Search aria-hidden="true" size={16} />
        Find User Groups
      </button>
      <Modal
        title="Find User Groups"
        open={open}
        onCancel={closeModal}
        closable={false}
        zIndex={1055}
        destroyOnHidden
        footer={
          <button
            type="button"
            className="c-btn c-btn--secondary text-white"
            onClick={closeModal}
          >
            Close
          </button>
        }
      >
        {open && (
          <>
            <label htmlFor="user-groups-search" className="d-block mb-1">
              User
            </label>
            <UserSearchSelect
              id="user-groups-search"
              dataSource={dataSource}
              onSelect={selectUser}
            />
            {user && (
              <div className="mt-3" aria-live="polite">
                <p className="mb-2">
                  {[user.name, user.email, user.organization]
                    .filter(Boolean)
                    .join(' - ')}
                </p>
                {loading ? (
                  <div role="status">
                    <Spin /> Loading groups...
                  </div>
                ) : error ? (
                  <p className="text-danger mb-0" role="alert">
                    {error}
                  </p>
                ) : groups.length ? (
                  <>
                    <p className="mb-1">
                      This user belongs to the following groups:
                    </p>
                    <ul className="mb-0">
                      {groups.map((group) => (
                        <li key={group.uuid}>{group.name}</li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="text-muted mb-0">
                    This user doesn&apos;t belong to any groups.
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </Modal>
    </>
  );
}
