'use client';

import { message, Popconfirm } from 'antd';
import log from 'xac-loglevel';

export default function TermsOfUse({
  termsText,
  authorizedToViewData,
  sourceId,
}) {
  const [messageApi, holder] = message.useMessage();

  const sendEmail = async () => {
    return fetch('/api/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sourceId,
      }),
    });
  };

  const confirm = async (e) => {
    log.debug(e);

    try {
      const response = await sendEmail();
      const data = await response.json();

      if (response.ok) {
        messageApi.success('Request sent successfully');
      } else {
        messageApi.error(
          `Failed to send request${data?.error?.message ? `: ${data.error.message}` : ''}`,
        );
      }
    } catch (err) {
      log.error(err);
      messageApi.error('Failed to send request');
    }
  };

  const cancel = (e) => {
    log.debug(e);
  };

  return (
    <div key="terms-of-use" className="card bg--warning px-4 pt-3 mb-2">
      <h1 className="fs-4">Terms of Use</h1>
      <div
        dangerouslySetInnerHTML={{
          __html: termsText,
        }}
      />
      {!authorizedToViewData && (
        <>
          {holder}
          <Popconfirm
            title="Request Access"
            description="Are you sure you want to request access to this data source's data sets?"
            okButtonProps={{
              className: 'c-btn c-btn--secondary rounded-0 text-white',
            }}
            cancelButtonProps={{
              className: 'c-btn c-btn--primary rounded-0 text-white',
            }}
            onConfirm={confirm}
            onCancel={cancel}
            okText="Yes"
            cancelText="No"
          >
            <button
              className="c-btn c-btn--secondary rounded-0 text-white d-block mb-2"
              style={{ alignSelf: 'flex-start', cursor: 'pointer' }}
            >
              Request Access
            </button>
          </Popconfirm>
        </>
      )}
    </div>
  );
}
