// Splits the yearly devotionals into the featured row and "Previous Years".
// Featured: books for the current year or later. When no book exists for the
// current year yet (e.g. on January 1 before a new devotional is added), the
// newest year's books stay featured so the row is never empty.
export const getLibrarySections = (books, currentYear) => {
  const year = parseInt(currentYear, 10);
  const yearOf = book => parseInt(book.date, 10);
  const byYear = (a, b) => yearOf(a) - yearOf(b);

  let featured = books.filter(book => yearOf(book) >= year);
  if (featured.length === 0 && books.length > 0) {
    const newestYear = Math.max(...books.map(yearOf));
    featured = books.filter(book => yearOf(book) === newestYear);
  }
  const previous = books.filter(book => !featured.includes(book));

  return {featured: [...featured].sort(byYear), previous};
};
