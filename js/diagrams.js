/*
 * Connectrio Maths at Home — SVG diagrams.
 * Board outlines use the exact coordinates (in points) of the final print-ready A4 boards
 * (connectrio-print-boards, 2 Dec 2026): squares are 33.4 mm, the width of one cube.
 * Cubes are drawn one by one from the diagram data, so what you see is exactly
 * what the data says. Nothing is drawn freehand.
 */
(function (root) {
  'use strict';
  var CX = root.CX = root.CX || {};
  var COL = { R: '#EB090A', Y: '#F2B705', B: '#2575CE' };
  var COL_DARK = { R: '#A30607', Y: '#B88400', B: '#174E8C' };
  var COL_LIGHT = { R: '#FF6B5E', Y: '#FFE07A', B: '#76B0F0' };
  var INK = '#1F2A44';            // dry-wipe marker colour for "written" things
  var LABEL_GOLD = '#B07D00';     // darker gold so the Units label is readable
  CX.BRAND = COL;
  CX.settings = CX.settings || { labels: false };
  CX.LOGO_SRC = CX.LOGO_SRC || 'assets/logo.png';

  var uid = 0;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* One smooth-faced Connectrio cube seen from above: no holes, no studs. */
  function cube(x, y, s, c) {
    var r = s * 0.1, o = '';
    o += '<g class="cube cube-' + c + '">';
    o += '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" rx="' + r + '" fill="' + COL_DARK[c] + '"/>';
    o += '<rect x="' + (x + s * 0.05) + '" y="' + (y + s * 0.04) + '" width="' + (s * 0.9) + '" height="' + (s * 0.88) + '" rx="' + (r * 0.8) + '" fill="' + COL[c] + '"/>';
    o += '<rect x="' + (x + s * 0.12) + '" y="' + (y + s * 0.1) + '" width="' + (s * 0.5) + '" height="' + (s * 0.12) + '" rx="' + (s * 0.06) + '" fill="' + COL_LIGHT[c] + '" opacity="0.75"/>';
    if (CX.settings.labels) {
      o += '<text x="' + (x + s / 2) + '" y="' + (y + s * 0.64) + '" text-anchor="middle" font-size="' + (s * 0.42) + '" font-weight="800" fill="' + (c === 'Y' ? '#3a2a00' : '#fff') + '" font-family="Nunito, Arial, sans-serif">' + c + '</text>';
    }
    return o + '</g>';
  }

  function text(x, y, t, size, fill, extra) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="' + size + '" fill="' + fill + '"' + (extra || '') + '>' + esc(t) + '</text>';
  }
  /* Marker writing (what a child writes with the dry-wipe pen) */
  function ink(x, y, t, size) {
    if (t === '?') {
      return '<g class="ink-q"><circle cx="' + x + '" cy="' + (y - size * 0.35) + '" r="' + size * 0.55 + '" fill="#FFF7D6" stroke="' + INK + '" stroke-width="3" stroke-dasharray="8 6"/>' +
        '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-weight="800" font-size="' + size + '" fill="' + INK + '">?</text></g>';
    }
    return '<text class="ink" x="' + x + '" y="' + y + '" text-anchor="middle" font-family="Nunito, \'Comic Sans MS\', Arial, sans-serif" font-weight="700" font-size="' + size + '" fill="' + INK + '">' + esc(t) + '</text>';
  }
  function rrect(x, y, w, h, r, stroke, fill) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + (fill || '#fff') + '" stroke="' + stroke + '" stroke-width="2.83"/>';
  }
  function logo(x, y, w, h) { return '<image href="' + esc(CX.LOGO_SRC) + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" preserveAspectRatio="xMinYMin meet"/>'; }

  /* Lay cubes in a box: cols x rows, centred, starting top-left (reading order). */
  function cubesInBox(str, bx, by, bw, bh, cols, rows, s, gap) {
    var o = '', gw = cols * s + (cols - 1) * gap, gh = rows * s + (rows - 1) * gap;
    var x0 = bx + (bw - gw) / 2, y0 = by + (bh - gh) / 2;
    for (var i = 0; i < str.length; i++) {
      var c = i % cols, r = Math.floor(i / cols);
      o += cube(x0 + c * (s + gap), y0 + r * (s + gap), s, str[i]);
    }
    return o;
  }

  /* Place value boards: cubes stand up in towers of 5 (the magnets hold them), seen from the front,
     so a full tower is 5 and two full towers are 10, just like a ten frame. Towers fill left to right. */
  function towersInBox(str, bx, by, bw, bh, size) {
    var n = str.length; if (!n) return '';
    var s = size || 62, dep = s * 0.2, gap = s * 0.48, t = Math.ceil(n / 5), o = '';
    var w = t * (s + dep) + (t - 1) * gap, x0 = bx + (bw - w) / 2, base = by + bh - s * 0.36;
    for (var k = 0; k < t; k++) {
      var x = x0 + k * (s + dep + gap), h = Math.min(5, n - k * 5), top = base - h * s, c = str[k * 5];
      o += '<ellipse cx="' + (x + s / 2 + dep / 2) + '" cy="' + (base + 4) + '" rx="' + (s * 0.62) + '" ry="' + (s * 0.11) + '" fill="#1B2540" opacity="0.12"/>';
      // depth: a top face and a right-hand side, so the tower reads as standing up
      o += '<path d="M' + x + ' ' + top + 'l' + dep + ' ' + (-dep) + 'h' + s + 'l' + (-dep) + ' ' + dep + 'z" fill="' + COL_LIGHT[c] + '" stroke="' + COL_DARK[c] + '" stroke-width="2"/>';
      o += '<path d="M' + (x + s) + ' ' + top + 'l' + dep + ' ' + (-dep) + 'v' + (h * s) + 'l' + (-dep) + ' ' + dep + 'z" fill="' + COL_DARK[c] + '"/>';
      for (var i = 0; i < h; i++) o += cube(x, base - (i + 1) * s, s, str[k * 5 + i]);
    }
    return o;
  }

  /* Cubes on the table beside the board. Each string is a group, laid out in rows of 5
     (top row first, like a ten frame) so children can still see fives and tens. */
  function beside(spec, x, y, width, s) {
    if (!spec.beside || !spec.beside.length) return { svg: '', h: 0 };
    var o = '', gap = s * 0.08, ggap = s * 0.45, cx = x, cy = y + 46, lineH = 0, maxX = x + width;
    o += '<text x="' + x + '" y="' + (y + 30) + '" font-family="Nunito, Arial, sans-serif" font-weight="700" font-size="26" fill="#55607A">' + esc(spec.besideLabel || 'Beside the board') + '</text>';
    spec.beside.forEach(function (g) {
      var cols = Math.min(g.length, 5), rows = Math.ceil(g.length / 5);
      var bw = cols * (s + gap) - gap, bh = rows * (s + gap) - gap;
      if (cx > x && cx + bw > maxX) { cx = x; cy += lineH + gap * 3; lineH = 0; }
      for (var i = 0; i < g.length; i++) o += cube(cx + (i % 5) * (s + gap), cy + Math.floor(i / 5) * (s + gap), s, g[i]);
      cx += bw + ggap; lineH = Math.max(lineH, bh);
    });
    var h = cy + lineH - y + 16;
    return { svg: '<g class="beside"><rect x="' + (x - 14) + '" y="' + y + '" width="' + (width + 28) + '" height="' + h + '" rx="18" fill="#F4F1EA" stroke="#D9D3C5" stroke-width="2" stroke-dasharray="10 8"/>' + o + '</g>', h: h + 10 };
  }

  /* Part-Part-Whole whole box: the first ten as 2 rows of 5 (a ten frame shape),
     then any more in 2 rows of 3 beside them. 8 cubes across is 26.4 cm in a 27.1 cm box. */
  function tenPlus(str, bx, by, bw, bh, s, gap) {
    var n = str.length, first = Math.min(n, 10), rest = n - first, blockGap = 16, o = '';
    var c1 = Math.min(first, 5), c2 = Math.min(rest, 3), r = n > 5 ? 2 : 1;
    var w = c1 * (s + gap) - gap + (rest ? blockGap + c2 * (s + gap) - gap : 0), h = r * (s + gap) - gap;
    var x0 = bx + (bw - w) / 2, y0 = by + (bh - h) / 2, x2 = x0 + 5 * (s + gap) - gap + blockGap;
    for (var i = 0; i < n; i++) {
      if (i < 10) o += cube(x0 + (i % 5) * (s + gap), y0 + Math.floor(i / 5) * (s + gap), s, str[i]);
      else o += cube(x2 + ((i - 10) % 3) * (s + gap), y0 + Math.floor((i - 10) / 3) * (s + gap), s, str[i]);
    }
    return o;
  }

  function wrap(vb, inner, label) {
    var id = 'd' + (++uid);
    return '<svg class="board-svg" viewBox="' + vb.join(' ') + '" role="img" aria-labelledby="' + id + '" xmlns="http://www.w3.org/2000/svg"><title id="' + id + '">' + esc(label) + '</title>' + inner + '</svg>';
  }

  /* ---------------- Ten Frames (portrait A4) ---------------- */
  var TF = { x: 60.945, w: 473.385, h: 189.354, ys: [115.654, 344.693, 573.732], cell: 94.677 };
  function tenframes(spec, opt) {
    var full = opt.full, n = full ? 3 : Math.max(1, spec.frames.length), o = '';
    var top = full ? 0 : TF.ys[0] - 20, bottom = TF.ys[n - 1] + TF.h + 20;
    if (full) { o += '<rect width="595.28" height="841.89" fill="#fff"/>' + logo(22.68, 22.68, 121.89, 33.37); bottom = 841.89; }
    for (var f = 0; f < n; f++) {
      var y = TF.ys[f], str = spec.frames[f] || '';
      o += '<rect x="' + TF.x + '" y="' + y + '" width="' + TF.w + '" height="' + TF.h + '" fill="#fff" stroke="#111" stroke-width="2.83"/>';
      for (var i = 1; i < 5; i++) o += '<line x1="' + (TF.x + i * TF.cell) + '" y1="' + y + '" x2="' + (TF.x + i * TF.cell) + '" y2="' + (y + TF.h) + '" stroke="#111" stroke-width="2.83"/>';
      o += '<line x1="' + TF.x + '" y1="' + (y + TF.cell) + '" x2="' + (TF.x + TF.w) + '" y2="' + (y + TF.cell) + '" stroke="#111" stroke-width="2.83"/>';
      for (var k = 0; k < str.length; k++) {
        if (str[k] === '.') continue; // '.' leaves a square empty, for other arrangements
        var c = k % 5, r = Math.floor(k / 5), s = TF.cell - 6; // a cube is exactly one square
        o += cube(TF.x + c * TF.cell + (TF.cell - s) / 2, y + r * TF.cell + (TF.cell - s) / 2, s, str[k]);
      }
    }
    var b = beside(spec, 70, bottom, 455, 70);
    o += b.svg;
    return wrap([0, top, 595.28, bottom - top + b.h], o, opt.label);
  }

  /* ---------------- Part–Part–Whole (landscape A4) ---------------- */
  function ppwRegion(reg, x, y, w, h, whole) {
    var o = '';
    // flat: parts 4 across x 2 down (13.6 cm box); the whole shows a ten as 2 rows of 5
    if (reg.cubes) o += whole ? tenPlus(reg.cubes, x, y, w, h, 88, 6) : cubesInBox(reg.cubes, x, y, w, h, 4, 2, 88, 6);
    if (reg.write !== undefined && reg.write !== null && reg.write !== '') o += ink(x + w / 2, y + h / 2 + 34, reg.write, 100);
    return o;
  }
  function ppwBoard(spec, opt) {
    var o = '<rect width="841.89" height="595.28" fill="#fff"/>';
    if (opt.full) o += logo(22.68, 22.68, 121.89, 33.37);
    o += text(223.9, 73, 'Part', 17, '#111') + text(617.9, 73, 'Part', 17, '#111') + text(420.9, 354, 'Whole', 17, '#111');
    o += rrect(31.2, 80.8, 385.5, 209.8, 15.6, '#111') + rrect(425.2, 80.8, 385.5, 209.8, 15.6, '#111') + rrect(36.9, 364.3, 768.2, 209.8, 21.26, '#111');
    o += '<path d="M223.9 290.6V314.6H617.9V290.6M420.9 314.6V334.5" fill="none" stroke="#111" stroke-width="2.83"/>';
    o += ppwRegion(spec.left || {}, 31.2, 80.8, 385.5, 209.8);
    o += ppwRegion(spec.right || {}, 425.2, 80.8, 385.5, 209.8);
    o += ppwRegion(spec.whole || {}, 36.9, 364.3, 768.2, 209.8, true);
    var top = opt.full ? 0 : 45, b = beside(spec, 40, 595.28, 760, 70);
    return wrap([0, top, 841.89, 595.28 - top + b.h], o + b.svg, opt.label);
  }

  /* ---------------- Tens & Units / Hundreds, Tens & Units ---------------- */
  function pvBoard(spec, opt, cols) {
    var o = '<rect width="841.89" height="595.28" fill="#fff"/>';
    if (opt.full) o += logo(22.68, 22.68, 121.89, 33.37);
    cols.forEach(function (c) {
      o += text(c.x + c.w / 2, 79.37, c.label, 17, c.labelFill);
      o += rrect(c.x, 90.7, c.w, 365.7, 8.5, c.stroke);
      o += rrect(c.x, 467.7, c.w, 87.9, 8.5, c.stroke);
      var n = spec[c.key] || 0, str = new Array(n + 1).join(c.cube);
      if (c.key === 't' && spec.newTen) {
        // the exchanged ten stands in its own tower, apart from the tens already there (like the carried 1 in a written sum)
        var split = c.w * 0.64, nx = c.x + split, nw = c.w - split;
        o += towersInBox(str, c.x, 90.7, split, 365.7);
        o += '<rect x="' + (nx + 8) + '" y="' + (90.7 + 365.7 - 62 * spec.newTen * 1 - 62 * 0.36 - 40) + '" width="' + (nw - 24) + '" height="' + (62 * spec.newTen + 62 * 0.36 + 30) + '" rx="14" fill="none" stroke="' + INK + '" stroke-width="4" stroke-dasharray="10 8"/>';
        o += towersInBox(new Array(spec.newTen + 1).join(c.cube), nx, 90.7, nw - 10, 365.7);
      } else o += towersInBox(str, c.x, 90.7, c.w, 365.7);
      if (spec.write && spec.write[c.key] !== undefined) o += ink(c.x + c.w / 2, 467.7 + 72, spec.write[c.key], 70);
    });
    var top = opt.full ? 0 : 55, b = spec.below ? belowBoard(spec.below, cols) : beside(spec, 40, 595.28, 760, 70);
    return wrap([0, top, 841.89, 595.28 - top + b.h], o + b.svg, opt.label);
  }
  /* Cubes on the table below the board always sit under their own column (hundreds under
     Hundreds, tens under Tens, units under Units), so they line up like a written column sum.
     Cubes lie flat in rows of 5, sized so a row of 5 fits inside its column. */
  function belowBoard(below, cols) {
    var gap = 5, y = 595.28, o = '', rowsMax = 1;
    var s = Math.min(56, (Math.min.apply(null, cols.map(function (c) { return c.w; })) - 24 - 4 * gap) / 5);
    cols.forEach(function (c) {
      var n = below[c.key] || 0; if (!n) return;
      var across = Math.min(n, 5), rows = Math.ceil(n / 5), w = across * (s + gap) - gap, x0 = c.x + (c.w - w) / 2;
      rowsMax = Math.max(rowsMax, rows);
      for (var i = 0; i < n; i++) o += cube(x0 + (i % 5) * (s + gap), y + 52 + Math.floor(i / 5) * (s + gap), s, c.cube);
      // a faint guide under each column it uses, so the line-up is easy to see
      o = '<rect x="' + (c.x + 6) + '" y="' + (y + 44) + '" width="' + (c.w - 12) + '" height="' + (rows * (s + gap) + 12) + '" rx="12" fill="none" stroke="' + c.stroke + '" stroke-width="3" stroke-opacity=".55" stroke-dasharray="8 7"/>' + o;
    });
    var h = 52 + rowsMax * (s + gap) + 16;
    var frame = '<rect x="' + cols[0].x + '" y="' + (y + 8) + '" width="' + (cols[cols.length - 1].x + cols[cols.length - 1].w - cols[0].x) + '" height="' + (h - 8) + '" rx="18" fill="#F4F1EA" stroke="#D9D3C5" stroke-width="2" stroke-dasharray="10 8"/>' +
      '<text x="' + (cols[0].x + 14) + '" y="' + (y + 32) + '" font-family="Nunito, Arial, sans-serif" font-weight="700" font-size="22" fill="#55607A">' + esc(below.label || 'Waiting to be added') + '</text>';
    return { svg: '<g class="below">' + frame + o + '</g>', h: h + 10 };
  }
  function tuBoard(spec, opt) {
    return pvBoard(spec, opt, [
      { key: 't', label: 'Tens', x: 22.7, w: 392.6, stroke: COL.R, labelFill: '#C80709', cube: 'R', across: 4 },
      { key: 'u', label: 'Units', x: 426.6, w: 392.6, stroke: COL.Y, labelFill: LABEL_GOLD, cube: 'Y', across: 4 }
    ]);
  }
  function htuBoard(spec, opt) {
    return pvBoard(spec, opt, [
      { key: 'h', label: 'Hundreds', x: 22.7, w: 258, stroke: COL.B, labelFill: COL.B, cube: 'B', across: 2 },
      { key: 't', label: 'Tens', x: 292.0, w: 258, stroke: COL.R, labelFill: '#C80709', cube: 'R', across: 2 },
      { key: 'u', label: 'Units', x: 561.3, w: 258, stroke: COL.Y, labelFill: LABEL_GOLD, cube: 'Y', across: 2 }
    ]);
  }

  /* ---------------- Array grid 6 x 8 (portrait A4) ---------------- */
  var AG = { x: 13.606, y: 67.422, cell: 94.677 }; // right edge 581.67, bottom 824.84
  function arrayBoard(spec, opt) {
    var o = '<rect width="595.28" height="841.89" fill="#fff"/>';
    if (opt.full) {
      o += logo(22.68, 22.68, 121.89, 33.37);
      o += '<text x="581.67" y="42.52" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="6.5" fill="#4D4D4D">© PRIMARY NumeraSee</text>';
    }
    for (var c = 0; c <= 6; c++) o += '<line x1="' + (AG.x + c * AG.cell) + '" y1="' + AG.y + '" x2="' + (AG.x + c * AG.cell) + '" y2="' + (AG.y + 8 * AG.cell) + '" stroke="#111" stroke-width="2.83"/>';
    for (var r = 0; r <= 8; r++) o += '<line x1="' + AG.x + '" y1="' + (AG.y + r * AG.cell) + '" x2="' + (AG.x + 6 * AG.cell) + '" y2="' + (AG.y + r * AG.cell) + '" stroke="#111" stroke-width="2.83"/>';
    (spec.rows || []).forEach(function (row, ri) {
      for (var ci = 0; ci < row.length; ci++) if (row[ci] !== '.') o += cube(AG.x + ci * AG.cell + 3, AG.y + ri * AG.cell + 3, AG.cell - 6, row[ci]);
    });
    if (spec.totals && spec.rows) spec.rows.forEach(function (row, ri) { o += '<text x="' + (AG.x + row.length * AG.cell + AG.cell / 2) + '" y="' + (AG.y + ri * AG.cell + AG.cell * 0.64) + '" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-weight="800" font-size="38" fill="' + INK + '">= ' + (ri + 1) * row.length + '</text>'; });
    if (spec.groups && spec.rows && spec.rows.length) {
      var gw = spec.rows[0].length * AG.cell, gpr = spec.groups.rowsPer * AG.cell;
      if (spec.groups.lines !== false) for (var gi = 1; gi < spec.groups.count; gi++) o += '<line x1="' + (AG.x - 6) + '" y1="' + (AG.y + gi * gpr) + '" x2="' + (AG.x + gw + 6) + '" y2="' + (AG.y + gi * gpr) + '" stroke="' + INK + '" stroke-width="7" stroke-dasharray="14 10"/>';
      if (spec.groups.ring) o += '<rect x="' + (AG.x + 3) + '" y="' + (AG.y + 3) + '" width="' + (gw - 6) + '" height="' + (spec.groups.ring * gpr - 6) + '" rx="26" fill="none" stroke="' + INK + '" stroke-width="9"/>';
    }
    var top = opt.full ? 0 : 50, bottom = opt.full ? 841.89 : 836, b = beside(spec, 30, bottom, 535, 60);
    return wrap([0, top, 595.28, bottom - top + b.h], o + b.svg, opt.label);
  }

  /* ---------------- Build, Draw, Write (landscape A4) ---------------- */
  var BDW = { x: 18.4, w: 805, h: 146, ys: [72.3, 242.4, 412.4] };
  function bdwBoard(spec, opt) {
    var o = '<rect width="841.89" height="595.28" fill="#fff"/>';
    if (opt.full) o += logo(17.01, 22.68, 121.89, 33.37);
    ['Build', 'Draw', 'Write'].forEach(function (lab, i) {
      o += text(420.9, BDW.ys[i] - 5.67, lab, 17, '#111');
      o += rrect(BDW.x, BDW.ys[i], BDW.w, BDW.h, 8.5, '#111');
    });
    // Build: true scale — a cube is 3.34 cm, the strip 28.4 cm
    var groups = spec.build || [], s = 94.677, n = groups.join('').length;
    if (n) {
      var fiveGap = 14.2, fives = groups.filter(function (g) { return g.length > 5; }).length * fiveGap; // 0.5 cm after each fifth cube
      var free = BDW.w - 16 - n * s - fives, gap = groups.length > 1 ? Math.min(42, free / (groups.length - 1)) : 0;
      var total = n * s + fives + gap * (groups.length - 1), x = BDW.x + (BDW.w - total) / 2, y = BDW.ys[0] + (BDW.h - s) / 2;
      groups.forEach(function (g) { for (var i = 0; i < g.length; i++) { o += cube(x, y, s, g[i]); x += s; if (i === 4 && g.length > 5) x += fiveGap; } x += gap; });
    }
    // Draw: one circle per cube, as a child would draw it
    if (spec.draw) {
      var dg = spec.draw.groups, dn = dg.join('').length, cr = 26, cs = 66, dgap = 46;
      var dFive = 18, dTotal = dn * cs + (dg.length - 1) * dgap + dg.filter(function (g) { return g.length > 5; }).length * dFive;
      var dx = BDW.x + (BDW.w - dTotal) / 2, dy = BDW.ys[1] + BDW.h / 2;
      dg.forEach(function (g) {
        var gx = dx;
        for (var i = 0; i < g.length; i++) {
          var cx = dx + cs / 2, ch = g[i];
          o += '<circle cx="' + cx + '" cy="' + dy + '" r="' + cr + '" fill="' + (ch === 'f' ? INK : 'none') + '" fill-opacity="' + (ch === 'f' ? 0.55 : 0) + '" stroke="' + INK + '" stroke-width="5"/>';
          if (ch === 'x') o += '<line x1="' + (cx - cr - 6) + '" y1="' + (dy + cr + 6) + '" x2="' + (cx + cr + 6) + '" y2="' + (dy - cr - 6) + '" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>';
          dx += cs;
          if (i === 4 && g.length > 5) dx += dFive;
        }
        if (spec.draw.ring) o += '<rect x="' + (gx - 8) + '" y="' + (dy - cr - 18) + '" width="' + (dx - gx + 16) + '" height="' + (2 * cr + 36) + '" rx="40" fill="none" stroke="' + INK + '" stroke-width="3.5" stroke-dasharray="1 0"/>';
        dx += dgap;
      });
    }
    if (spec.write) o += ink(420.9, BDW.ys[2] + BDW.h / 2 + 26, spec.write, 76);
    var top = opt.full ? 0 : 40, b = beside(spec, 40, 595.28, 760, 70);
    return wrap([0, top, 841.89, 595.28 - top + b.h], o + b.svg, opt.label);
  }

  /* ---------------- Text alternative for every diagram ---------------- */
  function cubeList(str) {
    var c = { R: 0, Y: 0, B: 0 }; (str || '').split('').forEach(function (k) { if (c[k] !== undefined) c[k]++; });
    var parts = []; ['R', 'Y', 'B'].forEach(function (k) { if (c[k]) parts.push(CX.util.cubes(c[k], k)); });
    return parts.length ? parts.join(', ') : 'empty';
  }
  CX.describe = function (spec) {
    var d = [];
    switch (spec.type) {
      case 'tenframes':
        spec.frames.forEach(function (f, i) { var m = f.replace(/\./g, '').length; d.push('Ten frame ' + (i + 1) + ': ' + cubeList(f) + (m < 10 ? ', ' + (10 - m) + ' empty ' + (10 - m === 1 ? 'space' : 'spaces') : ', full') + '.'); });
        break;
      case 'ppw':
        [['left', 'First part'], ['right', 'Second part'], ['whole', 'Whole']].forEach(function (p) {
          var r = spec[p[0]] || {}, t = p[1] + ': ';
          if (r.cubes) t += cubeList(r.cubes); else if (r.write === '?') t += 'question mark, this is missing'; else if (r.write) t += 'the number ' + r.write + ' written in'; else t += 'empty';
          d.push(t + '.');
        });
        break;
      case 'tu':
        d.push('Tens space: ' + CX.util.cubes(spec.t, 'R') + '. Units space: ' + CX.util.cubes(spec.u, 'Y') + '. Cubes stand in towers of 5.');
        if (spec.newTen) d.push('The exchanged ten stands in its own tower in the Tens space.');
        if (spec.write) d.push('Digit boxes: tens ' + spec.write.t + ', units ' + spec.write.u + '.');
        break;
      case 'htu':
        d.push('Hundreds: ' + CX.util.cubes(spec.h, 'B') + '. Tens: ' + CX.util.cubes(spec.t, 'R') + '. Units: ' + CX.util.cubes(spec.u, 'Y') + '. Cubes stand in towers of 5.');
        if (spec.write) d.push('Digit boxes: ' + spec.write.h + ', ' + spec.write.t + ', ' + spec.write.u + '.');
        break;
    }
    if (spec.below) {
      var bl = [];
      if (spec.below.h) bl.push(CX.util.cubes(spec.below.h, 'B') + ' under Hundreds');
      if (spec.below.t) bl.push(CX.util.cubes(spec.below.t, 'R') + ' under Tens');
      if (spec.below.u) bl.push(CX.util.cubes(spec.below.u, 'Y') + ' under Units');
      d.push((spec.below.label || 'Waiting to be added') + ', below the board in line with the columns: ' + bl.join(', ') + '.');
    }
    switch (spec.type) {
      case 'array':
        var rows = (spec.rows || []).filter(function (r) { return r.length; });
        if (rows.length) d.push('Array grid: ' + rows.length + ' rows of ' + rows[0].length + ' cubes. ' + rows.map(function (r, i) { return 'Row ' + (i + 1) + ': ' + cubeList(r); }).join('. ') + '.');
        else d.push('Empty array grid, 6 columns and 8 rows.');
        if (spec.totals) d.push('Growing totals written after each row: ' + spec.rows.map(function (r, i) { return (i + 1) * r.length; }).join(', ') + '.');
        if (spec.groups) d.push((spec.groups.lines === false ? 'It is ' : 'Dashed marker lines split it into ') + spec.groups.count + ' equal groups of ' + spec.groups.rowsPer + (spec.groups.rowsPer === 1 ? ' row' : ' rows') + '.' + (spec.groups.ring ? ' A marker ring goes round the first ' + spec.groups.ring + (spec.groups.ring === 1 ? ' group' : ' groups') + ' (' + spec.groups.ring * spec.groups.rowsPer + (spec.groups.ring * spec.groups.rowsPer === 1 ? ' row).' : ' rows).') : ''));
        break;
      case 'bdw':
        var g = spec.build || [];
        d.push('Build: ' + (g.length ? g.map(cubeList).join(', then a gap, then ') : 'empty') + '.');
        if (spec.draw) {
          var all = spec.draw.groups.join(''), crossed = (all.match(/x/g) || []).length, shaded = (all.match(/f/g) || []).length;
          d.push('Draw: ' + all.length + ' circles in ' + spec.draw.groups.length + (spec.draw.groups.length === 1 ? ' group' : ' groups') + (crossed ? ', ' + crossed + ' crossed out' : '') + (shaded ? ', ' + shaded + ' shaded' : '') + '.');
        } else d.push('Draw: empty.');
        d.push('Write: ' + (spec.write || 'empty') + '.');
        break;
    }
    if (spec.beside && spec.beside.length) d.push((spec.besideLabel || 'Beside the board') + ': ' + cubeList(spec.beside.join('')) + '.');
    return d.join(' ');
  };

  var NAMES = { tenframes: 'Ten Frames board', ppw: 'Part–Part–Whole board', tu: 'Tens and Units board', htu: 'Hundreds, Tens and Units board', array: 'Array Grid board', bdw: 'Build, Draw, Write board' };

  CX.render = function (spec, opt) {
    opt = opt || {};
    opt.label = opt.label || (NAMES[spec.type] + '. ' + CX.describe(spec));
    switch (spec.type) {
      case 'tenframes': return tenframes(spec, opt);
      case 'ppw': return ppwBoard(spec, opt);
      case 'tu': return tuBoard(spec, opt);
      case 'htu': return htuBoard(spec, opt);
      case 'array': return arrayBoard(spec, opt);
      case 'bdw': return bdwBoard(spec, opt);
    }
    return '';
  };

  /* Empty boards, exactly as printed, for the board cards and landing pages. */
  CX.blankBoard = function (type, label) {
    var empty = {
      tenframes: { type: 'tenframes', frames: ['', '', ''] },
      ppw: { type: 'ppw', left: {}, right: {}, whole: {} },
      tu: { type: 'tu', t: 0, u: 0, write: null },
      htu: { type: 'htu', h: 0, t: 0, u: 0, write: null },
      array: { type: 'array', rows: [] },
      bdw: { type: 'bdw', build: [], draw: null, write: null }
    }[type];
    return CX.render(empty, { full: true, label: label || NAMES[type] });
  };
})(typeof window !== 'undefined' ? window : globalThis);
