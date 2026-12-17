/* APSS group website: research map, publication timeline and publication filters.
   No dependencies. Every page remains usable without this script. */
(function () {
  'use strict';

  var SVGNS = 'http://www.w3.org/2000/svg';
  var STAR = 'M12 2.5l2.8 6.1 6.7.7-5 4.5 1.4 6.6L12 17l-5.9 3.4 1.4-6.6-5-4.5 6.7-.7z';
  var KIND_RGB = { ml: '0,0,205', systems: '204,102,0', human: '13,138,107' };
  var LINK_LABELS = [['pdf', 'PDF'], ['preprint', 'arXiv'], ['code', 'Code'], ['dataset', 'Dataset'], ['video', 'Video'],
    ['slides', 'Slides'], ['poster', 'Poster'], ['project', 'Project'], ['doi', 'DOI']];

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== undefined && text !== null) { e.textContent = text; }
    return e;
  }
  function svg(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  function marker(award) {
    if (award) {
      var s = svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
      s.appendChild(svg('path', { d: STAR }));
      return s;
    }
    var d = el('span', 'dot');
    d.setAttribute('aria-hidden', 'true');
    return d;
  }
  function linksNode(p) {
    var wrap = el('span', 'pub-links');
    LINK_LABELS.forEach(function (l) {
      if (p.links && p.links[l[0]]) {
        var a = el('a', null, l[1]);
        a.href = p.links[l[0]];
        wrap.appendChild(a);
      }
    });
    if (p.aw) { wrap.appendChild(el('span', 'award', '★ ' + p.aw)); }
    return wrap;
  }

  /* ---------------------------------------------------------------- home page */
  // Menu button on small screens (see .nav-toggle in site.css).
  var navToggle = document.querySelector('.nav-toggle');
  if (navToggle) {
    var nav = navToggle.closest('.nav');
    var setMenu = function (open) {
      nav.classList.toggle('open', open);
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    document.documentElement.classList.add('js');
    navToggle.hidden = false;
    navToggle.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); navToggle.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('open') && !nav.contains(e.target)) { setMenu(false); }
    });
  }

  var dataNode = document.getElementById('apss-data');
  if (dataNode) {
    var DATA = JSON.parse(dataNode.textContent);
    var P = DATA.pubs.map(function (p, i) { p.i = i; return p; });
    var T = DATA.topics;
    // Conference rank from data/venues.yaml, keyed by the venue name without its year.
    var RANKS = ['A*', 'A', 'B', 'C'];
    var VENUES = DATA.venues || {};
    P.forEach(function (p) {
      var v = VENUES[p.v.replace(/\s+'\d{2}$/, '')];
      p.rank = v && RANKS.indexOf(v.rank) >= 0 ? v.rank : 'unranked';
      p.rankScore = RANKS.indexOf(p.rank) >= 0 ? RANKS.length - RANKS.indexOf(p.rank) : 0;
    });
    var TOPIC = {};
    T.forEach(function (t) { TOPIC[t.key] = t; t.n = P.filter(function (p) { return p.tp.indexOf(t.key) >= 0; }).length; });
    var state = { topic: '', focus: -1, year: P.length ? P[P.length - 1].y : 0 };
    var views = [];
    var render = function () { views.forEach(function (v) { v(); }); };
    var setTopic = function (k) { state.topic = state.topic === k ? '' : k; state.focus = -1; render(); };
    // Only the latest selection is shown: choosing a paper clears the topic, and moves the timeline to its year.
    var setFocus = function (i) {
      state.focus = state.focus === i ? -1 : i;
      if (state.focus >= 0) { state.topic = ''; state.year = P[i].y; }
      render();
    };
    var setYear = function (y) { state.year = y; state.focus = -1; state.topic = ''; render(); };
    var inScope = function (p) {
      if (state.focus >= 0) { return p.i === state.focus || (state.topic && p.tp.indexOf(state.topic) >= 0); }
      return !state.topic || p.tp.indexOf(state.topic) >= 0;
    };

    /* Research map: each paper is placed between its topics, then spaced out by a short relaxation. */
    var map = document.getElementById('map');
    if (map) {
      var LW = 808, LH = 560;
      var cent = {};
      var halfW = {};
      T.forEach(function (t) { cent[t.key] = [t.x / 100 * LW, t.y / 100 * LH]; halfW[t.key] = 34 + 3.4 * t.name.length; });
      var groups = {};
      var pos = P.map(function (p) {
        var key = p.tp.join(' ');
        var j = groups[key] || 0;
        groups[key] = j + 1;
        var cx = 0, cy = 0;
        p.tp.forEach(function (k) { cx += cent[k][0]; cy += cent[k][1]; });
        cx /= p.tp.length; cy /= p.tp.length;
        var r = p.tp.length === 1 ? 46 + 14 * Math.sqrt(j) : 8 + 16 * Math.sqrt(j);
        if (p.pos && p.pos.length === 2) { cx = p.pos[0] / 100 * LW; cy = p.pos[1] / 100 * LH; r = 0; j = 0; }
        var a = j * 2.39996;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a), cx, cy];
      });
      for (var it = 0; it < 400; it++) {
        for (var a = 0; a < pos.length; a++) {
          var ax = pos[a][0], ay = pos[a][1];
          var fx = (pos[a][2] - ax) * 0.02, fy = (pos[a][3] - ay) * 0.02;
          for (var b = 0; b < pos.length; b++) {
            if (a === b) { continue; }
            var dx = ax - pos[b][0], dy = ay - pos[b][1];
            var d = Math.sqrt(dx * dx + dy * dy) || 0.01;
            if (d < 30) { fx += dx / d * (30 - d) * 0.5; fy += dy / d * (30 - d) * 0.5; }
          }
          Object.keys(cent).forEach(function (k) {
            // Keep points clear of each topic label; the clear zone grows with the label's length.
            var ddx = ax - cent[k][0], ddy = ay - cent[k][1];
            if (Math.abs(ddx) < halfW[k] && Math.abs(ddy) < 34) { fy += (ddy >= 0 ? 1 : -1) * 4; }
          });
          pos[a][0] = Math.min(LW - 14, Math.max(14, ax + fx));
          pos[a][1] = Math.min(LH - 14, Math.max(14, ay + fy));
        }
      }
      var pct = function (v, m) { return (v / m * 100).toFixed(2) + '%'; };

      var blobs = T.map(function (t) {
        var b = el('div', 'blob');
        b.setAttribute('aria-hidden', 'true');
        b.style.left = t.x + '%';
        b.style.top = t.y + '%';
        b.style.width = (16 + 0.9 * t.n) + '%';
        b.style.height = (34 + 1.6 * t.n) + '%';
        map.appendChild(b);
        return b;
      });
      var lines = svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true', 'class': 'lines' });
      var lineEls = [];
      P.forEach(function (p, i) {
        p.tp.forEach(function (k) {
          var ln = svg('line', { x1: pos[i][0] / LW * 100, y1: pos[i][1] / LH * 100, x2: cent[k][0] / LW * 100, y2: cent[k][1] / LH * 100,
            stroke: 'rgb(' + KIND_RGB[TOPIC[k].kind] + ')', 'stroke-width': '1', 'vector-effect': 'non-scaling-stroke' });
          lines.appendChild(ln);
          lineEls.push({ el: ln, i: i, k: k });
        });
      });
      map.appendChild(lines);
      var labels = T.map(function (t) {
        var btn = el('button', 'topic-label');
        btn.type = 'button';
        btn.style.left = t.x + '%';
        btn.style.top = t.y + '%';
        var sw = el('span', 'swatch kind-' + t.kind);
        sw.setAttribute('aria-hidden', 'true');
        btn.appendChild(sw);
        btn.appendChild(document.createTextNode(t.name));
        btn.addEventListener('click', function () { setTopic(t.key); });
        map.appendChild(btn);
        return btn;
      });
      var dots = P.map(function (p, i) {
        var btn = el('button', 'dot-btn');
        btn.type = 'button';
        btn.setAttribute('aria-label', p.t + (p.aw ? ', ' + p.aw : ''));
        btn.title = p.t + (p.aw ? ' (' + p.aw + ')' : '');
        btn.style.left = pct(pos[i][0], LW);
        btn.style.top = pct(pos[i][1], LH);
        btn.appendChild(marker(p.aw));
        btn.addEventListener('click', function () { setFocus(i); });
        map.appendChild(btn);
        return btn;
      });
      var panel = document.getElementById('map-panel');
      var paperItem = function (p) {
        var li = el('li');
        var b = el('button', 'link', p.t);
        b.type = 'button';
        b.addEventListener('click', function () { setFocus(p.i); });
        li.appendChild(b);
        li.appendChild(el('span', 'muted small', ' ' + p.v + ', ' + p.c));
        return li;
      };
      views.push(function () {
        var fp = state.focus >= 0 ? P[state.focus] : null;
        T.forEach(function (t, n) {
          var active = state.topic === t.key || (fp && fp.tp.indexOf(t.key) >= 0);
          labels[n].setAttribute('aria-pressed', state.topic === t.key ? 'true' : 'false');
          var alpha = active ? 0.24 : (state.topic || fp ? 0.05 : 0.10);
          blobs[n].style.background = 'radial-gradient(closest-side, rgba(' + KIND_RGB[t.kind] + ',' + alpha + '), rgba(' + KIND_RGB[t.kind] + ',0))';
        });
        lineEls.forEach(function (l) {
          var on = fp ? l.i === fp.i : (state.topic ? l.k === state.topic : false);
          l.el.setAttribute('stroke-opacity', on ? '0.7' : (state.topic || fp ? '0.04' : '0.12'));
        });
        dots.forEach(function (d, i) {
          var p = P[i];
          var on = inScope(p);
          d.classList.toggle('dim', !on);
          d.classList.toggle('on', !!state.topic && on);
          d.classList.toggle('sel', i === state.focus);
        });
        panel.textContent = '';
        if (fp) {
          panel.appendChild(el('h3', null, fp.t));
          panel.appendChild(el('p', 'muted small', fp.v + ', ' + fp.c));
          panel.appendChild(linksNode(fp));
          var chips = el('div', 'chip-row');
          fp.tp.forEach(function (k) {
            var b = el('button', 'topic-chip');
            b.type = 'button';
            var sw = el('span', 'swatch kind-' + TOPIC[k].kind);
            sw.setAttribute('aria-hidden', 'true');
            b.appendChild(sw);
            b.appendChild(document.createTextNode(TOPIC[k].name));
            b.addEventListener('click', function () { setTopic(k); });
            chips.appendChild(b);
          });
          panel.appendChild(chips);
        } else if (state.topic) {
          var t = TOPIC[state.topic];
          panel.appendChild(el('h3', null, t.name));
          panel.appendChild(el('p', 'panel-kicker', 'Selected publications'));
          if (t.description) { panel.appendChild(el('p', 'muted small', t.description)); }
          var list = el('ul');
          // Most important first: conference rank, then year; pinned papers break ties.
          var pinned = t.pinned || [];
          var pin = function (p) { var n = pinned.indexOf(p.s); return n < 0 ? pinned.length : n; };
          P.filter(function (p) { return p.tp.indexOf(t.key) >= 0; })
            .sort(function (a, b) { return b.rankScore - a.rankScore || b.y - a.y || pin(a) - pin(b) || a.t.localeCompare(b.t); })
            .slice(0, 6).forEach(function (p) { list.appendChild(paperItem(p)); });
          panel.appendChild(list);
          var all = el('a', null, 'All ' + t.n + ' papers in Publications →');
          all.href = DATA.pubsUrl + '#topic-' + t.key;
          panel.appendChild(all);
        } else {
          panel.appendChild(el('h3', null, P.length + ' papers'));
          panel.appendChild(el('p', 'muted small', 'Each paper sits between the topics it contributes to. Select a topic or a paper.'));
        }
      });
    }

    /* Timeline: papers stacked above their year; selecting a topic draws its thread across the years. */
    var tl = document.getElementById('timeline-chart');
    if (tl) {
      var years = P.map(function (p) { return p.y; });
      var Y0 = Math.min.apply(null, years), Y1 = Math.max.apply(null, years);
      var STEP = 30;
      var tx = function (y) { return 4 + (y - Y0) / Math.max(1, Y1 - Y0) * 92; };
      var byYear = {};
      P.slice().sort(function (a, b) { return a.y - b.y || a.t.localeCompare(b.t); }).forEach(function (p) { (byYear[p.y] = byYear[p.y] || []).push(p); });
      var maxStack = Math.max.apply(null, Object.keys(byYear).map(function (k) { return byYear[k].length; }));
      var BASE = 40 + (maxStack - 1) * STEP;
      tl.style.height = (BASE + 72) + 'px';
      var tpos = {};
      Object.keys(byYear).forEach(function (y) { byYear[y].forEach(function (p, j) { tpos[p.i] = [tx(+y), BASE - j * STEP]; }); });
      var threads = svg('svg', { viewBox: '0 0 1000 ' + (BASE + 20), preserveAspectRatio: 'none', 'aria-hidden': 'true', 'class': 'threads' });
      var threadEls = [];
      T.forEach(function (t) {
        var seq = P.filter(function (p) { return p.tp.indexOf(t.key) >= 0; }).sort(function (a, b) { return a.y - b.y || tpos[b.i][1] - tpos[a.i][1]; });
        for (var s = 1; s < seq.length; s++) {
          var p1 = tpos[seq[s - 1].i], p2 = tpos[seq[s].i];
          var X1 = p1[0] * 10, X2 = p2[0] * 10, mx = (X1 + X2) / 2;
          var path = svg('path', { d: 'M' + X1 + ' ' + p1[1] + ' C' + mx + ' ' + p1[1] + ' ' + mx + ' ' + p2[1] + ' ' + X2 + ' ' + p2[1],
            fill: 'none', stroke: '#0000CD', 'stroke-width': '1.5', 'vector-effect': 'non-scaling-stroke' });
          threads.appendChild(path);
          threadEls.push({ el: path, k: t.key });
        }
      });
      tl.appendChild(threads);
      threads.style.height = (BASE + 20) + 'px';
      var axis = el('div', 'axis');
      axis.style.top = (BASE + 18) + 'px';
      axis.setAttribute('aria-hidden', 'true');
      tl.appendChild(axis);
      var tip = el('div', 'tip');
      tip.setAttribute('role', 'tooltip');
      tip.hidden = true;
      var showTip = function (p) {
        tip.textContent = '';
        tip.appendChild(el('span', 'strong', p.t));
        tip.appendChild(el('span', 'tip-venue', p.v + ' · ' + p.y));
        if (p.aw) { tip.appendChild(el('span', 'tip-award', '★ ' + p.aw)); }
        var x = tpos[p.i][0];
        tip.style.left = x + '%';
        tip.style.top = (tpos[p.i][1] - 18) + 'px';
        tip.style.transform = x > 78 ? 'translate(-92%,-100%)' : (x < 22 ? 'translate(-8%,-100%)' : 'translate(-50%,-100%)');
        tip.hidden = false;
      };
      var tdots = P.map(function (p) {
        var btn = el('button', 'dot-btn');
        btn.type = 'button';
        btn.setAttribute('aria-label', p.t + (p.aw ? ', ' + p.aw : ''));
        btn.style.left = tpos[p.i][0] + '%';
        btn.style.top = tpos[p.i][1] + 'px';
        btn.appendChild(marker(p.aw));
        btn.addEventListener('click', function () { setFocus(p.i); });
        ['mouseenter', 'focus'].forEach(function (ev) { btn.addEventListener(ev, function () { showTip(p); }); });
        ['mouseleave', 'blur'].forEach(function (ev) { btn.addEventListener(ev, function () { tip.hidden = true; }); });
        tl.appendChild(btn);
        return btn;
      });
      tl.appendChild(tip);
      var yearBtns = [];
      var yearGroup = el('div');
      yearGroup.setAttribute('role', 'group');
      yearGroup.setAttribute('aria-label', 'Choose a year');
      for (var y = Y0; y <= Y1; y++) {
        (function (yy) {
          var b = el('button', 'year-btn' + (byYear[yy] ? '' : ' empty'), String(yy));
          b.type = 'button';
          b.style.left = tx(yy) + '%';
          b.style.top = (BASE + 32) + 'px';
          b.addEventListener('click', function () { setYear(yy); });
          yearGroup.appendChild(b);
          yearBtns.push({ el: b, y: yy });
        })(y);
      }
      tl.appendChild(yearGroup);
      // Year slider, shown on narrow screens in place of the year labels (see site.css).
      var slider = document.createElement('input');
      slider.type = 'range';
      slider.className = 'year-slider';
      slider.min = String(Y0);
      slider.max = String(Y1);
      slider.step = '1';
      slider.setAttribute('aria-label', 'Year');
      slider.style.left = 'calc(' + tx(Y0) + '% - 11px)';
      slider.style.width = 'calc(' + (tx(Y1) - tx(Y0)) + '% + 22px)';
      slider.style.top = (BASE + 8) + 'px';
      slider.addEventListener('input', function () { setYear(Number(slider.value)); });
      tl.appendChild(slider);
      var listBox = document.getElementById('timeline-list');
      views.push(function () {
        // Threads: the selected topic's, or else those of the selected paper's topics.
        threadEls.forEach(function (t) {
          var fp = state.focus >= 0 ? P[state.focus] : null;
          t.el.setAttribute('stroke-opacity', state.topic === t.k ? '0.75' : (fp && fp.tp.indexOf(t.k) >= 0 ? '0.45' : '0.06'));
        });
        tdots.forEach(function (d, i) {
          var p = P[i], on = inScope(p);
          d.classList.toggle('dim', !on);
          d.classList.toggle('on', (!!state.topic && on) || (!state.topic && state.focus < 0 && p.y === state.year));
          d.classList.toggle('sel', i === state.focus);
        });
        yearBtns.forEach(function (b) { b.el.setAttribute('aria-pressed', b.y === state.year ? 'true' : 'false'); });
        if (state.year) {
          slider.value = String(state.year);
          var n = (byYear[state.year] || []).length;
          slider.setAttribute('aria-valuetext', state.year + ', ' + n + (n === 1 ? ' paper' : ' papers'));
        }
        listBox.textContent = '';
        // Conference and journal papers first, then other outputs; each group by conference rank.
        var yearPubs = byYear[state.year] || [];
        var isMain = function (p) { return p.ty === 'conference' || p.ty === 'journal'; };
        [['Conference and journal papers', yearPubs.filter(isMain)],
         ['Workshops, patents and other outputs', yearPubs.filter(function (p) { return !isMain(p); })]].forEach(function (g) {
          if (!g[1].length) { return; }
          listBox.appendChild(el('h3', 'year-group-label', g[0]));
          var ol = el('ol', 'year-list');
          g[1].slice().sort(function (a, b) { return b.rankScore - a.rankScore || a.t.localeCompare(b.t); }).forEach(function (p) {
            var li = el('li');
            li.appendChild(el('span', 'pub-title', p.t));
            var au = el('span', 'authors');
            p.au.forEach(function (a, n) {
              au.appendChild(a.l ? el('strong', null, a.n) : document.createTextNode(a.n));
              if (n < p.au.length - 1) { au.appendChild(document.createTextNode(', ')); }
            });
            li.appendChild(au);
            li.appendChild(el('span', 'muted small', p.v));
            li.appendChild(linksNode(p));
            ol.appendChild(li);
          });
          listBox.appendChild(ol);
        });
      });
    }
    render();
  }

  /* ---------------------------------------------------------------- publications page */
  var filters = document.getElementById('pub-filters');
  if (filters) {
    filters.hidden = false;
    var items = Array.prototype.slice.call(document.querySelectorAll('.pub'));
    var groupsEls = Array.prototype.slice.call(document.querySelectorAll('.year-group'));
    var count = document.getElementById('pub-count');
    var search = document.getElementById('pub-search');
    var f = { type: '', has: [], topics: [], q: '' };
    items.forEach(function (it) { it.dataset.text = it.textContent.toLowerCase(); });
    var apply = function () {
      var shown = 0;
      items.forEach(function (it) {
        var ok = (!f.type || f.type.split(' ').indexOf(it.dataset.type) >= 0) &&
          f.has.every(function (h) { return it.dataset.has.split(' ').indexOf(h) >= 0; }) &&
          f.topics.every(function (t) { return it.dataset.topics.split(' ').indexOf(t) >= 0; }) &&
          (!f.q || it.dataset.text.indexOf(f.q) >= 0);
        it.hidden = !ok;
        if (ok) { shown++; }
      });
      groupsEls.forEach(function (g) { g.hidden = !g.querySelector('.pub:not([hidden])'); });
      count.textContent = shown === items.length ? items.length + ' publications' : shown + ' of ' + items.length + ' publications';
    };
    filters.querySelectorAll('[data-type]').forEach(function (b) {
      b.addEventListener('click', function () {
        f.type = b.dataset.type;
        filters.querySelectorAll('[data-type]').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        apply();
      });
    });
    var toggle = function (attr, list) {
      filters.querySelectorAll('[data-' + attr + ']').forEach(function (b) {
        b.addEventListener('click', function () {
          var v = b.dataset[attr], i = list.indexOf(v);
          if (i >= 0) { list.splice(i, 1); } else { list.push(v); }
          b.setAttribute('aria-pressed', i >= 0 ? 'false' : 'true');
          apply();
        });
      });
    };
    toggle('has', f.has);
    toggle('topic', f.topics);
    search.addEventListener('input', function () { f.q = search.value.trim().toLowerCase(); apply(); });
    var m = /^#topic-([a-z0-9-]+)$/.exec(window.location.hash);
    if (m) {
      var b = document.getElementById('topic-' + m[1]);
      if (b) { f.topics.push(m[1]); b.setAttribute('aria-pressed', 'true'); }
    }
    apply();
  }
})();
