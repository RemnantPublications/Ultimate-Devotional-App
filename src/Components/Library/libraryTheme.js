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
export const COVER_FRAME_RATIO = 0.66; // width / height of each cover frame

export const shelfCoverWidth = screenWidth =>
  Math.round(
    Math.min(
      150,
      Math.max(90, (screenWidth - PAGE_PADDING * 2 - SHELF_GAP * 2) / 3),
    ),
  );

export const heroCoverWidth = screenWidth =>
  Math.round(Math.min(240, Math.max(130, screenWidth * 0.42)));
