// Rating by season: tap a season on the chart to see the scores behind its
// overall, like this season's card (Greg, 2027-01: "click into a players
// season on the chart of their ratings over the years and it show the
// various ratings making up their overall"). The seasons come from the
// box's data-s: [label, overall, pos, club, minutes, [scores], faded, estimated].
(function () {
  var OUT = ["Shooting", "Passing", "Dribbling", "Defending", "Physical"];
  var GK = ["Shot stopping", "Saves a game", "Goals against", "Distribution"];
  var WORD = { GK: "Goalkeeper", DF: "Defender", MF: "Midfielder", FW: "Forward" };
  function tier(v) { return v >= 90 ? "#b28cff" : v >= 80 ? "#d9a93f" : v >= 70 ? "#a9b0bc" : "#b07a4f"; }
  function col(v) { return v >= 80 ? "#3dba5e" : v >= 65 ? "#e3b341" : "#e06c5a"; }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function init(box) {
    var seasons;
    try { seasons = JSON.parse(box.getAttribute("data-s") || "[]"); } catch (e) { return; }
    var panel = box.querySelector(".prh-d");
    if (!panel || !seasons.length) return;
    var open = -1;
    function show(i) {
      var hits = box.querySelectorAll(".prh-hit");
      for (var k = 0; k < hits.length; k++) hits[k].classList.toggle("on", +hits[k].getAttribute("data-i") === i && open !== i);
      if (open === i) { open = -1; panel.hidden = true; return; }
      open = i;
      var s = seasons[i], names = s[2] === "GK" ? GK : OUT, bars = "";
      for (var n = 0; n < names.length; n++) {
        var v = s[5][n];
        if (v == null) continue;
        bars += "<div class='pr-r'><span>" + names[n] + "</span><i><s style='width:" + Math.max(4, Math.min(100, v)) +
          "%;background:" + col(v) + "'></s></i><b>" + v + "</b></div>";
      }
      var small = [esc(s[3]), s[4] ? Number(s[4]).toLocaleString("en-GB") + " minutes" : "",
                   s[6] ? "under 900 minutes" : "", s[7] ? "league strength estimated, less exact" : ""]
                  .filter(Boolean).join(" &middot; ");
      panel.innerHTML = "<div class='prh-dh'><b>" + esc(s[0]) + "</b><button type='button' aria-label='Close'>&times;</button></div>" +
        "<div class='pr-top'><div class='pr-o'><b style='color:" + tier(s[1]) + "'>" + s[1] + "</b><span>OVERALL</span>" +
        (s[2] ? "<em title='" + (WORD[s[2]] || "") + "'>" + esc(s[2]) + "</em>" : "") + "</div><div class='pr-bars'>" + bars + "</div></div>" +
        (small ? "<small>" + small + "</small>" : "");
      panel.hidden = false;
      panel.querySelector("button").onclick = function () { show(i); };
    }
    box.addEventListener("click", function (ev) {
      var t = ev.target;
      if (t && t.classList && t.classList.contains("prh-hit")) show(+t.getAttribute("data-i"));
    });
  }
  function go() { var b = document.querySelectorAll(".prh[data-s]"); for (var i = 0; i < b.length; i++) init(b[i]); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
