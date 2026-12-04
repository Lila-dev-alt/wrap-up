'use strict';

const test = require('node:test');
const assert = require('node:assert');
const W = require('../wrapup.js');
const Poster = require('../poster.js');

const CSV = [
  'Book Id,Title,Author,My Rating,Average Rating,Number of Pages,Year Published,Date Read,Date Added,Exclusive Shelf,Read Count',
  '1,Dune,Frank Herbert,5,4.25,688,1965,2025/01/15,2025/01/02,read,1',
  '2,"Le Nom du vent, tome 1",Patrick Rothfuss,4,4.55,662,2007,2025/02/20,2025/02/01,read,2',
  '3,Project Hail Mary,Andy Weir,5,4.52,496,2021,2025/03/05,2025/03/01,read,1',
  '4,L\'Étranger,Albert Camus,3,3.98,159,1942,2025/03/28,2025/03/02,read,1',
  '5,Sapiens,Yuval Noah Harari,0,4.38,512,2011,2025/07/10,2025/07/01,read,1',
  '6,Le Petit Prince,Antoine de Saint-Exupéry,5,4.4,96,1943,2025/07/22,2025/07/02,read,3',
  '7,1984,George Orwell,4,4.19,352,1949,2024/12/01,2024/11/01,read,1',
  '8,Un livre en cours,Quelqu\'un,0,4.00,300,2020,,2025/05/01,currently-reading,1',
  '9,Abandonné,Auteur X,2,3.5,410,2018,2024/06/10,2024/06/01,did-not-finish,1'
].join('\n');

function books() {
  return W.parseCsv(CSV);
}

test('parseCsv : retourne un tableau vide pour une chaîne vide', () => {
  assert.deepStrictEqual(W.parseCsv(''), []);
});

test('parseCsv : retourne un tableau vide pour une chaîne blanche', () => {
  assert.deepStrictEqual(W.parseCsv('   \n  '), []);
});

test('parseCsv : parse les en-têtes et une ligne simple', () => {
  const rows = W.parseCsv('A,B\n1,2');
  assert.deepStrictEqual(rows, [{ A: '1', B: '2' }]);
});

test('parseCsv : gère les virgules dans les champs cités', () => {
  const rows = W.parseCsv('Title,Author\n"Le Nom du vent, tome 1",Patrick');
  assert.strictEqual(rows[0].Title, 'Le Nom du vent, tome 1');
  assert.strictEqual(rows[0].Author, 'Patrick');
});

test('parseCsv : gère les guillemets doublés', () => {
  const rows = W.parseCsv('Title\n"L""île""mystérieuse"');
  assert.strictEqual(rows[0].Title, 'L"île"mystérieuse');
});

test('parseCsv : gère les retours à la ligne dans les champs cités', () => {
  const rows = W.parseCsv('Title,Author\n"Mémoires,\ntome 1",Auteur');
  assert.strictEqual(rows[0].Title, 'Mémoires,\ntome 1');
  assert.strictEqual(rows[0].Author, 'Auteur');
});

test('parseCsv : gère les fins de ligne CRLF', () => {
  const rows = W.parseCsv('A,B\r\n1,2\r\n3,4');
  assert.strictEqual(rows.length, 2);
  assert.strictEqual(rows[1].B, '4');
});

test('parseCsv : ignore la ligne vide finale', () => {
  const rows = W.parseCsv('A\n1\n');
  assert.strictEqual(rows.length, 1);
});

test('parseCsv : retire les espaces des en-têtes', () => {
  const rows = W.parseCsv(' Book Id , Title \n1,X');
  assert.deepStrictEqual(Object.keys(rows[0]), ['Book Id', 'Title']);
});

test('parseCsv : complète les colonnes manquantes avec une chaîne vide', () => {
  const rows = W.parseCsv('A,B,C\n1,2');
  assert.strictEqual(rows[0].B, '2');
  assert.strictEqual(rows[0].C, '');
});

