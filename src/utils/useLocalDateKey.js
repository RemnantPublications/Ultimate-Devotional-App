import React from 'react';
import moment from 'moment';
import {AppState} from 'react-native';

// The local calendar day ('YYYY-MM-DD').
const getLocalDateKey = () => moment().format('YYYY-MM-DD');

const msUntilNextLocalMidnight = () => {
  const now = new Date();
  const midnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );

  // A little past midnight, so the new day has certainly begun.
  return midnight.getTime() - now.getTime() + 1000;
};

// The local calendar day. It updates at local midnight and whenever the
// app returns to the foreground on a different day.
export const useLocalDateKey = () => {
  const [dateKey, setDateKey] = React.useState(getLocalDateKey);

  React.useEffect(() => {
    const refresh = () => {
      const next = getLocalDateKey();
      setDateKey(previous => (previous === next ? previous : next));
    };

    let timer;
    const scheduleMidnight = () => {
      timer = setTimeout(() => {
        refresh();
        scheduleMidnight();
      }, msUntilNextLocalMidnight());
    };
    scheduleMidnight();

    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        refresh();
      }
    });

    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  return dateKey;
};
