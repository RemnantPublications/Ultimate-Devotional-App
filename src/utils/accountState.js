// State that belongs to the signed-in account and must not carry over to the
// next account that signs in on this device: its highlights and its premium
// (subscription and coupon) flags. Redux persists these to storage, so they
// are reset whenever the account ends (sign-out or deletion). The next account
// loads its own values from the server.
import {
  setHighlight,
  isSubscribed,
  isCouponActive,
  couponExpired,
} from '../Redux/actions/action';

export const accountStateResetActions = () => [
  setHighlight([]),
  isSubscribed(false),
  isCouponActive(false),
  couponExpired(false),
];

export const resetAccountState = dispatch =>
  accountStateResetActions().forEach(action => dispatch(action));
