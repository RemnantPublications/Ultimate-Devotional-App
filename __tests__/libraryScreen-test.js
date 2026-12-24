/**
 * The Library screen across New Year (1.2.1): Current, Upcoming and
 * Previous Devotionals, the switch at local midnight without restarting
 * the app, and the unchanged access rule (no subscription or coupon:
 * the paywall opens).
 */
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

jest.mock('react-native-responsive-screen', () => ({
  widthPercentageToDP: value => parseFloat(value) * 4,
  heightPercentageToDP: value => parseFloat(value) * 8,
}));
jest.mock('@react-native-firebase/firestore', () => {
  const doc = {get: jest.fn(() => Promise.resolve({_data: undefined}))};
  const firestore = () => ({collection: () => ({doc: () => doc})});
  return firestore;
});
jest.mock('react-native-purchases', () => ({
  getCustomerInfo: jest.fn(() => new Promise(() => {})),
}));
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: jest.fn(),
  useNavigation: () => ({navigate: jest.fn()}),
}));
jest.mock('../src/navigation/authProvider', () => {
  const mockReact = require('react');
  return {AuthContext: mockReact.createContext({user: null})};
});
jest.mock('../src/Screens/Coupon/component/CouponInfoModal', () => ({
  CouponInfoModal: () => null,
}));

let mockAccess = {subscribed: true, couponActive: false};
jest.mock('react-redux', () => ({
  useDispatch: () => jest.fn(),
  useSelector: selector =>
    selector({isSubscribedReducer: {...mockAccess, couponExpired: false}}),
}));

const {LibraryScreen} = require('../src/Screens/Library/library');

const localTime = (y, m, d, h = 0, min = 0) => new Date(y, m - 1, d, h, min);

const findById = (renderer, testID) =>
  renderer.root.findAll(node => node.props.testID === testID)[0];

const textOf = node =>
  node
    .findAll(child => typeof child.props.children === 'string')
    .map(child => child.props.children);

const render = navigation => {
  let renderer;
  ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(
      <LibraryScreen navigation={navigation} />,
    );
  });
  return renderer;
};

describe('Library screen', () => {
  beforeEach(() => {
    mockAccess = {subscribed: true, couponActive: false};
    jest.useFakeTimers('modern');
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('December 24 2026: God Said current, Think Bigger coming in 2027', () => {
    jest.setSystemTime(localTime(2026, 12, 24, 9));
    const renderer = render({navigate: jest.fn()});
    const current = textOf(findById(renderer, 'library-current'));
    expect(current).toContain('Current Devotional');
    expect(current).toContain('God Said');
    expect(current).toContain("Read Today's Devotional");
    expect(textOf(findById(renderer, 'library-upcoming-2027'))).toContain(
      'Coming in 2027',
    );
    expect(findById(renderer, 'library-previous')).toBeTruthy();
  });

  test('Read Today opens the default book on today, nothing pinned', () => {
    jest.setSystemTime(localTime(2026, 12, 24, 9));
    const navigate = jest.fn();
    const renderer = render({navigate});
    ReactTestRenderer.act(() => {
      findById(renderer, 'read-today').props.onPress();
    });
    expect(navigate).toHaveBeenCalledWith(
      'Read',
      expect.objectContaining({bookData: undefined, dayIndex: undefined}),
    );
  });

  test('without a subscription or coupon, Read Today opens the paywall', () => {
    mockAccess = {subscribed: false, couponActive: false};
    jest.setSystemTime(localTime(2026, 12, 24, 9));
    const navigate = jest.fn();
    const renderer = render({navigate});
    ReactTestRenderer.act(() => {
      findById(renderer, 'read-today').props.onPress();
    });
    expect(navigate).toHaveBeenCalledWith('PayWallScreen');
    expect(navigate).not.toHaveBeenCalledWith('Read', expect.anything());
  });

  test('a coupon still gives access, as before', () => {
    mockAccess = {subscribed: false, couponActive: true};
    jest.setSystemTime(localTime(2026, 12, 24, 9));
    const navigate = jest.fn();
    const renderer = render({navigate});
    ReactTestRenderer.act(() => {
      findById(renderer, 'read-today').props.onPress();
    });
    expect(navigate.mock.calls[0][0]).toBe('Read');
  });

  test('without access, an upcoming book opens the paywall too', () => {
    mockAccess = {subscribed: false, couponActive: false};
    jest.setSystemTime(localTime(2026, 12, 24, 9));
    const navigate = jest.fn();
    const renderer = render({navigate});
    const cover = findById(renderer, 'library-upcoming-2027').findAll(
      node =>
        node.props.accessibilityLabel === 'Think Bigger 2027' &&
        typeof node.props.onPress === 'function',
    )[0];
    ReactTestRenderer.act(() => {
      cover.props.onPress();
    });
    expect(navigate).toHaveBeenCalledWith('PayWallScreen');
  });

  test('an upcoming book opens early, on January 1 (with access)', () => {
    jest.setSystemTime(localTime(2026, 12, 24, 9));
    const navigate = jest.fn();
    const renderer = render({navigate});
    const cover = findById(renderer, 'library-upcoming-2027').findAll(
      node =>
        node.props.accessibilityLabel === 'Think Bigger 2027' &&
        typeof node.props.onPress === 'function',
    )[0];
    ReactTestRenderer.act(() => {
      cover.props.onPress();
    });
    const [screen, params] = navigate.mock.calls[0];
    expect(screen).toBe('Read');
    expect(params.bookData.book).toBe('Think Bigger');
    expect(params.dayIndex).toBe(1);
  });

  test('December 31 2026 23:59 rolls over to 2027 at local midnight', () => {
    jest.setSystemTime(localTime(2026, 12, 31, 23, 59));
    const renderer = render({navigate: jest.fn()});
    expect(textOf(findById(renderer, 'library-current'))).toContain('God Said');

    ReactTestRenderer.act(() => {
      jest.advanceTimersByTime(2 * 60 * 1000);
    });

    const current = textOf(findById(renderer, 'library-current'));
    expect(current).toContain('Think Bigger');
    expect(current).not.toContain('God Said');
    expect(findById(renderer, 'library-upcoming-2027')).toBeUndefined();
    const previousLabels = findById(renderer, 'library-previous')
      .findAll(
        node =>
          typeof node.props.accessibilityLabel === 'string' &&
          typeof node.props.onPress === 'function',
      )
      .map(node => node.props.accessibilityLabel);
    expect(previousLabels[0]).toBe('God Said 2026');
  });

  test('2028 before a 2028 book ships: the latest devotional is shown', () => {
    jest.setSystemTime(localTime(2028, 1, 1, 8));
    const renderer = render({navigate: jest.fn()});
    const current = textOf(findById(renderer, 'library-current'));
    expect(current).toContain('Latest Devotional');
    expect(current).toContain('Think Bigger');
  });
});