test('parseCsv : lit le CSV Goodreads complet', () => {
  const rows = books();
  assert.strictEqual(rows.length, 9);
  assert.strictEqual(rows[0]['Exclusive Shelf'], 'read');
});

test('parseDate : gère le format yyyy/mm/dd de Goodreads', () => {
  const date = W.parseDate('2025/01/15');
  assert.strictEqual(date.getFullYear(), 2025);
  assert.strictEqual(date.getMonth(), 0);
  assert.strictEqual(date.getDate(), 15);
});

test('parseDate : gère le format yyyy-mm-dd', () => {
  const date = W.parseDate('2025-03-05');
  assert.strictEqual(date.getMonth(), 2);
});

test('parseDate : gère les mois et jours à un chiffre', () => {
  const date = W.parseDate('2025/7/2');
  assert.strictEqual(date.getMonth(), 6);
  assert.strictEqual(date.getDate(), 2);
});

test('parseDate : retourne null pour une chaîne vide', () => {
  assert.strictEqual(W.parseDate(''), null);
  assert.strictEqual(W.parseDate(null), null);
});

test('parseDate : retourne null pour un texte invalide', () => {
  assert.strictEqual(W.parseDate('à lire bientôt'), null);
});

test('toNumber : convertit un entier', () => {
  assert.strictEqual(W.toNumber('688'), 688);
});

test('toNumber : convertit un décimal', () => {
  assert.strictEqual(W.toNumber('4.25'), 4.25);
});

test('toNumber : retourne 0 pour une valeur vide', () => {
  assert.strictEqual(W.toNumber(''), 0);
  assert.strictEqual(W.toNumber(null), 0);
  assert.strictEqual(W.toNumber(undefined), 0);
});

test('toNumber : retourne 0 pour du texte non numérique', () => {
  assert.strictEqual(W.toNumber('à lire'), 0);
});

test('round : arrondit à 2 décimales', () => {
  assert.strictEqual(W.round(4.346666, 2), 4.35);
});

test('round : arrondit à 1 décimale', () => {
  assert.strictEqual(W.round(423.571, 1), 423.6);
});

test('round : arrondit à l\'entier par défaut', () => {
  assert.strictEqual(W.round(4.6), 5);
});

test('filterBooks : filtre l\'étagère "read" par défaut', () => {
  const filtered = W.filterBooks(books());
  assert.strictEqual(filtered.length, 7);
  assert.ok(filtered.every((row) => row['Exclusive Shelf'] === 'read'));
});

test('filterBooks : filtre par année', () => {
  const filtered = W.filterBooks(books(), { year: 2025 });
  assert.strictEqual(filtered.length, 6);
});

test('filterBooks : garde tout quand shelf est null', () => {
  const filtered = W.filterBooks(books(), { shelf: null });
  assert.strictEqual(filtered.length, 9);
});

test('filterBooks : exclut les livres sans date quand une année est demandée', () => {
  const filtered = W.filterBooks(books(), { year: 2025, shelf: null });
  assert.ok(filtered.every((row) => row['Date Read'] && row['Date Read'].startsWith('2025')));
});

test('isoWeek : calcule la semaine ISO d\'une date simple', () => {
  const week = W.isoWeek(new Date(2025, 0, 15));
  assert.deepStrictEqual(week, { year: 2025, week: 3 });
});

test('isoWeek : gère les dimanches (fin de semaine ISO)', () => {
  const week = W.isoWeek(new Date(2024, 11, 1));
  assert.deepStrictEqual(week, { year: 2024, week: 48 });
});

test('isoWeek : rattache les jours de bordure à l\'année ISO', () => {
  const week = W.isoWeek(new Date(2024, 11, 30));
  assert.deepStrictEqual(week, { year: 2025, week: 1 });
});

test('filterBooks : combine étagère et année', () => {
  const filtered = W.filterBooks(books(), { year: 2024, shelf: 'read' });
  assert.strictEqual(filtered.length, 1);
  assert.strictEqual(filtered[0].Title, '1984');
});

