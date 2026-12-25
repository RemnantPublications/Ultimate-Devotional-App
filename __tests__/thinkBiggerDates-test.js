/**
 * Think Bigger: the reader's dates map to the right devotional text and
 * audio file, and every one of the 366 days can be reached.
 */
import moment from 'moment';

jest.mock('@react-native-firebase/crashlytics', () => () => ({log: jest.fn()}));
const mockRef = jest.fn(path => ({
  getDownloadURL: () => Promise.resolve(`https://audio/${path}`),
}));
jest.mock('@react-native-firebase/storage', () => () => ({ref: mockRef}));
jest.mock('react-native-track-player', () => ({
  __esModule: true,
  default: {
    reset: jest.fn(() => Promise.resolve()),
    add: jest.fn(() => Promise.resolve()),
    getCurrentTrack: jest.fn(() => Promise.resolve(null)),
    getActiveTrack: jest.fn(() => Promise.resolve(null)),
    play: jest.fn(() => Promise.resolve()),
  },
  State: {},
  Capability: {},
  AppKilledPlaybackBehavior: {},
}));

const TrackPlayer = require('react-native-track-player').default;
const {addTracks} = require('../src/utils/trackPlayerHelper');
const {BooksData} = require('../src/constants/Books');
const Images = require('../src/constants/Images').default;
const {getDayNumber, getDateFromDay} = require('../src/utils/dayToDate');

const data = BooksData.ThinkBigger;

// The reader's audio key for a day: what read.js passes to addTracks.
const audioKey = day => moment(getDateFromDay(day)).format('MM-DD');

const audioPathFor = async day => {
  mockRef.mockClear();
  await addTracks(
    'Think Bigger',
    audioKey(day),
    () => {},
    data[day].title,
    Images.ThinkBigger,
  );
  return mockRef.mock.calls[0][0];
};

describe.each([
  ['2027-01-01', 'JANUARY 1', 'tb/tb-01-01.mp3'],
  ['2027-02-28', 'FEBRUARY 28', 'tb/tb-02-28.mp3'],
  ['2028-02-29', 'FEBRUARY 29', 'tb/tb-02-29.mp3'],
  ['2027-03-01', 'MARCH 1', 'tb/tb-03-01.mp3'],
  ['2028-03-01', 'MARCH 1', 'tb/tb-03-01.mp3'],
  ['2027-12-31', 'DECEMBER 31', 'tb/tb-12-31.mp3'],
  ['2028-12-31', 'DECEMBER 31', 'tb/tb-12-31.mp3'],
])('%s', (date, label, audio) => {
  test(`opens ${label} and plays ${audio}`, async () => {
    const day = getDayNumber(date);
    expect(data[day].dayNumber.toUpperCase()).toBe(label);
    expect(await audioPathFor(day)).toBe(audio);
  });
});

test('February 29 is reached by swiping from February 28 in 2027', () => {
  const feb28 = getDayNumber('2027-02-28');
  expect(data[feb28 + 1].dayNumber.toUpperCase()).toBe('FEBRUARY 29');
  expect(data[feb28 + 2].dayNumber.toUpperCase()).toBe('MARCH 1');
});

test('all 366 days open their own entry and audio file', async () => {
  const seen = new Set();
  for (let day = 1; day <= 366; day++) {
    const path = await audioPathFor(day);
    const [month, dayOfMonth] = audioKey(day).split('-').map(Number);
    expect(path).toBe(`tb/tb-${audioKey(day)}.mp3`);
    const label = data[day].dayNumber.toUpperCase().split(/\s+/);
    expect(moment().month(label[0].toLowerCase()).month() + 1).toBe(month);
    expect(Number(label[1])).toBe(dayOfMonth);
    seen.add(path);
  }
  expect(seen.size).toBe(366);
});

test('every calendar date of 2027 and 2028 opens the matching day', () => {
  for (const year of [2027, 2028]) {
    const date = moment({year, month: 0, date: 1});
    const days = new Set();
    while (date.year() === year) {
      const day = getDayNumber(date.format('YYYY-MM-DD'));
      expect(audioKey(day)).toBe(date.format('MM-DD'));
      days.add(day);
      date.add(1, 'day');
    }
    expect(days.size).toBe(year === 2028 ? 366 : 365);
  }
});

test('audio artwork uses the bundled cover', async () => {
  TrackPlayer.add.mockClear();
  await addTracks(
    'Think Bigger',
    '01-01',
    () => {},
    data[1].title,
    Images.ThinkBigger,
  );
  expect(TrackPlayer.add.mock.calls[0][0].artwork).toEqual(
    require('../src/images/BookCovers/ThinkBigger.jpg'),
  );
});
