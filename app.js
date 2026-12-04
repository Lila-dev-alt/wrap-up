(function () {
  'use strict';

  var W = window.WrapUp;

  var els = {
    dropZone: document.getElementById('drop-zone'),
    fileInput: document.getElementById('csv-file'),
    demoBtn: document.getElementById('demo-btn'),
    controls: document.getElementById('controls'),
    periodType: document.getElementById('period-type'),
    periodValue: document.getElementById('period-value'),
    copyBtn: document.getElementById('copy-btn'),
    emptyState: document.getElementById('empty-state'),
    results: document.getElementById('results'),
    statBooks: document.getElementById('stat-books'),
    statPages: document.getElementById('stat-pages'),
    statAvgPages: document.getElementById('stat-avg-pages'),
    statRating: document.getElementById('stat-rating'),
    statGrRating: document.getElementById('stat-gr-rating'),
    statAuthors: document.getElementById('stat-authors'),
    statRereads: document.getElementById('stat-rereads'),
    statUnrated: document.getElementById('stat-unrated'),
    monthsChart: document.getElementById('months-chart'),
    topAuthors: document.getElementById('top-authors'),
    fiveStars: document.getElementById('five-stars'),
    booksTable: document.getElementById('books-table'),
    posterBtn: document.getElementById('poster-btn'),
    posterSection: document.getElementById('poster-section'),
    posterCanvas: document.getElementById('poster-canvas'),
    posterTitle: document.getElementById('poster-title'),
    posterFormat: document.getElementById('poster-format'),
    posterDownload: document.getElementById('poster-download')
  };

  var rows = [];
  var lastSummary = '';
  var lastResult = null;
  var periods = { years: [], months: [], weeks: [] };

  var DEMO_CSV = [
    'Book Id,Title,Author,My Rating,Average Rating,Number of Pages,Date Read,Exclusive Shelf,Read Count',
    '1,Dune,Frank Herbert,5,4.25,688,2025/01/15,read,1',
    '2,"Le Nom du vent, tome 1",Patrick Rothfuss,4,4.55,662,2025/02/20,read,2',
    '3,Project Hail Mary,Andy Weir,5,4.52,496,2025/03/05,read,1',
    '4,La Passe-Miroir,Christelle Dabos,5,4.3,493,2025/03/28,read,1',
    '5,Sapiens,Yuval Noah Harari,0,4.38,512,2025/07/10,read,1',
    '6,Le Petit Prince,Antoine de Saint-Exupéry,5,4.4,96,2025/07/22,read,3',
    '7,1984,George Orwell,4,4.19,352,2024/12/01,read,1',
    '8,Les Misérables,Victor Hugo,5,4.18,1232,2024/11/12,read,1'
  ].join('\n');

  function bindEvents() {
    els.fileInput.addEventListener('change', function () {
      if (els.fileInput.files.length) handleFile(els.fileInput.files[0]);
    });

    ['dragenter', 'dragover'].forEach(function (name) {
      els.dropZone.addEventListener(name, function (event) {
        event.preventDefault();
        els.dropZone.classList.add('dragover');
      });
    });

    ['dragleave', 'drop'].forEach(function (name) {
      els.dropZone.addEventListener(name, function (event) {
        event.preventDefault();
        els.dropZone.classList.remove('dragover');
      });
    });

    els.dropZone.addEventListener('drop', function (event) {
      var file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      if (file) handleFile(file);
    });

    els.demoBtn.addEventListener('click', function () {
      loadCsv(DEMO_CSV);
    });

    els.periodType.addEventListener('change', function () {
      fillPeriodValues();
      render();
    });

    els.periodValue.addEventListener('change', render);

    els.posterBtn.addEventListener('click', generatePoster);

    els.posterFormat.addEventListener('change', function () {
      if (lastResult) drawPoster(lastResult);
    });

    els.posterDownload.addEventListener('click', function (event) {
      event.preventDefault();
      els.posterCanvas.toBlob(function (blob) {
        if (!blob) return;
        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url;
        link.download = 'wrapup-' + (els.posterTitle.value.trim() || 'post').toLowerCase()
          .replace(/[^a-z0-9]+/g, '-') + '.png';
        link.click();
        URL.revokeObjectURL(url);
      }, 'image/png');
    });

    els.copyBtn.addEventListener('click', function () {
      if (!lastSummary) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(lastSummary);
        var original = els.copyBtn.textContent;
        els.copyBtn.textContent = '✅ Copié !';
        setTimeout(function () { els.copyBtn.textContent = original; }, 1600);
      }
    });
  }

  function handleFile(file) {
    file.text().then(loadCsv);
  }

  function loadCsv(text) {
    rows = W.parseCsv(text);
    periods = collectPeriods(rows);
    fillPeriodValues();
    els.controls.classList.remove('hidden');
    els.results.classList.remove('hidden');
    els.emptyState.classList.add('hidden');
    render();
  }

  function pad2(value) {
    return String(value).padStart(2, '0');
  }

  function collectPeriods(allRows) {
    var years = {};
    var months = {};
    var weeks = {};
    W.filterBooks(allRows, { shelf: 'read' }).forEach(function (row) {
      var date = W.parseDate(row['Date Read']);
      if (!date) return;
      var year = date.getFullYear();
      years[year] = true;
      months[year + '-' + pad2(date.getMonth())] = { year: year, month: date.getMonth() };
      var week = W.isoWeek(date);
      weeks[year + '-W' + pad2(week.week)] = { year: year, week: week.week };
    });
    return {
      years: Object.keys(years).map(Number).sort(function (a, b) { return b - a; }),
      months: Object.keys(months).map(function (key) { return months[key]; })
        .sort(function (a, b) { return b.year - a.year || b.month - a.month; }),
      weeks: Object.keys(weeks).map(function (key) { return weeks[key]; })
        .sort(function (a, b) { return b.year - a.year || b.week - a.week; })
    };
  }

  function addOption(select, value, label) {
    var option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    select.appendChild(option);
  }

  function fillPeriodValues() {
    var type = els.periodType.value;
    els.periodValue.innerHTML = '';

    if (type === 'month') {
      addOption(els.periodValue, 'all', 'Tous les mois');
      periods.months.forEach(function (entry) {
        addOption(els.periodValue, entry.year + '-' + pad2(entry.month),
          W.MONTHS[entry.month] + ' ' + entry.year);
      });
    } else if (type === 'week') {
      addOption(els.periodValue, 'all', 'Toutes les semaines');
      periods.weeks.forEach(function (entry) {
        addOption(els.periodValue, entry.year + '-W' + pad2(entry.week),
          'Semaine ' + entry.week + ' · ' + entry.year);
      });
    } else {
      addOption(els.periodValue, 'all', 'Toutes les années');
      periods.years.forEach(function (year) {
        addOption(els.periodValue, String(year), String(year));
      });
    }
  }

  function currentPeriodOptions() {
    var type = els.periodType.value;
    var raw = els.periodValue.value;
    var options = { shelf: 'read' };
    if (!raw || raw === 'all') return options;

    if (type === 'year') {
      options.year = Number(raw);
    } else if (type === 'month') {
      var monthParts = raw.split('-');
      options.year = Number(monthParts[0]);
      options.month = Number(monthParts[1]);
    } else {
      var weekParts = raw.split('-W');
      options.year = Number(weekParts[0]);
      options.week = Number(weekParts[1]);
    }
    return options;
  }

  function defaultPosterTitle(result) {
    if (result.week !== null && result.week !== undefined) {
      return 'Semaine ' + result.week + ' · ' + result.year;
    }
    if (result.month !== null && result.month !== undefined) {
      return 'Lectures de ' + W.MONTHS[result.month] + ' ' + result.year;
    }
    if (result.year) return 'Wrap-up ' + result.year;
    return 'Wrap-up de lecture';
  }

  function loadFonts() {
    if (!(document.fonts && document.fonts.load)) return Promise.resolve();
    return Promise.all([
      document.fonts.load('700 100px Caveat'),
      document.fonts.load('500 30px \'Playfair Display\''),
      document.fonts.ready
    ]).catch(function () {});
  }

  function drawPoster(result) {
    var title = els.posterTitle.value.trim() || defaultPosterTitle(result);
    if (!els.posterTitle.value.trim()) els.posterTitle.placeholder = title;
    window.WrapUpPoster.render(els.posterCanvas, result, {
      format: els.posterFormat.value,
      title: title
    });
  }

  function generatePoster() {
    if (!lastResult || !lastResult.bookCount) return;
    els.posterSection.classList.remove('hidden');
    loadFonts().then(function () { drawPoster(lastResult); });
    els.posterSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function render() {
    var result = W.computeWrapup(rows, currentPeriodOptions());
    lastResult = result;
    lastSummary = W.buildSummaryText(result);
    renderStats(result);
    renderMonths(result);
    renderAuthors(result);
    renderFiveStars(result);
    renderTable(result);
    els.results.classList.remove('hidden');
    els.emptyState.classList.toggle('hidden', result.bookCount > 0);
    els.posterBtn.disabled = result.bookCount === 0;
    if (!els.posterSection.classList.contains('hidden')) {
      if (result.bookCount) drawPoster(result);
      else els.posterSection.classList.add('hidden');
    }
  }

  function renderStats(result) {
    els.statBooks.textContent = result.bookCount;
    els.statPages.textContent = result.totalPages.toLocaleString('fr-FR');
    els.statAvgPages.textContent = result.averagePages.toLocaleString('fr-FR');
    els.statRating.textContent = result.averageMyRating ? result.averageMyRating + '/5' : '–';
    els.statGrRating.textContent = result.averageGoodreadsRating ? result.averageGoodreadsRating + '/5' : '–';
    els.statAuthors.textContent = result.distinctAuthorCount;
    els.statRereads.textContent = result.reReadCount;
    els.statUnrated.textContent = result.unratedCount;
  }

  function renderMonths(result) {
    els.monthsChart.innerHTML = '';
    var max = Math.max.apply(null, result.booksByMonth.map(function (entry) { return entry.count; }));
    result.booksByMonth.forEach(function (entry) {
      var column = document.createElement('div');
      column.className = 'month-bar';

      var count = document.createElement('span');
      count.className = 'count';
      count.textContent = entry.count || '';

      var bar = document.createElement('div');
      bar.className = 'bar';
      bar.style.height = max ? Math.round((entry.count / max) * 100) + '%' : '3px';

      var label = document.createElement('span');
      label.className = 'label';
      label.textContent = entry.month.slice(0, 3).toLowerCase();

      column.appendChild(count);
      column.appendChild(bar);
      column.appendChild(label);
      els.monthsChart.appendChild(column);
    });
  }

  function renderAuthors(result) {
    els.topAuthors.innerHTML = '';
    result.topAuthors.forEach(function (entry) {
      var item = document.createElement('li');
      var name = document.createElement('span');
      name.className = 'name';
      name.textContent = entry.author;
      var count = document.createElement('span');
      count.className = 'count';
      count.textContent = entry.count + (entry.count > 1 ? ' livres' : ' livre');
      item.appendChild(name);
      item.appendChild(count);
      els.topAuthors.appendChild(item);
    });
  }

  function renderFiveStars(result) {
    els.fiveStars.innerHTML = '';
    result.fiveStarBooks.forEach(function (book) {
      var item = document.createElement('li');
      var title = document.createElement('div');
      title.className = 'title';
      title.textContent = '⭐ ' + book.title;
      var author = document.createElement('div');
      author.className = 'author';
      author.textContent = book.author;
      item.appendChild(title);
      item.appendChild(author);
      els.fiveStars.appendChild(item);
    });
    if (!result.fiveStarBooks.length) {
      var item = document.createElement('li');
      item.textContent = 'Aucun coup de cœur sur cette période.';
      els.fiveStars.appendChild(item);
    }
  }

  function renderTable(result) {
    els.booksTable.innerHTML = '';
    result.books
      .slice()
      .sort(function (a, b) {
        if (!a.dateRead) return 1;
        if (!b.dateRead) return -1;
        return b.dateRead - a.dateRead;
      })
      .forEach(function (book) {
        var tr = document.createElement('tr');

        var title = document.createElement('td');
        title.textContent = book.title;

        var author = document.createElement('td');
        author.textContent = book.author;

        var pages = document.createElement('td');
        pages.textContent = book.pages || '–';

        var rating = document.createElement('td');
        rating.className = 'stars';
        rating.textContent = book.myRating ? '★'.repeat(book.myRating) : '–';

        var dateRead = document.createElement('td');
        dateRead.className = 'muted';
        dateRead.textContent = book.dateRead
          ? book.dateRead.toLocaleDateString('fr-FR')
          : '–';

        tr.appendChild(title);
        tr.appendChild(author);
        tr.appendChild(pages);
        tr.appendChild(rating);
        tr.appendChild(dateRead);
        els.booksTable.appendChild(tr);
      });
  }

  bindEvents();
})();
