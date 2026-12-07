import type { ReactNode } from 'react';

export function KeyIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <circle cx="6.5" cy="13.5" r="2.75" />
      <path strokeLinecap="round" d="m8.5 11.5 7-7M13 4.5l2 2M15 2.5l2 2" />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m4.5 10.5 3.5 3.5 7.5-8"
      />
    </svg>
  );
}

export function WarningIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 3.25 17 16H3L10 3.25Z" />
      <path strokeLinecap="round" d="M10 8v3.25" />
      <circle cx="10" cy="13.5" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export interface WarningNoticeProps {
  id: string;
  live?: boolean;
  children: ReactNode;
}

export function WarningNotice({ id, live = false, children }: WarningNoticeProps) {
  return (
    <p id={id} className="settings-warning" aria-live={live ? 'polite' : undefined}>
      <WarningIcon />
      <span>{children}</span>
    </p>
  );
}
