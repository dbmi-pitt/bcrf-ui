import THEME from '@/lib/theme';
import { ConfigProvider, Input } from 'antd';

export function FieldError({ id, messages }) {
  if (!messages?.length) return null;
  return (
    <p id={id} className="text-danger mt-1 mb-0" role="alert">
      {messages.join(' ')}
    </p>
  );
}

export default function GroupDetailsFields({
  idPrefix,
  name,
  description,
  onNameChange,
  onDescriptionChange,
  fieldErrors,
  disabled,
  descriptionClassName = '',
}) {
  return (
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
        <label htmlFor={`${idPrefix}-name`} className="d-block mb-1">
          Name
        </label>
        <Input
          id={`${idPrefix}-name`}
          maxLength={255}
          required
          disabled={disabled}
          value={name}
          status={fieldErrors.name ? 'error' : undefined}
          aria-invalid={Boolean(fieldErrors.name)}
          aria-describedby={
            fieldErrors.name ? `${idPrefix}-name-error` : undefined
          }
          onChange={(event) => onNameChange(event.target.value)}
        />
        <FieldError id={`${idPrefix}-name-error`} messages={fieldErrors.name} />
      </div>
      <div className={descriptionClassName}>
        <label htmlFor={`${idPrefix}-description`} className="d-block mb-1">
          Description
        </label>
        <Input.TextArea
          id={`${idPrefix}-description`}
          maxLength={2048}
          rows={4}
          disabled={disabled}
          value={description}
          status={fieldErrors.description ? 'error' : undefined}
          aria-invalid={Boolean(fieldErrors.description)}
          aria-describedby={
            fieldErrors.description
              ? `${idPrefix}-description-error`
              : undefined
          }
          onChange={(event) => onDescriptionChange(event.target.value)}
        />
        <FieldError
          id={`${idPrefix}-description-error`}
          messages={fieldErrors.description}
        />
      </div>
    </ConfigProvider>
  );
}
