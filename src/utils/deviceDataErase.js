// Erasing device-only data when an account is deleted.
//
// Prayers and bookmarks are kept only on this device (redux-persist) and are
// not tied to any account. Deleting an account always erases them, together
// with that account's search history, so nobody who signs in on this device
// later can see them. Ordinary sign-out never erases them.
//
// The erase happens only after the account itself is gone, so a failed
// deletion never loses anything. A "pending erase" marker is written before
// the deletion starts; if the app is closed or the erase fails after the
// account was deleted, the marker makes the next launch finish the erase
// before anyone else's data is shown.
import {
  UPDATE_PRAYER,
  UPDATE_BOOKMARK,
  UPDATE_SELECTED_BOOKMARK,
  ALREADY_BOOKMARKED_SUCCESS,
} from '../Redux/actions/actionTypes';

export const SEARCH_HISTORY_KEY_PREFIX = 'devotional-search-history:';
export const PENDING_ERASE_KEY = 'devotional-device-erase-pending';
export const PREPARE_FAILED = 'prepare-failed';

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

const removeMarker = async storage => {
  try {
    await storage.removeItem(PENDING_ERASE_KEY);
    return true;
  } catch (e) {
    return false;
  }
};

// Deletes the account, then erases this device's data.
//   runDeletion: deletes the account; throws if it was not deleted.
//   erase: erases device data; resolves true when everything was erased.
// Resolves {erased} only once the account is deleted. Otherwise throws the
// deletion's error (nothing erased), or an error with code PREPARE_FAILED
// (nothing deleted) when the marker could not be written.
export async function deleteAccountAndDeviceData({
  uid,
  storage,
  runDeletion,
  erase,
  attempts = 2,
}) {
  try {
    await storage.setItem(PENDING_ERASE_KEY, uid || 'unknown');
  } catch (e) {
    throw Object.assign(new Error(PREPARE_FAILED), {
      code: PREPARE_FAILED,
      cause: e,
    });
  }
  try {
    await runDeletion();
  } catch (e) {
    // The account was not deleted: keep the device data and drop the marker.
    await removeMarker(storage);
    throw e;
  }
  let erased = false;
  for (let i = 0; i < attempts && !erased; i++) {
    try {
      erased = (await erase()) === true;
    } catch (e) {
      erased = false;
    }
  }
  if (erased) {
    await removeMarker(storage);
  }
  // When not erased, the marker stays and the next launch finishes the job.
  return {erased};
}

// Run once at startup, after saved state is restored and before any
// account's data is shown.
//   currentUid: the signed-in uid, or null.
//   accountExists: resolves true/false for the signed-in account, or null
//   when it cannot be checked (for example offline).
//   erase(uid): erases device data; resolves true when everything was erased.
// Returns 'none', 'erased', 'kept' (the account still exists, so its deletion
// never finished and nothing is erased) or 'retry' (marker kept).
export async function completePendingErase({
  storage,
  currentUid,
  accountExists,
  erase,
}) {
  let pending;
  try {
    pending = await storage.getItem(PENDING_ERASE_KEY);
  } catch (e) {
    return 'retry';
  }
  if (!pending) {
    return 'none';
  }
  if (currentUid && currentUid === pending) {
    let exists = null;
    try {
      exists = await accountExists();
    } catch (e) {
      exists = null;
    }
    if (exists === true) {
      await removeMarker(storage);
      return 'kept';
    }
    if (exists !== false) {
      return 'retry';
    }
  }
  let erased = false;
  try {
    erased = (await erase(pending)) === true;
  } catch (e) {
    erased = false;
  }
  if (!erased) {
    return 'retry';
  }
  await removeMarker(storage);
  return 'erased';
}
