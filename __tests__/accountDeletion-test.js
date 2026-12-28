import {
  deleteAccount,
  deletionErrorMessage,
  getSignInProvider,
  DELETION_ERRORS,
  PROVIDERS,
} from '../src/utils/accountDeletion';

const googleUser = {
  uid: 'uid-google',
  email: 'reader@example.com',
  providerData: [{providerId: PROVIDERS.GOOGLE}],
};
const appleUser = {
  uid: 'uid-apple',
  email: 'abc123@privaterelay.appleid.com',
  providerData: [{providerId: PROVIDERS.APPLE}],
};

// Records the order of steps; any step can be made to fail.
const makeSteps = (overrides = {}) => {
  const calls = [];
  const step =
    (name, value) =>
    async (...args) => {
      calls.push(name);
      if (overrides[name]) {
        return overrides[name](...args);
      }
      return value;
    };
  return {
    calls,
    steps: {
      reauthenticate: step('reauthenticate', {
        uid: undefined,
        authorizationCode: 'code',
      }),
      revokeAppleTokens: step('revokeAppleTokens'),
      deleteUserData: step('deleteUserData'),
      deleteAuthUser: step('deleteAuthUser'),
      cleanupLocal: step('cleanupLocal'),
    },
  };
};

const fail = code => async () => {
  throw Object.assign(new Error('boom'), {code});
};

const expectCode = async (promise, code) => {
  await expect(promise).rejects.toMatchObject({code});
};

describe('provider detection', () => {
  test('identifies Google and Apple accounts', () => {
    expect(getSignInProvider(googleUser)).toBe(PROVIDERS.GOOGLE);
    expect(getSignInProvider(appleUser)).toBe(PROVIDERS.APPLE);
    expect(getSignInProvider({uid: 'x', providerData: []})).toBeNull();
  });
});

describe('successful deletion', () => {
  test('Google: reauthenticate, delete data, delete account, clean up', async () => {
    const {steps, calls} = makeSteps();
    await deleteAccount({user: googleUser, steps});
    expect(calls).toEqual([
      'reauthenticate',
      'deleteUserData',
      'deleteAuthUser',
      'cleanupLocal',
    ]);
  });

  test('Apple: revokes tokens with the fresh authorization code first', async () => {
    let revokedWith;
    const {steps, calls} = makeSteps({
      revokeAppleTokens: ({authorizationCode}) => {
        revokedWith = authorizationCode;
      },
    });
    await deleteAccount({user: appleUser, steps});
    expect(calls).toEqual([
      'reauthenticate',
      'revokeAppleTokens',
      'deleteUserData',
      'deleteAuthUser',
      'cleanupLocal',
    ]);
    expect(revokedWith).toBe('code');
  });

  test('a local cleanup failure does not turn success into failure', async () => {
    const {steps} = makeSteps({cleanupLocal: fail('x')});
    await expect(deleteAccount({user: googleUser, steps})).resolves.toEqual({
      provider: PROVIDERS.GOOGLE,
    });
  });
});

describe('nothing is deleted when an early step fails', () => {
  test('cancelled reauthentication', async () => {
    const {steps, calls} = makeSteps({
      reauthenticate: fail(DELETION_ERRORS.CANCELLED),
    });
    await expectCode(
      deleteAccount({user: googleUser, steps}),
      DELETION_ERRORS.CANCELLED,
    );
    expect(calls).toEqual(['reauthenticate']);
    expect(deletionErrorMessage({code: DELETION_ERRORS.CANCELLED})).toBeNull();
  });

  test('signing in with a different account', async () => {
    const {steps, calls} = makeSteps({
      reauthenticate: async () => ({uid: 'someone-else'}),
    });
    await expectCode(
      deleteAccount({user: googleUser, steps}),
      DELETION_ERRORS.USER_MISMATCH,
    );
    expect(calls).toEqual(['reauthenticate']);
  });

  test('Firebase user-mismatch error', async () => {
    const {steps} = makeSteps({reauthenticate: fail('auth/user-mismatch')});
    await expectCode(
      deleteAccount({user: googleUser, steps}),
      DELETION_ERRORS.USER_MISMATCH,
    );
  });

  test('other reauthentication errors', async () => {
    const {steps, calls} = makeSteps({
      reauthenticate: fail('auth/network-request-failed'),
    });
    await expectCode(
      deleteAccount({user: googleUser, steps}),
      DELETION_ERRORS.REAUTH_FAILED,
    );
    expect(calls).toEqual(['reauthenticate']);
  });

  test('Apple token revocation failure', async () => {
    const {steps, calls} = makeSteps({revokeAppleTokens: fail('http-400')});
    await expectCode(
      deleteAccount({user: appleUser, steps}),
      DELETION_ERRORS.REVOKE_FAILED,
    );
    expect(calls).toEqual(['reauthenticate', 'revokeAppleTokens']);
  });

  test('Firestore data deletion failure keeps the account', async () => {
    const {steps, calls} = makeSteps({deleteUserData: fail('unavailable')});
    const error = await deleteAccount({user: googleUser, steps}).catch(e => e);
    expect(error.code).toBe(DELETION_ERRORS.DATA_FAILED);
    expect(error.dataDeleted).toBe(false);
    expect(calls).not.toContain('deleteAuthUser');
    expect(calls).not.toContain('cleanupLocal');
  });

  test('unsupported or missing account', async () => {
    const {steps, calls} = makeSteps();
    await expectCode(
      deleteAccount({user: {uid: 'x', providerData: []}, steps}),
      DELETION_ERRORS.UNSUPPORTED_PROVIDER,
    );
    await expectCode(
      deleteAccount({user: null, steps}),
      DELETION_ERRORS.REAUTH_FAILED,
    );
    expect(calls).toEqual([]);
  });
});

