// Line drawings on a 24 by 24 grid. `glyph` is what surfaces that cannot draw them show.
// A category without an icon (one the person made or renamed) shows its name.
export const ICONS: Record<string, { glyph: string; lines: string }> = {
  Build: { glyph: '⚒', lines: '<path d="M3 21l9-9M9 6l4-3 8 8-3 4-3-3-2 2-4-4 2-2z"/>' },
  Code: { glyph: '</>', lines: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>' },
  Design: { glyph: '◇', lines: '<path d="M12 3a9 9 0 1 0 0 18c2 0 2-1.5 1.5-2.5S14 16 16 16h2c2 0 3-1.5 3-4 0-5-4-9-9-9z"/><circle cx="7.5" cy="11" r="1"/><circle cx="11" cy="7.5" r="1"/><circle cx="16" cy="9" r="1"/>' },
  Review: { glyph: '⌕', lines: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>' },
  Plan: { glyph: '☰', lines: '<path d="M3 6l2 2 3-3M3 17l2 2 3-3M12 6h9M12 12h9M12 18h9"/>' },
  Write: { glyph: '✎', lines: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1zM14 7l3 3"/>' },
  Prompts: { glyph: '❝', lines: '<path d="M4 5h16v11H9l-5 4z"/>' },
  'Focus Journal': { glyph: '◎', lines: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>' },
  Skills: { glyph: '⏻', lines: '<path d="M12 3v9M7 6a8 8 0 1 0 10 0"/>' },
  Edit: { glyph: '⚙', lines: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>' },
}

// One stroke colour and no fill: near-black in the light theme, near-white in the dark one.
// The open category is underlined, as there is no button background to highlight.
export const drawing = (lines: string, isOpen: boolean): string =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 28" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
  '<style>svg{stroke:#1a1a1a}@media (prefers-color-scheme:dark){svg{stroke:#e8e8e8}}</style>' +
  lines +
  (isOpen ? '<path d="M4 27h16"/>' : '') +
  '</svg>'
