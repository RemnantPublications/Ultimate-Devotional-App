import {Image} from 'react-native';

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

// The cover's own width / height, for showing it uncropped. Falls back to
// the Library's usual 0.66 frame when the size is unknown (for example a
// cover loaded from a URL).
export const DEFAULT_COVER_ASPECT_RATIO = 0.66;

export const getCoverAspectRatio = cover => {
  const source = getBookCoverSource(cover);
  const resolved =
    typeof source === 'number' ? Image.resolveAssetSource(source) : null;

  return resolved?.width > 0 && resolved?.height > 0
    ? resolved.width / resolved.height
    : DEFAULT_COVER_ASPECT_RATIO;
};
