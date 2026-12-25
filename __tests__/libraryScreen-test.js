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
  useIsFocused: () => true,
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

const {AppState, StatusBar} = require('react-native');
const {LibraryScreen} = require('../src/Screens/Library/library');
const {DEFAULT_DEVOTIONAL_THEME} = require('../src/constants/DevotionalThemes');
const {libraryColors} = require('../src/Components/Library/libraryTheme');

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
    expect(current).toContain('Library');
    expect(current).toContain('God Said');
    expect(current).toContain('2026');
    expect(current).toContain(
      '366 times “God Said” and how it applies to your life',
    );
    expect(current).toContain('Read');
    expect(textOf(findById(renderer, 'library-upcoming-2027'))).toContain(
      'New for 2027',
    );
    expect(findById(renderer, 'library-previous')).toBeTruthy();
    expect(textOf(findById(renderer, 'library-previous'))).toContain(
      'Previous years',
    );
    expect(textOf(findById(renderer, 'library-egwhite'))).toContain(
      'E.G. White commentary',
    );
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

  const pressable = (renderer, label) =>
    renderer.root.findAll(
      node =>
        node.props.accessibilityLabel === label &&
        typeof node.props.onPress === 'function',
    )[0];

  test('Explore now opens Think Bigger on January 1 (with access)', () => {
    jest.setSystemTime(localTime(2026, 12, 24, 9));
    const navigate = jest.fn();
    const renderer = render({navigate});
    ReactTestRenderer.act(() => {
      pressable(renderer, 'Explore now Think Bigger').props.onPress();
    });
    const [screen, params] = navigate.mock.calls[0];
    expect(screen).toBe('Read');
    expect(params.bookData.book).toBe('Think Bigger');
    expect(params.dayIndex).toBe(1);
  });

  test('without access, Explore now and previous books open the paywall', () => {
    mockAccess = {subscribed: false, couponActive: false};
    jest.setSystemTime(localTime(2026, 12, 24, 9));
    const navigate = jest.fn();
    const renderer = render({navigate});
    ReactTestRenderer.act(() => {
      pressable(renderer, 'Explore now Think Bigger').props.onPress();
    });
    ReactTestRenderer.act(() => {
      pressable(renderer, 'Into All The World 2025').props.onPress();
    });
    expect(navigate.mock.calls).toEqual([['PayWallScreen'], ['PayWallScreen']]);
  });

  test('a previous book opens on today (no start day)', () => {
    jest.setSystemTime(localTime(2026, 12, 24, 9));
    const navigate = jest.fn();
    const renderer = render({navigate});
    ReactTestRenderer.act(() => {
      pressable(renderer, 'Into All The World 2025').props.onPress();
    });
    const [screen, params] = navigate.mock.calls[0];
    expect(screen).toBe('Read');
    expect(params.bookData.book).toBe('Into All The World');
    expect(params.dayIndex).toBeUndefined();
  });

  test('E.G. White books open their screen, as before (no paywall)', () => {
    mockAccess = {subscribed: false, couponActive: false};
    jest.setSystemTime(localTime(2026, 12, 24, 9));
    const navigate = jest.fn();
    const renderer = render({navigate});
    const first = findById(renderer, 'library-egwhite').findAll(
      node =>
        typeof node.props.accessibilityLabel === 'string' &&
        node.props.accessibilityRole === 'imagebutton' &&
        typeof node.props.onPress === 'function',
    )[0];
    ReactTestRenderer.act(() => {
      first.props.onPress();
    });
    expect(navigate.mock.calls[0][0]).toBe('EGWhiteScreen');
    expect(navigate.mock.calls[0][1].bookData).toBeTruthy();
  });

  test('View all shows every previous devotional; Show less returns', () => {
    jest.setSystemTime(localTime(2026, 12, 24, 9));
    const renderer = render({navigate: jest.fn()});
    const previous = () => findById(renderer, 'library-previous');
    const toggle = label =>
      previous().findAll(
        node =>
          node.props.accessibilityRole === 'button' &&
          typeof node.props.onPress === 'function' &&
          textOf(node).includes(label),
      )[0];
    ReactTestRenderer.act(() => {
      toggle('View all').props.onPress();
    });
    expect(textOf(previous())).toContain('Show less');
    expect(textOf(previous())).toContain('The Noble Character');
    ReactTestRenderer.act(() => {
      toggle('Show less').props.onPress();
    });
    expect(textOf(previous())).toContain('View all');
  });

  const PURPLE = '#352168';
  const GREEN = '#1D4D44';
  const heroColor = renderer =>
    findById(renderer, 'library-current').props.style.backgroundColor;
  const lastTabTint = setOptions =>
    setOptions.mock.calls[setOptions.mock.calls.length - 1][0]
      .tabBarActiveTintColor;

  test('December 2026: God Said featured with its purple theme', () => {
    jest.setSystemTime(localTime(2026, 12, 24, 9));
    const setOptions = jest.fn();
    const renderer = render({navigate: jest.fn(), setOptions});
    expect(heroColor(renderer)).toBe(PURPLE);
    expect(renderer.root.findByType(StatusBar).props.barStyle).toBe(
      'light-content',
    );
    expect(lastTabTint(setOptions)).toBe(PURPLE);
    const purpleText = renderer.root
      .findAll(node => node.props.style?.color === PURPLE)
      .map(node => node.props.children);
    expect(purpleText).toEqual(expect.arrayContaining(['Read', 'View all']));
  });

  test('January 2027: Think Bigger featured with its green theme', () => {
    jest.setSystemTime(localTime(2027, 1, 1, 9));
    const setOptions = jest.fn();
    const renderer = render({navigate: jest.fn(), setOptions});
    expect(textOf(findById(renderer, 'library-current'))).toContain(
      'Think Bigger',
    );
    expect(heroColor(renderer)).toBe(GREEN);
    expect(lastTabTint(setOptions)).toBe(GREEN);
  });

  test('the theme switches from purple to green at local midnight', () => {
    jest.setSystemTime(localTime(2026, 12, 31, 23, 59));
    const setOptions = jest.fn();
    const renderer = render({navigate: jest.fn(), setOptions});
    expect(heroColor(renderer)).toBe(PURPLE);
    ReactTestRenderer.act(() => {
      jest.advanceTimersByTime(2 * 60 * 1000);
    });
    expect(heroColor(renderer)).toBe(GREEN);
    expect(lastTabTint(setOptions)).toBe(GREEN);
  });

  test('the theme also switches when the app resumes on January 1', () => {
    const handlers = [];
    const spy = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((type, handler) => {
        handlers.push(handler);
        return {remove: () => {}};
      });
    jest.setSystemTime(localTime(2026, 12, 31, 22));
    const renderer = render({navigate: jest.fn(), setOptions: jest.fn()});
    expect(heroColor(renderer)).toBe(PURPLE);
    jest.setSystemTime(localTime(2027, 1, 1, 7));
    ReactTestRenderer.act(() => {
      handlers.forEach(handler => handler('active'));
    });
    expect(heroColor(renderer)).toBe(GREEN);
    spy.mockRestore();
  });

  test('a devotional without a theme uses the default', () => {
    expect(libraryColors(false).hero).toBe(DEFAULT_DEVOTIONAL_THEME.hero);
  });
});