test('computeWrapup : filtre par mois', () => {
  const result = W.computeWrapup(books(), { year: 2025, month: 2 });
  assert.strictEqual(result.bookCount, 2);
  assert.deepStrictEqual(
    result.books.map((book) => book.title).sort(),
    ['L\'Étranger', 'Project Hail Mary']
  );
});

test('computeWrapup : filtre par semaine ISO', () => {
  const result = W.computeWrapup(books(), { year: 2025, week: 10 });
  assert.strictEqual(result.bookCount, 1);
  assert.strictEqual(result.books[0].title, 'Project Hail Mary');
});

test('computeWrapup : filtre par semaine incluant un dimanche', () => {
  const result = W.computeWrapup(books(), { year: 2024, week: 48 });
  assert.strictEqual(result.bookCount, 1);
  assert.strictEqual(result.books[0].title, '1984');
});

test('periodLabel : libellé mois et semaine', () => {
  assert.strictEqual(W.periodLabel(W.computeWrapup(books(), { year: 2025, month: 2 })), 'Wrap-up Mars 2025');
  assert.strictEqual(W.periodLabel(W.computeWrapup(books(), { year: 2025, week: 10 })), 'Wrap-up semaine 10 · 2025');
  assert.strictEqual(W.periodLabel(W.computeWrapup(books(), { year: 2025 })), 'Wrap-up 2025');
});

 test('buildSummaryText : utilise le libellé de période du mois', () => {
  const result = W.computeWrapup(books(), { year: 2025, month: 2 });
  assert.ok(W.buildSummaryText(result).includes('Wrap-up Mars 2025'));
});

test('computeWrapup : compte les livres lus en 2025', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  assert.strictEqual(result.bookCount, 6);
});

test('computeWrapup : total de pages 2025', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  assert.strictEqual(result.totalPages, 2613);
});

test('computeWrapup : moyenne de pages par livre 2025', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  assert.strictEqual(result.averagePages, 435.5);
});

test('computeWrapup : moyenne de mes notes 2025', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  assert.strictEqual(result.averageMyRating, 4.4);
});

test('computeWrapup : moyenne des notes Goodreads 2025', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  assert.strictEqual(result.averageGoodreadsRating, 4.35);
});

test('computeWrapup : comptabilise les notés et non notés', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  assert.strictEqual(result.ratedCount, 5);
  assert.strictEqual(result.unratedCount, 1);
});

test('computeWrapup : distribution des notes 2025', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  assert.deepStrictEqual(result.ratingDistribution, { 1: 0, 2: 0, 3: 1, 4: 1, 5: 3 });
});

test('computeWrapup : liste les coups de cœur 5 étoiles', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  assert.deepStrictEqual(
    result.fiveStarBooks.map((book) => book.title),
    ['Dune', 'Project Hail Mary', 'Le Petit Prince']
  );
});

test('computeWrapup : identifie le livre le plus long', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  assert.strictEqual(result.longestBook.title, 'Dune');
  assert.strictEqual(result.longestBook.pages, 688);
});

test('computeWrapup : identifie le livre le plus court', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  assert.strictEqual(result.shortestBook.title, 'Le Petit Prince');
  assert.strictEqual(result.shortestBook.pages, 96);
});

test('computeWrapup : top auteurs trié par nombre puis ordre alphabétique', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  assert.strictEqual(result.topAuthors.length, 5);
  assert.deepStrictEqual(
    result.topAuthors.map((entry) => entry.author),
    ['Albert Camus', 'Andy Weir', 'Antoine de Saint-Exupéry', 'Frank Herbert', 'Patrick Rothfuss']
  );
});

test('computeWrapup : respecte la limite d\'auteurs demandée', () => {
  const result = W.computeWrapup(books(), { year: 2025, authorLimit: 2 });
  assert.strictEqual(result.topAuthors.length, 2);
});

test('computeWrapup : compte les auteurs distincts', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  assert.strictEqual(result.distinctAuthorCount, 6);
});

