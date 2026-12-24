import moment from 'moment';
import {
  getDayNumber,
  getDateFromDay,
  todayDayNumber,
} from '../src/utils/dayToDate';
import {CalendarUtil} from '../src/constants/CalendarUtil';

// Jest cannot switch time zones inside a test file, so these tests use local
// wall-clock times and the suite is run under several TZ values, e.g.
//   for tz in America/Los_Angeles Pacific/Pago_Pago Asia/Manila \
//     Pacific/Kiritimati UTC; do TZ=$tz npx jest __tests__/dayToDate-test.js; done

// Runs `fn` with the device clock at a local wall-clock time.
const atLocal = (y, mo, d, h, mi, fn) => {
  jest.useFakeTimers('modern');
  jest.setSystemTime(new Date(y, mo - 1, d, h, mi));
  try {
    return fn();
  } finally {
    jest.useRealTimers();
  }
};

const DEC_24 = 359; // day index in the 2024 (leap year) layout

describe('todayDayNumber uses the local calendar date', () => {
  test.each([
    ['early morning', 0, 30],
    ['evening', 18, 30],
    ['late night', 23, 30],
  ])('Dec 24 %s stays Dec 24', (_label, h, mi) => {
    atLocal(2026, 12, 24, h, mi, () => {
      expect(todayDayNumber()).toBe(DEC_24);
      expect(getDayNumber(CalendarUtil.date)).toBe(DEC_24);
      expect(CalendarUtil.date).toBe('2026-12-24');
    });
  });

  test('New Year: Dec 31 23:59 and Jan 1 00:01', () => {
    atLocal(2026, 12, 31, 23, 59, () => {
      expect(todayDayNumber()).toBe(366);
      expect(CalendarUtil.currentYear).toBe('2026');
    });
    atLocal(2027, 1, 1, 0, 1, () => {
      expect(todayDayNumber()).toBe(1);
      expect(CalendarUtil.currentYear).toBe('2027');
      expect(CalendarUtil.date).toBe('2027-01-01');
    });
  });

  test('non-leap and leap years map Feb/Mar correctly', () => {
    atLocal(2027, 2, 28, 23, 0, () => expect(todayDayNumber()).toBe(59));
    atLocal(2027, 3, 1, 0, 30, () => expect(todayDayNumber()).toBe(61));
    atLocal(2028, 2, 29, 23, 0, () => expect(todayDayNumber()).toBe(60));
  });

  test('DST change days stay on the right date', () => {
    atLocal(2027, 3, 14, 23, 0, () =>
      expect(getDateFromDay(todayDayNumber()).format('MM-DD')).toBe('03-14'),
    );
    atLocal(2027, 11, 7, 0, 30, () =>
      expect(getDateFromDay(todayDayNumber()).format('MM-DD')).toBe('11-07'),
    );
  });
});

describe('getDayNumber / getDateFromDay', () => {
  test('calendar date strings are read as local dates', () => {
    expect(getDayNumber('2026-12-24')).toBe(DEC_24);
    expect(getDayNumber('2027-01-01')).toBe(1);
    expect(getDateFromDay(DEC_24).format('MMMM DD')).toBe('December 24');
    expect(getDateFromDay(60).format('MM-DD')).toBe('02-29');
  });

  test('every day index round-trips through its date', () => {
    for (let day = 1; day <= 366; day++) {
      expect(getDayNumber(getDateFromDay(day).format('YYYY-MM-DD'))).toBe(day);
      expect(getDayNumber(day)).toBe(day);
    }
  });

  test('Date and moment inputs use their local date', () => {
    expect(getDayNumber(new Date(2026, 11, 24, 23, 30))).toBe(DEC_24);
    expect(getDayNumber(moment(new Date(2026, 11, 24, 0, 30)).utc())).toBe(
      DEC_24,
    );
  });

  test('invalid input throws so the reader is told the date is invalid', () => {
    expect(() => getDayNumber('Invalid date')).toThrow();
    expect(() => getDayNumber('24/12/2026')).toThrow();
  });
});
