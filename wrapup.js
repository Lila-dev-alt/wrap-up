(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.WrapUp = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var MONTHS = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];

  function parseCsv(text) {
    if (!text || !text.trim()) return [];
    var rows = [];
    var row = [];
    var field = '';
    var inQuotes = false;

    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += c;
        }
      } else if (c === '"') {
        inQuotes = true;
      } else if (c === ',') {
        row.push(field);
        field = '';
      } else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field);
        field = '';
        if (!(row.length === 1 && row[0] === '')) rows.push(row);
        row = [];
      } else {
        field += c;
      }
    }
    if (field !== '' || row.length > 0) {
      row.push(field);
      if (!(row.length === 1 && row[0] === '')) rows.push(row);
    }

    if (rows.length === 0) return [];
    var headers = rows[0].map(function (h) { return String(h).trim(); });

    return rows.slice(1).map(function (cells) {
      var obj = {};
      headers.forEach(function (header, index) {
        obj[header] = cells[index] !== undefined ? cells[index] : '';
      });
      return obj;
    });
  }

  function parseDate(value) {
    if (!value) return null;
    var match = /(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/.exec(String(value).trim());
    if (!match) return null;
    var date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return isNaN(date.getTime()) ? null : date;
  }

  function toNumber(value) {
    if (value === null || value === undefined) return 0;
    var cleaned = String(value).replace(/[^0-9.\-]/g, '');
    var parsed = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : parsed;
  }

  function round(value, decimals) {
    var factor = Math.pow(10, decimals === undefined ? 0 : decimals);
    return Math.round(value * factor) / factor;
  }

  function isoWeek(date) {
    var d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    var dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    var week = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return { year: d.getUTCFullYear(), week: week };
  }

  function filterBooks(rows, options) {
    options = options || {};
    var shelf = options.shelf === undefined ? 'read' : options.shelf;
    var year = options.year === undefined ? null : options.year;
    var month = options.month === undefined ? null : options.month;
    var week = options.week === undefined ? null : options.week;

    return (rows || []).filter(function (row) {
      if (shelf !== null && String(row['Exclusive Shelf'] || '').trim() !== shelf) return false;
      var date = parseDate(row['Date Read']);
      if (year !== null) {
        if (!date || date.getFullYear() !== Number(year)) return false;
      }
      if (month !== null) {
        if (!date || date.getMonth() !== Number(month)) return false;
      }
      if (week !== null) {
        if (!date) return false;
        var current = isoWeek(date);
        if (current.week !== Number(week)) return false;
        if (year !== null && current.year !== Number(year)) return false;
      }
      return true;
    });
  }

  function normalizeBook(row) {
    return {
      title: String(row['Title'] || 'Sans titre').trim(),
      author: String(row['Author'] || 'Auteur inconnu').trim(),
      pages: toNumber(row['Number of Pages']),
      myRating: toNumber(row['My Rating']),
      averageRating: toNumber(row['Average Rating']),
      dateRead: parseDate(row['Date Read']),
      readCount: toNumber(row['Read Count'])
    };
  }

  function computeWrapup(rows, options) {
    options = options || {};
    var year = options.year === undefined ? null : options.year;
    var month = options.month === undefined ? null : options.month;
    var week = options.week === undefined ? null : options.week;
    var shelf = options.shelf === undefined ? 'read' : options.shelf;
    var authorLimit = options.authorLimit === undefined ? 5 : options.authorLimit;

    var books = filterBooks(rows, { year: year, month: month, week: week, shelf: shelf }).map(normalizeBook);

    var result = {
      year: year,
      month: month,
      week: week,
      shelf: shelf,
      bookCount: books.length,
      totalPages: 0,
      averagePages: 0,
      averageMyRating: 0,
      averageGoodreadsRating: 0,
      ratedCount: 0,
      unratedCount: 0,
      distinctAuthorCount: 0,
      reReadCount: 0,
      booksWithoutDate: 0,
      longestBook: null,
      shortestBook: null,
      fiveStarBooks: [],
      topAuthors: [],
      booksByMonth: MONTHS.map(function (month) { return { month: month, count: 0 }; }),
      busiestMonth: null,
      ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      books: books
    };

    if (books.length === 0) return result;

    var authorCounts = {};
    var booksWithPages = 0;
    var ratingSum = 0;
    var grSum = 0;
    var grCount = 0;

    books.forEach(function (book) {
      if (book.pages > 0) {
        booksWithPages++;
        if (!result.longestBook || book.pages > result.longestBook.pages) result.longestBook = book;
        if (!result.shortestBook || book.pages < result.shortestBook.pages) result.shortestBook = book;
      }

      if (book.myRating > 0) {
        result.ratedCount++;
        result.ratingDistribution[book.myRating] = (result.ratingDistribution[book.myRating] || 0) + 1;
        ratingSum += book.myRating;
        if (book.myRating === 5) result.fiveStarBooks.push(book);
      } else {
        result.unratedCount++;
      }

      if (book.averageRating > 0) {
        grSum += book.averageRating;
        grCount++;
      }

      if (book.author) {
        authorCounts[book.author] = (authorCounts[book.author] || 0) + 1;
      }

      if (book.readCount > 1) result.reReadCount++;

      if (book.dateRead) {
        result.booksByMonth[book.dateRead.getMonth()].count++;
      } else {
        result.booksWithoutDate++;
      }
    });

    result.totalPages = books.reduce(function (sum, book) { return sum + book.pages; }, 0);
    result.averagePages = booksWithPages ? round(result.totalPages / booksWithPages, 1) : 0;
    result.averageMyRating = result.ratedCount ? round(ratingSum / result.ratedCount, 2) : 0;
    result.averageGoodreadsRating = grCount ? round(grSum / grCount, 2) : 0;
    result.distinctAuthorCount = Object.keys(authorCounts).length;

    result.topAuthors = Object.keys(authorCounts)
      .map(function (author) { return { author: author, count: authorCounts[author] }; })
      .sort(function (a, b) {
        return b.count - a.count || a.author.localeCompare(b.author, 'fr');
      })
      .slice(0, authorLimit);

    var busiest = null;
    result.booksByMonth.forEach(function (entry) {
      if (entry.count > 0 && (!busiest || entry.count > busiest.count)) busiest = entry;
    });
    result.busiestMonth = busiest;

    return result;
  }

  function periodLabel(result) {
    if (result.week !== null && result.week !== undefined) {
      return 'Wrap-up semaine ' + result.week + (result.year ? ' · ' + result.year : '');
    }
    if (result.month !== null && result.month !== undefined) {
      return 'Wrap-up ' + MONTHS[result.month] + (result.year ? ' ' + result.year : '');
    }
    return result.year ? 'Wrap-up ' + result.year : 'Wrap-up (toutes années)';
  }

  function buildSummaryText(result) {
    var period = periodLabel(result);
    var lines = ['📚 ' + period];
    lines.push(result.bookCount + ' livre' + (result.bookCount > 1 ? 's' : '') + ' · ' +
      result.totalPages + ' page' + (result.totalPages > 1 ? 's' : '') + ' lues');
    if (result.averageMyRating > 0) {
      lines.push('Note moyenne : ' + result.averageMyRating + '/5');
    }
    if (result.longestBook) {
      lines.push('Plus long : ' + result.longestBook.title + ' (' + result.longestBook.pages + ' pages)');
    }
    if (result.busiestMonth) {
      lines.push('Meilleur mois : ' + result.busiestMonth.month + ' (' + result.busiestMonth.count + ' livre' +
        (result.busiestMonth.count > 1 ? 's' : '') + ')');
    }
    if (result.topAuthors.length) {
      lines.push('Auteurs : ' + result.topAuthors.map(function (entry) { return entry.author; }).join(', '));
    }
    return lines.join('\n');
  }

  return {
    MONTHS: MONTHS,
    parseCsv: parseCsv,
    parseDate: parseDate,
    toNumber: toNumber,
    round: round,
    isoWeek: isoWeek,
    filterBooks: filterBooks,
    normalizeBook: normalizeBook,
    computeWrapup: computeWrapup,
    periodLabel: periodLabel,
    buildSummaryText: buildSummaryText
  };
});
