// Optional erase of device-only data during account deletion.
//
// Prayers and bookmarks are kept only on this device (redux-persist) and are
// not tied to any account, so they are erased only when the person explicitly
// asks for it in the Delete Account dialog. Search history is stored per
// account (see useSearchHistory), so only the deleted account's history is
// removed.
import {
  UPDATE_PRAYER,
  UPDATE_BOOKMARK,
  UPDATE_SELECTED_BOOKMARK,
  ALREADY_BOOKMARKED_SUCCESS,
} from '../Redux/actions/actionTypes';

export const SEARCH_HISTORY_KEY_PREFIX = 'devotional-search-history:';

export const deviceDataEraseActions = () => [
  {type: UPDATE_PRAYER, data: []},
  {type: UPDATE_BOOKMARK, data: []},
  {type: UPDATE_SELECTED_BOOKMARK, data: ''},
  {type: ALREADY_BOOKMARKED_SUCCESS, value: false},
];

// Returns true when everything was erased and written to storage.
export async function eraseDeviceData({dispatch, storage, persistor, uid}) {
  let ok = true;
  deviceDataEraseActions().forEach(action => dispatch(action));
  if (uid) {
    try {
      await storage.removeItem(`${SEARCH_HISTORY_KEY_PREFIX}${uid}`);
    } catch (e) {
      ok = false;
    }
  }
  try {
    // Write the emptied lists to disk now, so they are gone even if the app
    // is closed right away.
    await persistor?.flush();
  } catch (e) {
    ok = false;
  }
  return ok;
}
