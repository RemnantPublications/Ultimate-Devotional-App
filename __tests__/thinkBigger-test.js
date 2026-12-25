/**
 * Think Bigger, the 2027 devotional (1.2.1).
 *
 * The delivered text file has 366 entries starting at January 1. The app
 * reads books by day index, with index 0 holding a copy of December 31,
 * so the copy is added at load time and the delivered file is unchanged.
 */
import rawThinkBigger from '../src/constants/BookJson/think-bigger.json';
import {BooksData, BookTitles, AudioDir} from '../src/constants/Books';
import Images from '../src/constants/Images';
import {DevotionalThemes} from '../src/constants/DevotionalThemes';
import {LibraryBooksData} from '../src/constants/LibraryBooksData';
import {bookDataHandler} from '../src/utils/bookDataHandler';
import {getBookCoverSource} from '../src/utils/bookCoverSource';
import {withLeadingDayZero} from '../src/utils/devotionalDays';
import {
  createSearchIndex,
  searchDevotionals,
} from '../src/utils/devotionalSearch';
import {getDayNumber} from '../src/utils/dayToDate';

const KEYS = [
  'dayNumber',
  'title',
  'bibleText',
  'bibleReference',
  'mainText',
  'mainTextReference',
  'reflectionText',
  'reflectionReference',
];

describe('the delivered Think Bigger file', () => {
  test('has 366 entries, January 1 to December 31, with February 29', () => {
    expect(rawThinkBigger).toHaveLength(366);
    expect(rawThinkBigger[0].dayNumber.toUpperCase()).toBe('JANUARY 1');
    expect(rawThinkBigger[59].dayNumber.toUpperCase()).toBe('FEBRUARY 29');
    expect(rawThinkBigger[365].dayNumber.toUpperCase()).toBe('DECEMBER 31');
    const labels = rawThinkBigger.map(entry => entry.dayNumber.toUpperCase());
    expect(new Set(labels).size).toBe(366);
  });

  test('every entry has the same fields as the other books', () => {
    for (const entry of rawThinkBigger) {
      expect(Object.keys(entry).sort()).toEqual([...KEYS].sort());
      expect(entry.title.trim()).not.toBe('');
      expect(entry.bibleText.trim()).not.toBe('');
      expect(Array.isArray(entry.mainText)).toBe(true);
      expect(entry.mainText.length).toBeGreaterThan(0);
    }
  });
});

describe('withLeadingDayZero', () => {
  test('adds the December 31 copy at index 0, leaving the input unchanged', () => {
    const data = withLeadingDayZero(rawThinkBigger);
    expect(data).toHaveLength(367);
    expect(rawThinkBigger).toHaveLength(366);
    expect(data[0]).toBe(rawThinkBigger[365]);
    expect(data[1].dayNumber.toUpperCase()).toBe('JANUARY 1');
    expect(data[60].dayNumber.toUpperCase()).toBe('FEBRUARY 29');
    expect(data[366].dayNumber.toUpperCase()).toBe('DECEMBER 31');
  });

  test('leaves books that already have index 0 unchanged', () => {
    expect(withLeadingDayZero(BooksData.GodSaid)).toBe(BooksData.GodSaid);
    expect(withLeadingDayZero(BooksData.ThinkBigger)).toBe(
      BooksData.ThinkBigger,
    );
    expect(withLeadingDayZero([])).toEqual([]);
    expect(withLeadingDayZero(undefined)).toBeUndefined();
  });
});

