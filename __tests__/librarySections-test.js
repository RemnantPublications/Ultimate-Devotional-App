import {getLibrarySections} from '../src/utils/librarySections';
import {LibraryBooksData} from '../src/constants/LibraryBooksData';

const years = books => books.map(book => book.date);

describe('Library sections', () => {
  test('in 2026 the 2026 devotional is featured', () => {
    const {featured, previous} = getLibrarySections(LibraryBooksData, '2026');
    expect(years(featured)).toEqual(['2026']);
    expect(previous).toHaveLength(LibraryBooksData.length - 1);
  });

  test('on January 1, 2027 the newest devotional stays featured', () => {
    const {featured, previous} = getLibrarySections(LibraryBooksData, '2027');
    expect(years(featured)).toEqual(['2026']);
    expect(years(previous)).not.toContain('2026');
  });

  test('years far in the future still show the newest devotional', () => {
    expect(years(getLibrarySections(LibraryBooksData, 2100).featured)).toEqual([
      '2026',
    ]);
  });

  test('a current-year book plus future books are featured in year order', () => {
    const {featured} = getLibrarySections(LibraryBooksData, '2025');
    expect(years(featured)).toEqual(['2025', '2026']);
  });

  test('a newly added 2027 book becomes featured in 2027', () => {
    const books = [...LibraryBooksData, {title: 'Next', date: '2027'}];
    const {featured, previous} = getLibrarySections(books, '2027');
    expect(years(featured)).toEqual(['2027']);
    expect(years(previous)).toContain('2026');
  });

  test.each(['2000', '2024', '2026', '2027', '2040'])(
    'every book appears exactly once in %s',
    year => {
      const {featured, previous} = getLibrarySections(LibraryBooksData, year);
      expect(featured.length).toBeGreaterThan(0);
      expect([...featured, ...previous]).toHaveLength(LibraryBooksData.length);
      expect(new Set([...featured, ...previous]).size).toBe(
        LibraryBooksData.length,
      );
    },
  );
});