test('computeWrapup : répartit les lectures par mois', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  assert.strictEqual(result.booksByMonth[0].count, 1);
  assert.strictEqual(result.booksByMonth[1].count, 1);
  assert.strictEqual(result.booksByMonth[2].count, 2);
  assert.strictEqual(result.booksByMonth[6].count, 2);
  assert.strictEqual(result.booksByMonth[11].count, 0);
});

test('computeWrapup : identifie le meilleur mois', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  assert.strictEqual(result.busiestMonth.month, 'Mars');
  assert.strictEqual(result.busiestMonth.count, 2);
});

test('computeWrapup : compte les re-lectures', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  assert.strictEqual(result.reReadCount, 2);
});

test('computeWrapup : aucune lecture sans date quand l\'année est filtrée', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  assert.strictEqual(result.booksWithoutDate, 0);
});

test('computeWrapup : toutes années, compte les livres read', () => {
  const result = W.computeWrapup(books());
  assert.strictEqual(result.bookCount, 7);
});

test('computeWrapup : toutes années, total de pages', () => {
  const result = W.computeWrapup(books());
  assert.strictEqual(result.totalPages, 2965);
});

test('computeWrapup : toutes années, moyenne de pages', () => {
  const result = W.computeWrapup(books());
  assert.strictEqual(result.averagePages, 423.6);
});

test('computeWrapup : toutes années, meilleur mois sur l\'ensemble', () => {
  const result = W.computeWrapup(books());
  assert.strictEqual(result.busiestMonth.count, 2);
});

test('computeWrapup : sans données, retourne des zéros', () => {
  const result = W.computeWrapup([]);
  assert.strictEqual(result.bookCount, 0);
  assert.strictEqual(result.totalPages, 0);
  assert.strictEqual(result.averageMyRating, 0);
  assert.deepStrictEqual(result.fiveStarBooks, []);
});

test('computeWrapup : sans données, pas de meilleur mois', () => {
  const result = W.computeWrapup([]);
  assert.strictEqual(result.busiestMonth, null);
});

test('buildSummaryText : mentionne le nombre de livres et de pages', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  const summary = W.buildSummaryText(result);
  assert.ok(summary.includes('Wrap-up 2025'));
  assert.ok(summary.includes('6 livres'));
  assert.ok(summary.includes('2613 pages'));
});

test('pickBooksForPoster : priorise les 5 étoiles puis les plus récents', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  const picked = Poster.pickBooksForPoster(result.books, 3);
  assert.deepStrictEqual(
    picked.map((book) => book.title),
    ['Le Petit Prince', 'Project Hail Mary', 'Dune']
  );
});

test('pickBooksForPoster : respecte la limite et complète avec les lectures moins bien notées', () => {
  const result = W.computeWrapup(books());
  const picked = Poster.pickBooksForPoster(result.books, 5);
  assert.strictEqual(picked.length, 5);
  assert.strictEqual(picked[3].title, 'Le Nom du vent, tome 1');
  assert.strictEqual(picked[4].title, '1984');
});

test('poster : expose les formats portrait 1080×1350 et carré 1080×1080', () => {
  assert.deepStrictEqual(Poster.LAYOUTS.portrait.width, 1080);
  assert.deepStrictEqual(Poster.LAYOUTS.portrait.height, 1350);
  assert.deepStrictEqual(Poster.LAYOUTS.square.width, 1080);
  assert.deepStrictEqual(Poster.LAYOUTS.square.height, 1080);
});

test('poster : formate les nombres avec des espaces de milliers', () => {
  assert.strictEqual(Poster.formatNumber(2613), '2 613');
  assert.strictEqual(Poster.formatNumber(123456), '123 456');
});

test('buildSummaryText : mentionne le meilleur mois et les auteurs', () => {
  const result = W.computeWrapup(books(), { year: 2025 });
  const summary = W.buildSummaryText(result);
  assert.ok(summary.includes('Meilleur mois : Mars'));
  assert.ok(summary.includes('Frank Herbert'));
});
