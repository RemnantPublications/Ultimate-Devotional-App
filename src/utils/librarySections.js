// Splits the annual devotionals into the Library's sections, using the
// device's local calendar year:
//
//   current  - the devotional for this year. When no book exists for this
//              year yet (for example on January 1 before the new book
//              ships), the newest earlier book is shown instead, under its
//              own title and year (isFallback is then true). Nothing is
//              renamed or relabelled.
//   upcoming - books for later years, earliest first. Customers can open
//              them before their year starts.
//   previous - earlier years, newest first.
//
// Every dated book appears in exactly one section. Books sharing a year
// keep the order of the list they came from.

const bookYear = book => parseInt(book.date, 10);

const byYearAscending = (a, b) => bookYear(a) - bookYear(b);
const byYearDescending = (a, b) => bookYear(b) - bookYear(a);

export const getLibrarySections = (books, currentYear) => {
  const year = parseInt(currentYear, 10);
  const datedBooks = books.filter(book => Number.isFinite(bookYear(book)));

  let current = datedBooks.filter(book => bookYear(book) === year);
  let isFallback = false;

  if (current.length === 0) {
    const earlier = datedBooks.filter(book => bookYear(book) < year);

    if (earlier.length > 0) {
      const newestYear = Math.max(...earlier.map(bookYear));
      current = earlier.filter(book => bookYear(book) === newestYear);
      isFallback = true;
    }
  }

  const upcoming = datedBooks
    .filter(book => bookYear(book) > year)
    .sort(byYearAscending);

  const previous = datedBooks
    .filter(book => bookYear(book) < year && !current.includes(book))
    .sort(byYearDescending);

  return {current, upcoming, previous, isFallback};
};

// Books grouped by year, in the order given: [{year: 2027, books: [...]}].
export const groupByYear = books =>
  books.reduce((groups, book) => {
    const year = bookYear(book);
    const group = groups.find(item => item.year === year);

    if (group) {
      group.books.push(book);
    } else {
      groups.push({year, books: [book]});
    }

    return groups;
  }, []);

// The devotional the Read tab opens by default: this year's book,
// otherwise the most recent past book, otherwise the earliest future
// book. Books sharing a year keep the order of the list they came from.
export const getDefaultDevotionalBook = (books, currentYear) => {
  const year = parseInt(currentYear, 10);
  const datedBooks = books.filter(book => Number.isFinite(bookYear(book)));

  const pastOrCurrent = datedBooks.filter(book => bookYear(book) <= year);

  if (pastOrCurrent.length > 0) {
    const newestYear = Math.max(...pastOrCurrent.map(bookYear));
    return pastOrCurrent.find(book => bookYear(book) === newestYear);
  }

  if (datedBooks.length > 0) {
    const earliestYear = Math.min(...datedBooks.map(bookYear));
    return datedBooks.find(book => bookYear(book) === earliestYear);
  }

  return null;
};
