'use client';

import { X } from 'lucide-react';
import { FieldError } from './GroupDetailsFields';
import UserSearchSelect from './UserSearchSelect';

export default function GroupUsersFields({
  idPrefix,
  dataSource,
  selectedUsers,
  onUsersChange,
  errors,
  disabled,
  className,
}) {
  const inputId = `${idPrefix}-users`;
  const errorId = `${inputId}-error`;

  return (
    <div className={className}>
      <label htmlFor={inputId} className="d-block mb-1">
        Users
      </label>
      <UserSearchSelect
        id={inputId}
        dataSource={dataSource}
        excludedUsers={selectedUsers}
        disabled={disabled}
        invalid={Boolean(errors)}
        describedBy={errors ? errorId : undefined}
        onSelect={(user) =>
          onUsersChange((selected) =>
            selected.some((item) => item.email === user.email)
              ? selected
              : [...selected, user],
          )
        }
      />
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
