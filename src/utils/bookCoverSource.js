// Covers that exist only in the app bundle are stored under a stable key
// such as 'bundled-cover:ThinkBigger' (also in saved bookmarks and
// highlights), not under a Firebase download URL. Every other cover is a
// URL and is loaded as before.
const BUNDLED_COVER_PREFIX = 'bundled-cover:';

const bundledCovers = {
  'bundled-cover:ThinkBigger': require('../images/BookCovers/ThinkBigger.jpg'),
};

export const isBundledCoverKey = cover =>
  typeof cover === 'string' && cover.startsWith(BUNDLED_COVER_PREFIX);

export const getBookCoverSource = cover => {
  if (isBundledCoverKey(cover)) {
    return bundledCovers[cover] ?? {uri: cover};
  }
  return typeof cover === 'string' ? {uri: cover} : cover;
};
