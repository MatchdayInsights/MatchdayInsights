/* The Players tab (players.html, players_hub.py; Greg, 2026-12): position and
   league filters over the top 100, and a search box for every player with a
   page. The list (players_index.json) is only fetched once someone filters or
   searches - the page itself already shows the world's top 100. */
(function () {
  var D = null, loading = null, st = {p: '', lg: '', nt: ''};
  var ABBR = 5, TOP = 100;
  function load() {
    if (D) return Promise.resolve(D);
    if (!loading) loading = fetch('/players_index.json').then(function (r) { return r.json(); })
      .then(function (d) { D = d; return d; });
    return loading;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c];
    });
  }
  function plain(s) {
    return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function tier(v) { return v >= 90 ? '#b28cff' : v >= 80 ? '#d9a93f' : v >= 70 ? '#a9b0bc' : '#b07a4f'; }
  function pid(slug) { var m = /-(\d+)$/.exec(slug || ''); return m ? m[1] : ''; }
  function photo(slug, cls) {
    var i = pid(slug);
    return i ? "<img class='" + cls + "' src='https://media.api-sports.io/football/players/" + i +
      ".png' alt='' loading='lazy' onerror='this.remove()'>" : '';
  }
  // The player's flag (Greg, 2026-12), r[10] = flag-icons code.
  function flag(r) {
    return r[10] ? "<img class='pl-fl' src='https://cdn.jsdelivr.net/gh/lipis/flag-icons@7.3.2/flags/4x3/" + esc(r[10]) +
      ".svg' alt='' title='" + esc(r[9] || '') + "' loading='lazy' onerror='this.remove()'>" : '';
  }
  function row(k, r) {
    var c = D.c[r[2]] || ['', ''], club = "<img src='crests/" + esc(r[2]) + ".png' alt='' loading='lazy' onerror='this.remove()'>" +
      (c[1] ? "<a href='clubs/" + esc(c[1]) + ".html'>" + esc(c[0]) + '</a>' : esc(c[0]));
    var s = '';
    for (var j = 0; j < ABBR; j++) s += "<td class='o'>" + (r[6] && r[6].length ? r[6][j] : '-') + '</td>';
    return '<tr><td>' + k + "</td><td class='l'><a class='ph' href='players/" + esc(r[0]) + ".html'>" + photo(r[0], 'ph-i') + flag(r) +
      '<span>' + esc(r[1]) + "</span></a></td><td class='l cl'>" + club + "</td><td class='b'><span class='pr-chip' style='background:" +
      tier(r[4]) + "'>" + r[4] + '</span></td><td>' + esc(r[3]) + '</td>' + s + "<td class='o'>" + Number(r[8]).toLocaleString() + '</td></tr>';
  }
  function draw() {
    load().then(function (d) {
      var list = d.p.filter(function (r) {
        return r[4] && r[5] && (!st.p || r[3] === st.p) && (!st.lg || r[7] === st.lg) && (!st.nt || r[9] === st.nt);
      });
      var b = document.getElementById('ph-b'), n = document.getElementById('ph-n');
      b.innerHTML = list.slice(0, TOP).map(function (r, i) { return row(i + 1, r); }).join('') ||
        "<tr><td colspan='11'>No rated players here yet.</td></tr>";
      if (n) n.textContent = list.length > TOP ? 'The top ' + TOP + ' of ' + list.length.toLocaleString() + ' rated players.'
        : list.length.toLocaleString() + ' rated players.';
    }).catch(function () {});
  }
  function search(q) {
    var res = document.getElementById('ph-res');
    q = plain(q);
    if (q.length < 2) { res.innerHTML = ''; return; }
    load().then(function (d) {
      var words = q.split(' '), out = [];
      for (var i = 0; i < d.p.length && out.length < 20; i++) {
        var r = d.p[i], c = d.c[r[2]] || [''], hay = plain(r[1]) + ' ' + plain(c[0]) + ' ' + plain(r[9]);
        if (words.every(function (w) { return hay.indexOf(w) !== -1; })) out.push(r);
      }
      res.innerHTML = out.length ? out.map(function (r) {
        var c = d.c[r[2]] || [''], chip = r[4] ? "<span class='pr-chip" + (r[5] ? '' : ' pv') + "' style='background:" + tier(r[4]) + "'>" + r[4] + '</span>' : '';
        return "<li><a href='players/" + esc(r[0]) + ".html'>" + photo(r[0], 'ph-i') + "<span class='nm'><b>" + flag(r) + esc(r[1]) +
          '</b><small>' + esc([c[0], r[3], r[9]].filter(Boolean).join(' · ')) + '</small></span>' + chip + '</a></li>';
      }).join('') : "<li class='none'>No player found.</li>";
    }).catch(function () { res.innerHTML = "<li class='none'>Couldn't load the list - try again.</li>"; });
  }
  function init() {
    var f = document.getElementById('ph-f'), lg = document.getElementById('ph-lg'), q = document.getElementById('ph-q');
    if (!f) return;
    f.addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-p]');
      if (!b) return;
      [].forEach.call(f.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); });
      st.p = b.getAttribute('data-p');
      draw();
    });
    if (lg) lg.addEventListener('change', function () { st.lg = lg.value; draw(); });
    var nt = document.getElementById('ph-nt');
    if (nt) nt.addEventListener('change', function () { st.nt = nt.value; draw(); });
    if (q) {
      var t;
      q.addEventListener('focus', function () { load().catch(function () {}); });
      q.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { search(q.value); }, 120); });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
