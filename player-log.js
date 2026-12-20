/* player-log.js - the "Matches" tab on player pages (Greg, 2026-12: "game
   logs for a player on their player page as an additional tab kind of like
   the matches on a club page ... their rating, minutes played, goals and
   assists"). Data: #pl-log, written by players_build (player_logs.py):
   {"c": [competitions], "r": [[date, comp, "H"/"A", opponent, opponent id,
   gf, ga, minutes, rating, goals, assists, started, match page], ...]}.
   Overview | Matches; #matches in the address opens Matches. */
(function () {
  var box = document.getElementById("pl-log"), main = document.querySelector("main.pl");
  if (!box || !main) return;
  var D; try { D = JSON.parse(box.textContent); } catch (e) { return; }
  if (!D || !D.r || !D.r.length) return;
  var head = main.querySelector(".pl-h");
  if (!head) return;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function day(d) { var p = String(d).split("-"); return p.length === 3 ? (+p[2]) + "<br>" + MON[+p[1] - 1] : esc(d); }
  function rcls(r) { return r >= 8 ? "q8" : r >= 7 ? "q7" : r >= 6 ? "q6" : "q5"; }

  // Overview = everything already on the page after the header.
  var ov = document.createElement("div"); ov.id = "pl-ov";
  while (head.nextSibling) ov.appendChild(head.nextSibling);
  var gm = document.createElement("div"); gm.id = "pl-gm"; gm.hidden = true;
  var tabs = document.createElement("div"); tabs.className = "pl-tabs";
  tabs.innerHTML = '<button type="button" data-t="ov" class="on">Overview</button><button type="button" data-t="gm">Matches</button>';
  main.appendChild(tabs); main.appendChild(ov); main.appendChild(gm);

  function rows(ci) {
    var list = D.r.filter(function (r) { return ci < 0 || r[1] === ci; });
    var g = 0, a = 0, m = 0, rs = 0, rn = 0;
    list.forEach(function (r) { g += r[9] || 0; a += r[10] || 0; m += r[7] || 0; if (r[8]) { rs += r[8]; rn++; } });
    var sum = '<div class="lg-sum"><span><b>' + list.length + "</b> match" + (list.length === 1 ? "" : "es") + "</span><span><b>" + g + "</b> goal" + (g === 1 ? "" : "s") + "</span><span><b>" + a +
      "</b> assist" + (a === 1 ? "" : "s") + "</span><span><b>" + m.toLocaleString() + "</b> mins</span>" +
      (rn ? '<span><b>' + (rs / rn).toFixed(2) + "</b> avg rating</span>" : "") + "</div>";
    var h = '<table class="pl-t lg-t"><tr><th class="l">Date</th><th class="l">Match</th><th>Result</th><th>Min</th><th>G</th><th>A</th><th>Rating</th></tr>';
    list.forEach(function (r) {
      var gf = r[5], ga = r[6], res = "";
      if (gf != null && ga != null) {
        var k = gf > ga ? "w" : gf < ga ? "l" : "d";
        res = '<span class="lg-r ' + k + '">' + k.toUpperCase() + "</span>" + gf + "-" + ga;
      }
      if (r[12]) res = '<a href="../predictions/' + esc(r[12]) + '.html">' + (res || "Match") + " &rsaquo;</a>";
      // National games: the opponent's flag (Greg, 2026-12).
      var crest = r[13] ? '<img class="lg-fl" src="https://cdn.jsdelivr.net/gh/lipis/flag-icons@7.3.2/flags/4x3/' + esc(r[13]) + '.svg" alt="" loading="lazy" onerror="this.remove()">'
        : r[4] ? '<img src="../crests/' + r[4] + '.png" alt="" loading="lazy" onerror="this.remove()">' : "";
      var mins = (r[11] === 0 ? '<span class="lg-sub" title="Came on">&uarr;</span>' : "") + (r[7] || 0);
      h += '<tr><td class="l lg-d">' + day(r[0]) + '</td><td class="l lg-m"><span class="lg-o">' + (r[2] === "H" ? "v " : "a ") + crest + esc(r[3]) +
        '</span><small>' + esc(D.c[r[1]] || "") + "</small></td><td class=\"lg-res\">" + res + "</td><td>" + mins + "</td><td" +
        (r[9] ? ' class="b"' : "") + ">" + (r[9] || "") + "</td><td" + (r[10] ? ' class="b"' : "") + ">" + (r[10] || "") + "</td><td>" +
        (r[8] ? '<span class="lg-rt ' + rcls(r[8]) + '">' + Number(r[8]).toFixed(1) + "</span>" : "&ndash;") + "</td></tr>";
    });
    return sum + h + "</table>";
  }
  var sel = "";
  if (D.c.length > 1) {
    sel = '<select class="filter-select lg-f"><option value="-1">All competitions</option>' +
      D.c.map(function (c, i) { return '<option value="' + i + '">' + esc(c) + "</option>"; }).join("") + "</select>";
  }
  gm.innerHTML = '<h2>Matches <span>this season, all competitions</span></h2>' + sel + '<div class="lg-body">' + rows(-1) + "</div>" +
    '<p class="pl-src">Minutes, goals, assists and match ratings from API-Football. &uarr; = came on as a substitute.</p>';
  var f = gm.querySelector(".lg-f");
  if (f) f.addEventListener("change", function () { gm.querySelector(".lg-body").innerHTML = rows(+f.value); });

  function show(t) {
    ov.hidden = t !== "ov"; gm.hidden = t !== "gm";
    [].forEach.call(tabs.children, function (b) { b.classList.toggle("on", b.getAttribute("data-t") === t); });
  }
  tabs.addEventListener("click", function (ev) {
    var b = ev.target.closest("button"); if (!b) return;
    var t = b.getAttribute("data-t"); show(t);
    try { history.replaceState(null, "", t === "gm" ? "#matches" : location.pathname + location.search); } catch (e) {}
  });
  if (location.hash === "#matches") show("gm");
})();
