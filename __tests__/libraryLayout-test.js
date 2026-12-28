/**
 * The redesigned Library (1.2.1): the green top safe area only while the
 * Library is focused, and the View all grid on phones and tablets.
 */
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

jest.mock('@react-navigation/native', () => {
  const mockReact = require('react');
  // Focus starts when the screen mounts and ends when it unmounts.
  return {useFocusEffect: effect => mockReact.useEffect(effect, [effect])};
});

const {
  DEFAULT_TOP_BAR_COLOR,
  TopBarColorContext,
  useTopBarColor,
} = require('../src/utils/topBarColor');
const {DevotionalThemes} = require('../src/constants/DevotionalThemes');
const {
  gridLayout,
  shelfCoverWidth,
  libraryColors,
  PAGE_PADDING,
  SHELF_GAP,
} = require('../src/Components/Library/libraryTheme');

const Screen = ({color}) => {
  useTopBarColor(color);
  return null;
};

describe('top safe area color', () => {
  test("the featured devotional's color while the Library shows, blue after", () => {
    const setColor = jest.fn();
    const hero = libraryColors(false, DevotionalThemes.Purple).hero;
    let renderer;
    ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <TopBarColorContext.Provider value={setColor}>
          <Screen color={hero} />
        </TopBarColorContext.Provider>,
      );
    });
    expect(setColor).toHaveBeenLastCalledWith('#352168');

    ReactTestRenderer.act(() => {
      renderer.unmount();
    });
    expect(setColor).toHaveBeenLastCalledWith(DEFAULT_TOP_BAR_COLOR);
    expect(DEFAULT_TOP_BAR_COLOR).toBe('#015FC1');
  });

  test('follows the hero color in dark mode', () => {
    const setColor = jest.fn();
    ReactTestRenderer.act(() => {
      ReactTestRenderer.create(
        <TopBarColorContext.Provider value={setColor}>
          <Screen color={libraryColors(true, DevotionalThemes.Green).hero} />
        </TopBarColorContext.Provider>,
      );
    });
    expect(setColor).toHaveBeenLastCalledWith('#173F38');
  });
});

describe('View all grid', () => {
  const fits = (width, {columns, itemWidth}) =>
    columns * itemWidth + (columns - 1) * SHELF_GAP <= width - PAGE_PADDING * 2;

  test('phone: three columns at the shelf cover size', () => {
    const grid = gridLayout(390);
    expect(grid.columns).toBe(3);
    expect(grid.itemWidth).toBe(shelfCoverWidth(390));
    expect(fits(390, grid)).toBe(true);
  });

  test('tablet: more columns at about the shelf size, filling the width', () => {
    for (const width of [768, 800, 1024]) {
      const grid = gridLayout(width);
      expect(grid.columns).toBeGreaterThanOrEqual(4);
      expect(fits(width, grid)).toBe(true);
      expect(Math.abs(grid.itemWidth - shelfCoverWidth(width))).toBeLessThan(
        30,
      );
    }
  });
});
