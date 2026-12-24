/**
 * Library sections and the Read tab's default book (1.2.1).
 *
 * The Library shows a Current Devotional (this year's book), any
 * Upcoming Devotionals (later years) and the Previous Devotionals
 * (earlier years, newest first).
 */
import {
  getLibrarySections,
  getDefaultDevotionalBook,
  groupByYear,
} from '../src/utils/librarySections';
import {LibraryBooksData} from '../src/constants/LibraryBooksData';

const titles = books => books.map(book => book.title);
const book = (title, date) => ({title, date});
const withoutThinkBigger = LibraryBooksData.filter(
  item => item.title !== 'Think Bigger',
);

describe('Library sections with the real library', () => {
  test('December 2026: God Said is current, Think Bigger is upcoming', () => {
    const {current, upcoming, previous, isFallback} = getLibrarySections(
      LibraryBooksData,
      '2026',
    );
    expect(titles(current)).toEqual(['God Said']);
    expect(isFallback).toBe(false);
    expect(titles(upcoming)).toEqual(['Think Bigger']);
    expect(previous[0].title).toBe('Into All The World');
  });

  test('January 2027: Think Bigger is current, nothing is upcoming', () => {
    const {current, upcoming, previous, isFallback} = getLibrarySections(
      LibraryBooksData,
      '2027',
    );
    expect(titles(current)).toEqual(['Think Bigger']);
    expect(isFallback).toBe(false);
    expect(upcoming).toEqual([]);
    expect(titles(previous).slice(0, 2)).toEqual([
      'God Said',
      'Into All The World',
    ]);
  });

  test('previous devotionals are newest first', () => {
    for (const year of [2026, 2027, 2028]) {
      const years = getLibrarySections(LibraryBooksData, year).previous.map(
        item => Number(item.date),
      );
      expect(years).toEqual([...years].sort((a, b) => b - a));
    }
  });

  test('no book for the year: the newest book is shown as the latest', () => {
    const {current, isFallback} = getLibrarySections(LibraryBooksData, 2028);
    expect(titles(current)).toEqual(['Think Bigger']);
    expect(isFallback).toBe(true);
    expect(current[0].date).toBe('2027');
  });

  test('2027 without the 2027 book: God Said stays, as the latest', () => {
    const {current, upcoming, isFallback} = getLibrarySections(
      withoutThinkBigger,
      2027,
    );
    expect(titles(current)).toEqual(['God Said']);
    expect(isFallback).toBe(true);
    expect(upcoming).toEqual([]);
  });

  test('2026 without a future book: no upcoming section', () => {
    expect(getLibrarySections(withoutThinkBigger, 2026).upcoming).toEqual([]);
  });

  test('every book is in exactly one section, every year 2000-2100', () => {
    for (let year = 2000; year <= 2100; year++) {
      const {current, upcoming, previous} = getLibrarySections(
        LibraryBooksData,
        year,
      );
      const all = [...current, ...upcoming, ...previous];
      expect(all).toHaveLength(LibraryBooksData.length);
      expect(new Set(all).size).toBe(LibraryBooksData.length);
      if (year >= 2018) {
        expect(current.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('Library sections when new books are added', () => {
  test('upcoming books are earliest first, grouped by year', () => {
    const books = [
      book('E', '2029'),
      book('C', '2027'),
      book('D', '2028'),
      book('B', '2026'),
    ];
    const {current, upcoming} = getLibrarySections(books, 2026);
    expect(titles(current)).toEqual(['B']);
    expect(titles(upcoming)).toEqual(['C', 'D', 'E']);
    expect(groupByYear(upcoming).map(group => group.year)).toEqual([
      2027, 2028, 2029,
    ]);
  });

  test('books sharing a year keep their order', () => {
    const tied = [book('X', '2021'), book('Y', '2021'), book('Z', '2019')];
    expect(titles(getLibrarySections(tied, 2030).current)).toEqual(['X', 'Y']);
  });

  test('handles an empty library', () => {
    expect(getLibrarySections([], 2027)).toEqual({
      current: [],
      upcoming: [],
      previous: [],
      isFallback: false,
    });
  });
});

describe('Read tab default book', () => {
  test('2026 opens God Said, 2027 opens Think Bigger', () => {
    expect(getDefaultDevotionalBook(LibraryBooksData, '2026').title).toBe(
      'God Said',
    );
    expect(getDefaultDevotionalBook(LibraryBooksData, '2027').title).toBe(
      'Think Bigger',
    );
  });

  test('never a future book while a current or past one exists', () => {
    expect(getDefaultDevotionalBook(LibraryBooksData, 2025).title).toBe(
      'Into All The World',
    );
    expect(getDefaultDevotionalBook(withoutThinkBigger, 2027).title).toBe(
      'God Said',
    );
    expect(getDefaultDevotionalBook([], 2026)).toBeNull();
  });
});
