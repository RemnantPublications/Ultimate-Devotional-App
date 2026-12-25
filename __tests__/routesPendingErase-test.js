// At launch and on every sign-in, a deleted account's leftover device data is
// erased before the next account is shown.
import React from 'react';
import renderer, {act} from 'react-test-renderer';

const mockStorage = {};
const mockDispatch = jest.fn();
const mockFlush = jest.fn(async () => {});
let mockAuthListener;

jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(async (k, v) => {
    mockStorage[k] = v;
  }),
  getItem: jest.fn(async k => (k in mockStorage ? mockStorage[k] : null)),
  removeItem: jest.fn(async k => {
    delete mockStorage[k];
  }),
}));
jest.mock('@react-native-firebase/auth', () => () => ({
  onAuthStateChanged: cb => {
    mockAuthListener = cb;
    return () => {};
  },
}));
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {configure: jest.fn()},
}));
jest.mock('@react-navigation/native', () => ({
  NavigationContainer: ({children}) => children,
}));
jest.mock('@react-navigation/stack', () => ({
  createStackNavigator: () => ({
    Navigator: ({children}) => children,
    Screen: () => null,
  }),
}));
jest.mock('../src/Navigation/home.navigation', () => ({HomeStack: () => null}));
jest.mock('../src/Screens/Login/login', () => ({LoginScreen: () => null}));
jest.mock('../src/Screens/Splash/SplashScreen', () => ({
  SplashScreen: () => null,
}));
jest.mock('../src/constants/googleClientId', () => ({googleClientId: 'x'}));
jest.mock('react-redux', () => ({useDispatch: () => mockDispatch}));
jest.mock('../src/Redux/store/store', () => ({persistor: {flush: mockFlush}}));
jest.mock('../src/Navigation/authProvider', () => ({
  AuthContext: require('react').createContext({}),
}));

const {AuthContext} = require('../src/Navigation/authProvider');
const {Routes} = require('../src/Navigation/routes');
const {PENDING_ERASE_KEY} = require('../src/utils/deviceDataErase');

const erased = () =>
  mockDispatch.mock.calls.some(
    ([a]) => a.type === 'UPDATE_PRAYER' && a.data.length === 0,
  );

let tree;
let setUser;
beforeEach(() => {
  Object.keys(mockStorage).forEach(k => delete mockStorage[k]);
  jest.clearAllMocks();
  setUser = jest.fn(() => {
    // Whatever account is shown must not see the deleted account's data.
    if (mockStorage[PENDING_ERASE_KEY]) {
      throw new Error('account shown before the pending erase finished');
    }
  });
  act(() => {
    tree = renderer.create(
      <AuthContext.Provider value={{setUser}}>
        <Routes />
      </AuthContext.Provider>,
    );
  });
});
afterEach(() => act(() => tree.unmount()));

const emit = async user => {
  await act(async () => {
    await mockAuthListener(user);
  });
};

test('erases before another account is shown at launch', async () => {
  mockStorage[PENDING_ERASE_KEY] = 'deleted-uid';
  await emit({uid: 'other-uid', reload: jest.fn()});
  expect(erased()).toBe(true);
  expect(mockStorage[PENDING_ERASE_KEY]).toBeUndefined();
  expect(setUser).toHaveBeenCalledWith(
    expect.objectContaining({uid: 'other-uid'}),
  );
});

test('erases before the sign-in screen is shown', async () => {
  mockStorage[PENDING_ERASE_KEY] = 'deleted-uid';
  await emit(null);
  expect(erased()).toBe(true);
  expect(setUser).toHaveBeenCalledWith(null);
});

test('erases when someone signs in later without relaunching', async () => {
  await emit(null);
  expect(erased()).toBe(false);
  mockStorage[PENDING_ERASE_KEY] = 'deleted-uid';
  await emit({uid: 'other-uid', reload: jest.fn()});
  expect(erased()).toBe(true);
});

test('keeps data when the same account is still signed in and exists', async () => {
  mockStorage[PENDING_ERASE_KEY] = 'same-uid';
  const reload = jest.fn(async () => {});
  await emit({uid: 'same-uid', reload});
  expect(reload).toHaveBeenCalled();
  expect(erased()).toBe(false);
  expect(mockStorage[PENDING_ERASE_KEY]).toBeUndefined();
});

test('erases when the restored account no longer exists', async () => {
  mockStorage[PENDING_ERASE_KEY] = 'same-uid';
  const reload = jest.fn(async () => {
    throw Object.assign(new Error('gone'), {code: 'auth/user-not-found'});
  });
  await emit({uid: 'same-uid', reload});
  expect(erased()).toBe(true);
});

test('changes nothing for the same account when offline', async () => {
  mockStorage[PENDING_ERASE_KEY] = 'same-uid';
  setUser.mockImplementation(() => {});
  const reload = jest.fn(async () => {
    throw Object.assign(new Error('net'), {
      code: 'auth/network-request-failed',
    });
  });
  await emit({uid: 'same-uid', reload});
  expect(erased()).toBe(false);
  expect(mockStorage[PENDING_ERASE_KEY]).toBe('same-uid');
});
