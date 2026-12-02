/* Connectrio Maths at Home (parents' edition).
   Two kinds of page: the boards (#home) and one board with ideas to try (#<board-id>). */
(function () {
  'use strict';
  var C = window.CX_PARENTS, ACTS = window.CX_ACTS, CX = window.CX;
  var view = document.getElementById('view');
  var params = {}; // idea key -> numbers currently shown

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function board(id) { return C.boards.filter(function (b) { return b.id === id; })[0]; }
  var FILL = { R: '#EB090A', Y: '#F2B705', B: '#2575CE' };
  // A small toy cube, drawn like the cubes on the boards
  function cube(c, cls) {
    return '<svg class="' + (cls || 'cube') + '" viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="2" width="36" height="36" rx="8" fill="' + FILL[c] + '"/>' +
      '<rect x="2" y="2" width="36" height="36" rx="8" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="2"/>' +
      '<rect x="8" y="7" width="24" height="6" rx="3" fill="#fff" opacity=".45"/><rect x="2" y="30" width="36" height="8" rx="4" fill="#000" opacity=".12"/></svg>';
  }
  // three cubes, one of each colour, stacked in the card's corner; the card's own colour sits on top
  function cluster(top) {
    var rest = 'RYB'.replace(top, '');
    return '<span class="cluster" aria-hidden="true">' + cube(rest[0], 'cube q1') + cube(rest[1], 'cube q2') + cube(top, 'cube q3') + '</span>';
  }
  function cubeRow(n, start) { var o = '', k = 'RYB'; for (var i = 0; i < n; i++) o += cube(k[(i + (start || 0)) % 3]); return o; }

  function home() {
    document.title = 'Connectrio Maths at Home';
    return '<section class="hero">' +
      '<span class="float f1">' + cube('R') + '</span><span class="float f2">' + cube('Y') + '</span><span class="float f3">' + cube('B') + '</span>' +
      '<img class="logo" src="assets/logo.png" alt="Connectrio" width="268" height="73">' +
      '<h1 aria-label="' + esc(C.home.title) + '">' + C.home.title.split(' ').map(function (w, i) { return '<span class="tile t-' + 'RYB'[i % 3] + '" aria-hidden="true">' + esc(w) + '</span>'; }).join(' ') + '</h1>' +
      '<p>' + esc(C.home.line) + '</p></section>' +
      '<ul class="boards">' + C.boards.map(function (b) {
        return '<li><a class="board-card c-' + b.colour + '" href="#' + b.id + '">' +
          '<span class="thumb ' + (/^(tenframes|array)$/.test(b.diagram) ? 'port' : 'land') + '">' + CX.blankBoard(b.diagram, '') + '</span>' +
          '<span class="name">' + esc(b.name) + '</span>' + cluster(b.colour) + '</a></li>';
      }).join('') + '</ul>' +
      '<details class="safety"><summary>Safety and privacy</summary>' +
      C.safety.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') +
      '<p>' + esc(C.privacy) + '</p></details>';
  }

  function fill(t, r) { return t.replace(/\{(\w+)\}/g, function (m, v) { return r.v[v]; }); }

  function idea(b, it, n) {
    var key = it.act, a = ACTS[key];
    var ds, res;
    var resAt = [];
    if (it.examples) ds = (params[key] || it.examples).map(function (ex, k) { var r = CX.resolve(a, ex); resAt[k] = r; return r.d[it.show[0]]; });
    else { res = CX.resolve(a, params[key] || a.example); ds = it.show.map(function (i) { return res.d[i]; }).filter(Boolean); }
    // optional written calculation under each picture, as it would look in homework ({a}, {sum}… come from the activity)
    function sum(k) {
      var t = it.sums && it.sums[k], rv = resAt[k] || res; if (!t || !rv) return '';
      var lines = t.split('\n').map(function (line) { return fill(line, rv); }).filter(Boolean);
      return '<p class="sum">' + lines.map(function (line, i) { return '<span class="' + (i ? 'sub' : 'main') + '">' + esc(line) + '</span>'; }).join('') + '</p>';
    }
    var pics = ds.map(function (d, k, arr) {
      return '<figure>' + (arr.length > 1 && !it.examples ? '<span class="step">' + (k + 1) + '</span>' : '') +
        '<div class="paper">' + CX.render(d.spec) + '</div>' + sum(k) +
        '<figcaption>' + calc(d.cap) + '</figcaption></figure>';
    });
    var k = 'RYB'[('RYB'.indexOf(b.colour) + n - 1) % 3];
    return '<article class="idea k-' + k + '" id="i-' + key + '">' +
      '<h2 class="idea-head"><span class="num n-' + k + '">' + n + '</span>' + esc(it.title) + '</h2><div class="idea-body">' +
      (it.why ? '<p class="why"><strong>' + esc(it.why[0]) + '</strong> ' + calc(it.why[1]) + '</p>' : '') +
      // a challenge first: your child builds the number, then the picture is shown to check
      (it.challenge ? '<div class="challenge"><p>' + esc(it.challenge[0]) + '</p><span class="big">' + esc(fill(it.challenge[1], res)) + '</span>' +
        '<button type="button" class="again check" data-reveal>Check with the picture</button></div><div class="reveal" hidden>' : '') +
      '<div class="pics' + (pics.length > 1 ? ' many' : '') + '"' + (pics.length > 1 ? ' tabindex="0" role="region" aria-label="' + esc(it.title) + ', ' + pics.length + (it.examples ? ' examples"' : ' steps"') : '') + '>' + pics.join('') + '</div>' +
      (pics.length > 1 ? stepper(pics.length, it.examples ? 'Number' : 'Step') : '') +
      (it.challenge ? '</div>' : '') +
      '<div class="ask"><span class="ask-face" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#F2B705"/><circle cx="14" cy="17" r="2.6" fill="#1B2540"/><circle cx="26" cy="17" r="2.6" fill="#1B2540"/><path d="M12.5 24c2 4 13 4 15 0" fill="none" stroke="#1B2540" stroke-width="2.6" stroke-linecap="round"/></svg></span>' +
      '<p class="bubble"><strong>' + esc(C.ask) + '</strong>' + calc(it.ask) + '</p></div>' +
      '<button type="button" class="again" data-again="' + key + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="8.5" cy="8.5" r="1.7" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/></svg>' +
      'New numbers</button></div></article>';
  }

  // one full picture at a time: arrows, dots and "Step 1 of 3" so nobody gets lost between steps
  function stepper(n, word) {
    var dots = ''; for (var i = 0; i < n; i++) dots += '<span class="dot' + (i ? '' : ' on') + '"></span>';
    return '<div class="stepper" data-word="' + word + '">' +
      '<button type="button" class="nav prev" data-go="-1" aria-label="Previous ' + word.toLowerCase() + '" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<div class="where"><span class="label" aria-live="polite">' + word + ' 1 of ' + n + '</span><span class="dots" aria-hidden="true">' + dots + '</span></div>' +
      '<button type="button" class="nav next" data-go="1" aria-label="Next ' + word.toLowerCase() + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>';
  }
  function curStep(pics) { return Math.round(pics.scrollLeft / Math.max(1, pics.clientWidth)); }
  function syncStepper(pics) {
    var st = pics.nextElementSibling; if (!st || !st.classList.contains('stepper')) return;
    var n = pics.children.length, i = Math.min(n - 1, Math.max(0, curStep(pics)));
    st.querySelector('.label').textContent = st.getAttribute('data-word') + ' ' + (i + 1) + ' of ' + n;
    [].forEach.call(st.querySelectorAll('.dot'), function (d, k) { d.classList.toggle('on', k === i); });
    st.querySelector('.prev').disabled = i === 0; st.querySelector('.next').disabled = i === n - 1;
  }
  view.addEventListener('scroll', function (e) {
    if (e.target.classList && e.target.classList.contains('many')) syncStepper(e.target);
  }, true);

  function boardPage(b) {
    document.title = b.name + ': Connectrio Maths at Home';
    return '<a class="back" href="#home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>All boards</a>' +
      '<header class="board-head h-' + b.colour + '">' +
      '<span class="thumb ' + (/^(tenframes|array)$/.test(b.diagram) ? 'port' : 'land') + '">' + CX.blankBoard(b.diagram, '') + '</span>' +
      '<div><h1 tabindex="-1">' + esc(b.name) + '</h1><p>' + esc(b.how) + '</p></div></header>' +
      b.ideas.map(function (it, i) { return idea(b, it, i + 1); }).join('') +
      '<a class="home-btn" href="#home">' + cube('B') + 'Pick another board</a>';
  }

  // keep each calculation in running text on one line, e.g. "6 + 3 = 9" never breaks
  function calc(t) {
    return esc(t).replace(/[\d?]+(?:\/\d+)?%?(?:\s*[+−×÷=-]\s*[\d?]+(?:\/\d+)?%?)+/g, function (m) { return '<span class="calc">' + m + '</span>'; });
  }
  // written sums never wrap: on a narrow phone the line gets a little smaller instead
  function fitSums(root) {
    [].forEach.call((root || view).querySelectorAll('.sum span'), function (s) {
      s.style.fontSize = '';
      var box = s.parentNode; if (!box.clientWidth) return; // hidden until revealed
      var max = box.clientWidth - 20, size = parseFloat(getComputedStyle(s).fontSize);
      while (s.getBoundingClientRect().width > max && size > 11) { size -= 1; s.style.fontSize = size + 'px'; }
    });
  }
  window.addEventListener('resize', function () { fitSums(); });

  function route() {
    var id = (location.hash || '#home').slice(1), b = board(id);
    view.innerHTML = b ? boardPage(b) : home();
    document.body.className = b ? 'on-board' : 'on-home';
    window.scrollTo(0, 0);
    if (b) view.querySelector('h1').focus({ preventScroll: true });
    fitSums();
  }

  view.addEventListener('click', function (e) {
    var chk = e.target.closest('[data-reveal]');
    if (chk) {
      var card = chk.closest('.idea'); card.querySelector('.reveal').hidden = false;
      chk.closest('.challenge').classList.add('done'); chk.style.display = 'none'; fitSums(card);
      var f = card.querySelector('.reveal .pics'); f.classList.add('fresh'); f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true });
      return;
    }
    var go = e.target.closest('[data-go]');
    if (go) {
      var pics = go.closest('.stepper').previousElementSibling, to = curStep(pics) + +go.getAttribute('data-go');
      pics.scrollTo({ left: to * pics.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      return;
    }
    var btn = e.target.closest('[data-again]'); if (!btn) return;
    var key = btn.getAttribute('data-again'), a = ACTS[key], m = CX.models[a.model];
    var cur = JSON.stringify(params[key] || a.example), p, n = 0;
    var it0 = board((location.hash || '').slice(1)).ideas.filter(function (x) { return x.act === key; })[0];
    if (it0.ranges) { // one new number from each range, e.g. a teen number and a number in the twenties
      cur = JSON.stringify(params[key] || it0.examples);
      do { p = it0.ranges.map(function (rg) { return { n: rg[0] + Math.floor(Math.random() * (rg[1] - rg[0] + 1)) }; }); n++; } while (JSON.stringify(p) === cur && n < 30);
    } else do { p = m.gen(Math.random); n++; } while (JSON.stringify(p) === cur && n < 30);
    params[key] = p;
    var b = board((location.hash || '').slice(1)), it = b.ideas.filter(function (x) { return x.act === key; })[0];
    var art = document.getElementById('i-' + key), tmp = document.createElement('div');
    tmp.innerHTML = idea(b, it, b.ideas.indexOf(it) + 1);
    tmp.firstChild.querySelector('.pics').classList.add('fresh');
    var fresh = tmp.firstChild; art.replaceWith(fresh); fitSums(fresh);
    document.querySelector('#i-' + key + ' .again').focus();
  });

  window.addEventListener('hashchange', route);
  route();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
})();
