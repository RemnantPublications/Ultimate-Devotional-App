/* global AbortController */
// Firebase / React Native implementation of the account deletion steps used
// by deleteAccount() in accountDeletion.js.
import auth, {firebase} from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import Purchases from 'react-native-purchases';
import DeviceInfo from 'react-native-device-info';
import {
  GoogleSignin,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import {appleAuth} from '@invertase/react-native-apple-authentication';

import {
  PROVIDERS,
  DELETION_ERRORS,
  deleteUserRecords,
  withTimeout,
} from './accountDeletion';

const TIMEOUT_MS = 20000;

const cancelled = () =>
  Object.assign(new Error('cancelled'), {code: DELETION_ERRORS.CANCELLED});

const reauthenticate = async ({provider}) => {
  const current = auth().currentUser;
  if (!current) {
    throw new Error('Not signed in');
  }
  if (provider === PROVIDERS.GOOGLE) {
    let idToken;
    try {
      ({idToken} = await GoogleSignin.signIn());
    } catch (e) {
      if (e.code === statusCodes.SIGN_IN_CANCELLED) {
        throw cancelled();
      }
      throw e;
    }
    const result = await current.reauthenticateWithCredential(
      auth.GoogleAuthProvider.credential(idToken),
    );
    return {uid: result?.user?.uid};
  }

  let response;
  try {
    response = await appleAuth.performRequest({
      requestedOperation: appleAuth.Operation.LOGIN,
      requestedScopes: [],
    });
  } catch (e) {
    if (e.code === appleAuth.Error.CANCELED) {
      throw cancelled();
    }
    throw e;
  }
  if (!response.identityToken) {
    throw new Error('Apple did not return an identity token');
  }
  const result = await current.reauthenticateWithCredential(
    auth.AppleAuthProvider.credential(response.identityToken, response.nonce),
  );
  return {
    uid: result?.user?.uid,
    authorizationCode: response.authorizationCode,
  };
};

// Revokes the user's Sign in with Apple tokens through Firebase Auth, the same
// request the Firebase iOS SDK makes for revokeToken(withAuthorizationCode:).
// Requires the Apple provider in the Firebase console to have its Services ID
// and OAuth code flow configuration (Team ID, Key ID, private key).
const revokeAppleTokens = async ({authorizationCode}) => {
  if (!authorizationCode) {
    throw new Error('Apple did not return an authorization code');
  }
  const idToken = await auth().currentUser.getIdToken(true);
  const {apiKey} = firebase.app().options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(
      'https://identitytoolkit.googleapis.com/v2/accounts:revokeToken?key=' +
        encodeURIComponent(apiKey),
      {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'X-Ios-Bundle-Identifier': DeviceInfo.getBundleId(),
        },
        body: JSON.stringify({
          providerId: PROVIDERS.APPLE,
          tokenType: 'CODE',
          token: authorizationCode,
          idToken,
        }),
      },
    );
    if (!res.ok) {
      // Only the status is kept; the body may echo request details.
      throw new Error(`Apple token revocation failed (HTTP ${res.status})`);
    }
  } finally {
    clearTimeout(timer);
  }
};

const deleteUserData = ({user}) =>
  deleteUserRecords(firestore(), {uid: user.uid, email: user.email});

const deleteAuthUser = () => withTimeout(auth().currentUser.delete(), 'Delete');

const createCleanupLocal =
  ({clearAccountState, setUser}) =>
  async ({provider}) => {
    const attempt = async fn => {
      try {
        await fn();
      } catch (e) {
        // best effort
      }
    };
    clearAccountState?.();
    await attempt(() => Purchases.logOut());
    if (provider === PROVIDERS.GOOGLE) {
      await attempt(() => GoogleSignin.revokeAccess());
      await attempt(() => GoogleSignin.signOut());
    }
    await attempt(() => auth().signOut());
    setUser?.(null);
  };

export const createFirebaseDeletionSteps = ({clearAccountState, setUser}) => ({
  reauthenticate,
  revokeAppleTokens,
  deleteUserData,
  deleteAuthUser,
  cleanupLocal: createCleanupLocal({clearAccountState, setUser}),
});
