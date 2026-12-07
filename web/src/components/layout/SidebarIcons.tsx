import type { ReactNode } from 'react';
import type { NavigationSection } from '../../types/navigation';

export interface SidebarNavItem {
  id: NavigationSection;
  label: string;
  icon: ReactNode;
}

export const PRIMARY_NAV_ITEMS: SidebarNavItem[] = [
  {
    id: 'notes',
    label: 'All Notes',
    icon: (
      <svg
        className="nav-item-icon"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4.5 3.5h8l3 3v10a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1Z"
        />
        <path strokeLinecap="round" d="M7 9h6M7 12.5h4" />
      </svg>
    ),
  },
  {
    id: 'tags',
    label: 'Tags',
    icon: (
      <svg
        className="nav-item-icon"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3.5 10.25V4.5a1 1 0 0 1 1-1h5.75l6.25 6.25-6.75 6.75-6.25-6.25Z"
        />
        <circle cx="7" cy="7" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'graph',
    label: 'Knowledge Graph',
    icon: (
      <svg
        className="nav-item-icon"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <circle cx="5" cy="6" r="2" />
        <circle cx="15" cy="5" r="2" />
        <circle cx="11" cy="14.5" r="2" />
        <path strokeLinecap="round" d="M6.8 6.8 9.6 13M13.2 5.6l-6.2.2M14 6.8l-2 6" />
      </svg>
    ),
  },
  {
    id: 'search',
    label: 'AI Search',
    icon: (
      <svg
        className="nav-item-icon"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <circle cx="9" cy="9" r="5" />
        <path strokeLinecap="round" d="m13 13 3.5 3.5" />
      </svg>
    ),
  },
];

export function SettingsGearIcon() {
  return (
    <svg
      className="nav-item-icon"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="2.5" />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M10 3.5v1.75M10 14.75v1.75M3.5 10h1.75M14.75 10h1.75M5.4 5.4l1.25 1.25M13.35 13.35l1.25 1.25M14.6 5.4l-1.25 1.25M6.65 13.35 5.4 14.6"
      />
    </svg>
  );
}
