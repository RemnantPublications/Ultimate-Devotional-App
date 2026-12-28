import moment from 'moment';

// Devotional entries are indexed by day of a leap year (2024): 1 = Jan 1,
// 60 = Feb 29, 366 = Dec 31. All calculations use the device's local
// calendar date, so a reader sees the devotional for the date on their own
// calendar rather than the UTC date.

export const MIN_DAY_INDEX = 1;
export const MAX_DAY_INDEX = 366;

const isDayIndex = value =>
  Number.isInteger(value) && value >= MIN_DAY_INDEX && value <= MAX_DAY_INDEX;

// Accepts a day index, a 'YYYY-MM-DD' string, a Date or a moment.
export const getDayNumber = date => {
  if (isDayIndex(date)) {
    return date;
  }
  const parsed =
    typeof date === 'string'
      ? moment(date, 'YYYY-MM-DD', true)
      : moment.isMoment(date)
      ? date.clone().local()
      : moment(date);
  if (!parsed.isValid()) {
    throw new Error('Invalid date: ' + date);
  }
  return moment('2024-' + parsed.format('MM-DD'), 'YYYY-MM-DD').dayOfYear();
};

export const todayDayNumber = (now = new Date()) => getDayNumber(moment(now));

export const getDateFromDay = dayNumber =>
  moment('2024-01-01', 'YYYY-MM-DD').dayOfYear(dayNumber);
