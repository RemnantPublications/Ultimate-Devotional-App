import React from 'react';
import renderer, {act} from 'react-test-renderer';

import {
  eraseDeviceData,
  deviceDataEraseActions,
  SEARCH_HISTORY_KEY_PREFIX,
} from '../src/utils/deviceDataErase';
import getPrayer from '../src/Redux/reducers/list';
import {getBookmark, getSelectedBookmark} from '../src/Redux/reducers/bookmark';

jest.mock('../src/theme/ThemeProvider', () => ({
  useTheme: () => ({colors: {background: '#fff', text: '#000'}}),
}));

const {
  DeleteAccountConfirmBox,
  DEVICE_DATA_KEEP_NOTICE,
  DEVICE_DATA_ERASE_LABEL,
} = require('../src/Components/ConfirmDeleteAccount/confirm');

const fakeStorage = (fail = false) => {
  const removed = [];
  return {
    removed,
    removeItem: jest.fn(async key => {
      if (fail) {
        throw new Error('disk');
      }
      removed.push(key);
    }),
  };
};

describe('eraseDeviceData', () => {
  it('empties prayers and bookmarks, removes only this account search history and flushes', async () => {
    const dispatched = [];
    const storage = fakeStorage();
    const persistor = {flush: jest.fn(async () => {})};
    const ok = await eraseDeviceData({
      dispatch: a => dispatched.push(a),
      storage,
      persistor,
      uid: 'uid-1',
    });
    expect(ok).toBe(true);
    expect(dispatched).toEqual(deviceDataEraseActions());
    expect(storage.removed).toEqual([`${SEARCH_HISTORY_KEY_PREFIX}uid-1`]);
    expect(persistor.flush).toHaveBeenCalledTimes(1);
  });

  it('the dispatched actions really empty the persisted lists', () => {
    let prayers = getPrayer({list: [{title: 'private'}]}, {type: '@@INIT'});
    let bookmarks = getBookmark({list: [{text: 'x'}]}, {type: '@@INIT'});
    let selected = getSelectedBookmark({text: {text: 'x'}}, {type: '@@INIT'});
    for (const a of deviceDataEraseActions()) {
      prayers = getPrayer(prayers, a);
      bookmarks = getBookmark(bookmarks, a);
      selected = getSelectedBookmark(selected, a);
    }
    expect(prayers.list).toEqual([]);
    expect(bookmarks.list).toEqual([]);
    expect(selected.text).toBe('');
  });

  it('never touches other accounts or the guest search history', async () => {
    const storage = fakeStorage();
    await eraseDeviceData({
      dispatch: () => {},
      storage,
      persistor: null,
      uid: undefined,
    });
    expect(storage.removeItem).not.toHaveBeenCalled();
  });

  it('reports a partial failure instead of throwing', async () => {
    const persistor = {
      flush: jest.fn(async () => {
        throw new Error('flush');
      }),
    };
    const ok = await eraseDeviceData({
      dispatch: () => {},
      storage: fakeStorage(true),
      persistor,
      uid: 'u',
    });
    expect(ok).toBe(false);
  });
});

describe('Delete Account dialog', () => {
  const textOf = tree =>
    tree.root
      .findAll(n => typeof n.props.children === 'string')
      .map(n => n.props.children)
      .join(' ');

  it('explains that kept device data is visible to whoever signs in next', () => {
    expect(DEVICE_DATA_KEEP_NOTICE).toMatch(/only on this device/);
    expect(DEVICE_DATA_KEEP_NOTICE).toMatch(
      /anyone who signs in on it will be able to see them/,
    );
    expect(DEVICE_DATA_ERASE_LABEL).toMatch(/cannot be undone/);
  });

  it('shows an unchecked erase option by default and reports toggles', () => {
    const onToggle = jest.fn();
    let tree;
    act(() => {
      tree = renderer.create(
        <DeleteAccountConfirmBox
          visible
          title="Delete Account"
          buttonTitle="Delete"
          pressHandler={() => {}}
          onPressAction={() => {}}
          onToggleEraseDeviceData={onToggle}
        />,
      );
    });
    const box = tree.root.findByProps({testID: 'erase-device-data'});
    expect(box.props.accessibilityState.checked).toBe(false);
    expect(textOf(tree)).toContain(DEVICE_DATA_KEEP_NOTICE);
    expect(textOf(tree)).toContain(DEVICE_DATA_ERASE_LABEL);
    act(() => box.props.onPress());
    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it('cannot be toggled while the deletion is running', () => {
    let tree;
    act(() => {
      tree = renderer.create(
        <DeleteAccountConfirmBox
          visible
          busy
          eraseDeviceData
          title="Delete Account"
          buttonTitle="Delete"
          pressHandler={() => {}}
          onPressAction={() => {}}
          onToggleEraseDeviceData={() => {}}
        />,
      );
    });
    const box = tree.root.findByProps({testID: 'erase-device-data'});
    expect(box.props.disabled).toBe(true);
    expect(box.props.accessibilityState.checked).toBe(true);
  });
});
