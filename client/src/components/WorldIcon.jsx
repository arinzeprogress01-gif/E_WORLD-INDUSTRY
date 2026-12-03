
const icons = {
  home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9" /><path d="M9 21v-8h6v8" /></>,
  discover: <><circle cx="12" cy="12" r="8.5" /><path d="m14.8 9.2-2 5.6-5.6 2 2-5.6 5.6-2Z" /></>,
  learning: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z" /><path d="M4 17a2.5 2.5 0 0 1 2.5-2.5H20" /></>,
  entertainment: <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m10 8 6 4-6 4V8Z" /></>,
  social: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1" /><path d="M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v1" /></>,
  opportunities: <><path d="M7 17 17 7" /><path d="M7 7h10v10" /></>,
  marketplace: <><path d="M3 9h18l-2 12H5L3 9Z" /><path d="M8 9a4 4 0 0 1 8 0" /></>,
  search: <><circle cx="10.8" cy="10.8" r="7" /><path d="m16 16 5 5" /></>,
  palette: <><path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.5-3.3 1.7 1.7 0 0 1 1.3-2.8H18a3 3 0 0 0 3-3C21 7 17 3 12 3Z" /><path d="M7.5 10h.01M10 7h.01M14 7h.01M17 10h.01" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  close: <path d="m18 6-12 12M6 6l12 12" />,
  menu: <><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>,
  back: <><path d="m15 18-6-6 6-6" /><path d="M9 12h11" /></>,
  forward: <><path d="m9 18 6-6-6-6" /><path d="M4 12h11" /></>,
  chevron: <path d="m9 18 6-6-6-6" />,
  collapse: <path d="m14 18-6-6 6-6" />,
  expand: <path d="m10 18 6-6-6-6" />,
  refresh: <><path d="M20 7v5h-5" /><path d="M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.7-2L20 12M4 12l2.7 5a7 7 0 0 0 11.7-2" /></>,
};

export default function WorldIcon({
  name,
  size = 20,
  strokeWidth = 1.8,
  className,
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {icons[name] || icons.discover}
    </svg>
  );
}