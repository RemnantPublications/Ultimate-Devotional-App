import moment from 'moment';

export const CalendarUtil = {
  // Read on each access so the values follow the device's local date and
  // stay correct when the app is left open past midnight.
  get date() {
    return moment().format('YYYY-MM-DD');
  },
  get currentYear() {
    return moment().format('YYYY');
  },
  get prayerDate() {
    return moment().format('MM-DD-YYYY');
  },
  get timestamp() {
    return moment().valueOf();
  },
  dataYear: moment.utc('2024').format('YYYY-MM-DD'),

  month: 'MMMM DD',
  monthFormat: 'MM',
  format: 'YYYY-MM-DD',
  prayerDateFormat: 'MM-DD-YYYY',
  calendarModalFormat: 'DD MMM YYYY',
  audioDateFormat: 'MM-DD',

  minDate: '2024-01-01',
  maxDate: '2024-12-31',
};
// import moment from 'moment';

// export const CalendarUtil = {
//   date: moment().format('YYYY-MM-DD'),
//   currentYear: moment().format('YYYY'),
//   prayerDate: moment().format('MM/DD/YYYY'),
//   timestamp: moment().valueOf(),
//   dataYear: moment('2024').format('YYYY-MM-DD'),

//   month: 'MMMM DD',
//   monthFormat: 'MM',
//   format: 'YYYY-MM-DD',
//   prayerDateFormat: 'MM/DD/YYYY',
//   calendarModalFormat: 'DD MMM YYYY',
//   audioDateFormat: 'MM-DD',

//   minDate: '2024-01-01',
//   maxDate: '2024-12-31',
// };
