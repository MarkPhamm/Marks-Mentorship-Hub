/* Mark Mentorship quiz: pick a track, lock each answer, score per topic, name the weakest, hand off to the note builder. */
(function () {
  'use strict';

  // topics per track, in result order; a tie for weakest goes to the first
  var TRACKS = {
    da: ['sql', 'stats', 'dash', 'python'],
    ae: ['sql', 'dbt', 'model', 'git'],
    de: ['sql', 'python', 'spark', 'git']
  };
  var qs = document.querySelectorAll('fieldset.q');
  var result = document.getElementById('quiz-result');
  var noteLink = document.getElementById('quiz-note');
  var picks = document.querySelectorAll('.pick [data-track]');
  if (!qs.length || !result) return;
  var track = '';
  var weakest = '';
  var worst = 0;

  function visible() { return Array.prototype.filter.call(qs, function (q) { return !q.hidden; }); }

  function setNoteLink() { // at click time, so it holds the text of the language shown now
    var label = result.querySelector('[data-w="' + weakest + '"]').textContent;
    var suffix = document.getElementById('quiz-suffix').textContent;
    var aiming = document.querySelector('.pick [data-track="' + track + '"]').textContent;
    noteLink.href = './?aiming=' + encodeURIComponent(aiming) + '&stuck=' + encodeURIComponent(label + ' (' + worst + '/3 ' + suffix + ')') + '#note';
  }

  function finish() {
    var topics = TRACKS[track];
    var list = result.querySelector('.scores');
    var scores = {};
    Array.prototype.forEach.call(list.children, function (li) { li.hidden = topics.indexOf(li.getAttribute('data-topic')) < 0; });
    topics.forEach(function (t) {
      scores[t] = document.querySelectorAll('fieldset.q[data-topic="' + t + '"]:not([hidden]) .choice.right.picked').length;
      var li = list.querySelector('[data-topic="' + t + '"]');
      li.querySelector('strong').textContent = scores[t] + '/3';
      list.appendChild(li); // track order
    });
    weakest = topics.reduce(function (a, b) { return scores[b] < scores[a] ? b : a; });
    worst = scores[weakest];
    Array.prototype.forEach.call(result.querySelectorAll('[data-w], [data-read]'), function (el) {
      el.hidden = (el.getAttribute('data-w') || el.getAttribute('data-read')) !== weakest;
    });
    result.hidden = false;
    window.dispatchEvent(new Event('resize')); // site.js redraws the sketch boxes that just appeared
    result.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    try { // only the track and topic, never the answers; gtag/clarity may be missing
      gtag('event', 'quiz_done', { track: track, weakest: weakest });
      clarity('event', 'quiz_done');
    } catch (e) {}
  }

  function reset() {
    Array.prototype.forEach.call(qs, function (q) {
      q.removeAttribute('data-done');
      q.querySelector('.why').hidden = true;
      Array.prototype.forEach.call(q.querySelectorAll('.choice'), function (c) {
        c.disabled = false;
        c.classList.remove('right', 'wrong', 'picked');
      });
    });
    result.hidden = true;
  }

  function pick(t) {
    track = t;
    reset();
    Array.prototype.forEach.call(qs, function (q) {
      q.hidden = (' ' + q.getAttribute('data-tracks') + ' ').indexOf(' ' + t + ' ') < 0;
    });
    Array.prototype.forEach.call(picks, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-track') === t); });
    history.replaceState(null, '', location.pathname + '?track=' + t + location.hash);
  }

  Array.prototype.forEach.call(picks, function (b) {
    b.addEventListener('click', function () { pick(b.getAttribute('data-track')); });
  });

  Array.prototype.forEach.call(qs, function (q) {
    q.hidden = true; // until a track is picked
    q.addEventListener('click', function (e) {
      var btn = e.target.closest('.choice');
      if (!btn || btn.disabled) return;
      Array.prototype.forEach.call(q.querySelectorAll('.choice'), function (c) {
        c.disabled = true;
        if (c.hasAttribute('data-correct')) c.classList.add('right');
      });
      btn.classList.add('picked');
      if (!btn.hasAttribute('data-correct')) btn.classList.add('wrong');
      q.querySelector('.why').hidden = false;
      q.setAttribute('data-done', '');
      var v = visible();
      if (v.every(function (x) { return x.hasAttribute('data-done'); })) finish();
    });
  });

  noteLink.addEventListener('click', setNoteLink);
  noteLink.addEventListener('mousedown', setNoteLink);

  document.getElementById('quiz-retake').addEventListener('click', function () {
    reset();
    visible()[0].scrollIntoView({ behavior: 'auto', block: 'start' });
  });

  var start = new URLSearchParams(location.search).get('track');
  if (TRACKS[start]) pick(start);
})();
