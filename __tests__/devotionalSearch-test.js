import {
  createSearchIndex,
  searchDevotionals,
} from '../src/utils/devotionalSearch';

const books = [
  {
    id: 'a',
    title: 'Book A',
    data: [
      {title: 'Duplicate'},
      {
        title: 'Peace in prayer',
        dayNumber: 'January 1',
        mainText: ['Find lasting peace\nthrough prayer.'],
      },
      {
        title: 'Hope',
        dayNumber: 'January 2',
        reflectionText: 'Peace in prayer brings hope.',
      },
    ],
  },
  {
    id: 'b',
    title: 'Book B',
    data: [
      {title: 'Duplicate'},
      {
        title: 'Peace in prayer',
        dayNumber: 'January 1',
        bibleReference: 'John 3:16',
      },
    ],
  },
];
const index = createSearchIndex(books);

test('matches consecutive exact words regardless of case and whitespace', () => {
  expect(searchDevotionals(index, 'PEACE  through prayer')).toHaveLength(1);
  expect(searchDevotionals(index, 'prayer through peace')).toHaveLength(0);
  expect(searchDevotionals(index, 'peace prayer')).toHaveLength(0);
});

test('excludes duplicate sentinel entries and preserves reader indexes', () => {
  expect(index).toHaveLength(3);
  expect(searchDevotionals(index, 'Duplicate')).toEqual([]);
  expect(searchDevotionals(index, 'Hope')[0]).toMatchObject({
    bookId: 'a',
    dayIndex: 2,
  });
});

test('filters books and ranks title matches before body matches', () => {
  expect(
    searchDevotionals(index, 'peace in prayer').map(result => result.id),
  ).toEqual(['a:1', 'b:1', 'a:2']);
  expect(
    searchDevotionals(index, 'peace in prayer', 'b').map(result => result.id),
  ).toEqual(['b:1']);
});

test('supports Bible references and treats punctuation literally', () => {
  expect(searchDevotionals(index, 'John 3:16')).toHaveLength(1);
  expect(searchDevotionals(index, 'John 3.16')).toHaveLength(0);
  expect(searchDevotionals(index, '  ')).toEqual([]);
});

test('keeps the matching phrase in the excerpt', () => {
  expect(searchDevotionals(index, 'peace through prayer')[0].excerpt).toContain(
    'peace through prayer',
  );
});
