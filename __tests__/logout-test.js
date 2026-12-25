import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Alert} from 'react-native';
import auth from '@react-native-firebase/auth';
import {GoogleSignin} from '@react-native-google-signin/google-signin';
import {AuthProvider, AuthContext} from '../src/Navigation/authProvider';

jest.mock('@react-native-firebase/auth', () => {
  const session = {currentUser: null, signOut: jest.fn()};
  return () => session;
});
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {signOut: jest.fn()},
  statusCodes: {},
}));
jest.mock('@invertase/react-native-apple-authentication', () => ({
  appleAuth: {},
}));

let context;
let tree;
const Consumer = () => {
  context = React.useContext(AuthContext);
  return null;
};
beforeEach(() => {
  jest.clearAllMocks();
  auth().signOut.mockResolvedValue();
  GoogleSignin.signOut.mockResolvedValue();
  act(() => {
    tree = renderer.create(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    );
  });
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
});

test('Apple logout ends the Firebase session without Google calls', async () => {
  const user = {providerData: [{providerId: 'apple.com'}]};
  auth().currentUser = user;
  act(() => context.setUser(user));
  await act(async () => context.logout());
  expect(auth().signOut).toHaveBeenCalledTimes(1);
  expect(GoogleSignin.signOut).not.toHaveBeenCalled();
  expect(context.user).toBeNull();
});

test('Google cleanup failure does not prevent app logout', async () => {
  auth().currentUser = {providerData: [{providerId: 'google.com'}]};
  GoogleSignin.signOut.mockRejectedValue(new Error('Provider unavailable'));
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  await act(async () => context.logout());
  expect(auth().signOut).toHaveBeenCalledTimes(1);
  expect(GoogleSignin.signOut).toHaveBeenCalledTimes(1);
  expect(context.error).toBe('');
  expect(context.user).toBeNull();
});

test('Firebase failure preserves the user and shows an error', async () => {
  const user = {providerData: [{providerId: 'google.com'}]};
  auth().currentUser = user;
  act(() => context.setUser(user));
  auth().signOut.mockRejectedValue(new Error('Failed'));
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  let result;
  await act(async () => {
    result = await context.logout();
  });
  expect(result).toBe(false);
  expect(context.user).toBe(user);
  expect(Alert.alert).toHaveBeenCalled();
  expect(GoogleSignin.signOut).not.toHaveBeenCalled();
});

test('a successful logout reports true so account state can be reset', async () => {
  auth().currentUser = {providerData: [{providerId: 'apple.com'}]};
  let result;
  await act(async () => {
    result = await context.logout();
  });
  expect(result).toBe(true);
  expect(context.user).toBeNull();
});
