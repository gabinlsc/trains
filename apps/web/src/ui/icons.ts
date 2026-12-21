/** Chemins SVG en trait (viewBox 24×24, trait 2, extrémités rondes). */
export const icons = {
  voie: 'M4 20L20 4M7 17l3 3M11 13l3 3M14 10l3 3M10 14l-3-3',
  gare: 'M4 20V9l8-5 8 5v11M4 20h16M9 20v-6h6v6',
  bifurcation: 'M12 21v-8M12 13C12 9 7 8 5 3M12 13c0-4 5-5 7-10',
  ligne: 'M5 19a2 2 0 100-4 2 2 0 000 4zM19 9a2 2 0 100-4 2 2 0 000 4zM6.5 15.5l11-6',
  selection: 'M5 3l14 8-6 2-2 6z',
  demolir: 'M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  construire: 'M14 7l3-3 3 3-3 3zM17 10L7 20l-3-3 10-10',
  lignes: 'M4 6h16M4 12h16M4 18h16M7 4v4M13 10v4M9 16v4',
  gares: 'M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11zM12 12a2 2 0 100-4 2 2 0 000 4z',
  finances:
    'M12 3v18M16 7.5C15 6.5 13.7 6 12 6c-2.2 0-4 1-4 2.8 0 4 8 2.2 8 6.4 0 1.8-1.8 2.8-4 2.8-1.7 0-3.2-.6-4.2-1.600',
  statistiques: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
  partie:
    'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12a7 7 0 00-.1-1.200l2-1.500-2-3.500-2.300 1a7 7 0 00-2-1.200L14.300 3h-4l-.3 2.600a7 7 0 00-2 1.200l-2.300-1-2 3.500 2 1.500A7 7 0 005 12c0 .4 0 .8.1 1.200l-2 1.500 2 3.500 2.300-1a7 7 0 002 1.200l.3 2.600h4l.3-2.600a7 7 0 002-1.200l2.300 1 2-3.500-2-1.500c.1-.4.1-.8.1-1.200z',
} as const;

export type IconName = keyof typeof icons;
