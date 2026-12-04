(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.WrapUpPoster = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var COLORS = {
    fond1: '#2a1a10',
    fond2: '#1d1108',
    card: '#3a2517',
    card2: '#2f1d11',
    or: '#e6c47c',
    orClair: '#f4e3bb',
    orange: '#e08b4c',
    blanc: '#faf5ec',
    soft: 'rgba(250, 245, 236, 0.72)',
    ligne: 'rgba(230, 196, 124, 0.4)',
    bordure: 'rgba(230, 196, 124, 0.3)'
  };

  var LAYOUTS = {
    portrait: {
      width: 1080, height: 1350,
      titleFont: '700 100px Caveat, cursive',
      titleY: 175, ornamentY: 250, statsY: 350,
      gridY: 470, cardW: 440, cardH: 195, gapX: 32, gapY: 28, maxBooks: 6,
      footerY: 1262
    },
    square: {
      width: 1080, height: 1080,
      titleFont: '700 88px Caveat, cursive',
      titleY: 140, ornamentY: 205, statsY: 295,
      gridY: 385, cardW: 452, cardH: 168, gapX: 24, gapY: 22, maxBooks: 6,
      footerY: 1000
    }
  };

  function pickBooksForPoster(books, max) {
    return (books || [])
      .slice()
      .sort(function (a, b) {
        var rating = b.myRating - a.myRating;
        if (rating !== 0) return rating;
        var aTime = a.dateRead ? a.dateRead.getTime() : 0;
        var bTime = b.dateRead ? b.dateRead.getTime() : 0;
        return bTime - aTime;
      })
      .slice(0, max);
  }

  function formatNumber(value) {
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function wrapText(ctx, text, maxWidth, maxLines) {
    var words = String(text).split(' ');
    var lines = [];
    var current = '';

    words.forEach(function (word) {
      var candidate = current ? current + ' ' + word : word;
      if (ctx.measureText(candidate).width <= maxWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    });
    if (current) lines.push(current);

    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var last = lines[maxLines - 1];
      while (ctx.measureText(last + '…').width > maxWidth && last.length > 1) {
        last = last.slice(0, -1);
      }
      lines[maxLines - 1] = last + '…';
    }
    return lines;
  }

  function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.arcTo(x + width, y, x + width, y + radius, radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.arcTo(x + width, y + height, x + width - radius, y + height, radius);
    ctx.lineTo(x + radius, y + height);
    ctx.arcTo(x, y + height, x, y + height - radius, radius);
    ctx.lineTo(x, y + radius);
    ctx.arcTo(x, y, x + radius, y, radius);
    ctx.closePath();
  }

  function drawBackground(ctx, width, height) {
    var gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, COLORS.fond1);
    gradient.addColorStop(1, COLORS.fond2);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    var glow1 = ctx.createRadialGradient(width * 0.85, 0, 0, width * 0.85, 0, width * 0.6);
    glow1.addColorStop(0, 'rgba(230, 196, 124, 0.10)');
    glow1.addColorStop(1, 'rgba(230, 196, 124, 0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, width, height);

    var glow2 = ctx.createRadialGradient(0, height, 0, 0, height, width * 0.5);
    glow2.addColorStop(0, 'rgba(224, 139, 76, 0.10)');
    glow2.addColorStop(1, 'rgba(224, 139, 76, 0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, width, height);
  }

  function drawOrnament(ctx, centerX, y) {
    var half = 150;
    ctx.strokeStyle = COLORS.ligne;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX - half, y);
    ctx.lineTo(centerX - 24, y);
    ctx.moveTo(centerX + 24, y);
    ctx.lineTo(centerX + half, y);
    ctx.stroke();

    ctx.fillStyle = COLORS.or;
    ctx.font = '28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦', centerX, y);
    ctx.textBaseline = 'alphabetic';
  }

  function drawStats(ctx, result, layout) {
    var stats = [
      { value: String(result.bookCount), label: 'LIVRES LUS' },
      { value: formatNumber(result.totalPages), label: 'PAGES LUES' },
      { value: result.averageMyRating ? result.averageMyRating + '/5' : '–', label: 'NOTE MOY.' }
    ];
    var columns = stats.length;
    var columnWidth = (layout.width - 160) / columns;

    stats.forEach(function (stat, index) {
      var x = 80 + columnWidth * index + columnWidth / 2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';

      ctx.fillStyle = COLORS.or;
      ctx.font = '700 64px Caveat, cursive';
      ctx.fillText(stat.value, x, layout.statsY);

      ctx.fillStyle = COLORS.soft;
      ctx.font = '600 20px sans-serif';
      ctx.fillText(stat.label, x, layout.statsY + 34);
    });
  }

  function drawBookCard(ctx, book, x, y, layout) {
    var gradient = ctx.createLinearGradient(x, y, x, y + layout.cardH);
    gradient.addColorStop(0, COLORS.card);
    gradient.addColorStop(1, COLORS.card2);
    roundRect(ctx, x, y, layout.cardW, layout.cardH, 16);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = COLORS.bordure;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = COLORS.orange;
    roundRect(ctx, x + 20, y + 22, 6, layout.cardH - 44, 3);
    ctx.fill();

    var textX = x + 44;
    var textW = layout.cardW - 44 - 26;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = COLORS.blanc;
    ctx.font = "500 30px 'Playfair Display', Georgia, serif";
    var lines = wrapText(ctx, book.title, textW, 2);
    var titleY = y + layout.cardH * 0.32;
    lines.forEach(function (line, index) {
      ctx.fillText(line, textX, titleY + index * 34);
    });

    ctx.fillStyle = COLORS.soft;
    ctx.font = '24px sans-serif';
    var authorLines = wrapText(ctx, book.author, textW, 1);
    ctx.fillText(authorLines[0], textX, y + layout.cardH * 0.66);

    ctx.fillStyle = COLORS.or;
    ctx.font = '26px sans-serif';
    ctx.fillText(book.myRating ? '★'.repeat(book.myRating) : '—', textX, y + layout.cardH * 0.86);
  }

  function drawBooks(ctx, result, layout) {
    var books = pickBooksForPoster(result.books, layout.maxBooks);
    var columns = 2;
    var startX = (layout.width - (columns * layout.cardW + (columns - 1) * layout.gapX)) / 2;

    books.forEach(function (book, index) {
      var col = index % columns;
      var row = Math.floor(index / columns);
      var x = startX + col * (layout.cardW + layout.gapX);
      var y = layout.gridY + row * (layout.cardH + layout.gapY);
      drawBookCard(ctx, book, x, y, layout);
    });

    var rows = Math.ceil(books.length / columns);
    var gridBottom = layout.gridY + rows * (layout.cardH + layout.gapY) - layout.gapY;
    var remaining = result.bookCount - books.length;

    if (remaining > 0) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = COLORS.soft;
      ctx.font = "italic 28px 'Playfair Display', Georgia, serif";
      ctx.fillText('+ ' + remaining + ' autre' + (remaining > 1 ? 's' : '') + ' lecture' +
        (remaining > 1 ? 's' : ''), layout.width / 2, gridBottom + 48);
    }
  }

  function drawFooter(ctx, layout, options) {
    drawOrnament(ctx, layout.width / 2, layout.footerY - 64);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = COLORS.or;
    ctx.font = '700 54px Caveat, cursive';
    ctx.fillText(options.handle || '@chocolat_et_livres', layout.width / 2, layout.footerY);
  }

  function render(canvas, result, options) {
    options = options || {};
    var layout = LAYOUTS[options.format] || LAYOUTS.portrait;
    var ctx = canvas.getContext('2d');

    canvas.width = layout.width;
    canvas.height = layout.height;

    drawBackground(ctx, layout.width, layout.height);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = COLORS.or;
    ctx.font = '500 40px Caveat, cursive';
    ctx.fillText(options.tagline || 'dreaming out loud', layout.width / 2, 84);

    ctx.fillStyle = COLORS.blanc;
    ctx.font = layout.titleFont;
    ctx.fillText(options.title || 'Wrap-up de lecture', layout.width / 2, layout.titleY);

    drawOrnament(ctx, layout.width / 2, layout.ornamentY);
    drawStats(ctx, result, layout);
    drawBooks(ctx, result, layout);
    drawFooter(ctx, layout, options);

    return canvas;
  }

  return {
    COLORS: COLORS,
    LAYOUTS: LAYOUTS,
    pickBooksForPoster: pickBooksForPoster,
    formatNumber: formatNumber,
    wrapText: wrapText,
    render: render
  };
});
