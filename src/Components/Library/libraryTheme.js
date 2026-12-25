// Colors and sizes for the Library screen, taken from the Library design
// reference. Light and dark variants; the hero stays dark green in both.

export const libraryColors = isDark => ({
  hero: isDark ? '#173F38' : '#1D4D44',
  heroText: '#FFFFFF',
  heroMuted: 'rgba(255, 255, 255, 0.72)',
  heroButton: '#FFFFFF',
  heroButtonText: '#1D4D44',
  page: isDark ? '#121716' : '#FFFFFF',
  heading: isDark ? '#E8EEEC' : '#12211F',
  text: isDark ? '#E8EEEC' : '#12211F',
  muted: isDark ? '#9FB0AC' : '#5A6865',
  accent: isDark ? '#7FC1B3' : '#1D4D44',
  card: isDark ? '#1B2B28' : '#EAF2EF',
  cardBorder: isDark ? '#27403B' : '#D3E4DF',
  badge: isDark ? '#7FC1B3' : '#1D4D44',
  badgeText: isDark ? '#0E2420' : '#FFFFFF',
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
