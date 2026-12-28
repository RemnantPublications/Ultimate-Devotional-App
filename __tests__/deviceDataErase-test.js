import React from 'react';
import renderer, {act} from 'react-test-renderer';

import {
  eraseDeviceData,
  deviceDataEraseActions,
  deleteAccountAndDeviceData,
  completePendingErase,
  SEARCH_HISTORY_KEY_PREFIX,
  PENDING_ERASE_KEY,
  PREPARE_FAILED,
} from '../src/utils/deviceDataErase';
import getPrayer from '../src/Redux/reducers/list';
import {getBookmark, getSelectedBookmark} from '../src/Redux/reducers/bookmark';

jest.mock('../src/theme/ThemeProvider', () => ({
  useTheme: () => ({colors: {background: '#fff', text: '#000'}}),
}));

const {
  DeleteAccountConfirmBox,
  DEVICE_DATA_ERASE_NOTICE,
  CONFIRM_DELETE_BUTTON,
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

  it('states that deletion permanently erases prayers and bookmarks on this device', () => {
    expect(DEVICE_DATA_ERASE_NOTICE).toMatch(/permanently erases/);
    expect(DEVICE_DATA_ERASE_NOTICE).toMatch(/prayers, bookmarks/);
    expect(DEVICE_DATA_ERASE_NOTICE).toMatch(/on this device/);
    expect(DEVICE_DATA_ERASE_NOTICE).toMatch(/cannot be undone/);
  });

  const render = props => {
    let tree;
    act(() => {
      tree = renderer.create(
        <DeleteAccountConfirmBox
          visible
          title="Delete Account"
          pressHandler={() => {}}
          onPressAction={() => {}}
          {...props}
        />,
      );
    });
    return tree;
  };

  it('has no opt-out: no checkbox, the erase notice is always shown', () => {
    const tree = render({});
    expect(
      tree.root.findAll(n => n.props.accessibilityRole === 'checkbox'),
    ).toHaveLength(0);
    expect(
      tree.root.findAll(n => n.props.testID === 'erase-device-data'),
    ).toHaveLength(0);
    expect(textOf(tree)).toContain(DEVICE_DATA_ERASE_NOTICE);
  });

  it('deletes only after the explicit confirm button is pressed', () => {
    const onPressAction = jest.fn();
    const pressHandler = jest.fn();
    const tree = render({onPressAction, pressHandler});
    expect(onPressAction).not.toHaveBeenCalled();
    const confirm = tree.root.findByProps({testID: 'confirm-delete-account'});
    expect(textOf(tree)).toContain(CONFIRM_DELETE_BUTTON);
    act(() => confirm.props.onPress());
    expect(onPressAction).toHaveBeenCalledTimes(1);
  });

  it('shows no confirm button while the deletion is running', () => {
    const tree = render({busy: true});
    expect(
      tree.root.findAll(n => n.props.testID === 'confirm-delete-account'),
    ).toHaveLength(0);
    expect(textOf(tree)).toContain('Deleting…');
  });
});

const memoryStorage = ({
  failSet = false,
  failGet = false,
  failRemove = false,
} = {}) => {
  const data = {};
  return {
    data,
    setItem: jest.fn(async (k, v) => {
      if (failSet) {
        throw new Error('disk');
      }
      data[k] = v;
    }),
    getItem: jest.fn(async k => {
      if (failGet) {
        throw new Error('disk');
      }
      return k in data ? data[k] : null;
    }),
    removeItem: jest.fn(async k => {
      if (failRemove) {
        throw new Error('disk');
      }
      delete data[k];
    }),
  };
};

