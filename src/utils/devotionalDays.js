// Annual devotionals are read by day index (see dayToDate.js): index 1 is
// January 1, index 60 is February 29 and index 366 is December 31. Index 0
// holds a copy of December 31, which the reader and search expect.
//
// Some books are delivered without that leading copy and start directly
// with January 1. Add it here, at load time, so the delivered text file
// stays exactly as provided.

const isJanuaryFirst = entry =>
  String(entry?.dayNumber || '')
    .trim()
    .toUpperCase() === 'JANUARY 1';

export const withLeadingDayZero = entries => {
  if (!Array.isArray(entries) || entries.length === 0) {
    return entries;
  }

  if (isJanuaryFirst(entries[0])) {
    return [entries[entries.length - 1], ...entries];
  }

  return entries;
};