describe('Think Bigger in the app', () => {
  test('is in the Library as the 2027 devotional with its cover', () => {
    const item = LibraryBooksData.find(book => book.title === 'Think Bigger');
    expect(item).toEqual({
      title: 'Think Bigger',
      image: Images.ThinkBigger,
      date: '2027',
      subtitle: 'Growing beyond your limits',
      theme: DevotionalThemes.Green,
    });
    // Bundled with the app under a stable key: no Firebase URL or token.
    expect(Images.ThinkBigger).toBe('bundled-cover:ThinkBigger');
    expect(getBookCoverSource(Images.ThinkBigger)).toEqual(
      require('../src/images/BookCovers/ThinkBigger.jpg'),
    );
    // Every other cover still loads from its URL, unchanged.
    expect(getBookCoverSource(Images.GodSaid)).toEqual({uri: Images.GodSaid});
  });

  test('opens with its own content, title and cover', () => {
    const data = bookDataHandler(BookTitles.ThinkBigger);
    expect(data.book).toBe('Think Bigger');
    expect(data.data).toBe(BooksData.ThinkBigger);
    expect(data.cover).toBe(Images.ThinkBigger);
  });

  test('today opens the entry for the date', () => {
    const data = BooksData.ThinkBigger;
    expect(data[getDayNumber('2027-01-01')].title).toBe(
      'Seeking Higher Education',
    );
    expect(data[getDayNumber('2027-01-01')].dayNumber.toUpperCase()).toBe(
      'JANUARY 1',
    );
    expect(data[getDayNumber('2027-03-01')].dayNumber.toUpperCase()).toBe(
      'MARCH 1',
    );
    expect(data[getDayNumber('2027-12-31')].dayNumber.toUpperCase()).toBe(
      'DECEMBER 31',
    );
  });

  test('audio is read from the tb folder in Firebase Storage', () => {
    expect(AudioDir.ThinkBigger).toBe('tb');
  });

  test('is searchable, once per day, without the index 0 copy', () => {
    const index = createSearchIndex(
      LibraryBooksData.map(book => ({
        id: book.title,
        title: book.title,
        data: bookDataHandler(book.title).data,
      })),
    );
    const entries = index.filter(entry => entry.bookId === 'Think Bigger');
    expect(entries).toHaveLength(366);
    expect(entries[0].dayIndex).toBe(1);
    expect(entries[0].title).toBe('Seeking Higher Education');

    const results = searchDevotionals(
      index,
      'Seeking Higher Education',
      'Think Bigger',
    );
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].dayIndex).toBe(1);
  });
});

describe('day index matches the content of every annual book', () => {
  test('every date of a leap year opens the entry for that day', () => {
    const MONTHS = [
      'january',
      'february',
      'march',
      'april',
      'may',
      'june',
      'july',
      'august',
      'september',
      'october',
      'november',
      'december',
    ];
    const UNITS = {
      one: 1,
      two: 2,
      three: 3,
      four: 4,
      five: 5,
      six: 6,
      seven: 7,
      eight: 8,
      nine: 9,
      ten: 10,
      eleven: 11,
      twelve: 12,
      thirteen: 13,
      fourteen: 14,
      fifteen: 15,
      sixteen: 16,
      seventeen: 17,
      eighteen: 18,
      nineteen: 19,
      twenty: 20,
      thirty: 30,
    };
    const parse = label => {
      const [month, ...rest] = label.trim().toLowerCase().split(/\s+/);
      const text = rest.join(' ');
      const day = /^\d+$/.test(text)
        ? Number(text)
        : text.split('-').reduce((sum, w) => sum + (UNITS[w] ?? NaN), 0);
      return {month: MONTHS.indexOf(month) + 1, day};
    };
    for (const item of LibraryBooksData) {
      const entries = bookDataHandler(item.title).data;
      expect(entries).toHaveLength(367);
      const date = new Date(2024, 0, 1);
      while (date.getFullYear() === 2024) {
        const key = `2024-${String(date.getMonth() + 1).padStart(
          2,
          '0',
        )}-${String(date.getDate()).padStart(2, '0')}`;
        expect({
          book: item.title,
          key,
          ...parse(entries[getDayNumber(key)].dayNumber),
        }).toEqual({
          book: item.title,
          key,
          month: date.getMonth() + 1,
          day: date.getDate(),
        });
        date.setDate(date.getDate() + 1);
      }
    }
  });
});
