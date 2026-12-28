// Account deletion orchestration, kept free of React Native and Firebase
// imports so the same sequence can be unit tested and reused in V2. The
// platform-specific steps are passed in as `steps` (see
// accountDeletionFirebase.js).
//
// Order matters:
//   1. reauthenticate  - fresh sign-in; nothing is deleted if cancelled
//   2. revoke (Apple)  - revoke Sign in with Apple tokens; abort on failure
//   3. delete data     - this account's Firestore records; abort on failure
//   4. delete account  - the Firebase Authentication user
//   5. local cleanup   - best effort; never turns success into failure
// Success is only reported after step 4 completes.

export const PROVIDERS = {GOOGLE: 'google.com', APPLE: 'apple.com'};

export const DELETION_ERRORS = {
  CANCELLED: 'cancelled',
  UNSUPPORTED_PROVIDER: 'unsupported-provider',
  REAUTH_FAILED: 'reauth-failed',
  USER_MISMATCH: 'user-mismatch',
  REVOKE_FAILED: 'revoke-failed',
  DATA_FAILED: 'data-failed',
  ACCOUNT_FAILED: 'account-failed',
};

export class AccountDeletionError extends Error {
  constructor(
    code,
    {cause, dataDeleted = false, appleDisconnected = false} = {},
  ) {
    super(code);
    this.name = 'AccountDeletionError';
    this.code = code;
    this.cause = cause;
    // True when Firestore data was removed but the account itself was not:
    // retrying finishes the deletion.
    this.dataDeleted = dataDeleted;
    // True when Sign in with Apple was already disconnected before a later
    // step failed. Retrying asks the user to allow Sign in with Apple again,
    // which signs in to the same account, and then continues.
    this.appleDisconnected = appleDisconnected;
  }
}

const TIMEOUT_MS = 20000;
const BATCH_SIZE = 300;
const MAX_BATCHES = 100; // 30,000 highlights; guards against an endless loop

// Firestore writes wait for the server; offline they never settle. A timeout
// turns that into a retryable failure instead of an endless spinner.
export const withTimeout = (promise, label, ms = TIMEOUT_MS) => {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
    }),
  ]).finally(() => clearTimeout(timer));
};

// Deletes only records that belong to this account:
//   usersData/{uid}/highlights/*, usersData/{uid}, users/{email}
// Shared content, coupon codes and other customers' records are untouched.
// `db` is a namespaced Firestore instance (React Native Firebase, or the
// Firebase JS/Admin SDK in tests).
export const deleteUserRecords = async (db, {uid, email}) => {
  if (!uid) {
    throw new Error('Missing uid');
  }
  const highlights = db
    .collection('usersData')
    .doc(uid)
    .collection('highlights');
  for (let i = 0; ; i++) {
    if (i >= MAX_BATCHES) {
      throw new Error('Too many highlights to delete');
    }
    const snap = await withTimeout(
      highlights.limit(BATCH_SIZE).get({source: 'server'}),
      'Reading highlights',
    );
    if (snap.empty) {
      break;
    }
    const batch = db.batch();
    snap.docs.forEach(doc => batch.delete(doc.ref));
    await withTimeout(batch.commit(), 'Deleting highlights');
  }
  await withTimeout(
    db.collection('usersData').doc(uid).delete(),
    'Deleting user data',
  );
  if (email) {
    await withTimeout(
      db.collection('users').doc(email).delete(),
      'Deleting user record',
    );
  }
};

export const getSignInProvider = user => {
  const ids = (user?.providerData || []).map(p => p.providerId);
  if (ids.includes(PROVIDERS.APPLE)) {
    return PROVIDERS.APPLE;
  }
  if (ids.includes(PROVIDERS.GOOGLE)) {
    return PROVIDERS.GOOGLE;
  }
  return null;
};

const isCancellation = e =>
  e?.code === DELETION_ERRORS.CANCELLED || e?.cancelled === true;

export const deleteAccount = async ({user, steps, onStage = () => {}}) => {
  if (!user?.uid) {
    throw new AccountDeletionError(DELETION_ERRORS.REAUTH_FAILED);
  }
  const provider = getSignInProvider(user);
  if (!provider) {
    throw new AccountDeletionError(DELETION_ERRORS.UNSUPPORTED_PROVIDER);
  }

  onStage('reauthenticate');
  let reauth;
  try {
    reauth = await steps.reauthenticate({user, provider});
  } catch (e) {
    throw new AccountDeletionError(
      isCancellation(e)
        ? DELETION_ERRORS.CANCELLED
        : e?.code === 'auth/user-mismatch'
        ? DELETION_ERRORS.USER_MISMATCH
        : DELETION_ERRORS.REAUTH_FAILED,
      {cause: e},
    );
  }
  if (reauth?.uid && reauth.uid !== user.uid) {
    throw new AccountDeletionError(DELETION_ERRORS.USER_MISMATCH);
  }

  const appleDisconnected = provider === PROVIDERS.APPLE;
  if (appleDisconnected) {
    onStage('revoke');
    try {
      await steps.revokeAppleTokens({
        user,
        authorizationCode: reauth?.authorizationCode,
      });
    } catch (e) {
      throw new AccountDeletionError(DELETION_ERRORS.REVOKE_FAILED, {
        cause: e,
      });
    }
  }

  onStage('deleteData');
  try {
    await steps.deleteUserData({user});
  } catch (e) {
    throw new AccountDeletionError(DELETION_ERRORS.DATA_FAILED, {
      cause: e,
      appleDisconnected,
    });
  }

  onStage('deleteAccount');
  try {
    await steps.deleteAuthUser({user});
  } catch (e) {
    throw new AccountDeletionError(DELETION_ERRORS.ACCOUNT_FAILED, {
      cause: e,
      dataDeleted: true,
      appleDisconnected,
    });
  }

  onStage('cleanup');
  try {
    await steps.cleanupLocal({user, provider});
  } catch (e) {
    // The account is already deleted; local cleanup problems must not be
    // reported as a failed deletion.
  }
  return {provider};
};

const APPLE_RETRY_NOTE =
  ' Sign in with Apple was disconnected from this app; when you try again, ' +
  'you will be asked to allow it again.';

// User-facing text for each outcome. Never claims deletion unless it happened.
export const deletionErrorMessage = error => {
  const message = baseDeletionErrorMessage(error);
  return message && error?.appleDisconnected
    ? message + APPLE_RETRY_NOTE
    : message;
};

const baseDeletionErrorMessage = error => {
  switch (error?.code) {
    case DELETION_ERRORS.CANCELLED:
      return null; // user backed out; nothing was deleted
    case DELETION_ERRORS.USER_MISMATCH:
      return 'Please sign in with the same account you want to delete. Nothing was deleted.';
    case DELETION_ERRORS.UNSUPPORTED_PROVIDER:
      return 'This account type cannot be deleted in the app. Nothing was deleted.';
    case DELETION_ERRORS.REAUTH_FAILED:
      return 'We could not confirm your sign-in. Nothing was deleted. Please try again.';
    case DELETION_ERRORS.REVOKE_FAILED:
      return 'We could not disconnect Sign in with Apple. Nothing was deleted. Please try again later.';
    case DELETION_ERRORS.DATA_FAILED:
      return 'We could not delete your account data. Your account was not deleted. Please check your connection and try again.';
    case DELETION_ERRORS.ACCOUNT_FAILED:
      return 'Your account data was deleted, but your sign-in account could not be removed. Please try again to finish deleting your account.';
    default:
      return 'Your account could not be deleted. Please try again.';
  }
};