describe('partial failure and retry', () => {
  test('account deletion failure after data deletion is reported as partial', async () => {
    const {steps, calls} = makeSteps({
      deleteAuthUser: fail('auth/requires-recent-login'),
    });
    const error = await deleteAccount({user: googleUser, steps}).catch(e => e);
    expect(error.code).toBe(DELETION_ERRORS.ACCOUNT_FAILED);
    expect(error.dataDeleted).toBe(true);
    expect(calls).not.toContain('cleanupLocal');
    expect(deletionErrorMessage(error)).toMatch(/try again to finish/);
  });

  test('retrying after a partial failure completes the deletion', async () => {
    let attempts = 0;
    const {steps} = makeSteps({
      deleteAuthUser: async () => {
        attempts += 1;
        if (attempts === 1) {
          throw new Error('transient');
        }
      },
    });
    await expect(deleteAccount({user: googleUser, steps})).rejects.toBeTruthy();
    await expect(
      deleteAccount({user: googleUser, steps}),
    ).resolves.toBeTruthy();
  });
});

describe('messages never claim a deletion that did not happen', () => {
  test.each(Object.values(DELETION_ERRORS))('%s', code => {
    const message = deletionErrorMessage({code});
    if (message === null) {
      return;
    }
    expect(message).not.toMatch(/successfully deleted|has been deleted/i);
    if (code !== DELETION_ERRORS.ACCOUNT_FAILED) {
      expect(message).toMatch(/not deleted|Nothing was deleted|could not/i);
    }
  });
});

describe('Apple: failure after token revocation can be resumed', () => {
  test('data failure after revocation explains the reconnect and keeps the account', async () => {
    const {steps, calls} = makeSteps({deleteUserData: fail('unavailable')});
    const error = await deleteAccount({user: appleUser, steps}).catch(e => e);
    expect(calls).toEqual([
      'reauthenticate',
      'revokeAppleTokens',
      'deleteUserData',
    ]);
    expect(error.code).toBe(DELETION_ERRORS.DATA_FAILED);
    expect(error.appleDisconnected).toBe(true);
    expect(deletionErrorMessage(error)).toMatch(/not deleted/);
    expect(deletionErrorMessage(error)).toMatch(/allow it again/);
  });

  test('retry after an Apple partial failure re-authenticates, revokes again and finishes', async () => {
    let attempt = 0;
    const {steps, calls} = makeSteps({
      deleteAuthUser: async () => {
        attempt += 1;
        if (attempt === 1) {
          throw new Error('transient');
        }
      },
    });
    const first = await deleteAccount({user: appleUser, steps}).catch(e => e);
    expect(first.code).toBe(DELETION_ERRORS.ACCOUNT_FAILED);
    expect(first.appleDisconnected).toBe(true);
    await expect(deleteAccount({user: appleUser, steps})).resolves.toEqual({
      provider: PROVIDERS.APPLE,
    });
    expect(calls.filter(c => c === 'revokeAppleTokens')).toHaveLength(2);
  });

  test('Google failures do not mention Apple', async () => {
    const {steps} = makeSteps({deleteUserData: fail('unavailable')});
    const error = await deleteAccount({user: googleUser, steps}).catch(e => e);
    expect(deletionErrorMessage(error)).not.toMatch(/Apple/);
  });
});
