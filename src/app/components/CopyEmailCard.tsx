'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/*
  The Contact section's email card. Clicking it copies the address instead of opening a mailto:
  link, which on many laptops opens nothing or a mail app nobody set up. While "Copied!" shows,
  the label and the copy icon swap for a check mark; screen readers hear the same message.
  Laid out like the other contact cards (page.tsx), which pass their classes in.
*/

type Status = 'idle' | 'copied' | 'failed';

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // No Clipboard API (older browsers, non-HTTPS previews): the old selection-based copy.
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    field.remove();
    return ok;
  }
}

export default function CopyEmailCard({
  email,
  icon,
  className,
  iconClass,
  labelClass,
  handleClass,
}: {
  email: string;
  icon: ReactNode;
  className: string;
  iconClass: string;
  labelClass: string;
  handleClass: string;
}) {
  const [status, setStatus] = useState<Status>('idle');
  const handle = useRef<HTMLParagraphElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    const ok = await copyText(email);
    setStatus(ok ? 'copied' : 'failed');
    if (!ok && handle.current) {
      // Couldn't copy: select the address so the visitor can copy it themselves.
      const range = document.createRange();
      range.selectNodeContents(handle.current);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus('idle'), 2000);
  };

  const label = status === 'copied' ? 'Copied!' : status === 'failed' ? 'Press Ctrl+C to copy' : 'Email';

  return (
    <button type="button" onClick={copy} className={`${className} text-left`} aria-label={`Copy email address ${email}`}>
      <div className="flex items-center justify-between gap-3 mb-3">
        <span className="flex items-center gap-3">
          <span className={iconClass}>{icon}</span>
          <span className={status === 'copied' ? 'text-sm text-accent' : labelClass}>{label}</span>
        </span>
        <span aria-hidden="true" className="text-muted group-hover:text-accent transition-colors">
          {status === 'copied' ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px] text-accent">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]">
              <rect x="9" y="9" width="12" height="12" rx="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          )}
        </span>
      </div>
      <p ref={handle} className={handleClass}>
        {email}
      </p>
      <span role="status" className="sr-only">
        {status === 'copied' ? 'Email address copied' : status === 'failed' ? 'Could not copy; the address is selected' : ''}
      </span>
    </button>
  );
}
