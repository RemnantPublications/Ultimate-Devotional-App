// Colors and sizes for the Library screen, taken from the Library design
// reference. Light and dark variants.

import {DEFAULT_DEVOTIONAL_THEME} from '../../constants/DevotionalThemes';

// The featured devotional's theme (from its LibraryBooksData entry)
// sets the hero and accent colors; the page and text follow light or
// dark mode.
export const libraryColors = (isDark, theme = DEFAULT_DEVOTIONAL_THEME) => ({
  hero: isDark ? theme.heroDark : theme.hero,
  heroText: '#FFFFFF',
  heroMuted: 'rgba(255, 255, 255, 0.72)',
  heroButton: '#FFFFFF',
  heroButtonText: theme.hero,
  page: isDark ? '#121716' : '#FFFFFF',
  heading: isDark ? '#E8EEEC' : '#12211F',
  text: isDark ? '#E8EEEC' : '#12211F',
  muted: isDark ? '#9FB0AC' : '#5A6865',
  accent: isDark ? theme.accentDark : theme.accent,
  card: isDark ? theme.cardDark : theme.card,
  cardBorder: isDark ? theme.cardBorderDark : theme.cardBorder,
  badge: isDark ? theme.accentDark : theme.accent,
  badgeText: isDark ? theme.onAccentDark : '#FFFFFF',
  coverBackground: isDark ? '#1E2624' : '#F1F3F2',
});

// Shelf covers: three across on phones, more (up to 150 wide) on tablets.
export const SHELF_GAP = 16;
export const PAGE_PADDING = 24;

// Width / height of the cover frames, matched to the artwork so covers
// fill their frames: the devotional covers are about 0.74 and the
// E.G. White covers about 0.647. A cover of another shape still fits
// whole inside its frame.
export const DEVOTIONAL_COVER_RATIO = 0.74;
export const COMMENTARY_COVER_RATIO = 0.647;

export const shelfCoverWidth = screenWidth =>
  Math.round(
    Math.min(
      150,
      Math.max(90, (screenWidth - PAGE_PADDING * 2 - SHELF_GAP * 2) / 3),
    ),
  );

export const heroCoverWidth = screenWidth =>
  Math.round(Math.min(240, Math.max(130, screenWidth * 0.42)));

// The View all grid: as many columns as fit at about the shelf's cover
// size, with the shelf's gap, sized so the rows fill the width evenly.
export const gridLayout = screenWidth => {
  const available = screenWidth - PAGE_PADDING * 2;
  const columns = Math.max(
    3,
    Math.round(
      (available + SHELF_GAP) / (shelfCoverWidth(screenWidth) + SHELF_GAP),
    ),
  );
  const itemWidth = Math.floor(
    (available - SHELF_GAP * (columns - 1)) / columns,
  );
  return {columns, itemWidth};
};
