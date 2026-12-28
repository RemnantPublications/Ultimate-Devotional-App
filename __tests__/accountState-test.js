import {
  accountStateResetActions,
  resetAccountState,
} from '../src/utils/accountState';
import {
  SET_HIGHLIGHT,
  USER_SUBSCRIBED,
  ACTIVE_COUPON,
  COUPON_EXPIRE,
} from '../src/Redux/actions/actionTypes';
import {isSubscribedReducer} from '../src/Redux/reducers/subscription';

describe('account state reset', () => {
  it('clears highlights and every premium flag', () => {
    expect(accountStateResetActions()).toEqual([
      {type: SET_HIGHLIGHT, data: []},
      {type: USER_SUBSCRIBED, value: false},
      {type: ACTIVE_COUPON, value: false},
      {type: COUPON_EXPIRE, value: false},
    ]);
  });

  it("leaves no premium from the previous account's coupon", () => {
    // Previous account: active coupon and subscription, persisted on the device.
    let state = isSubscribedReducer(undefined, {type: '@@INIT'});
    state = isSubscribedReducer(state, {type: ACTIVE_COUPON, value: true});
    state = isSubscribedReducer(state, {type: USER_SUBSCRIBED, value: true});
    const dispatched = [];
    resetAccountState(action => dispatched.push(action));
    dispatched.forEach(a => {
      state = isSubscribedReducer(state, a);
    });
    expect(state.couponActive).toBe(false);
    expect(state.subscribed).toBe(false);
  });
});
