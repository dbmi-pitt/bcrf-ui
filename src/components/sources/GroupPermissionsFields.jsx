import { GROUP_PERMISSION_OPTIONS } from '@/lib/permission/constants';
import THEME from '@/lib/theme';
import { Checkbox, ConfigProvider, Tooltip } from 'antd';
import { CircleHelp } from 'lucide-react';
import { FieldError } from './GroupDetailsFields';

export default function GroupPermissionsFields({
  idPrefix,
  permissions,
  onChange,
  permissionDescriptions,
  errors,
  disabled,
  className,
}) {
  const errorId = `${idPrefix}-permissions-error`;
  return (
    <fieldset
      className={className}
      aria-describedby={errors ? errorId : undefined}
    >
      <legend className="fs-6 mb-1">Permissions</legend>
      <ConfigProvider theme={{ token: { colorPrimary: THEME.colors.pink } }}>
        <Checkbox.Group
          className="d-flex flex-column gap-2"
          value={permissions}
          onChange={onChange}
          disabled={disabled}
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
      <FieldError id={errorId} messages={errors} />
    </fieldset>
  );
}