describe('deleteAccountAndDeviceData', () => {
  it('erases only after the account is deleted and clears the marker', async () => {
    const storage = memoryStorage();
    const order = [];
    const result = await deleteAccountAndDeviceData({
      uid: 'u1',
      storage,
      runDeletion: async () => {
        expect(storage.data[PENDING_ERASE_KEY]).toBe('u1');
        order.push('delete');
      },
      erase: async () => {
        order.push('erase');
        return true;
      },
    });
    expect(order).toEqual(['delete', 'erase']);
    expect(result).toEqual({erased: true});
    expect(storage.data[PENDING_ERASE_KEY]).toBeUndefined();
  });

  it('keeps device data and removes the marker when the deletion fails', async () => {
    const storage = memoryStorage();
    const erase = jest.fn(async () => true);
    const error = Object.assign(new Error('x'), {code: 'data-failed'});
    await expect(
      deleteAccountAndDeviceData({
        uid: 'u1',
        storage,
        runDeletion: async () => {
          throw error;
        },
        erase,
      }),
    ).rejects.toBe(error);
    expect(erase).not.toHaveBeenCalled();
    expect(storage.data[PENDING_ERASE_KEY]).toBeUndefined();
  });

  it('deletes nothing when the marker cannot be written', async () => {
    const storage = memoryStorage({failSet: true});
    const runDeletion = jest.fn();
    const erase = jest.fn();
    await expect(
      deleteAccountAndDeviceData({uid: 'u1', storage, runDeletion, erase}),
    ).rejects.toMatchObject({code: PREPARE_FAILED});
    expect(runDeletion).not.toHaveBeenCalled();
    expect(erase).not.toHaveBeenCalled();
  });

  it('retries a failed erase once', async () => {
    const storage = memoryStorage();
    const erase = jest
      .fn()
      .mockRejectedValueOnce(new Error('disk'))
      .mockResolvedValueOnce(true);
    const result = await deleteAccountAndDeviceData({
      uid: 'u1',
      storage,
      runDeletion: async () => {},
      erase,
    });
    expect(erase).toHaveBeenCalledTimes(2);
    expect(result).toEqual({erased: true});
    expect(storage.data[PENDING_ERASE_KEY]).toBeUndefined();
  });

  it('reports erased false and keeps the marker when the erase keeps failing', async () => {
    const storage = memoryStorage();
    const erase = jest.fn(async () => false);
    const result = await deleteAccountAndDeviceData({
      uid: 'u1',
      storage,
      runDeletion: async () => {},
      erase,
    });
    expect(erase).toHaveBeenCalledTimes(2);
    expect(result).toEqual({erased: false});
    expect(storage.data[PENDING_ERASE_KEY]).toBe('u1');
  });

  it('does not resolve before the deletion has finished', async () => {
    const storage = memoryStorage();
    let finish;
    let settled = false;
    const p = deleteAccountAndDeviceData({
      uid: 'u1',
      storage,
      runDeletion: () => new Promise(r => (finish = r)),
      erase: async () => true,
    }).then(() => (settled = true));
    await new Promise(r => setTimeout(r, 0));
    expect(settled).toBe(false);
    finish();
    await p;
    expect(settled).toBe(true);
  });
});

describe('completePendingErase', () => {
  const withMarker = (uid = 'old', opts) => {
    const storage = memoryStorage(opts);
    storage.data[PENDING_ERASE_KEY] = uid;
    return storage;
  };

  it('does nothing without a marker', async () => {
    const erase = jest.fn();
    expect(
      await completePendingErase({
        storage: memoryStorage(),
        currentUid: 'u2',
        accountExists: async () => true,
        erase,
      }),
    ).toBe('none');
    expect(erase).not.toHaveBeenCalled();
  });

  it('erases before a different account is shown', async () => {
    const storage = withMarker('old');
    const erase = jest.fn(async () => true);
    const accountExists = jest.fn();
    expect(
      await completePendingErase({
        storage,
        currentUid: 'new',
        accountExists,
        erase,
      }),
    ).toBe('erased');
    expect(erase).toHaveBeenCalledWith('old');
    expect(accountExists).not.toHaveBeenCalled();
    expect(storage.data[PENDING_ERASE_KEY]).toBeUndefined();
  });

  it('erases when nobody is signed in', async () => {
    const storage = withMarker('old');
    const erase = jest.fn(async () => true);
    expect(
      await completePendingErase({
        storage,
        currentUid: null,
        accountExists: jest.fn(),
        erase,
      }),
    ).toBe('erased');
  });

  it('keeps the marker for the next try when the erase fails', async () => {
    const storage = withMarker('old');
    expect(
      await completePendingErase({
        storage,
        currentUid: 'new',
        accountExists: jest.fn(),
        erase: async () => {
          throw new Error('disk');
        },
      }),
    ).toBe('retry');
    expect(storage.data[PENDING_ERASE_KEY]).toBe('old');
  });

  it('keeps data when the same account still exists (deletion never finished)', async () => {
    const storage = withMarker('u1');
    const erase = jest.fn();
    expect(
      await completePendingErase({
        storage,
        currentUid: 'u1',
        accountExists: async () => true,
        erase,
      }),
    ).toBe('kept');
    expect(erase).not.toHaveBeenCalled();
    expect(storage.data[PENDING_ERASE_KEY]).toBeUndefined();
  });

  it('erases when the same uid is restored but the account is gone', async () => {
    const storage = withMarker('u1');
    const erase = jest.fn(async () => true);
    expect(
      await completePendingErase({
        storage,
        currentUid: 'u1',
        accountExists: async () => false,
        erase,
      }),
    ).toBe('erased');
    expect(erase).toHaveBeenCalledWith('u1');
  });

  it('changes nothing when it cannot tell whether the account exists (offline)', async () => {
    for (const accountExists of [
      async () => null,
      async () => {
        throw new Error('network');
      },
    ]) {
      const storage = withMarker('u1');
      const erase = jest.fn();
      expect(
        await completePendingErase({
          storage,
          currentUid: 'u1',
          accountExists,
          erase,
        }),
      ).toBe('retry');
      expect(erase).not.toHaveBeenCalled();
      expect(storage.data[PENDING_ERASE_KEY]).toBe('u1');
    }
  });

  it('retries later when storage cannot be read', async () => {
    const erase = jest.fn();
    expect(
      await completePendingErase({
        storage: memoryStorage({failGet: true}),
        currentUid: 'new',
        accountExists: jest.fn(),
        erase,
      }),
    ).toBe('retry');
    expect(erase).not.toHaveBeenCalled();
  });
});
