export function Icon({ name, size = 20, stroke = 'currentColor' }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke, strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  const paths = {
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v16H6.5A2.5 2.5 0 0 0 4 21.5z" /><path d="M4 5.5v16M8 7h7M8 11h7" /></>,
    search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
    sliders: <><path d="M4 6h16M4 12h16M4 18h16" /><circle cx="9" cy="6" r="2" fill="white" /><circle cx="15" cy="12" r="2" fill="white" /><circle cx="11" cy="18" r="2" fill="white" /></>,
    funnel: <path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z" />,
    cycle: <><path d="M4 12a8 8 0 0 1 13.7-5.7L20 8" /><path d="M20 4v4h-4" /><path d="M20 12a8 8 0 0 1-13.7 5.7L4 16" /><path d="M4 20v-4h4" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
    moon: <path d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.5 8.5 0 1 0 20.2 15.4Z" />,

    arrow: <><path d="M5 12h13" /><path d="m13 6 6 6-6 6" /></>,
    chevron: <path d="m7 9 5 5 5-5" />,
    chevronUp: <path d="m7 15 5-5 5 5" />,
    left: <><path d="M19 12H5" /><path d="m11 18-6-6 6-6" /></>,
    right: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    bookmark: <path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-3.5L6 21z" />,
    bookmarkFill: <path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-3.5L6 21z" fill="currentColor" />,
    note: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
    file: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v5h4M8 12h8M8 16h6" /></>,
    eye: <><path d="M2.5 12s3.5-5 9.5-5 9.5 5 9.5 5-3.5 5-9.5 5-9.5-5-9.5-5z" /><circle cx="12" cy="12" r="2.2" /></>,
    check: <path d="m5 12 4.2 4.2L19 6.5" />,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    lungs: <><path d="M12 5v14M12 10c-2.5-3.8-4.3-5.3-5.5-5.3C5.2 4.7 4 8 4 12.5 4 16 6 18 9 18c1.8 0 3-1.4 3-3.2M12 10c2.5-3.8 4.3-5.3 5.5-5.3C18.8 4.7 20 8 20 12.5 20 16 18 18 15 18c-1.8 0-3-1.4-3-3.2" /></>,
    stomach: <><path d="M8 4c0 3 1 4.5 3.5 5.5 2.5 1 4.5 2.8 4.5 5.5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8c0-2.5 1.5-4 4-4z" /><path d="M8 4c1 2.5 2.5 3 4 3M16 13c2.5 0 3.5-1 4-3" /></>,
    kidney: <><path d="M9 4C5 3.7 3 7 3 11c0 4 2.2 7 5.3 7 2.2 0 3.7-1.6 3.7-4V8.5C12 5.7 10.8 4 9 4Z" /><path d="M15 4c4-.3 6 3 6 7 0 4-2.2 7-5.3 7-2.2 0-3.7-1.6-3.7-4V8.5C12 5.7 13.2 4 15 4Z" /><path d="M9 14c.5-1 1.3-1.5 3-1.5M15 14c-.5-1-1.3-1.5-3-1.5" /></>,
    heart: <><path d="M20.8 8.8c0 5-8.8 10.2-8.8 10.2S3.2 13.8 3.2 8.8A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 8.8 2.8Z" /><path d="M5 11h3l1.2-2.2 2.1 5 1.4-2.8H19" /></>,
    drop: <><path d="M12 3.5s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11Z" /><path d="M9 16.5a3.5 3.5 0 0 0 3 1.5" /></>,
    spark: <><path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6z" /><path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z" /></>,
    joint: <><circle cx="8" cy="8" r="3" /><circle cx="16" cy="16" r="3" /><path d="m10 10 4 4M5 12l3-1M19 12l-3 1" /></>,
    skull: <><circle cx="12" cy="10" r="7" /><path d="M9 16v3h6v-3M8.5 10h.1M15.4 10h.1M9 13c1.7 1.2 2.3 1.2 3 0 .7 1.2 1.3 1.2 3 0" /></>,
    grid: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></>,
    alert: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5M12 16h.01" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  }
  return <svg {...common}>{paths[name] || paths.grid}</svg>
}
