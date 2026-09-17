// Keep phrase matching literal (including punctuation), ignoring case and
// differences in whitespace caused by line breaks in the bundled content.
export const normalizeSearchText = text =>
  String(text || '')
    .replace(/\s+/g, ' ')
    .trim();

export const createSearchIndex = books =>
  books.flatMap(({id, title, data}) =>
    // Index zero is a duplicate December 31 entry used by the reader.
    data.slice(1).map((entry, index) => {
      const fields = [
        entry.title,
        entry.bibleText,
        entry.bibleReference,
        ...(entry.mainText || []),
        entry.mainTextReference,
        entry.reflectionText,
        entry.reflectionReference,
      ].map(normalizeSearchText);
      return {
        id: `${id}:${index + 1}`,
        bookId: id,
        bookTitle: title,
        dayIndex: index + 1,
        date: entry.dayNumber,
        title: fields[0],
        fields,
        searchableFields: fields.map(field => field.toLowerCase()),
      };
    }),
  );

export const searchDevotionals = (index, query, bookId = '') => {
  const phrase = normalizeSearchText(query).toLowerCase();
  if (!phrase) {
    return [];
  }
  return index
    .filter(entry => !bookId || entry.bookId === bookId)
    .map(entry => {
      const fieldIndex = entry.searchableFields.findIndex(field =>
        field.includes(phrase),
      );
      if (fieldIndex < 0) {
        return null;
      }
      const text = entry.fields[fieldIndex];
      const matchStart = entry.searchableFields[fieldIndex].indexOf(phrase);
      const start = Math.max(0, matchStart - 65);
      const end = Math.min(text.length, matchStart + phrase.length + 100);
      return {
        ...entry,
        rank:
          entry.searchableFields[0] === phrase ? 0 : fieldIndex === 0 ? 1 : 2,
        excerpt: `${start ? '…' : ''}${text.slice(start, end)}${
          end < text.length ? '…' : ''
        }`,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.rank - b.rank);
};
