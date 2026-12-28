// The Profile screen's delete flow: success is reported only after the
// account is really deleted, failures keep device data, and retrying works.
import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Alert} from 'react-native';

const mockStorage = {};
const mockDispatch = jest.fn();
const mockFlush = jest.fn(async () => {});
const mockSteps = {};

jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(async (k, v) => {
    mockStorage[k] = v;
  }),
  getItem: jest.fn(async k => (k in mockStorage ? mockStorage[k] : null)),
  removeItem: jest.fn(async k => {
    delete mockStorage[k];
  }),
}));
jest.mock('react-native-responsive-screen', () => ({
  heightPercentageToDP: n => n,
  widthPercentageToDP: n => n,
}));
jest.mock('react-native-device-info', () => ({getVersion: () => '1.2.1'}));
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({navigate: jest.fn()}),
  CommonActions: {reset: jest.fn()},
}));
jest.mock('react-redux', () => ({useDispatch: () => mockDispatch}));
jest.mock('../src/Redux/store/store', () => ({persistor: {flush: mockFlush}}));
jest.mock('../src/theme/ThemeProvider', () => ({
  useTheme: () => ({colors: {background: '#fff', text: '#000'}}),
}));
jest.mock('../src/Components/Toggle/Toggle', () => ({Toggle: () => null}));
jest.mock('../src/Components/Toggle/ToggleMessage', () => ({
  ToggleMessage: () => null,
}));
jest.mock('../src/Components/ConfirmBox/confirmBox', () => ({
  ConfirmBox: () => null,
}));
jest.mock('../src/constants/Constants', () => ({StackScreens: {}}));
jest.mock('../src/Navigation/authProvider', () => ({
  AuthContext: require('react').createContext({}),
}));
jest.mock('../src/utils/accountDeletionFirebase', () => ({
  createFirebaseDeletionSteps: () => mockSteps,
}));

const {AuthContext} = require('../src/Navigation/authProvider');
const {ProfileScreen} = require('../src/Screens/Profile/profile');
const {PENDING_ERASE_KEY} = require('../src/utils/deviceDataErase');

const user = {
  uid: 'test-uid',
  email: 'tester@example.com',
  providerData: [{providerId: 'google.com'}],
};

const resetSteps = () => {
  Object.assign(mockSteps, {
    reauthenticate: jest.fn(async () => ({uid: user.uid})),
    revokeAppleTokens: jest.fn(async () => {}),
    deleteUserData: jest.fn(async () => {}),
    deleteAuthUser: jest.fn(async () => {}),
    cleanupLocal: jest.fn(async () => {}),
  });
};

let tree;
const render = () => {
  act(() => {
    tree = renderer.create(
      <AuthContext.Provider
        value={{user, setUser: jest.fn(), logout: jest.fn()}}>
        <ProfileScreen navigation={{dispatch: jest.fn()}} />
      </AuthContext.Provider>,
    );
  });
};
const confirmDelete = async () => {
  const button = tree.root.findByProps({testID: 'confirm-delete-account'});
  await act(async () => {
    await button.props.onPress();
  });
};
const erasedPrayers = () =>
  mockDispatch.mock.calls.some(
    ([a]) => a.type === 'UPDATE_PRAYER' && a.data.length === 0,
  );
const deleteDialog = () =>
  tree.root.findAll(
    n => n.props.title === 'Delete Account' && 'busy' in n.props,
  )[0];

beforeEach(() => {
  Object.keys(mockStorage).forEach(k => delete mockStorage[k]);
  jest.clearAllMocks();
  resetSteps();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  render();
  const openDelete = tree.root
    .findAll(
      n =>
        typeof n.props.onPress === 'function' &&
        n.findAll(c => c.props.children === 'Delete Account').length > 0,
    )
    .pop();
  act(() => openDelete.props.onPress());
  expect(deleteDialog().props.visible).toBe(true);
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
});

test('a failed deletion keeps device data and never reports success', async () => {
  mockSteps.deleteUserData.mockRejectedValue(new Error('offline'));
  await confirmDelete();
  expect(mockSteps.deleteAuthUser).not.toHaveBeenCalled();
  expect(erasedPrayers()).toBe(false);
  expect(mockStorage[PENDING_ERASE_KEY]).toBeUndefined();
  expect(Alert.alert).toHaveBeenCalledTimes(1);
  expect(Alert.alert.mock.calls[0][0]).toBe('Account Not Deleted');
  expect(Alert.alert.mock.calls[0][1]).toMatch(/not deleted/i);
  expect(deleteDialog().props.visible).toBe(true);
  expect(deleteDialog().props.busy).toBe(false);
});

test('retrying after a failure deletes the account and then erases', async () => {
  mockSteps.deleteAuthUser.mockRejectedValueOnce(new Error('network'));
  await confirmDelete();
  expect(Alert.alert.mock.calls[0][0]).toBe('Account Not Deleted');
  expect(erasedPrayers()).toBe(false);

  await confirmDelete();
  expect(mockSteps.deleteAuthUser).toHaveBeenCalledTimes(2);
  expect(erasedPrayers()).toBe(true);
  expect(mockFlush).toHaveBeenCalled();
  expect(mockStorage[PENDING_ERASE_KEY]).toBeUndefined();
  expect(Alert.alert).toHaveBeenCalledTimes(2);
  expect(Alert.alert.mock.calls[1][0]).toBe('Account Deleted');
  expect(Alert.alert.mock.calls[1][1]).toMatch(/permanently deleted/);
  expect(deleteDialog().props.visible).toBe(false);
});

test('shows nothing and stays busy until the deletion finishes', async () => {
  let finish;
  mockSteps.deleteAuthUser.mockImplementation(
    () => new Promise(r => (finish = r)),
  );
  const button = tree.root.findByProps({testID: 'confirm-delete-account'});
  let pending;
  await act(async () => {
    pending = button.props.onPress();
    await new Promise(r => setTimeout(r, 0));
  });
  expect(deleteDialog().props.busy).toBe(true);
  expect(Alert.alert).not.toHaveBeenCalled();
  expect(erasedPrayers()).toBe(false);
  expect(mockStorage[PENDING_ERASE_KEY]).toBe(user.uid);
  await act(async () => {
    finish();
    await pending;
  });
  expect(Alert.alert.mock.calls[0][0]).toBe('Account Deleted');
});

test('if the erase cannot finish, it says so and leaves it for the next launch', async () => {
  mockFlush.mockRejectedValue(new Error('disk'));
  await confirmDelete();
  expect(Alert.alert.mock.calls[0][0]).toBe('Account Deleted');
  expect(Alert.alert.mock.calls[0][1]).toMatch(/next time the app opens/);
  expect(mockStorage[PENDING_ERASE_KEY]).toBe(user.uid);
  mockFlush.mockReset();
  mockFlush.mockResolvedValue();
});
