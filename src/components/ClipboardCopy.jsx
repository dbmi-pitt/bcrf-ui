import { Tooltip } from 'antd';
import { useRef, useState } from 'react';

/**
 * Copies provided text to clipboard when element tag is clicked.
 *
 * @param {{ children: any; text: any; absoluteUrl?: boolean; title?: string; className?: string; size?: number; timeout?: number; tag?: string; }} props
 * @param {node} props.children
 * @param {string} props.text The content to be copied to clipboard
 * @param {boolean} [props.absoluteUrl=false] Prefix a relative URL with the current origin when copying
 * @param {string} [props.title='Copy ID to clipboard']
 * @param {string} [props.className='']
 * @param {number} [props.size=12]
 * @param {number} [props.timeout=1000] Timeout before the tooltip auto closes
 * @param {string} [props.tag='sup'] Custom tag of content that describes the copy action
 * @returns {*}
 */
function ClipboardCopy({
  children,
  text,
  absoluteUrl = false,
  title = 'Copy ID to clipboard',
  className = '',
  size = 12,
  timeout = 1000,
  placement = 'top',
  tag = 'sup',
}) {
  const [open, setOpen] = useState(false);
  const timerRef = useRef(null);

  const handleOpenChange = (newOpen) => {
    setOpen(newOpen);

    if (newOpen) {
      if (timerRef.current) clearTimeout(timerRef.current);

      timerRef.current = setTimeout(() => {
        setOpen(false);
      }, timeout);
    }
  };

  const copyToClipboard = (e) => {
    e.stopPropagation();
    e.preventDefault();
    navigator.clipboard.writeText(
      absoluteUrl ? `${window.location.origin}${text}` : text,
    );
  };

  const CustomTag = tag;

  return (
    <Tooltip
      open={open}
      onOpenChange={handleOpenChange}
      placement={placement}
      trigger="click"
      title={'Copied!'}
      className={`${className} popover-clipboard`}
    >
      <CustomTag
        title={title.replace('{text}', text)}
        role={'button'}
        onClick={copyToClipboard}
      >
        {!children && (
          <>
            &nbsp;<i className="bi bi-clipboard" style={{ fontSize: size }}></i>
          </>
        )}
        {children}
      </CustomTag>
    </Tooltip>
  );
}

export default ClipboardCopy;
