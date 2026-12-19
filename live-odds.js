/* live-odds.js - live win / draw / win chances on match pages, and how they
   moved through the match (Greg, 2026-12: "How can we work out live
   probabilities throughout the game?" ... "A and B").

   The same sums as live_odds.py - KEEP THE TWO ALIKE. window.MI_LP (live_tags.py,
   at deploy) = [home xG, away xG, our pre-match home / draw / away]. Every
   minute's chances are rebuilt from the match's own events (goals, red
   cards), so the line is whole after a reload and stays after full time.
   Loaded by app_install.js when the page has MI_LP and #tab-m. */
(function () {
  var LP = window.MI_LP, tab = document.getElementById("tab-m");
  if (!LP || LP.length < 5 || !tab) return;
  var RISE = 0.00556, STOP = 3, RED_OWN = 0.67, RED_OPP = 1.25, MAXG = 10;
  function cum(t) { t = Math.max(0, Math.min(90, t)); return t + RISE * t * t / 2; }
  var W90 = 1 + RISE * 90, FULL = cum(90);
  function raw(m, et) {
    if (et) return Math.max(0, 120 - Math.max(m, 90)) * W90;
    if (m >= 90) return Math.max(0, STOP - (m - 90)) * W90;
    return FULL - cum(m) + STOP * W90;
  }
  function left(m, et) { return raw(m, et) / raw(0, false); }
  function pois(mu) { var o = [], p = Math.exp(-mu); for (var k = 0; k <= MAXG; k++) { o.push(p); p *= mu / (k + 1); } return o; }
  function chances(mh, ma, gh, ga) {
    var ph = pois(mh), pa = pois(ma), w = 0, d = 0, l = 0;
    for (var x = 0; x <= MAXG; x++) for (var y = 0; y <= MAXG; y++) {
      var p = ph[x] * pa[y];
      if (gh + x > ga + y) w += p; else if (gh + x === ga + y) d += p; else l += p;
    }
    var s = w + d + l || 1; return [w / s, d / s, l / s];
  }
  var K0 = chances(LP[0], LP[1], 0, 0);
  function live(m, gh, ga, rh, ra, et) {
    var r = left(m, et);
    var mh = Math.pow(RED_OWN, rh) * Math.pow(RED_OPP, ra), ma = Math.pow(RED_OWN, ra) * Math.pow(RED_OPP, rh);
    var c = chances(LP[0] * r * mh, LP[1] * r * ma, gh, ga), sh = Math.min(1, r);
    // The kick-off gap as a ratio, not added on, so a draw stays above an
    // away win when it's the closer result (Greg, 2026-12) - as live_odds.py.
    var o = [0, 1, 2].map(function (i) {
      return Math.max(1e-9, c[i]) * Math.pow(Math.max(.001, LP[2 + i]) / Math.max(1e-9, K0[i]), sh);
    });
    var s = o[0] + o[1] + o[2]; return [o[0] / s, o[1] / s, o[2] / s];
  }
  function names() {
    var t = document.querySelectorAll(".sb-t span");
    if (t.length >= 2) return [t[0].textContent.trim(), t[1].textContent.trim()];
    return ["Home", "Away"];
  }
  function finalScore() {
    var s = document.querySelector(".sb-score");
    var m = s && /(\d+)\s*-\s*(\d+)/.exec(s.textContent);
    return m ? [+m[1], +m[2]] : null;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }

  // Goals and red cards in order; own goals flipped if that's what makes the
  // score add up (the API files them either way - Greg, 2026-11).
  function events(d, fin) {
    var ev = (d && d.ev) || [], pen = d && d.pen;
    var g = [], r = [];
    ev.forEach(function (e) {
      if (!e || e.length < 4) return;
      var t = e[0] + (e[1] ? e[1] / 100 : 0);
      if (pen && e[0] >= 120 && !e[1]) return;                 // shoot-out kicks
      if (e[3] === "g" || e[3] === "p" || e[3] === "og") g.push({t: t, s: e[2], og: e[3] === "og"});
      else if (e[3] === "r" || e[3] === "yr") r.push({t: t, s: e[2]});
    });
    if (fin) {
      var cnt = function (flip) { var h = 0, a = 0; g.forEach(function (x) { var s = (flip && x.og) ? (x.s === "h" ? "a" : "h") : x.s; if (s === "h") h++; else a++; }); return [h, a]; };
      var a = cnt(false), b = cnt(true);
      if (!(a[0] === fin[0] && a[1] === fin[1]) && b[0] === fin[0] && b[1] === fin[1])
        g.forEach(function (x) { if (x.og) x.s = x.s === "h" ? "a" : "h"; });
      else if (!(a[0] === fin[0] && a[1] === fin[1])) return null;   // doesn't add up: no line
    }
    g.sort(function (a, b) { return a.t - b.t; }); r.sort(function (a, b) { return a.t - b.t; });
    return {g: g, r: r};
  }
  function series(E, end, et) {
    var pts = [];
    for (var m = 0; m <= end; m++) {
      var gh = 0, ga = 0, rh = 0, ra = 0;
      E.g.forEach(function (x) { if (Math.floor(x.t) <= m) { if (x.s === "h") gh++; else ga++; } });
      E.r.forEach(function (x) { if (Math.floor(x.t) <= m) { if (x.s === "h") rh++; else ra++; } });
      pts.push(live(m, gh, ga, rh, ra, et && m > 90));
    }
    return pts;
  }
  function pct(x) { return Math.round(x * 100); }

  function draw(d) {
    var st = d && d.s ? d.s[0] : "";
    var LIVE = /^(1H|HT|2H|ET|BT|P|LIVE|INT)$/.test(st);
    var DONE = !st || /^(FT|AET|PEN)$/.test(st);
    var fin = DONE ? (d && d.s ? [d.s[2], d.s[3]] : finalScore()) : null;
    if (!LIVE && !DONE) return;
    var E = events(d, fin);
    var et = st === "ET" || st === "BT" || st === "AET" || st === "PEN" || (st === "P");
    var minute = LIVE ? Math.max(0, +(d.s[1] || 0)) : (et ? 120 : 93);
    var now;
    if (LIVE) {
      var rh = 0, ra = 0;
      (E ? E.r : []).forEach(function (x) { if (x.s === "h") rh++; else ra++; });
      now = st === "P" ? null : live(minute, +d.s[2] || 0, +d.s[3] || 0, rh, ra, et);
    }
    var nm = names(), old = tab.querySelector(".lo");
    if (old) old.remove();
    var box = document.createElement("div");
    box.className = "lo";
    var h = "";
    if (now) {
      h += '<div class="lo-h">Live chances <span>' + esc(minute) + "'</span></div>" +
        '<div class="lo-bar"><i style="width:' + pct(now[0]) + '%" class="h"></i><i style="width:' + pct(now[1]) + '%" class="d"></i><i style="width:' + pct(now[2]) + '%" class="a"></i></div>' +
        '<div class="lo-n"><b class="h">' + esc(nm[0]) + " " + pct(now[0]) + '%</b><span>' + (et ? "penalties " : "draw ") + pct(now[1]) + '%</span><b class="a">' + pct(now[2]) + "% " + esc(nm[1]) + "</b></div>";
    }
    if (E) {
      var end = LIVE ? Math.min(minute, et ? 120 : 93) : (et ? 120 : 93);
      var pts = series(E, end, et), W = 320, H = 120, X = function (m) { return 6 + m / (et ? 120 : 93) * (W - 12); }, Y = function (p) { return 8 + (1 - p) * (H - 16); };
      var line = function (i) { return pts.map(function (p, m) { return (m ? "L" : "M") + X(m).toFixed(1) + " " + Y(p[i]).toFixed(1); }).join(""); };
      var marks = "";
      E.g.forEach(function (x) { marks += '<circle cx="' + X(Math.min(x.t, end)).toFixed(1) + '" cy="' + (x.s === "h" ? 5 : H - 5) + '" r="3.2" class="' + x.s + '"/>'; });
      E.r.forEach(function (x) { marks += '<rect x="' + (X(Math.min(x.t, end)) - 2).toFixed(1) + '" y="' + (x.s === "h" ? 1 : H - 9) + '" width="4" height="7" class="rc"/>'; });
      h += (now ? "" : '<div class="lo-h">How the chances moved</div>') +
        '<svg class="lo-c" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" role="img" aria-label="Win, draw and win chances by minute">' +
        '<line x1="' + X(45) + '" x2="' + X(45) + '" y1="0" y2="' + H + '" class="ht"/>' +
        '<path d="' + line(1) + '" class="d"/><path d="' + line(2) + '" class="a"/><path d="' + line(0) + '" class="h"/>' + marks + "</svg>" +
        '<div class="lo-k"><span class="h">' + esc(nm[0]) + '</span><span class="d">' + (et ? "Penalties" : "Draw") + '</span><span class="a">' + esc(nm[1]) +
        '</span><span class="m">● goal · ▮ red card · kick-off ' + pct(LP[2]) + "-" + pct(LP[3]) + "-" + pct(LP[4]) + "</span></div>";
    }
    if (!h) return;
    box.innerHTML = h;
    tab.insertBefore(box, tab.firstChild);
  }

  var f = window.MIRenderMatch;
  if (typeof f === "function") {
    window.MIRenderMatch = function (d) {
      var r = f.apply(this, arguments);
      try { draw(d); } catch (e) {}
      return r;
    };
  }
  try {
    if (window.MI_LASTDET) draw(window.MI_LASTDET[0]);
    else { var md = document.getElementById("md-data"); if (md) draw(JSON.parse(md.textContent)); }
  } catch (e) {}
})();
