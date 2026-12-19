/** Внутренняя разметка SVG-иконок (viewBox 0 0 24 24, stroke=currentColor). */
export const ICON_PATHS: Record<string, string> = {
  home: '<path d="M3 11.5 12 4l9 7.5V21h-6v-6H9v6H3z"/>',
  pulse: '<path d="M2 12h4l2.5-7 5 14 2.5-7H22"/>',
  lever:
    '<path d="M3 16 20 8M6 20h12M12 14l4 6M14 8l5-2-1 5"/><circle cx="9" cy="13" r="1.5"/>',
  roller:
    '<rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-22 12 12)"/><path d="M4 20h16M7 16l1-2"/>',
  article:
    '<path d="M5 3h14v18H5zM8 7h8M8 11h8M8 15h5"/><path d="M16 15v6"/>',
  builder:
    '<rect x="3" y="4" width="18" height="16"/><path d="M3 9h18M9 9v11M12 13h6M12 16h4"/>',
  dumbbell:
    '<path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12"/><path d="M8 9v6M16 9v6"/>',
  log: '<path d="M5 4h14v16H5zM8 8h8M8 12h5M15 15l2 2 3-4"/>',
  tools:
    '<path d="M14.5 6.5a4 4 0 0 0-5.4 5.4L3 18l3 3 6.1-6.1a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.5-.5-.5-2.5z"/>',
  calculator:
    '<rect x="5" y="3" width="14" height="18"/><path d="M8 7h8"/><path d="M8 11h.01M12 11h.01M16 11h.01M8 14.5h.01M12 14.5h.01M16 14.5h.01M8 18h.01M12 18h.01M16 18h.01"/>',
  meal:
    '<path d="M7 3v7a2 2 0 0 0 4 0V3M9 12v9M16 21V3c2 2 3 4 3 7h-3v4"/>',
  progress: '<path d="M3 17l6-6 4 4 8-9M15 6h6v6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4.5 4.5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  'arrow-right': '<path d="M4 12h15M13 6l6 6-6 6"/>',
  'arrow-left': '<path d="M20 12H5M11 6l-6 6 6 6"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  'step-forward': '<path d="M6 5l9 7-9 7zM18 5v14"/>',
  'step-back': '<path d="M18 5l-9 7 9 7zM6 5v14"/>',
  reset: '<path d="M4 4v6h6M20 20v-6h-6M5.5 15a8 8 0 0 0 13.2 2M18.5 9A8 8 0 0 0 5.3 7"/>',
  youtube:
    '<rect x="2.5" y="5.5" width="19" height="13" rx="3"/><path d="M10 9.2v5.6l5-2.8z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  check: '<path d="m4 12.5 5 5L20 6.5"/>',
  alert: '<path d="M12 3 2.5 20h19zM12 9v5M12 17.5h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/>',
  source:
    '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/><path d="M9 8h6"/>',
  shuffle:
    '<path d="M3 7h3c5 0 7 10 12 10h3M18 14l3 3-3 3M3 17h3c2 0 3.5-1.5 5-3.5M14 8.5c1-1 2.2-1.5 4-1.5h3M18 4l3 3-3 3"/>',
  trash:
    '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  external: '<path d="M13 5h6v6M19 5l-9 9M9 6H5v13h13v-4"/>',
  trophy:
    '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8 21h8M9 17h6"/>',
  shield: '<path d="M12 3 4.5 6v6c0 4.5 3 7.8 7.5 9 4.5-1.2 7.5-4.5 7.5-9V6z"/><path d="m9 12 2 2 4-4.5"/>',
  target:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  swap: '<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',
  save: '<path d="M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  filter: '<path d="M3 5h18l-7 8v5l-4 2v-7z"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 1 2-2h13"/><path d="M8 7h7"/>',
};

export const FILLED_ICONS = new Set(['play', 'step-forward', 'step-back']);
