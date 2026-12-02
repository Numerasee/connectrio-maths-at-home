/*
 * Connectrio Maths at Home — mathematical models.
 *
 * Every activity names a "model". A model has:
 *   gen(r)    -> params   : makes a new, valid example (used by "Try another example")
 *   build(p)  -> { v, d } : turns params into the text variables (v) and the diagrams (d)
 *
 * The SAME params feed the instructions, the diagrams and the parent answer, so they
 * can never disagree. Every generated example is checked against the cube inventory
 * and the physical size of the boards by CX.validate() (see tools/qa.js).
 */
(function (root) {
  'use strict';
  var CX = root.CX = root.CX || {};

  /* ---------- Physical facts about the wallet ---------- */
  var INV = { R: 10, Y: 10, B: 10 };
  CX.INVENTORY = INV;
  CX.CUBE_CM = 3.34; // 5 snapped cubes measure 16.7 cm
  CX.COLOUR_NAMES = { R: 'red', Y: 'yellow', B: 'blue' };
  CX.LIMITS = {
    tenFrameCells: 10,          // 2 rows x 5 cells, each cell 3.4 cm
    tenFrames: 3,
    ppwPart: 8,                 // part box 13.6 x 7.4 cm -> 4 x 2 cubes flat
    ppwWhole: 16,               // whole box 27.1 x 7.4 cm -> a ten as 5 x 2, then up to 3 x 2 more
    tuSpace: 12,                // building space 13.8 x 12.9 cm; cubes stand in towers of 5 (pictures)
    htuSpace: 6,                // building space 9.1 x 12.9 cm -> 2 x 3 cubes flat
    arrayRows: 8, arrayCols: 6, // grid cells are 3.3 cm
    bdwStripCm: 28.3,           // build strip inside 28.3 x 5.05 cm (one row of cubes)
    bdwMaxCubes: 8,
    bdwMinGapCm: 0.5
  };
  var L = CX.LIMITS;

  /* ---------- Random helpers (seedable for testing) ---------- */
  CX.rng = function (seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  function ri(r, a, b) { return a + Math.floor(r() * (b - a + 1)); }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }
  function rep(c, n) { return n > 0 ? new Array(n + 1).join(c) : ''; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
  function cubes(n, col) { return plural(n, (col ? CX.COLOUR_NAMES[col] + ' ' : '') + 'cube'); }
  function chunk(s, size) { var out = []; for (var i = 0; i < s.length; i += size) out.push(s.slice(i, i + size)); return out; }
  function digits(n) { return String(n).split('').map(Number); }
  CX.util = { ri: ri, pick: pick, rep: rep, plural: plural, cubes: cubes };

  /* Ten frames: fill frame 1 first, then frame 2, then frame 3. */
  function frames(seq) { var f = chunk(seq, 10); return f.length ? f : ['']; }

  /* Array colouring that respects 10 of each colour. Colour carries no maths
     meaning here; it just helps children see rows. */
  function colourArray(rows, cols) {
    var cyc = ['R', 'Y', 'B'];
    function ok(grid) {
      var c = { R: 0, Y: 0, B: 0 };
      grid.join('').split('').forEach(function (ch) { if (c[ch] !== undefined) c[ch]++; });
      return c.R <= INV.R && c.Y <= INV.Y && c.B <= INV.B;
    }
    var g = [], i;
    for (i = 0; i < rows; i++) g.push(rep(cyc[i % 3], cols));
    if (ok(g)) return g;
    g = [];
    for (i = 0; i < rows; i++) { var s = ''; for (var j = 0; j < cols; j++) s += cyc[j % 3]; g.push(s); }
    if (ok(g)) return g;
    var seq = rep('R', 10) + rep('Y', 10) + rep('B', 10);
    return chunk(seq.slice(0, rows * cols), cols);
  }
  CX.colourArray = colourArray;

  function arr(rows, cols, rowsList) { return { type: 'array', rows: rowsList || colourArray(rows, cols), rect: true }; }

  /* Factor pairs and what fits the 6 x 8 grid (either way round). */
  function factorPairs(n) {
    var out = [];
    for (var a = 1; a * a <= n; a++) if (n % a === 0) out.push([a, n / a]);
    return out;
  }
  function fits(a, b) { return (a <= L.arrayRows && b <= L.arrayCols) || (b <= L.arrayRows && a <= L.arrayCols); }
  /* rows x cols orientation that fits: prefer more rows than columns (portrait grid) */
  function orient(a, b) {
    var lo = Math.min(a, b), hi = Math.max(a, b);
    if (hi <= L.arrayRows && lo <= L.arrayCols) return [hi, lo];
    if (lo <= L.arrayRows && hi <= L.arrayCols) return [lo, hi];
    return null;
  }

  function bdwFits(groups) {
    var n = groups.join('').length;
    // gaps between groups, plus a small gap after the fifth cube of any group longer than 5
    var cm = n * CX.CUBE_CM + (groups.length - 1) * L.bdwMinGapCm + groups.filter(function (g) { return g.length > 5; }).length * L.bdwMinGapCm;
    return n <= L.bdwMaxCubes && cm <= L.bdwStripCm + 1e-9;
  }
  CX.bdwFits = bdwFits;

  var M = CX.models = {};

  /* ===================================================================
     BOARD 1 — TEN FRAMES
     =================================================================== */
  M.tf_make_number = {
    gen: function (r) { return { n: ri(r, 6, 9) }; },
    build: function (p) {
      var n = p.n, over = n - 5, dbl = Math.floor(n / 2), odd = n % 2;
      var five = 'one full row of five and ' + over + ' more';
      // another way: a block of pairs (a double), plus one more if the number is odd
      // odd: a block of pairs (red) and 1 more (yellow), e.g. 6 + 1; even: a double, top row red and bottom row yellow, e.g. 4 + 4
      var top = odd ? rep('R', dbl) + 'Y' : rep('R', dbl), alt = top + rep('.', 5 - top.length) + rep(odd ? 'R' : 'Y', dbl);
      var altCap = 'Another way: ' + (odd ? (2 * dbl) + ' red and 1 more yellow make ' + n : dbl + ' red and ' + dbl + ' yellow make ' + n) + ', without filling a row';
      return {
        v: { n: n, over: over, dbl: dbl, pairs: 2 * dbl, toTen: 10 - n, fiveRel: five, cubesN: cubes(n, 'R'),
             eqFive: '5 + ' + over + ' = ' + n, eqAlt: (odd ? (2 * dbl) + ' + 1' : dbl + ' + ' + dbl) + ' = ' + n },
        d: [
          { at: 'build', cap: n + ' is 5 and ' + over + ' more: a full row of 5 red and ' + over + ' yellow', spec: { type: 'tenframes', frames: [rep('R', 5) + rep('Y', over)] } },
          { at: 'explore', cap: altCap, spec: { type: 'tenframes', frames: [alt] } }
        ]
      };
    }
  };

  M.tf_spaces = {
    gen: function (r) { return { n: ri(r, 1, 9) }; },
    build: function (p) {
      var n = p.n, e = 10 - n;
      return {
        v: { n: n, empty: e, eq: n + ' + ' + e + ' = 10' },
        d: [{ at: 'build', cap: n + ' cubes and ' + e + ' empty spaces', spec: { type: 'tenframes', frames: [rep('B', n)] } }]
      };
    }
  };

  M.tf_make_ten = {
    gen: function (r) { return { a: ri(r, 1, 9) }; },
    build: function (p) {
      var a = p.a, b = 10 - a;
      return {
        v: { a: a, b: b, eq: a + ' + ' + b + ' = 10', eq2: b + ' + ' + a + ' = 10' },
        d: [
          { at: 'build', cap: a + ' red cubes. ' + b + ' spaces to fill', spec: { type: 'tenframes', frames: [rep('R', a)] } },
          { at: 'reveal', cap: a + ' red and ' + b + ' yellow make 10 (' + a + ' + ' + b + ' = 10)', spec: { type: 'tenframes', frames: [rep('R', a) + rep('Y', b)] } }
        ]
      };
    }
  };

  M.tf_teen = {
    gen: function (r) { return { n: ri(r, 11, 19) }; },
    build: function (p) {
      var n = p.n, o = n - 10;
      return {
        v: { n: n, ones: o, eq: n + ' = 10 + ' + o },
        d: [{ at: 'build', cap: 'A full ten frame and ' + o + ' more', spec: { type: 'tenframes', frames: [rep('R', 10), rep('Y', o)] } }]
      };
    }
  };

  M.tf_one_more_less = {
    gen: function (r) { return { n: ri(r, 2, 19) }; },
    build: function (p) {
      var n = p.n;
      function seq(k) { return k <= 10 ? rep('R', k) : rep('R', 10) + rep('Y', k - 10); }
      return {
        v: { n: n, more: n + 1, less: n - 1 },
        d: [
          { at: 'build', cap: n + ' cubes, with one blue cube ready beside the board', spec: { type: 'tenframes', frames: frames(seq(n)), beside: ['B'], besideLabel: 'Ready beside the board' } },
          { at: 'explore', cap: 'One more: ' + (n + 1), spec: { type: 'tenframes', frames: frames(seq(n) + 'B') } }
        ]
      };
    }
  };

  M.tf_cross_ten = {
    gen: function (r) { var a = ri(r, 6, 9); return { a: a, b: ri(r, 11 - a, 9) }; },
    build: function (p) {
      var a = p.a, b = p.b, fill = 10 - a, rest = b - fill, s = a + b;
      return {
        v: { a: a, b: b, fill: fill, rest: rest, sum: s,
             eq: a + ' + ' + b + ' = ' + s,
             eqBridge: a + ' + ' + fill + ' = 10', eqOver: '10 + ' + rest + ' = ' + s }, // one equals sign per sum
        d: [
          { at: 'build', cap: a + ' red cubes, with ' + b + ' yellow cubes ready', spec: { type: 'tenframes', frames: [rep('R', a), ''], beside: [rep('Y', b)], besideLabel: b + ' yellow cubes ready to add' } },
          { at: 'explore', cap: a + ' red + ' + b + ' yellow: ' + fill + ' yellow finish the first frame, ' + rest + ' go in the next', spec: { type: 'tenframes', frames: [rep('R', a) + rep('Y', fill), rep('Y', rest)] } }
        ]
      };
    }
  };

  M.tf_to_thirty = {
    gen: function (r) { return { n: ri(r, 11, 30) }; }, // teens and twenties
    build: function (p) {
      var n = p.n, t = Math.floor(n / 10), o = n % 10;
      var seq = rep('R', Math.min(n, 10)) + rep('Y', Math.min(Math.max(n - 10, 0), 10)) + rep('B', Math.max(n - 20, 0));
      return {
        v: { n: n, tens: t, ones: o, toThirty: 30 - n, eq: (t * 10) + ' + ' + o + ' = ' + n },
        d: [{ at: 'build', cap: n + ': ' + (t === 1 ? '1 full ten' : t + ' full tens') + (o ? ' and ' + o + ' more (' + (t * 10) + ' + ' + o + ')' : ''), spec: { type: 'tenframes', frames: frames(seq).concat(['', '']).slice(0, 3) } }] // always all three frames
      };
    }
  };

  M.tf_missing = {
    gen: function (r) { var t = ri(r, 11, 20); var a = ri(r, Math.max(3, t - 10), 10); return { a: a, total: t }; },
    build: function (p) {
      var a = p.a, t = p.total, b = t - a;
      var start = rep('R', a), done = rep('R', a) + rep('Y', b);
      return {
        v: { a: a, total: t, b: b, eqQ: a + ' + ? = ' + t, eq: a + ' + ' + b + ' = ' + t, eqSub: t + ' − ' + a + ' = ' + b },
        d: [
          { at: 'build', cap: a + ' red cubes. The target is ' + t, spec: { type: 'tenframes', frames: [start, ''] } },
          { at: 'reveal', cap: a + ' red and ' + b + ' yellow make ' + t, spec: { type: 'tenframes', frames: frames(done) } }
        ]
      };
    }
  };

  M.tf_easier = {
    gen: function (r) { var a = ri(r, 7, 9); return { a: a, b: ri(r, 11 - a, 9) }; },
    build: function (p) {
      var a = p.a, b = p.b, fill = 10 - a, rest = b - fill, s = a + b;
      return {
        v: { a: a, b: b, fill: fill, rest: rest, sum: s,
             eq: a + ' + ' + b + ' = ' + s, eqTen: '10 + ' + rest + ' = ' + s,
             eqComp: '10 + ' + b + ' − ' + fill + ' = ' + s },
        d: [
          { at: 'build', cap: a + ' red in frame 1, ' + b + ' yellow in frame 2', spec: { type: 'tenframes', frames: [rep('R', a), rep('Y', b)] } },
          { at: 'explore', cap: 'Move ' + fill + ' yellow up: now it shows 10 + ' + rest, spec: { type: 'tenframes', frames: [rep('R', a) + rep('Y', fill), rep('Y', rest)] } }
        ]
      };
    }
  };

  /* ===================================================================
     BOARD 2 — PART–PART–WHOLE
     Parts hold cubes. The whole is either built from the same cubes
     (moved down, parts empty) or written as a number — never both.
     =================================================================== */
  function ppw(left, right, whole, extra) {
    var s = { type: 'ppw', left: left || {}, right: right || {}, whole: whole || {} };
    for (var k in extra) s[k] = extra[k];
    return s;
  }

  M.ppw_split = {
    gen: function (r) { var w = ri(r, 4, 10); var a = ri(r, Math.max(1, w - 8), Math.min(8, w - 1)); return { whole: w, a: a }; },
    build: function (p) {
      var w = p.whole, a = p.a, b = w - a;
      return {
        v: { whole: w, a: a, b: b, eq: a + ' + ' + b + ' = ' + w, eqTake: w + ' − ' + a + ' = ' + b,
             // the rest of the fact family (a double like 3 + 3 has only one of each)
             famSwap: a === b ? '' : b + ' + ' + a + ' = ' + w, famTake: a === b ? '' : w + ' − ' + b + ' = ' + a },
        d: [
          { at: 'build', cap: w + ' cubes in the whole, all one colour, so your child decides how to split them', spec: ppw({}, {}, { cubes: rep('R', w) }) },
          { at: 'explore', cap: 'Split into ' + a + ' and ' + b + '. The whole, ' + w + ', is written in the Whole box', spec: ppw({ cubes: rep('R', a) }, { cubes: rep('R', b) }, { write: String(w) }) } // the same red cubes, moved up
        ]
      };
    }
  };

  M.ppw_combine = {
    gen: function (r) { var a = ri(r, 1, 6); return { a: a, b: ri(r, 1, Math.min(6, 10 - a)) }; },
    build: function (p) {
      var a = p.a, b = p.b, w = a + b;
      return {
        v: { a: a, b: b, whole: w, eq: a + ' + ' + b + ' = ' + w },
        d: [
          { at: 'build', cap: a + ' red in one part, ' + b + ' yellow in the other', spec: ppw({ cubes: rep('R', a) }, { cubes: rep('Y', b) }, {}) },
          { at: 'explore', cap: 'Pushed together: ' + w + ' cubes in the whole. The parts are written in the Part boxes', spec: ppw({ write: String(a) }, { write: String(b) }, { cubes: rep('R', a) + rep('Y', b) }) }
        ]
      };
    }
  };

  M.ppw_same_whole = {
    gen: function (r) { var w = ri(r, 5, 8); return { whole: w, a: ri(r, 2, w - 1) }; },
    build: function (p) {
      var w = p.whole, a = p.a, b = w - a;
      return {
        v: { whole: w, a: a, b: b, a2: a - 1, b2: b + 1, eq: a + ' + ' + b + ' = ' + w, eq2: (a - 1) + ' + ' + (b + 1) + ' = ' + w, ways: w + 1 },
        d: [
          { at: 'build', cap: a + ' red and ' + b + ' yellow make ' + w, spec: ppw({ cubes: rep('R', a) }, { cubes: rep('Y', b) }, { write: String(w) }) },
          { at: 'explore', cap: 'Move one red cube across: ' + (a - 1) + ' and ' + (b + 1) + ' still make ' + w, spec: ppw({ cubes: rep('R', a - 1) }, { cubes: rep('Y', b) + 'R' }, { write: String(w) }) }
        ]
      };
    }
  };

  M.ppw_missing_part = {
    // Bridge to 10: count on from the known part to 10, then on to the whole.
    gen: function (r) { var w = ri(r, 11, 15); var a = ri(r, Math.max(3, w - 8), 8); return { whole: w, a: a }; },
    build: function (p) {
      var w = p.whole, a = p.a, b = w - a, t = Math.max(0, 10 - a), over = b - t;
      return {
        v: { whole: w, a: a, b: b, toTen: t, over: over, eqQ: a + ' + ? = ' + w, eq: a + ' + ' + b + ' = ' + w, eqSub: w + ' − ' + a + ' = ' + b,
             eqTen: a + ' + ' + t + ' = 10', eqOver: '10 + ' + over + ' = ' + w, eqParts: t + ' + ' + over + ' = ' + b },
        d: [
          { at: 'build', cap: 'Whole ' + w + '. One part is ' + a + '. The other part is missing', spec: ppw({ cubes: rep('R', a) }, { write: '?' }, { write: String(w) }) },
          { at: 'explore', cap: 'Count on to 10 first: ' + a + ' + ' + t + ' = 10', spec: ppw({ cubes: rep('R', a) }, { cubes: rep('Y', t) }, { write: String(w) }, { partial: true }) }, // still counting on
          { at: 'reveal', cap: 'Then 10 + ' + over + ' = ' + w + '. The missing part is ' + t + ' + ' + over + ' = ' + b, spec: ppw({ cubes: rep('R', a) }, { cubes: rep('Y', b) }, { write: String(w) }) }
        ]
      };
    }
  };

  M.ppw_calc = {
    gen: function (r) { var a = ri(r, 2, 8); return { a: a, b: ri(r, 2, Math.min(8, 14 - a)) }; },
    build: function (p) {
      var a = p.a, b = p.b, w = a + b;
      return {
        v: { a: a, b: b, whole: w, eq: a + ' + ' + b + ' = ' + w, eq2: b + ' + ' + a + ' = ' + w, eq3: w + ' = ' + a + ' + ' + b },
        d: [{ at: 'build', cap: 'Parts ' + a + ' and ' + b + ', whole ' + w, spec: ppw({ cubes: rep('R', a) }, { cubes: rep('Y', b) }, { write: String(w) }) }]
      };
    }
  };

  M.ppw_fact_family = {
    gen: function (r) { var a = ri(r, 2, 8); var b = ri(r, 2, Math.min(8, 15 - a)); if (b === a) b = a === 8 ? 7 : a + 1; return { a: a, b: b }; },
    build: function (p) {
      var a = p.a, b = p.b, w = a + b;
      return {
        v: { a: a, b: b, whole: w, eq1: a + ' + ' + b + ' = ' + w, eq2: b + ' + ' + a + ' = ' + w, eq3: w + ' − ' + a + ' = ' + b, eq4: w + ' − ' + b + ' = ' + a },
        d: [
          { at: 'build', cap: 'Parts ' + a + ' and ' + b + ', whole ' + w, spec: ppw({ cubes: rep('R', a) }, { cubes: rep('Y', b) }, { write: String(w) }) },
          { at: 'explore', cap: 'Take the red part away: ' + w + ' − ' + a + ' = ' + b, spec: ppw({ write: '?' }, { cubes: rep('Y', b) }, { write: String(w) }) }
        ]
      };
    }
  };

  M.ppw_every_way = {
    gen: function (r) { return { whole: ri(r, 4, 8) }; },
    build: function (p) {
      var w = p.whole, list = [];
      for (var i = w; i >= 0; i--) list.push(i + ' + ' + (w - i));
      return {
        v: { whole: w, ways: w + 1, pairs: Math.floor(w / 2) + 1, list: list.join(', '), last: '0 + ' + w, w1: w - 1 },
        d: [
          { at: 'build', cap: 'Start with all ' + w + ' in one part: ' + w + ' + 0', spec: ppw({ cubes: rep('R', w) }, {}, { write: String(w) }) },
          { at: 'explore', cap: 'Move one cube: ' + (w - 1) + ' + 1', spec: ppw({ cubes: rep('R', w - 1) }, { cubes: 'R' }, { write: String(w) }) }
        ]
      };
    }
  };

  M.ppw_missing_any = {
    forms: ['? + b = w', 'a + ? = w', 'a + b = ?', 'w − ? = b', '? − a = b'],
    gen: function (r) { var a = ri(r, 3, 8); var b = ri(r, Math.max(2, 10 - a), 8); return { a: a, b: b, form: ri(r, 0, 4) }; },
    build: function (p) {
      var a = p.a, b = p.b, w = a + b, f = p.form, q, ans, spec;
      if (f === 0) { q = '? + ' + b + ' = ' + w; ans = a; spec = ppw({ write: '?' }, { cubes: rep('Y', b) }, { write: String(w) }); }
      else if (f === 1) { q = a + ' + ? = ' + w; ans = b; spec = ppw({ cubes: rep('R', a) }, { write: '?' }, { write: String(w) }); }
      else if (f === 2) { q = a + ' + ' + b + ' = ?'; ans = w; spec = ppw({ cubes: rep('R', a) }, { cubes: rep('Y', b) }, { write: '?' }); }
      else if (f === 3) { q = w + ' − ? = ' + b; ans = a; spec = ppw({ write: '?' }, { cubes: rep('Y', b) }, { write: String(w) }); }
      else { q = '? − ' + a + ' = ' + b; ans = w; spec = ppw({ cubes: rep('R', a) }, { cubes: rep('Y', b) }, { write: '?' }); }
      var missingIs = (ans === w) ? 'the whole' : 'a part';
      return {
        v: { a: a, b: b, whole: w, eqQ: q, ans: ans, eqA: q.replace('?', String(ans)), missingIs: missingIs },
        d: [{ at: 'build', cap: 'Show ' + q + ' on the board', spec: spec }]
      };
    }
  };

  /* Tenths: each cube is worth 0.1, so ten cubes make one whole. */
  function tenths(n) { return n % 10 === 0 ? String(n / 10) : (n / 10).toFixed(1); }
  M.ppw_decimal = {
    gen: function (r) {
      var a = ri(r, 2, 8);
      if (r() < 0.6) return { a: a, b: 10 - a };
      var b; do { b = ri(r, 2, 8); } while (a + b === 10);
      return { a: a, b: b };
    },
    build: function (p) {
      var a = p.a, b = p.b, w = a + b, da = tenths(a), db = tenths(b), dw = tenths(w);
      var wholeNote = w === 10 ? 'Ten tenths make exactly one whole: 1.' : w > 10 ? 'That is more than ten tenths, so it is one whole and ' + tenths(w - 10) + ' more: ' + dw + '.' : 'That is fewer than ten tenths, so it is less than one whole: ' + dw + '.';
      return {
        v: { a: a, b: b, w: w, da: da, db: db, dw: dw, toOne: tenths(Math.max(0, 10 - a)), wholeNote: wholeNote,
             eq: da + ' + ' + db + ' = ' + dw, eqSub: dw + ' − ' + da + ' = ' + db, eqFrac: a + '/10 + ' + b + '/10 = ' + w + '/10' },
        d: [
          { at: 'build', cap: a + ' red cubes (' + da + ') and ' + b + ' yellow cubes (' + db + '). Each cube is worth 0.1', spec: ppw({ cubes: rep('R', a) }, { cubes: rep('Y', b) }, { write: '?' }, { unit: 0.1 }) },
          { at: 'explore', cap: 'Pushed together: ' + w + ' tenths. The parts are written as decimals', spec: ppw({ write: da }, { write: db }, { cubes: rep('R', a) + rep('Y', b) }, { unit: 0.1 }) },
          { at: 'reveal', cap: da + ' + ' + db + ' = ' + dw, spec: ppw({ cubes: rep('R', a) }, { cubes: rep('Y', b) }, { write: dw }, { unit: 0.1 }) }
        ]
      };
    }
  };

  /* Percentages: ten cubes are the whole (100%), so each cube is 10%. */
  M.ppw_percent = {
    gen: function (r) { var a = ri(r, 2, 8); return { a: a, b: 10 - a }; },
    build: function (p) {
      var a = p.a, b = p.b, pa = a * 10, pb = b * 10;
      return {
        v: { a: a, b: b, pa: pa, pb: pb, eq: pa + '% + ' + pb + '% = 100%', eqQ: pa + '% + ?% = 100%', eqSub: '100% − ' + pa + '% = ' + pb + '%',
             eqDec: tenths(a) + ' + ' + tenths(b) + ' = 1', eqFrac: a + '/10 + ' + b + '/10 = 1', da: tenths(a), db: tenths(b) },
        d: [
          { at: 'build', cap: 'The whole is 100%. One part is ' + a + ' red cubes. The other part is missing', spec: ppw({ cubes: rep('R', a) }, { write: '?' }, { write: '100%' }, { unit: 10 }) },
          { at: 'reveal', cap: pa + '% + ' + pb + '% = 100%', spec: ppw({ cubes: rep('R', a) }, { cubes: rep('Y', b) }, { write: '100%' }, { unit: 10 }) }
        ]
      };
    }
  };

  M.ppw_story = {
    gen: function (r) { var a = ri(r, 2, 8); return { a: a, b: ri(r, 2, 8) }; },
    build: function (p) {
      var a = p.a, b = p.b, w = a + b;
      return {
        v: { a: a, b: b, whole: w, eq1: a + ' + ' + b + ' = ' + w, eq3: w + ' − ' + a + ' = ' + b, eq4: w + ' − ' + b + ' = ' + a },
        d: [{ at: 'build', cap: 'Parts ' + a + ' and ' + b + ', whole ' + w, spec: ppw({ cubes: rep('R', a) }, { cubes: rep('Y', b) }, { write: String(w) }) }]
      };
    }
  };

  /* ===================================================================
     BOARD 3 — TENS AND UNITS (red = ten, yellow = one)
     =================================================================== */
  function tu(t, u, write, extra) {
    var s = { type: 'tu', t: t, u: u, write: write === false ? null : (write || { t: String(t), u: String(u) }) };
    for (var k in extra) s[k] = extra[k];
    return s;
  }
  function tuBeside(n) { var d = digits(n).length === 2 ? digits(n) : [0, n]; return [rep('R', d[0]), rep('Y', d[1])].filter(Boolean); }

  M.tu_build = {
    gen: function (r) { return { n: ri(r, 2, 6) * 10 + ri(r, 1, 9) }; },
    build: function (p) {
      var n = p.n, t = Math.floor(n / 10), u = n % 10;
      return {
        v: { n: n, t: t, u: u, tv: t * 10, eq: (t * 10) + ' + ' + u + ' = ' + n },
        d: [{ at: 'build', cap: n + ': ' + t + ' red (tens) and ' + u + ' yellow (units)', spec: tu(t, u) }]
      };
    }
  };

  M.tu_read = {
    gen: function (r) { return { n: ri(r, 1, 9) * 10 + ri(r, 0, 9) }; },
    build: function (p) {
      var n = p.n, t = Math.floor(n / 10), u = n % 10;
      return {
        v: { n: n, t: t, u: u, tv: t * 10 },
        d: [
          { at: 'build', cap: t + ' red and ' + u + ' yellow. Digit boxes empty', spec: tu(t, u, { t: '?', u: '?' }) },
          { at: 'reveal', cap: 'The number is ' + n, spec: tu(t, u) }
        ]
      };
    }
  };

  M.tu_teen = {
    gen: function (r) { return { n: ri(r, 11, 19) }; },
    build: function (p) {
      var n = p.n, u = n - 10;
      return {
        v: { n: n, u: u, eq: n + ' = 10 + ' + u },
        d: [{ at: 'build', cap: n + ': 1 red (one ten) and ' + u + ' yellow', spec: tu(1, u) }]
      };
    }
  };

  M.tu_exchange = {
    // the units and the cubes added make 10 in different ways (6 + 4, 3 + 7…), to practise number bonds to 10
    gen: function (r) { return { t: ri(r, 1, 8), u: ri(r, 1, 9) }; },
    build: function (p) {
      var t = p.t, u = p.u === undefined ? 9 : p.u, k = 10 - u, n = t * 10 + u;
      return {
        v: { n: n, t: t, u: u, k: k, t1: t + 1, after: n + k, eqBond: u + ' + ' + k + ' = 10', eq: n + ' + ' + k + ' = ' + (n + k) },
        d: [
          { at: 'build', cap: n + ', with ' + k + ' more yellow ' + (k === 1 ? 'cube' : 'cubes') + ' ready', spec: tu(t, u, null, { beside: [rep('Y', k)], besideLabel: k === 1 ? '1 more unit' : k + ' more units' }) },
          { at: 'explore', cap: u + ' and ' + k + ' make 10 units. 10 yellow units are the same as 1 red ten. The units place can only show one digit, 0 to 9, so swap them', spec: tu(t, 10, false) },
          { at: 'explore', cap: 'Swap the 10 yellow units for 1 red ten. Now it is ' + (t + 1) + ' tens and 0 units, which we write as ' + (n + k), spec: tu(t + 1, 0) }
        ]
      };
    }
  };

  M.tu_compare = {
    gen: function (r) {
      for (;;) {
        var a = ri(r, 11, 89), b = ri(r, 11, 89);
        var ta = Math.floor(a / 10), tb = Math.floor(b / 10), ua = a % 10, ub = b % 10;
        if (a !== b && ta + tb <= 10 && ua + ub <= 10 && a % 10 !== 0 && b % 10 !== 0) return { a: a, b: b };
      }
    },
    build: function (p) {
      var a = p.a, b = p.b, big = Math.max(a, b), small = Math.min(a, b);
      var ta = Math.floor(a / 10), tb = Math.floor(b / 10);
      var why = ta !== tb ? big + ' has more tens (' + Math.floor(big / 10) + ' tens compared with ' + Math.floor(small / 10) + ')'
        : 'both have ' + ta + ' tens, so we compare the units: ' + (big % 10) + ' units is more than ' + (small % 10);
      return {
        v: { a: a, b: b, big: big, small: small, why: why, eqGt: big + ' > ' + small, eqLt: small + ' < ' + big },
        d: [{ at: 'build', cap: a + ' on the board, ' + b + ' built beside it', spec: tu(ta, a % 10, null, { beside: tuBeside(b), besideLabel: b + ' beside the board (red tens, yellow units)' }) }]
      };
    }
  };

  M.tu_swap = {
    gen: function (r) {
      for (;;) { var x = ri(r, 1, 8), y = ri(r, 1, 8); if (x !== y && x + y <= 10) return { x: x, y: y }; }
    },
    build: function (p) {
      var x = p.x, y = p.y, a = x * 10 + y, b = y * 10 + x, big = Math.max(a, b), small = Math.min(a, b);
      return {
        v: { x: x, y: y, a: a, b: b, big: big, small: small, diff: big - small, eqDiff: big + ' − ' + small + ' = ' + (big - small), eqGt: big + ' > ' + small },
        d: [{ at: 'build', cap: a + ' on the board, ' + b + ' beside it', spec: tu(x, y, null, { beside: tuBeside(b), besideLabel: b + ' beside the board' }) }]
      };
    }
  };

  M.tu_add_exchange = {
    gen: function (r) {
      for (;;) {
        var ua = ri(r, 1, 9), ub = 10 - ua, ta = ri(r, 1, 6), tb = ri(r, 0, 4);
        if (ta + tb <= 8) return { a: ta * 10 + ua, b: tb * 10 + ub };
      }
    },
    build: function (p) {
      var a = p.a, b = p.b, ta = Math.floor(a / 10), tb = Math.floor(b / 10), s = a + b, t = ta + tb;
      return {
        v: { a: a, b: b, sum: s, ua: a % 10, ub: b % 10, t: t, t1: t + 1, eq: a + ' + ' + b + ' = ' + s,
             tensAdd: tb ? ((ta + 1) * 10) + ' + ' + (tb * 10) + ' = ' + s : '' },
        // units first, then swap, then the tens (the order of a written column sum); the number being
        // added waits below the board in the same columns, and the exchanged ten gets its own tower
        d: [
          { at: 'build', cap: a + ' on the board. ' + b + ' below it, in the same columns', spec: tu(ta, a % 10, false, { below: { t: tb, u: b % 10 } }) },
          { at: 'explore', cap: 'Units first: ' + (a % 10) + ' and ' + (b % 10) + ' make 10 units', spec: tu(ta, 10, false, tb ? { below: { t: tb, u: 0 } } : {}) },
          { at: 'explore', cap: 'Swap the 10 units for 1 ten. Put it in the tens place in its own tower', spec: tu(ta, 0, false, tb ? { newTen: 1, below: { t: tb, u: 0 } } : { newTen: 1 }) },
          { at: 'explore', cap: 'Then the tens: ' + (t + 1) + ' tens and 0 units make ' + s, spec: tu(t, 0, { t: String(t + 1), u: '0' }, { newTen: 1 }) }
        ]
      };
    }
  };

  M.tu_sub_exchange = {
    gen: function (r) {
      var ta = ri(r, 2, 9), tb = ri(r, 0, ta - 1), ub = ri(r, 1, 9);
      return { a: ta * 10, b: tb * 10 + ub };
    },
    build: function (p) {
      var a = p.a, b = p.b, ta = a / 10, tb = Math.floor(b / 10), ub = b % 10, d = a - b;
      return {
        v: { a: a, b: b, diff: d, ta: ta, ta1: ta - 1, tb: tb, ub: ub, eq: a + ' − ' + b + ' = ' + d },
        d: [
          { at: 'build', cap: a + ': ' + ta + ' red, no yellow', spec: tu(ta, 0) },
          { at: 'explore', cap: 'Exchange 1 ten for 10 units: still ' + a, spec: tu(ta - 1, 10, false) },
          { at: 'explore', cap: 'Take away ' + b + ': ' + d + ' is left', spec: tu(ta - 1 - tb, 10 - ub) }
        ]
      };
    }
  };

  /* Clue engine: clues are only accepted if exactly one number fits them all. */
  function clueSolve(answer, pool, domain, r, maxClues) {
    for (var attempt = 0; attempt < 200; attempt++) {
      var chosen = [], rest = pool.slice();
      while (rest.length && chosen.length < maxClues) {
        var c = rest.splice(Math.floor(r() * rest.length), 1)[0];
        chosen.push(c);
        var fits = domain.filter(function (n) { return chosen.every(function (cl) { return cl.f(n); }); });
        if (fits.length === 1 && fits[0] === answer && chosen.length >= 2) return chosen.map(function (cl) { return cl.t; });
      }
    }
    return null;
  }
  CX.clueSolve = clueSolve;
  function range(a, b) { var o = []; for (var i = a; i <= b; i++) o.push(i); return o; }

  function tuClues(n) {
    var t = Math.floor(n / 10), u = n % 10, s = t + u, pool = [];
    pool.push({ t: 'My digits add up to ' + s + '.', f: function (m) { return Math.floor(m / 10) + m % 10 === s; } });
    if (t > u) pool.push({ t: 'My tens digit is ' + (t - u) + ' more than my units digit.', f: function (m) { return Math.floor(m / 10) - m % 10 === t - u; } });
    if (u > t) pool.push({ t: 'My units digit is ' + (u - t) + ' more than my tens digit.', f: function (m) { return m % 10 - Math.floor(m / 10) === u - t; } });
    if (u === t) pool.push({ t: 'Both my digits are the same.', f: function (m) { return Math.floor(m / 10) === m % 10; } });
    pool.push({ t: 'I am ' + (n % 2 ? 'an odd' : 'an even') + ' number.', f: function (m) { return m % 2 === n % 2; } });
    var lo = Math.floor(n / 10) * 10;
    pool.push({ t: 'I am between ' + lo + ' and ' + (lo + 10) + '.', f: function (m) { return m > lo && m < lo + 10; } });
    pool.push({ t: 'You need ' + s + ' cubes to build me on the Tens and Units board.', f: function (m) { return Math.floor(m / 10) + m % 10 === s; } });
    if (t + u <= 12) pool.push({ t: 'I have ' + t + ' tens.', f: function (m) { return Math.floor(m / 10) === t; } });
    return pool;
  }

  M.tu_mystery = {
    gen: function (r) {
      for (;;) {
        var n = ri(r, 12, 98); if (n % 10 === 0) continue;
        var seed = ri(r, 1, 999999);
        if (clueSolve(n, tuClues(n), range(10, 99), CX.rng(seed), 3)) return { n: n, seed: seed };
      }
    },
    build: function (p) {
      var n = p.n, t = Math.floor(n / 10), u = n % 10;
      var clues = clueSolve(n, tuClues(n), range(10, 99), CX.rng(p.seed || 1), 3) || ['I have ' + t + ' tens and ' + u + ' units.'];
      return {
        v: { n: n, t: t, u: u, clues: clues.join(' '), clue1: clues[0], clue2: clues[1] || '', clue3: clues[2] || '' },
        d: [{ at: 'reveal', cap: 'The mystery number is ' + n, spec: tu(t, u) }],
        list: { clues: clues }
      };
    }
  };

  /* ===================================================================
     BOARD 4 — HUNDREDS, TENS AND UNITS (blue = 100, red = 10, yellow = 1)
     Each building space fits 6 cubes flat (2 across x 3 down), so
     examples use digits 0–6. Exchanges use the table beside the board.
     =================================================================== */
  function htu(n, write, extra) {
    var d = digits(n);
    var s = { type: 'htu', h: d[0], t: d[1], u: d[2], write: write === false ? null : (write || { h: String(d[0]), t: String(d[1]), u: String(d[2]) }) };
    for (var k in extra) s[k] = extra[k];
    return s;
  }
  function d16(r) { return ri(r, 1, 6); }
  function htuParts(n) { var d = digits(n); return { h: d[0], t: d[1], u: d[2], hv: d[0] * 100, tv: d[1] * 10, uv: d[2] }; }

  M.htu_build = {
    gen: function (r) { return { n: d16(r) * 100 + d16(r) * 10 + d16(r) }; },
    build: function (p) {
      var x = htuParts(p.n);
      return {
        v: { n: p.n, h: x.h, t: x.t, u: x.u, hv: x.hv, tv: x.tv, cubesTotal: x.h + x.t + x.u, eq: x.hv + ' + ' + x.tv + ' + ' + x.u + ' = ' + p.n },
        d: [{ at: 'build', cap: p.n + ': ' + x.h + ' blue, ' + x.t + ' red, ' + x.u + ' yellow', spec: htu(p.n) }]
      };
    }
  };

  M.htu_read = {
    gen: function (r) { return { n: d16(r) * 100 + ri(r, 0, 6) * 10 + d16(r) }; },
    build: function (p) {
      var x = htuParts(p.n);
      return {
        v: { n: p.n, h: x.h, t: x.t, u: x.u },
        d: [
          { at: 'build', cap: x.h + ' blue, ' + x.t + ' red, ' + x.u + ' yellow. Digit boxes empty', spec: htu(p.n, { h: '?', t: '?', u: '?' }) },
          { at: 'reveal', cap: 'The number is ' + p.n, spec: htu(p.n) }
        ]
      };
    }
  };

  M.htu_value = {
    gen: function (r) { var a = d16(r), b; do { b = d16(r); } while (b === a); return { n: a * 100 + b * 10 + a }; },
    build: function (p) {
      var x = htuParts(p.n);
      return {
        v: { n: p.n, h: x.h, t: x.t, u: x.u, hv: x.hv, tv: x.tv, uv: x.uv, eq: x.hv + ' + ' + x.tv + ' + ' + x.uv + ' = ' + p.n },
        d: [{ at: 'build', cap: p.n + ': the digit ' + x.h + ' appears twice', spec: htu(p.n) }]
      };
    }
  };

  M.htu_zero = {
    gen: function (r) { var h = d16(r), u; do { u = d16(r); } while (u === h); return { h: h, u: u }; },
    build: function (p) {
      var a = p.h * 100 + p.u, b = p.h * 100 + p.u * 10, wrong = p.h * 10 + p.u;
      return {
        v: { n: a, n2: b, h: p.h, u: p.u, wrong: wrong, eq: (p.h * 100) + ' + 0 + ' + p.u + ' = ' + a, eq2: (p.h * 100) + ' + ' + (p.u * 10) + ' + 0 = ' + b },
        d: [
          { at: 'build', cap: a + ': no red cubes, and a 0 in the tens box', spec: htu(a) },
          { at: 'explore', cap: b + ': the same digits in different places', spec: htu(b) }
        ]
      };
    }
  };

  M.htu_arrange = {
    gen: function (r) { var s = [1, 2, 3, 4, 5, 6], o = []; while (o.length < 3) o.push(s.splice(ri(r, 0, s.length - 1), 1)[0]); return { d: o }; },
    build: function (p) {
      var d = p.d, perms = [];
      [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].forEach(function (ix) { perms.push(d[ix[0]] * 100 + d[ix[1]] * 10 + d[ix[2]]); });
      perms.sort(function (a, b) { return b - a; });
      var first = d[0] * 100 + d[1] * 10 + d[2];
      return {
        v: { d1: d[0], d2: d[1], d3: d[2], first: first, count: 6, list: perms.join(', '), big: perms[0], small: perms[5] },
        d: [{ at: 'build', cap: 'First arrangement: ' + first, spec: htu(first) }]
      };
    }
  };

  M.htu_partition = {
    gen: function (r) { return { n: d16(r) * 100 + d16(r) * 10 + d16(r) }; },
    build: function (p) {
      var x = htuParts(p.n), tensAll = x.h * 10 + x.t;
      return {
        v: { n: p.n, h: x.h, t: x.t, u: x.u, hv: x.hv, tv: x.tv, eq: x.hv + ' + ' + x.tv + ' + ' + x.u + ' = ' + p.n, tensAll: tensAll, eqAlt: (x.hv - 100) + ' + ' + (x.tv + 100) + ' + ' + x.u + ' = ' + p.n },
        d: [{ at: 'build', cap: p.n + ' partitioned: ' + x.hv + ', ' + x.tv + ' and ' + x.u, spec: htu(p.n) }]
      };
    }
  };

  M.htu_exchange = {
    gen: function (r) {
      if (r() < 0.5) { return { kind: 'up', n: d16(r) * 100 + ri(r, 0, 5) * 10 + ri(r, 4, 6) }; }
      return { kind: 'down', n: d16(r) * 100 + ri(r, 1, 6), k: ri(r, 1, 4) };
    },
    build: function (p) {
      var x = htuParts(p.n);
      if (p.kind === 'up') {
        var add = 10 - x.u, res = p.n + add;
        return {
          v: { n: p.n, h: x.h, t: x.t, u: x.u, add: add, res: res, from: 'units', to: 'ten', eq: p.n + ' + ' + add + ' = ' + res, sumQ: p.n + ' + ' + add + ' = ?',
               story: 'Add ' + add + ' more units to ' + p.n + '. Now there are ten units, so exchange them for one ten.' },
          d: [
            { at: 'build', cap: p.n + ', with ' + add + ' more yellow cubes ready', spec: htu(p.n, null, { beside: [rep('Y', add)], besideLabel: add + ' more units' }) },
            { at: 'explore', cap: 'Gather the ten units beside the board', spec: htu(x.h * 100 + x.t * 10, false, { u: 0, beside: [rep('Y', 10)], besideLabel: 'Ten units in two rows of five', besidePart: true }) },
            { at: 'explore', cap: 'Exchanged for one ten: ' + res, spec: htu(res) }
          ]
        };
      }
      var after = p.n - p.k * 10;
      return {
        v: { n: p.n, h: x.h, t: x.t, u: x.u, k: p.k, kv: p.k * 10, res: after, h1: x.h - 1, left: 10 - p.k, from: 'hundred', to: 'tens', eq: p.n + ' − ' + (p.k * 10) + ' = ' + after, sumQ: p.n + ' − ' + (p.k * 10) + ' = ?',
             story: 'Take ' + (p.k * 10) + ' away from ' + p.n + '. There are no tens, so exchange one hundred for ten tens first.' },
        d: [
          { at: 'build', cap: p.n + ': no tens to take away', spec: htu(p.n) },
          { at: 'explore', cap: 'Exchange 1 hundred for 10 tens (beside the board): still ' + p.n, spec: htu(p.n, false, { h: x.h - 1, t: 0, beside: [rep('R', 10)], besideLabel: 'Ten tens in two rows of five', besidePart: true }) },
          { at: 'explore', cap: 'Take away ' + p.k + ' tens: ' + after + ' is left', spec: htu(p.n, false, { h: x.h - 1, t: 0, beside: [rep('R', 10 - p.k)], besideLabel: (10 - p.k) + ' tens left beside the board', besidePart: true }) }
        ]
      };
    }
  };

  M.htu_biggest = {
    gen: function (r) {
      var s = [0, 1, 2, 3, 4, 5, 6], o = [];
      var withZero = r() < 0.5;
      if (withZero) { o.push(0); s.splice(0, 1); } else s.splice(0, 1);
      while (o.length < 3) o.push(s.splice(ri(r, 0, s.length - 1), 1)[0]);
      return { d: o };
    },
    build: function (p) {
      var d = p.d.slice().sort(function (a, b) { return b - a; });
      var big = d[0] * 100 + d[1] * 10 + d[2];
      var asc = p.d.slice().sort(function (a, b) { return a - b; });
      var small;
      if (asc[0] === 0) small = asc[1] * 100 + 0 * 10 + asc[2];
      else small = asc[0] * 100 + asc[1] * 10 + asc[2];
      var hasZero = p.d.indexOf(0) >= 0;
      return {
        v: { d1: p.d[0], d2: p.d[1], d3: p.d[2], big: big, small: small, diff: big - small, eqDiff: big + ' − ' + small + ' = ' + (big - small),
             zeroNote: hasZero ? 'Zero cannot go in the hundreds place, or the number would only have two digits. So the smallest number starts with the next smallest digit and puts the zero in the tens place.' : 'Put the smallest digit in the hundreds place, then the next smallest in the tens place.' },
        d: [
          { at: 'reveal', cap: 'Biggest: ' + big, spec: htu(big) },
          { at: 'reveal', cap: 'Smallest: ' + small, spec: htu(small) }
        ]
      };
    }
  };

  function htuClues(n) {
    var d = digits(n), h = d[0], t = d[1], u = d[2], s = h + t + u, pool = [];
    function D(m) { return digits(m); }
    pool.push({ t: 'You need exactly ' + s + ' cubes to build me.', f: function (m) { var e = D(m); return e[0] + e[1] + e[2] === s; } });
    pool.push({ t: 'I am between ' + (h * 100) + ' and ' + (h * 100 + 100) + '.', f: function (m) { return m > h * 100 && m < h * 100 + 100; } });
    if (t === 0) pool.push({ t: 'I have no tens.', f: function (m) { return D(m)[1] === 0; } });
    else pool.push({ t: 'My tens digit is ' + t + '.', f: function (m) { return D(m)[1] === t; } });
    if (h > u) pool.push({ t: 'My hundreds digit is ' + (h - u) + ' more than my units digit.', f: function (m) { var e = D(m); return e[0] - e[2] === h - u; } });
    if (u > h) pool.push({ t: 'My units digit is ' + (u - h) + ' more than my hundreds digit.', f: function (m) { var e = D(m); return e[2] - e[0] === u - h; } });
    if (u === h) pool.push({ t: 'My hundreds digit and units digit are the same.', f: function (m) { var e = D(m); return e[0] === e[2]; } });
    if (u === 2 * t && t > 0) pool.push({ t: 'My units digit is double my tens digit.', f: function (m) { var e = D(m); return e[2] === 2 * e[1]; } });
    pool.push({ t: 'I am ' + (n % 2 ? 'odd' : 'even') + '.', f: function (m) { return m % 2 === n % 2; } });
    pool.push({ t: 'I have ' + (h * 10 + t) + ' tens altogether.', f: function (m) { return Math.floor(m / 10) === h * 10 + t; } });
    return pool;
  }

  M.htu_mystery = {
    gen: function (r) {
      for (;;) {
        var n = d16(r) * 100 + ri(r, 0, 6) * 10 + ri(r, 0, 6);
        var seed = ri(r, 1, 999999);
        if (clueSolve(n, htuClues(n), range(100, 999), CX.rng(seed), 4)) return { n: n, seed: seed };
      }
    },
    build: function (p) {
      var x = htuParts(p.n);
      var clues = clueSolve(p.n, htuClues(p.n), range(100, 999), CX.rng(p.seed || 1), 4) || ['I have ' + x.h + ' hundreds, ' + x.t + ' tens and ' + x.u + ' units.'];
      return {
        v: { n: p.n, h: x.h, t: x.t, u: x.u, clues: clues.join(' ') },
        d: [{ at: 'reveal', cap: 'The mystery number is ' + p.n, spec: htu(p.n) }],
        list: { clues: clues }
      };
    }
  };

  /* ===================================================================
     BOARD 5 — ARRAY GRID (6 columns x 8 rows)
     =================================================================== */
  M.arr_rows = {
    gen: function (r) { return { rows: ri(r, 2, 4), cols: ri(r, 2, 5) }; },
    build: function (p) {
      var n = p.rows * p.cols;
      return {
        v: { rows: p.rows, cols: p.cols, total: n, eq: p.rows + ' × ' + p.cols + ' = ' + n, add: new Array(p.rows + 1).join(p.cols + ' + ').slice(0, -3) + ' = ' + n },
        d: [{ at: 'build', cap: p.rows + ' rows of ' + p.cols, spec: arr(p.rows, p.cols) }]
      };
    }
  };

  M.arr_count_groups = {
    gen: function (r) { var c = pick(r, [2, 5, 3]); var maxR = Math.min(8, Math.floor(30 / c)); if (c === 5) maxR = 6; return { cols: c, rows: ri(r, 3, Math.min(maxR, c === 2 ? 8 : 6)) }; },
    build: function (p) {
      var seq = [], i;
      for (i = 1; i <= p.rows; i++) seq.push(i * p.cols);
      var n = p.rows * p.cols;
      return {
        v: { rows: p.rows, cols: p.cols, total: n, count: seq.join(', '), eq: p.rows + ' × ' + p.cols + ' = ' + n },
        d: [{ at: 'build', cap: p.rows + ' rows of ' + p.cols + '. Count ' + p.cols + ', ' + (2 * p.cols) + ', ' + (3 * p.cols) + '…', spec: arr(p.rows, p.cols) }]
      };
    }
  };

  M.arr_rectangle = {
    gen: function (r) { return { n: pick(r, [4, 6, 8, 9, 10, 12, 14, 15]) }; },
    build: function (p) {
      var n = p.n, opts = [];
      factorPairs(n).forEach(function (fp) { if (fp[0] > 1 && orient(fp[0], fp[1])) opts.push(fp[0] + ' rows of ' + fp[1] + (fp[0] !== fp[1] ? ' (or ' + fp[1] + ' rows of ' + fp[0] + ')' : '')); });
      var fp = factorPairs(n).filter(function (q) { return q[0] > 1 && orient(q[0], q[1]); }).pop();
      var o = orient(fp[0], fp[1]);
      return {
        v: { n: n, options: opts.join('; '), one: fp[0] + ' × ' + fp[1] + ' = ' + n },
        d: [
          { at: 'build', cap: n + ' cubes ready beside the board', spec: { type: 'array', rows: [], beside: chunk(rep('R', Math.min(n, 10)) + rep('Y', Math.max(0, n - 10)), 10), besideLabel: n + ' cubes' } },
          { at: 'reveal', cap: 'One rectangle: ' + o[0] + ' rows of ' + o[1], spec: arr(o[0], o[1]) }
        ]
      };
    }
  };

  M.arr_turn = {
    gen: function (r) { var a = ri(r, 2, 5), b; do { b = ri(r, 2, 6); } while (b === a); return { a: a, b: b }; },
    build: function (p) {
      var a = p.a, b = p.b, n = a * b;
      return {
        v: { a: a, b: b, total: n, eq1: a + ' × ' + b + ' = ' + n, eq2: b + ' × ' + a + ' = ' + n },
        d: [
          { at: 'build', cap: a + ' rows of ' + b, spec: arr(a, b) },
          { at: 'explore', cap: 'Turned around: ' + b + ' rows of ' + a, spec: arr(b, a) }
        ]
      };
    }
  };

  M.arr_same_number = {
    gen: function (r) { return { n: pick(r, [12, 18, 20, 24]) }; },
    build: function (p) {
      var n = p.n, fitList = [], noFit = [];
      factorPairs(n).forEach(function (fp) { (orient(fp[0], fp[1]) ? fitList : noFit).push(fp[0] + ' × ' + fp[1]); });
      var o = orient.apply(null, factorPairs(n).filter(function (fp) { return orient(fp[0], fp[1]); })[0]);
      return {
        v: { n: n, fitList: fitList.join(', '), noFit: noFit.join(', '), fitCount: fitList.length },
        d: [{ at: 'build', cap: 'One rectangle for ' + n + ': ' + o[0] + ' rows of ' + o[1], spec: arr(o[0], o[1]) }]
      };
    }
  };

  M.arr_share = {
    gen: function (r) { var g = ri(r, 2, 5); var k = ri(r, 2, Math.min(6, Math.floor(24 / g))); return { g: g, k: k }; },
    build: function (p) {
      var n = p.g * p.k;
      var pile = rep('R', Math.min(n, 10)) + rep('Y', Math.min(Math.max(n - 10, 0), 10)) + rep('B', Math.max(n - 20, 0));
      return {
        v: { n: n, g: p.g, k: p.k, eq: n + ' ÷ ' + p.g + ' = ' + p.k, eq2: n + ' ÷ ' + p.k + ' = ' + p.g, eqM: p.g + ' × ' + p.k + ' = ' + n },
        d: [
          { at: 'build', cap: n + ' cubes ready to share', spec: { type: 'array', rows: [], beside: chunk(pile, 10), besideLabel: n + ' cubes to share' } },
          { at: 'reveal', cap: n + ' shared into ' + p.g + ' rows: ' + p.k + ' in each', spec: arr(p.g, p.k) }
        ]
      };
    }
  };

  M.arr_factors = {
    gen: function (r) { return { n: pick(r, [12, 16, 18, 20, 24, 30]) }; },
    build: function (p) {
      var n = p.n, all = [], fit = [], nofit = [];
      factorPairs(n).forEach(function (fp) { all.push(fp[0] + ' × ' + fp[1]); (orient(fp[0], fp[1]) ? fit : nofit).push(fp[0] + ' × ' + fp[1]); });
      var factors = []; for (var i = 1; i <= n; i++) if (n % i === 0) factors.push(i);
      var o = orient.apply(null, factorPairs(n).filter(function (fp) { return orient(fp[0], fp[1]); }).pop());
      return {
        v: { n: n, all: all.join(', '), fit: fit.join(', '), nofit: nofit.join(', ') || 'none', factors: factors.join(', '), count: factors.length },
        d: [{ at: 'reveal', cap: n + ' as ' + o[0] + ' rows of ' + o[1], spec: arr(o[0], o[1]) }]
      };
    }
  };

  M.arr_square = {
    gen: function (r) { return { k: ri(r, 2, 5) }; },
    build: function (p) {
      var k = p.k, sq = k * k, prev = (k - 1) * (k - 1);
      var list = []; for (var i = 1; i <= 5; i++) list.push(i * i);
      return {
        v: { k: k, sq: sq, prev: prev, added: sq - prev, km1: k - 1, list: list.join(', '), eq: k + ' × ' + k + ' = ' + sq },
        d: [
          { at: 'build', cap: (k - 1) + ' × ' + (k - 1) + ' square: ' + prev + ' cubes', spec: arr(k - 1, k - 1) },
          { at: 'explore', cap: k + ' × ' + k + ' square: ' + sq + ' cubes (' + (sq - prev) + ' added)', spec: arr(k, k) }
        ]
      };
    }
  };

  M.arr_fraction = {
    gen: function (r) {
      var opts = [];
      [6, 8, 9, 10, 12, 15, 16, 18, 20].forEach(function (n) {
        [2, 3, 4, 5].forEach(function (d) {
          if (n % d) return;
          for (var m = 1; m < d; m++) {
            var red = n * m / d, yel = n - red;
            if (red <= 10 && yel <= 10 && fracLayout(n, d)) opts.push({ n: n, d: d, m: m });
          }
        });
      });
      return pick(r, opts);
    },
    build: function (p) {
      var n = p.n, d = p.d, m = p.m, part = n / d, red = part * m, yel = n - red;
      var lay = fracLayout(n, d), rows = lay[0], cols = lay[1], per = rows / d, grid = [];
      for (var i = 0; i < rows; i++) grid.push(rep(i < per * m ? 'R' : 'Y', cols));
      var frac = m + '/' + d;
      return {
        v: { n: n, d: d, m: m, frac: frac, part: part, red: red, yel: yel, rest: (d - m) + '/' + d, rows: rows, cols: cols, rowsPer: per, redRows: per * m,
             eq: frac + ' of ' + n + ' = ' + red, eqUnit: '1/' + d + ' of ' + n + ' = ' + part },
        d: [{ at: 'build', cap: frac + ' of ' + n + ': ' + red + ' red, ' + yel + ' yellow', spec: arr(rows, cols, grid) }]
      };
    }
  };
  /* rows x cols with n cubes where d divides rows, so each fraction is whole rows */
  function fracLayout(n, d) {
    for (var rows = L.arrayRows; rows >= 1; rows--) {
      if (n % rows) continue;
      var cols = n / rows;
      if (cols <= L.arrayCols && rows % d === 0 && cols > 1) return [rows, cols];
    }
    return null;
  }

  /* Fractions of 24: find m/d of 24. The 24 cubes are split into d equal groups of whole rows;
     the child rings m groups with the dry-wipe marker. Colour only helps to see the rows. */
  function lay24(d) { return [[8, 3], [6, 4], [4, 6]].filter(function (l) { return l[0] % d === 0; })[0]; }
  var F24 = [];
  [2, 3, 4, 6, 8].forEach(function (d) { for (var m = 1; m < d; m++) F24.push({ d: d, m: m }); });
  M.arr_fraction24 = {
    gen: function (r) { var f = pick(r, F24); return { d: f.d, m: f.m }; },
    build: function (p) {
      var d = p.d, m = p.m, l = lay24(d), rows = l[0], cols = l[1], per = rows / d, part = 24 / d, ans = part * m, frac = m + '/' + d;
      return {
        v: { d: d, m: m, frac: frac, rows: rows, cols: cols, rowsPer: per, rowWord: per === 1 ? 'row' : 'rows', part: part, ans: ans, rest: 24 - ans, ansRow: m * per,
             runList: Array.apply(null, Array(rows)).map(function (_, i) { return '= ' + (i + 1) * cols; }).join(', '),
             eq: frac + ' of 24 = ' + ans, eqUnit: '1/' + d + ' of 24 = ' + part, eqDiv: '24 ÷ ' + d + ' = ' + part, eqMul: part + ' × ' + m + ' = ' + ans },
        d: [
          { at: 'build', cap: '24 cubes: ' + rows + ' rows of ' + cols + ', with a growing total after each row', spec: { type: 'array', rows: colourArray(rows, cols), rect: true, totals: true } },
          { at: 'reveal', cap: frac + ' of 24 = ' + ans + ' (' + m + ' of the ' + d + ' groups ringed)', spec: { type: 'array', rows: colourArray(rows, cols), rect: true, totals: true, groups: { rowsPer: per, count: d, ring: m, lines: false } } }
        ]
      };
    }
  };

  /* ===================================================================
     BOARD 6 — BUILD, DRAW, WRITE
     Build strip: one row of up to 8 cubes (28.3 cm x 5.05 cm).
     Draw: one circle for each cube. 'x' = crossed out, 'f' = shaded.
     =================================================================== */
  function bdw(build, draw, write, extra) {
    var s = { type: 'bdw', build: build, draw: draw, write: write };
    for (var k in extra) s[k] = extra[k];
    return s;
  }

  M.bdw_number = {
    gen: function (r) { return { n: ri(r, 1, 8) }; },
    build: function (p) {
      var w = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
      return {
        v: { n: p.n, word: w[p.n] },
        d: [{ at: 'build', cap: 'Build ' + p.n + ', draw ' + p.n + ', write ' + p.n, spec: bdw([rep('R', p.n)], { groups: [rep('o', p.n)] }, String(p.n)) }]
      };
    }
  };

  M.bdw_add = {
    gen: function (r) { var a = ri(r, 1, 6); return { a: a, b: ri(r, 1, 7 - a) }; },
    build: function (p) {
      var a = p.a, b = p.b, s = a + b;
      return {
        v: { a: a, b: b, sum: s, eq: a + ' + ' + b + ' = ' + s },
        d: [{ at: 'build', cap: a + ' red and ' + b + ' yellow make ' + s, spec: bdw([rep('R', a), rep('Y', b)], { groups: [rep('o', a), rep('o', b)] }, a + ' + ' + b + ' = ' + s) }]
      };
    }
  };

  M.bdw_take = {
    gen: function (r) { var n = ri(r, 3, 8); return { n: n, k: ri(r, 1, n - 1) }; },
    build: function (p) {
      var n = p.n, k = p.k, left = n - k;
      return {
        v: { n: n, k: k, left: left, eq: n + ' − ' + k + ' = ' + left },
        d: [
          { at: 'build', cap: 'Start with ' + n + ' cubes', spec: bdw([rep('B', n)], null, null) },
          { at: 'explore', cap: 'Take away ' + k + ': ' + left + ' left. The drawing shows all ' + n + ' with ' + k + ' crossed out', spec: bdw([rep('B', left)], { groups: [rep('o', left) + rep('x', k)] }, n + ' − ' + k + ' = ' + left) }
        ]
      };
    }
  };

  var GROUP_OPTS = [[2, 2], [2, 3], [3, 2], [2, 4], [4, 2], [3, 1]].filter(function (o) { return o[1] > 1 && bdwFits(groupsOf(o[0], o[1])); });
  function groupsOf(g, s) { var cyc = ['R', 'Y', 'B'], out = []; for (var i = 0; i < g; i++) out.push(rep(cyc[i % 3], s)); return out; }

  M.bdw_groups = {
    gen: function (r) { var o = pick(r, GROUP_OPTS); return { g: o[0], s: o[1] }; },
    build: function (p) {
      var g = p.g, s = p.s, n = g * s;
      var add = new Array(g + 1).join(s + ' + ').slice(0, -3) + ' = ' + n;
      return {
        v: { g: g, s: s, n: n, eqAdd: add, eq: g + ' × ' + s + ' = ' + n },
        d: [{ at: 'build', cap: g + ' groups of ' + s, spec: bdw(groupsOf(g, s), { groups: groupsOf(g, s).map(function (x) { return rep('o', x.length); }), ring: true }, g + ' × ' + s + ' = ' + n) }]
      };
    }
  };

  M.bdw_share = {
    gen: function (r) { var o = pick(r, [[4, 2], [6, 2], [8, 2], [6, 3], [8, 4]]); return { n: o[0], g: o[1] }; },
    build: function (p) {
      var n = p.n, g = p.g, k = n / g;
      var grp = []; for (var i = 0; i < g; i++) grp.push(rep('Y', k));
      return {
        v: { n: n, g: g, k: k, eq: n + ' ÷ ' + g + ' = ' + k, eqM: g + ' × ' + k + ' = ' + n },
        d: [
          { at: 'build', cap: n + ' cubes to share between ' + g, spec: bdw([rep('Y', n)], null, null) },
          { at: 'explore', cap: 'Shared into ' + g + ' equal groups of ' + k, spec: bdw(grp, { groups: grp.map(function (x) { return rep('o', x.length); }), ring: true }, n + ' ÷ ' + g + ' = ' + k) }
        ]
      };
    }
  };

  M.bdw_fraction = {
    gen: function (r) {
      var opts = [];
      [2, 3, 4, 6, 8].forEach(function (n) { [2, 3, 4].forEach(function (d) { if (n % d) return; for (var m = 1; m < d; m++) { if (fracGroups(n, d, m)) opts.push({ n: n, d: d, m: m }); } }); });
      return pick(r, opts);
    },
    build: function (p) {
      var g = fracGroups(p.n, p.d, p.m), part = p.n / p.d, red = part * p.m, frac = p.m + '/' + p.d;
      return {
        v: { n: p.n, d: p.d, m: p.m, frac: frac, part: part, red: red, yel: p.n - red, eq: frac + ' of ' + p.n + ' = ' + red },
        d: [{ at: 'build', cap: frac + ' of ' + p.n + ' is ' + red, spec: bdw(g, { groups: g.map(function (x) { return x[0] === 'R' ? rep('f', x.length) : rep('o', x.length); }), ring: true }, frac + ' of ' + p.n + ' = ' + red) }]
      };
    }
  };
  function fracGroups(n, d, m) {
    var part = n / d, g = [];
    for (var i = 0; i < d; i++) g.push(rep(i < m ? 'R' : 'Y', part));
    return bdwFits(g) ? g : null;
  }

  M.bdw_two_ways = {
    gen: function (r) {
      if (r() < 0.5) { var n = ri(r, 5, 8); return { kind: 'sub', n: n, k: ri(r, 2, n - 2) }; }
      var a = ri(r, 2, 3); return { kind: 'dbl', a: a, b: a + 1 };
    },
    build: function (p) {
      if (p.kind === 'sub') {
        var n = p.n, k = p.k, left = n - k;
        return {
          v: { kind: 'sub', n: n, k: k, left: left, q: n + ' − ' + k, eq: n + ' − ' + k + ' = ' + left, eqB: k + ' + ' + left + ' = ' + n,
               way1: 'Take away: build ' + n + ', remove ' + k + ', count what is left.',
               way2: 'Count on: build ' + k + ' red, then add yellow cubes until there are ' + n + '. Count the yellow cubes.' },
          d: [
            { at: 'explore', cap: 'Way 1, take away: ' + n + ' − ' + k + ' = ' + left, spec: bdw([rep('B', left)], { groups: [rep('o', left) + rep('x', k)] }, n + ' − ' + k + ' = ' + left) },
            { at: 'explore', cap: 'Way 2, count on: ' + k + ' + ' + left + ' = ' + n, spec: bdw([rep('R', k), rep('Y', left)], { groups: [rep('o', k), rep('o', left)] }, k + ' + ' + left + ' = ' + n) }
          ]
        };
      }
      var a = p.a, b = p.b, s = a + b;
      return {
        v: { kind: 'dbl', a: a, b: b, sum: s, q: a + ' + ' + b, eq: a + ' + ' + b + ' = ' + s, eqB: a + ' + ' + a + ' + 1 = ' + s,
             way1: 'Count on: build ' + a + ' red and ' + b + ' yellow, then count on from ' + a + '.',
             way2: 'Use a double: ' + a + ' + ' + a + ' = ' + (2 * a) + ', and one more makes ' + s + '.' },
        d: [
          { at: 'explore', cap: 'Way 1: ' + a + ' + ' + b + ' = ' + s, spec: bdw([rep('R', a), rep('Y', b)], { groups: [rep('o', a), rep('o', b)] }, a + ' + ' + b + ' = ' + s) },
          { at: 'explore', cap: 'Way 2: double ' + a + ' and one more', spec: bdw([rep('R', a), rep('Y', a), 'B'], { groups: [rep('o', a), rep('o', a), 'o'] }, a + ' + ' + a + ' + 1 = ' + s) }
        ]
      };
    }
  };

  M.bdw_missing = {
    gen: function (r) {
      var f = ri(r, 0, 2);
      if (f === 0) { var a = ri(r, 2, 6); return { f: 0, a: a, b: ri(r, 1, 8 - a) }; }
      if (f === 1) { var n = ri(r, 4, 8); return { f: 1, a: n, b: ri(r, 1, n - 2) }; }
      var o = pick(r, [[2, 2], [2, 3], [2, 4], [3, 2], [4, 2]]); return { f: 2, a: o[0], b: o[1] };
    },
    build: function (p) {
      var a = p.a, b = p.b, q, ans, eqA, spec;
      if (p.f === 0) {
        q = a + ' + ? = ' + (a + b); ans = b; eqA = a + ' + ' + b + ' = ' + (a + b);
        spec = bdw([rep('R', a), rep('Y', b)], { groups: [rep('o', a), rep('o', b)] }, eqA);
      } else if (p.f === 1) {
        q = '? − ' + b + ' = ' + (a - b); ans = a; eqA = a + ' − ' + b + ' = ' + (a - b);
        spec = bdw([rep('B', a - b)], { groups: [rep('o', a - b) + rep('x', b)] }, eqA);
      } else {
        q = a + ' × ? = ' + (a * b); ans = b; eqA = a + ' × ' + b + ' = ' + (a * b);
        var g = groupsOf(a, b);
        spec = bdw(g, { groups: g.map(function (x) { return rep('o', x.length); }), ring: true }, eqA);
      }
      return {
        v: { q: q, ans: ans, eqA: eqA },
        d: [{ at: 'reveal', cap: 'Solved: ' + eqA, spec: spec }]
      };
    }
  };

  M.bdw_create = {
    gen: function (r) { var a = ri(r, 2, 5); return { a: a, b: ri(r, 1, Math.min(5, 8 - a)) }; },
    build: function (p) {
      var a = p.a, b = p.b, s = a + b;
      return {
        v: { a: a, b: b, n: s, eq: a + ' + ' + b + ' = ' + s, eqSub: s + ' − ' + b + ' = ' + a },
        d: [{ at: 'reveal', cap: 'One example: ' + a + ' + ' + b + ' = ' + s, spec: bdw([rep('R', a), rep('Y', b)], { groups: [rep('o', a), rep('o', b)] }, a + ' + ' + b + ' = ' + s) }]
      };
    }
  };

  /* ===================================================================
     Counting and validation (used by the app and by tools/qa.js)
     =================================================================== */
  function countStr(s, c) { c = c || { R: 0, Y: 0, B: 0 }; (s || '').split('').forEach(function (ch) { if (c[ch] !== undefined) c[ch]++; }); return c; }

  CX.countCubes = function (spec) {
    var c = { R: 0, Y: 0, B: 0 };
    switch (spec.type) {
      case 'tenframes': spec.frames.forEach(function (f) { countStr(f, c); }); break;
      case 'ppw': ['left', 'right', 'whole'].forEach(function (k) { countStr(spec[k].cubes, c); }); break;
      case 'tu': c.R += spec.t + (spec.newTen || 0); c.Y += spec.u; if (spec.below) { c.R += spec.below.t || 0; c.Y += spec.below.u || 0; } break;
      case 'htu': c.B += spec.h; c.R += spec.t; c.Y += spec.u; break;
      case 'array': (spec.rows || []).forEach(function (r) { countStr(r, c); }); break;
      case 'bdw': (spec.build || []).forEach(function (g) { countStr(g, c); }); break;
    }
    (spec.beside || []).forEach(function (g) { countStr(g, c); });
    return c;
  };

  /* Evaluate a written calculation such as "8 + 5 = 13", "1/4 of 12 = 3", "42 > 24". */
  CX.checkEquation = function (s) {
    if (!s || /\?/.test(s)) return null;
    var t = String(s).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/%/g, '');
    t = t.replace(/(\d+)\/(\d+) of (\d+)/g, '(($1/$2)*$3)');
    if (!/^[\d\s+\-*/().=<>]+$/.test(t)) return null;
    function ev(x) { return Function('"use strict";return (' + x + ')')(); }
    var cmp = t.match(/^(.*?)(>|<)(.*)$/);
    if (cmp && cmp[1].indexOf('=') < 0) return cmp[2] === '>' ? ev(cmp[1]) > ev(cmp[3]) : ev(cmp[1]) < ev(cmp[3]);
    var sides = t.split('=');
    if (sides.length < 2) return null;
    var vals = sides.map(ev);
    return vals.every(function (v) { return Math.abs(v - vals[0]) < 1e-9; });
  };

  CX.validate = function (spec) {
    var e = [], c = CX.countCubes(spec);
    ['R', 'Y', 'B'].forEach(function (k) { if (c[k] > INV[k]) e.push('needs ' + c[k] + ' ' + CX.COLOUR_NAMES[k] + ' cubes (only ' + INV[k] + ')'); });
    function num(x) { return x !== undefined && x !== null && /^\d+$/.test(String(x)); }
    switch (spec.type) {
      case 'tenframes':
        if (spec.frames.length > L.tenFrames) e.push('more than 3 ten frames');
        spec.frames.forEach(function (f, i) { if (f.length > 10) e.push('frame ' + (i + 1) + ' has ' + f.length + ' cubes'); if (/[^RYB.]/.test(f)) e.push('bad frame string'); });
        break;
      case 'ppw':
        ['left', 'right'].forEach(function (k) { if ((spec[k].cubes || '').length > L.ppwPart) e.push(k + ' part holds more than ' + L.ppwPart + ' cubes flat'); });
        if ((spec.whole.cubes || '').length > L.ppwWhole) e.push('whole holds more than ' + L.ppwWhole + ' cubes flat');
        if (spec.whole.cubes && (spec.left.cubes || spec.right.cubes)) e.push('cubes in both parts and whole: double counting');
        var U = spec.unit || 1, val = function (x) { return parseFloat(String(x).replace('%', '')) / U; }, same = function (x, n) { return Math.abs(val(x) - n) < 1e-9; };
        var nv = function (x) { return x !== undefined && x !== null && /^\d+(\.\d+)?%?$/.test(String(x)); };
        if (spec.left.cubes && spec.right.cubes && nv(spec.whole.write) && !spec.partial && !same(spec.whole.write, spec.left.cubes.length + spec.right.cubes.length)) e.push('written whole does not match parts');
                if (spec.whole.cubes && nv(spec.left.write) && nv(spec.right.write) && Math.abs(val(spec.left.write) + val(spec.right.write) - spec.whole.cubes.length) > 1e-9) e.push('written parts do not match whole');
        if (spec.left.cubes && nv(spec.whole.write) && nv(spec.right.write) && Math.abs(val(spec.whole.write) - val(spec.right.write) - spec.left.cubes.length) > 1e-9) e.push('written numbers do not match cubes');
        if (spec.right.cubes && nv(spec.whole.write) && nv(spec.left.write) && Math.abs(val(spec.whole.write) - val(spec.left.write) - spec.right.cubes.length) > 1e-9) e.push('written numbers do not match cubes');
        if (spec.left.cubes && spec.left.write) e.push('left part has cubes and a written number');
        if (spec.right.cubes && spec.right.write) e.push('right part has cubes and a written number');
        break;
      case 'tu':
        if (spec.t > L.tuSpace || spec.u > L.tuSpace) e.push('tens/units space holds at most ' + L.tuSpace + ' cubes flat');
        if (spec.write && num(spec.write.t) && +spec.write.t !== spec.t + (spec.newTen || 0)) e.push('tens digit does not match cubes');
        if (spec.write && num(spec.write.u) && +spec.write.u !== spec.u) e.push('units digit does not match cubes');
        if (spec.write && spec.u > 9) e.push('ten or more units recorded in a digit box');
        break;
      case 'htu':
        if (spec.h > L.htuSpace || spec.t > L.htuSpace || spec.u > L.htuSpace) e.push('HTU space holds at most ' + L.htuSpace + ' cubes flat');
        if (spec.write) {
          var besideR = 0, besideY = 0; (spec.besidePart ? spec.beside || [] : []).forEach(function (g) { besideR += countStr(g).R; besideY += countStr(g).Y; });
          if (num(spec.write.h) && +spec.write.h !== spec.h) e.push('hundreds digit does not match');
          if (num(spec.write.t) && +spec.write.t !== spec.t + besideR) e.push('tens digit does not match');
          if (num(spec.write.u) && +spec.write.u !== spec.u + besideY) e.push('units digit does not match');
        }
        break;
      case 'array':
        var rows = spec.rows || [];
        if (rows.length > L.arrayRows) e.push('more than 8 rows');
        rows.forEach(function (r) { if (r.length > L.arrayCols) e.push('row longer than 6'); });
        if (spec.totals && rows.length && rows[0].length >= L.arrayCols) e.push('no room on the grid to write row totals');
        if (spec.groups && (spec.groups.rowsPer * spec.groups.count !== rows.length || (spec.groups.ring || 0) >= spec.groups.count)) e.push('groups do not split the array evenly');
        if (spec.rect && rows.length) { var w = rows[0].length; rows.forEach(function (r) { if (r.length !== w) e.push('rows are not equal'); }); }
        break;
      case 'bdw':
        if (!bdwFits(spec.build)) e.push('build does not fit the 28.3 cm build strip');
        if (spec.draw) {
          var drawn = spec.draw.groups.join('').replace(/x/g, '').length;
          var built = spec.build.join('').length;
          if (drawn !== built) e.push('drawing (' + drawn + ') does not match build (' + built + ')');
        }
        if (spec.write && CX.checkEquation(spec.write) === false) e.push('written calculation is false: ' + spec.write);
        break;
      default: e.push('unknown diagram type');
    }
    return e;
  };

  /* Resolve an activity with params into text variables and diagrams. */
  CX.resolve = function (activity, params) {
    var m = M[activity.model];
    if (!m) throw new Error('Unknown model ' + activity.model + ' for ' + activity.id);
    var p = params || activity.example;
    var out = m.build(p);
    out.params = p;
    var need = { R: 0, Y: 0, B: 0 };
    out.d.forEach(function (d) { var c = CX.countCubes(d.spec); ['R', 'Y', 'B'].forEach(function (k) { need[k] = Math.max(need[k], c[k]); }); });
    (activity.extraCubes ? [activity.extraCubes] : []).forEach(function (x) { ['R', 'Y', 'B'].forEach(function (k) { need[k] = Math.max(need[k], x[k] || 0); }); });
    out.need = need;
    return out;
  };

  CX.fill = function (tpl, v) {
    return String(tpl).replace(/\{(\w+)\}/g, function (all, k) { return v[k] !== undefined ? v[k] : all; });
  };
})(typeof window !== 'undefined' ? window : globalThis);
