// Library colors for each daily devotional. A devotional's theme is part
// of its entry in LibraryBooksData; when it is the featured devotional,
// the Library's hero panel, status bar, Read button text, accents and
// selected Library tab use it. Each theme has light and dark values
// chosen for readable contrast (white text on hero; accents on the page).
//
//   hero / heroDark          featured panel and status bar
//   accent / accentDark      View all, Show less, Explore, badge, tab
//   onAccentDark             text on the accent in dark mode
//   card / cardDark,
//   cardBorder / cardBorderDark   the "New for" card

export const DevotionalThemes = {
  Green: {
    hero: '#1D4D44',
    heroDark: '#173F38',
    accent: '#1D4D44',
    accentDark: '#7FC1B3',
    onAccentDark: '#0E2420',
    card: '#EAF2EF',
    cardDark: '#1B2B28',
    cardBorder: '#D3E4DF',
    cardBorderDark: '#27403B',
  },
  Purple: {
    hero: '#352168',
    heroDark: '#2B1B55',
    accent: '#352168',
    accentDark: '#B9A8EC',
    onAccentDark: '#1A1033',
    card: '#EFEBF8',
    cardDark: '#211A33',
    cardBorder: '#DCD4F0',
    cardBorderDark: '#382D57',
  },
  // For a devotional with no theme of its own.
  Slate: {
    hero: '#23364F',
    heroDark: '#1B2A3E',
    accent: '#23364F',
    accentDark: '#9DB8D9',
    onAccentDark: '#0F1823',
    card: '#EBF0F6',
    cardDark: '#1A222D',
    cardBorder: '#D5DEEA',
    cardBorderDark: '#2A3646',
  },
};

export const DEFAULT_DEVOTIONAL_THEME = DevotionalThemes.Slate;
